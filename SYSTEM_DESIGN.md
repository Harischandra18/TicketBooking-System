# NexusTix System Architecture & Design

This document outlines the technical architecture, database design, and key workflows implemented in the NexusTix platform. The system is designed to handle high-concurrency ticketing scenarios (e.g., concert drops) where thousands of users compete for a limited pool of seats.

## 1. Concurrency Control (The "Double Booking" Problem)

### The Challenge
In ticketing systems, the most critical failure point occurs when two users attempt to purchase the exact same seat at the exact same millisecond. A standard read-then-write approach will result in a race condition, leading to double-booked seats.

### The Solution: Pessimistic Locking
NexusTix prevents this by pushing the concurrency control down to the PostgreSQL database layer using **Pessimistic Locking** (`SELECT ... FOR UPDATE`). 

When a user attempts to hold a seat:
1. The backend initiates a database transaction.
2. It executes a raw query: `SELECT * FROM "ShowSeat" WHERE id IN (...) AND status = 'AVAILABLE' FOR UPDATE`.
3. The `FOR UPDATE` clause locks those specific rows. If User B tries to select the same seats a millisecond later, their transaction is forced to wait until User A's transaction completes.
4. User A's transaction updates the seat status to `HELD` and commits, releasing the lock.
5. User B's transaction then reads the new state (`HELD`), realizes the seats are no longer `AVAILABLE`, and aborts gracefully.

## 2. Seat State Machine & TTL

A single ticket (represented by the `ShowSeat` model) transitions through a strict state machine:
`AVAILABLE` ↔ `HELD` → `BOOKED`

### Time-To-Live (TTL) Holds
When a user selects a seat, it moves to `HELD` and they are granted a 10-minute window to complete checkout. 
- A background worker (`node-cron` in `scheduler.js`) runs every 30 seconds.
- It scans the database for any `ShowSeat` where `status = 'HELD'` and `holdExpiresAt < NOW()`.
- Expired seats are automatically reverted to `AVAILABLE`, and a Socket.IO event is broadcast to all active clients to update their visual seat map.

## 3. Automated Waitlist Cascade

Handling sold-out events is a major pain point for organizers. NexusTix automates this with a cascading waitlist system.

1. **Joining**: If a category (e.g., "Premium VIP") has 0 available seats, the UI prompts the user to join the Waitlist.
2. **Cancellation**: If a confirmed user cancels their ticket, the system does *not* return the seat to the public pool immediately.
3. **Offer Generation**: Instead, the system identifies the oldest entry in the Waitlist for that category. The seat status remains `BOOKED`, but it is internally linked to the Waitlist user as an "Offer".
4. **Offer Expiry**: The Waitlist user is given a time-limited window (e.g., 15 minutes) to accept. 
5. **Cascade**: Another CRON job monitors pending offers. If an offer expires, the system revokes it and automatically generates a new offer for the *next* person in line.

## 4. Real-Time Sync (Socket.IO)

To prevent users from clicking on seats that are already being purchased, the frontend seat map needs to reflect reality in real-time.
- The Express HTTP server is bound with a Socket.IO instance.
- Clients join a specific "room" based on the Event ID (`socket.emit('joinEvent', eventId)`).
- Whenever a seat changes state (Held, Released, Booked), the backend emits a `seatUpdate` event to that specific room.
- The React frontend listens to this event and surgically updates the local state of that specific seat, without requiring a full page refresh or heavy API polling.

## 5. Database Schema (Prisma)

The database is highly normalized to support complex venue layouts and pricing tiers.

- **User**: Base identity (Admin, Organiser, Customer).
- **Venue**: Physical location managed by an Admin.
- **SeatCategory**: Logical grouping of seats (e.g., "Balcony", "Front Row").
- **Seat**: A physical chair in a venue (Row A, Number 1).
- **Event**: A specific showing at a Venue (Date, Time).
- **EventPricing**: Junction table linking an Event, a SeatCategory, and a specific dollar price.
- **ShowSeat**: The most critical table. Represents the intersection of a `Seat` and an `Event`. This table stores the `SeatStatus`, hold expirations, and the user who currently holds it.
- **Booking / BookingSeat**: Immutable records of a confirmed financial transaction.
- **Waitlist**: Queue of users waiting for a specific SeatCategory at an Event.

## 6. Security

- **Authentication**: JWT Bearer tokens with 7-day expiry.
- **Authorization**: Custom Role-Guard middleware. 
  - `POST /venues` -> `ADMIN` only.
  - `POST /events` -> `ORGANISER` only.
  - `POST /bookings/hold` -> `CUSTOMER` only.
- **Data Leakage**: Seat lock transactions ensure that users cannot bypass the UI to alter other users' holds. Password hashes (bcrypt) are explicitly stripped from all API responses.
