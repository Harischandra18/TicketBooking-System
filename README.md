# NexusTix 🎟️

**NexusTix** is a high-performance, full-stack ticket booking platform built to handle high-concurrency event bookings seamlessly. Designed with a premium, mobile-responsive UI, it provides a flawless experience for customers, event organizers, and system administrators.

This project was built to solve the frustration of "sold-out" crashes and double-booked seats during high-demand ticketing events.

## ✨ Key Features

- **Concurrency-Safe Bookings**: Uses database-level row locking (`SELECT FOR UPDATE` in PostgreSQL) to guarantee that two people can never book the same seat at the exact same time.
- **Auto-Releasing Seat Holds**: Seats are held temporarily during checkout. A background CRON job automatically releases abandoned carts based on a configured Time-To-Live (TTL).
- **Automated Waitlists**: If a ticket category sells out, users can join a waitlist. If someone cancels their booking, the system automatically offers the seat to the next person in line.
- **Real-Time Seat Maps**: The visual seat map is synced instantly across all active users via **Socket.IO**. When someone selects a seat, it instantly shows as "Held" on everyone else's screen.
- **Digital Wallet Passes**: Confirmed bookings instantly generate a QR code ticket sent directly to the user's email (via Nodemailer) and available in their beautiful "Digital Wallet" dashboard.
- **Multi-Tenant Architecture**: 
  - **Customers** can browse events, book seats, and join waitlists.
  - **Organisers** can create events, set category pricing, and view revenue dashboards.
  - **Admins** can create venues and draw custom seat layouts.

## 🛠️ Tech Stack

**Frontend:**
- React 18 & Vite
- Tailwind CSS (Custom "NexusTix" Design System with glassmorphism)
- Socket.IO-client (Real-time sync)
- React Router (Navigation & Guarded Routes)

**Backend:**
- Node.js & Express
- PostgreSQL (Relational Database)
- Prisma ORM (Database migrations & typed client)
- Socket.IO (WebSocket server)
- Node-Cron (Background scheduling)
- JWT (Authentication) & bcrypt (Password Hashing)
- Nodemailer & Ethereal (Email delivery)
- QRCode (Data URI generation)

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v18+)
- PostgreSQL (Local or managed like Neon/Supabase)

### 1. Database Setup
1. Create a `.env` file in the `backend/` directory using `.env.example` as a template.
2. Update the `DATABASE_URL` with your PostgreSQL connection string.

### 2. Backend Initialization
```bash
cd backend
npm install
# Migrate the database schema
npx prisma migrate dev --name init
# Seed the database with demo users, a venue, and events
npm run db:seed
# Start the backend server (runs on port 5000)
npm run dev
```

### 3. Frontend Initialization
```bash
cd frontend
npm install
# Start the frontend development server
npm run dev
```

## 🔐 Demo Accounts
The `npm run db:seed` command automatically provisions the following test accounts:
- **Admin**: `admin@test.com` (Password: `password123`)
- **Organiser**: `organiser@test.com` (Password: `password123`)
- **Customer**: `customer@test.com` (Password: `password123`)

## 🏆 Hackathon Submission Notes
This project demonstrates advanced architectural patterns typically required in enterprise e-commerce systems, including distributed locks, state-machine waitlists, and real-time bidirectional syncing. For a deep dive into the technical architecture, please refer to the `SYSTEM_DESIGN.md` document.
