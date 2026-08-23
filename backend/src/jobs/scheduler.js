import cron from 'node-cron';
import prisma from '../config/db.js';
import { emitSeatUpdate } from '../socket/seatSocket.js';
import { sendWaitlistOffer } from '../services/emailService.js';

export const startScheduler = (io) => {
  // 1. Release expired holds (every 30 seconds)
  cron.schedule('*/30 * * * * *', async () => {
    try {
      const expiredHolds = await prisma.showSeat.findMany({
        where: { status: 'HELD', holdExpiresAt: { lt: new Date() } }
      });

      if (expiredHolds.length > 0) {
        const ids = expiredHolds.map(h => h.id);
        const eventIds = [...new Set(expiredHolds.map(h => h.eventId))];

        await prisma.showSeat.updateMany({
          where: { id: { in: ids } },
          data: { status: 'AVAILABLE', heldById: null, heldAt: null, holdExpiresAt: null }
        });

        console.log(`[Scheduler] Released ${ids.length} expired held seats.`);

        for (const eventId of eventIds) {
          const allSeats = await prisma.showSeat.findMany({
            where: { eventId },
            include: { seat: { include: { category: true } } }
          });
          emitSeatUpdate(io, eventId, allSeats);
        }
      }
    } catch (error) {
      console.error('[Scheduler] Error releasing expired holds:', error);
    }
  });

  // 2. Expire waitlist offers (every 60 seconds)
  cron.schedule('0 * * * * *', async () => {
    try {
      const expiredOffers = await prisma.waitlist.findMany({
        where: { status: 'OFFERED', offerExpiresAt: { lt: new Date() } },
        include: { event: true }
      });

      if (expiredOffers.length > 0) {
        const eventIds = [...new Set(expiredOffers.map(o => o.eventId))];

        for (const offer of expiredOffers) {
          await prisma.$transaction(async (tx) => {
            await tx.waitlist.update({
              where: { id: offer.id },
              data: { status: 'EXPIRED' }
            });

            const heldSeat = await tx.showSeat.findFirst({
              where: { eventId: offer.eventId, heldById: offer.userId, status: 'HELD' }
            });

            if (heldSeat) {
              const nextWaiting = await tx.waitlist.findFirst({
                where: { eventId: offer.eventId, categoryId: offer.categoryId, status: 'WAITING' },
                orderBy: { position: 'asc' },
                include: { user: true }
              });

              if (nextWaiting) {
                const waitlistOfferTTL = parseInt(process.env.WAITLIST_OFFER_TTL_MINUTES || '15');
                const offerExpiresAt = new Date(Date.now() + waitlistOfferTTL * 60 * 1000);

                await tx.showSeat.update({
                  where: { id: heldSeat.id },
                  data: { heldById: nextWaiting.userId, heldAt: new Date(), holdExpiresAt: offerExpiresAt }
                });

                const updatedEntry = await tx.waitlist.update({
                  where: { id: nextWaiting.id },
                  data: { status: 'OFFERED', offerExpiresAt }
                });

                await sendWaitlistOffer(nextWaiting.user.email, updatedEntry, offer.event);
              } else {
                await tx.showSeat.update({
                  where: { id: heldSeat.id },
                  data: { status: 'AVAILABLE', heldById: null, heldAt: null, holdExpiresAt: null }
                });
              }
            }
          });
        }

        console.log(`[Scheduler] Expired ${expiredOffers.length} waitlist offers.`);

        for (const eventId of eventIds) {
          const allSeats = await prisma.showSeat.findMany({
            where: { eventId },
            include: { seat: { include: { category: true } } }
          });
          emitSeatUpdate(io, eventId, allSeats);
        }
      }
    } catch (error) {
      console.error('[Scheduler] Error expiring waitlist offers:', error);
    }
  });

  console.log('Scheduler started');
};
