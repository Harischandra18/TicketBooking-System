import express from 'express';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { roleGuard } from '../middleware/roleGuard.js';

const router = express.Router();

router.use(authenticate, roleGuard('CUSTOMER'));

router.post('/join', async (req, res) => {
  try {
    const { eventId, categoryId } = req.body;

    if (!eventId || !categoryId) {
      return res.status(400).json({ error: 'eventId and categoryId are required' });
    }

    const existingEntry = await prisma.waitlist.findFirst({
      where: { userId: req.user.id, eventId, categoryId, status: 'WAITING' }
    });

    if (existingEntry) {
      return res.status(400).json({ error: 'You are already on the waitlist for this category' });
    }

    const currentWaitlist = await prisma.waitlist.count({
      where: { eventId, categoryId, status: 'WAITING' }
    });

    const entry = await prisma.waitlist.create({
      data: {
        userId: req.user.id,
        eventId,
        categoryId,
        position: currentWaitlist + 1,
        status: 'WAITING'
      }
    });

    res.status(201).json(entry);
  } catch (error) {
    console.error('Waitlist join error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/my', async (req, res) => {
  try {
    const entries = await prisma.waitlist.findMany({
      where: { userId: req.user.id },
      include: {
        event: { select: { id: true, title: true, date: true } },
        category: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(entries);
  } catch (error) {
    console.error('Waitlist my error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/accept', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await prisma.$transaction(async (tx) => {
      const entry = await tx.waitlist.findUnique({
        where: { id }
      });

      if (!entry) throw new Error('Waitlist entry not found');
      if (entry.userId !== req.user.id) throw new Error('Unauthorized');
      if (entry.status !== 'OFFERED') throw new Error('No valid offer found');
      if (new Date() > entry.offerExpiresAt) throw new Error('Offer has expired');

      const showSeat = await tx.showSeat.findFirst({
        where: { eventId: entry.eventId, heldById: req.user.id, status: 'HELD' },
        include: { seat: true }
      });

      if (!showSeat) throw new Error('Held seat not found for this offer');

      // Book it (simplified logic, similar to booking confirm)
      const eventPricing = await tx.eventPricing.findUnique({
        where: { eventId_categoryId: { eventId: entry.eventId, categoryId: showSeat.seat.categoryId } }
      });

      const { nanoid } = await import('nanoid');
      const reference = `BK-${nanoid(8).toUpperCase()}`;

      const booking = await tx.booking.create({
        data: {
          reference,
          userId: req.user.id,
          eventId: entry.eventId,
          totalAmount: eventPricing.price,
          status: 'CONFIRMED'
        }
      });

      await tx.bookingSeat.create({
        data: {
          bookingId: booking.id,
          showSeatId: showSeat.id
        }
      });

      await tx.showSeat.update({
        where: { id: showSeat.id },
        data: {
          status: 'BOOKED',
          bookingId: booking.id,
          heldById: null,
          heldAt: null,
          holdExpiresAt: null
        }
      });

      await tx.waitlist.update({
        where: { id: entry.id },
        data: { status: 'FULFILLED' }
      });

      return { booking, showSeat };
    });

    // Post transaction async logic
    const { generateQRCode } = await import('../services/qrCodeService.js');
    const qrCode = await generateQRCode(result.booking.reference);
    
    await prisma.booking.update({
      where: { id: result.booking.id },
      data: { qrCode }
    });
    result.booking.qrCode = qrCode;

    // Send email
    const { sendBookingConfirmation } = await import('../services/emailService.js');
    await sendBookingConfirmation(req.user.email, result.booking, qrCode);

    // Emit socket
    const io = req.app.get('io');
    if (io) {
      const { emitSeatUpdate } = await import('../socket/seatSocket.js');
      const allSeats = await prisma.showSeat.findMany({
        where: { eventId: result.booking.eventId },
        include: { seat: { include: { category: true } } }
      });
      emitSeatUpdate(io, result.booking.eventId, allSeats);
    }

    res.json(result.booking);
  } catch (error) {
    console.error('Waitlist accept error', error);
    res.status(400).json({ error: error.message || 'Error accepting waitlist offer' });
  }
});

export default router;
