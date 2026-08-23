import express from 'express';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { roleGuard } from '../middleware/roleGuard.js';
import { nanoid } from 'nanoid';
import { generateQRCode } from '../services/qrCodeService.js';
import { sendBookingConfirmation, sendWaitlistOffer } from '../services/emailService.js';
import { emitSeatUpdate } from '../socket/seatSocket.js';

const router = express.Router();

router.use(authenticate);

router.post('/hold', roleGuard('CUSTOMER'), async (req, res) => {
  try {
    const { eventId, showSeatIds } = req.body;

    if (!eventId || !showSeatIds || !Array.isArray(showSeatIds) || showSeatIds.length === 0) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.showSeat.updateMany({
        where: { eventId, heldById: req.user.id, status: 'HELD' },
        data: { status: 'AVAILABLE', heldById: null, heldAt: null, holdExpiresAt: null }
      });

      const idsForQuery = showSeatIds.map((_, i) => `$${i + 1}`).join(',');
      const seats = await tx.$queryRawUnsafe(
        `SELECT "id", "status" FROM "ShowSeat" WHERE "id" IN (${idsForQuery}) FOR UPDATE`,
        ...showSeatIds
      );

      const unavailable = seats.filter(s => s.status !== 'AVAILABLE');
      if (unavailable.length > 0) throw new Error('Some seats are not available');

      const holdTTL = parseInt(process.env.HOLD_TTL_MINUTES || '10');
      const expiresAt = new Date(Date.now() + holdTTL * 60 * 1000);

      await tx.showSeat.updateMany({
        where: { id: { in: showSeatIds } },
        data: { status: 'HELD', heldById: req.user.id, heldAt: new Date(), holdExpiresAt: expiresAt }
      });

      return { expiresAt };
    });

    const allSeats = await prisma.showSeat.findMany({
      where: { eventId },
      include: { seat: { include: { category: true } } }
    });
    const io = req.app.get('io');
    if (io) emitSeatUpdate(io, eventId, allSeats);

    res.json({ message: 'Seats held successfully', holdExpiresAt: result.expiresAt, showSeatIds });
  } catch (error) {
    console.error('Hold seats error', error);
    res.status(400).json({ error: error.message || 'Error holding seats' });
  }
});

router.post('/confirm', roleGuard('CUSTOMER'), async (req, res) => {
  try {
    const { eventId } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const heldSeats = await tx.showSeat.findMany({
        where: { eventId, heldById: req.user.id, status: 'HELD', holdExpiresAt: { gt: new Date() } },
        include: { seat: { include: { category: true } } }
      });

      if (heldSeats.length === 0) throw new Error('No valid held seats found');

      const pricing = await tx.eventPricing.findMany({ where: { eventId } });
      const pricingMap = pricing.reduce((acc, p) => ({ ...acc, [p.categoryId]: p.price }), {});

      let totalAmount = 0;
      for (const showSeat of heldSeats) {
        totalAmount += pricingMap[showSeat.seat.categoryId];
      }

      const reference = `BK-${nanoid(8).toUpperCase()}`;

      const booking = await tx.booking.create({
        data: {
          reference,
          userId: req.user.id,
          eventId,
          totalAmount,
          status: 'CONFIRMED'
        }
      });

      const bookingSeatsData = heldSeats.map(s => ({ bookingId: booking.id, showSeatId: s.id }));
      await tx.bookingSeat.createMany({ data: bookingSeatsData });

      await tx.showSeat.updateMany({
        where: { id: { in: heldSeats.map(s => s.id) } },
        data: { status: 'BOOKED', bookingId: booking.id, heldById: null, heldAt: null, holdExpiresAt: null }
      });

      return { booking, eventId };
    });

    const qrCode = await generateQRCode(result.booking.reference);
    const updatedBooking = await prisma.booking.update({
      where: { id: result.booking.id },
      data: { qrCode },
      include: {
        event: true,
        seats: {
          include: {
            showSeat: {
              include: { seat: { include: { category: true } } }
            }
          }
        }
      }
    });

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    await sendBookingConfirmation(user.email, updatedBooking, qrCode);

    const allSeats = await prisma.showSeat.findMany({
      where: { eventId: result.eventId },
      include: { seat: { include: { category: true } } }
    });
    const io = req.app.get('io');
    if (io) emitSeatUpdate(io, result.eventId, allSeats);

    res.json(updatedBooking);
  } catch (error) {
    console.error('Confirm booking error', error);
    res.status(400).json({ error: error.message || 'Error confirming booking' });
  }
});

router.get('/my', roleGuard('CUSTOMER'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id },
      include: {
        event: { select: { title: true, date: true, imageUrl: true } },
        seats: { include: { showSeat: { include: { seat: { include: { category: true } } } } } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(bookings);
  } catch (error) {
    console.error('Get my bookings error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/cancel', roleGuard('CUSTOMER'), async (req, res) => {
  try {
    const { id } = req.params;
    const io = req.app.get('io');

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        include: {
          seats: { include: { showSeat: { include: { seat: true } } } },
          event: true
        }
      });

      if (!booking || booking.userId !== req.user.id || booking.status !== 'CONFIRMED') {
        throw new Error('Valid booking not found');
      }

      await tx.booking.update({ where: { id }, data: { status: 'CANCELLED' } });
      
      const showSeatIds = booking.seats.map(bs => bs.showSeatId);
      await tx.showSeat.updateMany({
        where: { id: { in: showSeatIds } },
        data: { status: 'AVAILABLE', bookingId: null }
      });

      const waitlistOffers = [];
      const waitlistOfferTTL = parseInt(process.env.WAITLIST_OFFER_TTL_MINUTES || '15');

      for (const bs of booking.seats) {
        const categoryId = bs.showSeat.seat.categoryId;
        const waitingEntry = await tx.waitlist.findFirst({
          where: { eventId: booking.eventId, categoryId, status: 'WAITING' },
          orderBy: { position: 'asc' },
          include: { user: true }
        });

        if (waitingEntry) {
          const offerExpiresAt = new Date(Date.now() + waitlistOfferTTL * 60 * 1000);
          await tx.showSeat.update({
            where: { id: bs.showSeatId },
            data: { status: 'HELD', heldById: waitingEntry.userId, heldAt: new Date(), holdExpiresAt: offerExpiresAt }
          });

          const updatedEntry = await tx.waitlist.update({
            where: { id: waitingEntry.id },
            data: { status: 'OFFERED', offerExpiresAt }
          });
          
          waitlistOffers.push({ entry: updatedEntry, user: waitingEntry.user, event: booking.event });
        }
      }

      return { eventId: booking.eventId, waitlistOffers };
    });

    for (const offer of result.waitlistOffers) {
      await sendWaitlistOffer(offer.user.email, offer.entry, offer.event);
    }

    if (io) {
      const allSeats = await prisma.showSeat.findMany({
        where: { eventId: result.eventId },
        include: { seat: { include: { category: true } } }
      });
      emitSeatUpdate(io, result.eventId, allSeats);
    }

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error('Cancel booking error', error);
    res.status(400).json({ error: error.message || 'Error cancelling booking' });
  }
});

export default router;
