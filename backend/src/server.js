import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { setupSeatSocket } from './socket/seatSocket.js';
import { startScheduler } from './jobs/scheduler.js';

import authRoutes from './routes/auth.js';
import venueRoutes from './routes/venues.js';
import eventRoutes from './routes/events.js';
import bookingRoutes from './routes/bookings.js';
import waitlistRoutes from './routes/waitlist.js';

const app = express();
const httpServer = createServer(app);

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

const io = setupSeatSocket(httpServer);
app.set('io', io);

app.use('/api/auth', authRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/waitlist', waitlistRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

startScheduler(io);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
