import express from 'express';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { roleGuard } from '../middleware/roleGuard.js';

const router = express.Router();

router.post('/', authenticate, roleGuard('ORGANISER'), async (req, res) => {
  try {
    const { title, type, description, venueId, date, pricing } = req.body;

    if (!title || !type || !venueId || !date || !pricing || !Array.isArray(pricing)) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const event = await prisma.$transaction(async (tx) => {
      // Create Event
      const newEvent = await tx.event.create({
        data: {
          title,
          type,
          description,
          venueId,
          date: new Date(date),
          organiserId: req.user.id,
          pricing: {
            create: pricing.map(p => ({
              categoryId: p.categoryId,
              price: p.price
            }))
          }
        }
      });

      // Get all seats for this venue
      const seats = await tx.seat.findMany({
        where: { venueId }
      });

      // Auto-generate ShowSeat records
      if (seats.length > 0) {
        const showSeatsData = seats.map(seat => ({
          eventId: newEvent.id,
          seatId: seat.id,
          status: 'AVAILABLE'
        }));
        await tx.showSeat.createMany({ data: showSeatsData });
      }

      return await tx.event.findUnique({
        where: { id: newEvent.id },
        include: { pricing: true }
      });
    });

    res.status(201).json(event);
  } catch (error) {
    console.error('Create event error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { type, search, date } = req.query;
    
    const where = {};
    if (type) where.type = type;
    if (search) where.title = { contains: search, mode: 'insensitive' };
    if (date) {
      const parsedDate = new Date(date);
      where.date = {
        gte: new Date(parsedDate.setHours(0,0,0,0)),
        lt: new Date(parsedDate.setHours(23,59,59,999))
      };
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        venue: { select: { id: true, name: true, address: true } },
        _count: { select: { showSeats: true, bookings: true } }
      },
      orderBy: { date: 'asc' }
    });

    const enrichedEvents = await Promise.all(events.map(async (event) => {
      const showSeats = await prisma.showSeat.groupBy({
        by: ['status'],
        where: { eventId: event.id },
        _count: { id: true }
      });
      
      const counts = { total: event._count.showSeats, available: 0, booked: 0, held: 0 };
      showSeats.forEach(s => {
        if (s.status === 'AVAILABLE') counts.available = s._count.id;
        if (s.status === 'BOOKED') counts.booked = s._count.id;
        if (s.status === 'HELD') counts.held = s._count.id;
      });

      return { ...event, seatCounts: counts };
    }));

    res.json(enrichedEvents);
  } catch (error) {
    console.error('List events error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: {
        venue: true,
        pricing: {
          include: { category: true }
        }
      }
    });

    if (!event) return res.status(404).json({ error: 'Event not found' });

    const seatSummary = await prisma.showSeat.groupBy({
      by: ['status'],
      where: { eventId: event.id },
      _count: { id: true }
    });

    res.json({ ...event, seatSummary });
  } catch (error) {
    console.error('Get event error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/seats', async (req, res) => {
  try {
    const showSeats = await prisma.showSeat.findMany({
      where: { eventId: req.params.id },
      include: {
        seat: {
          include: { category: true }
        }
      }
    });
    res.json(showSeats);
  } catch (error) {
    console.error('Get event seats error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/summary', authenticate, roleGuard('ORGANISER'), async (req, res) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id, organiserId: req.user.id },
      include: {
        bookings: {
          include: { user: { select: { id: true, name: true, email: true } }, seats: true }
        }
      }
    });

    if (!event) return res.status(404).json({ error: 'Event not found or unauthorized' });

    const totalRevenue = event.bookings
      .filter(b => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    res.json({
      event: { id: event.id, title: event.title, date: event.date },
      totalBookings: event.bookings.length,
      totalRevenue,
      bookings: event.bookings
    });
  } catch (error) {
    console.error('Get event summary error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
