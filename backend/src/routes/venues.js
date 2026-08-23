import express from 'express';
import prisma from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { roleGuard } from '../middleware/roleGuard.js';

const router = express.Router();

// All venue routes require authentication
router.use(authenticate);

// POST - Create venue (ADMIN only)
router.post('/', roleGuard('ADMIN'), async (req, res) => {
  try {
    const { name, address, categories } = req.body;

    if (!name || !address || !categories || !Array.isArray(categories)) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const venue = await prisma.$transaction(async (tx) => {
      // 1. Create venue
      const newVenue = await tx.venue.create({
        data: {
          name,
          address,
          createdBy: req.user.id,
        }
      });

      // 2. Create categories and seats
      for (const cat of categories) {
        const category = await tx.seatCategory.create({
          data: {
            venueId: newVenue.id,
            name: cat.name,
            color: cat.color || '#3B82F6'
          }
        });

        const seatsToCreate = [];
        for (const row of cat.rows) {
          for (let number = 1; number <= cat.seatsPerRow; number++) {
            seatsToCreate.push({
              venueId: newVenue.id,
              categoryId: category.id,
              row,
              number,
              label: `${row}${number}`
            });
          }
        }

        if (seatsToCreate.length > 0) {
          await tx.seat.createMany({
            data: seatsToCreate
          });
        }
      }

      return await tx.venue.findUnique({
        where: { id: newVenue.id },
        include: { categories: true }
      });
    });

    res.status(201).json(venue);
  } catch (error) {
    console.error('Create venue error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET - List all venues (any authenticated user can list)
router.get('/', async (req, res) => {
  try {
    const venues = await prisma.venue.findMany({
      include: {
        categories: {
          include: {
            _count: { select: { seats: true } }
          }
        },
        _count: {
          select: { seats: true }
        }
      }
    });
    res.json(venues);
  } catch (error) {
    console.error('List venues error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET - Get venue by ID (any authenticated user)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        categories: true,
        seats: true
      }
    });

    if (!venue) {
      return res.status(404).json({ error: 'Venue not found' });
    }

    res.json(venue);
  } catch (error) {
    console.error('Get venue error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
