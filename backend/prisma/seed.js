import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting DB seed...');

  const password123 = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: { email: 'admin@test.com', password: password123, name: 'Admin User', role: 'ADMIN' }
  });

  const organiser = await prisma.user.upsert({
    where: { email: 'organiser@test.com' },
    update: {},
    create: { email: 'organiser@test.com', password: password123, name: 'Org User', role: 'ORGANISER' }
  });

  const customer = await prisma.user.upsert({
    where: { email: 'customer@test.com' },
    update: {},
    create: { email: 'customer@test.com', password: password123, name: 'Customer User', role: 'CUSTOMER' }
  });

  let venue = await prisma.venue.findFirst({ where: { name: 'Grand Theatre' } });
  
  if (!venue) {
    venue = await prisma.venue.create({
      data: {
        name: 'Grand Theatre',
        address: '123 Main St',
        createdBy: admin.id,
        categories: {
          create: [
            { name: 'Premium', color: '#EAB308' },
            { name: 'Standard', color: '#3B82F6' }
          ]
        }
      },
      include: { categories: true }
    });

    const premiumCat = venue.categories.find(c => c.name === 'Premium');
    const standardCat = venue.categories.find(c => c.name === 'Standard');

    const seatsToCreate = [];
    ['A', 'B'].forEach(row => {
      for (let i = 1; i <= 10; i++) {
        seatsToCreate.push({ venueId: venue.id, categoryId: premiumCat.id, row, number: i, label: `${row}${i}` });
      }
    });

    ['C', 'D', 'E'].forEach(row => {
      for (let i = 1; i <= 12; i++) {
        seatsToCreate.push({ venueId: venue.id, categoryId: standardCat.id, row, number: i, label: `${row}${i}` });
      }
    });

    await prisma.seat.createMany({ data: seatsToCreate });
  }

  const allSeats = await prisma.seat.findMany({ where: { venueId: venue.id } });
  const categories = await prisma.seatCategory.findMany({ where: { venueId: venue.id } });
  const premiumCatId = categories.find(c => c.name === 'Premium').id;
  const standardCatId = categories.find(c => c.name === 'Standard').id;

  let event1 = await prisma.event.findFirst({ where: { title: 'Avengers: Endgame' } });
  if (!event1) {
    event1 = await prisma.event.create({
      data: {
        title: 'Avengers: Endgame',
        type: 'MOVIE',
        venueId: venue.id,
        organiserId: organiser.id,
        date: new Date(Date.now() + 86400000 * 7),
        pricing: {
          create: [
            { categoryId: premiumCatId, price: 800 },
            { categoryId: standardCatId, price: 400 }
          ]
        }
      }
    });

    const showSeatsData1 = allSeats.map(seat => ({
      eventId: event1.id,
      seatId: seat.id,
      status: 'AVAILABLE'
    }));
    await prisma.showSeat.createMany({ data: showSeatsData1 });
  }

  let event2 = await prisma.event.findFirst({ where: { title: 'Coldplay Live' } });
  if (!event2) {
    event2 = await prisma.event.create({
      data: {
        title: 'Coldplay Live',
        type: 'CONCERT',
        venueId: venue.id,
        organiserId: organiser.id,
        date: new Date(Date.now() + 86400000 * 30),
        pricing: {
          create: [
            { categoryId: premiumCatId, price: 2000 },
            { categoryId: standardCatId, price: 1000 }
          ]
        }
      }
    });

    const showSeatsData2 = allSeats.map(seat => ({
      eventId: event2.id,
      seatId: seat.id,
      status: 'AVAILABLE'
    }));
    await prisma.showSeat.createMany({ data: showSeatsData2 });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
