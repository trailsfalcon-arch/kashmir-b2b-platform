# Kashmir B2B Hotel Inventory Platform

B2B hotel inventory and booking exchange platform for Kashmir tourism.

## Tech Stack
- **Backend:** NestJS + TypeORM + PostgreSQL
- **Frontend:** Next.js + Tailwind CSS
- **Auth:** JWT-based with role guards

## Quick Start

```bash
# 1. Setup database
psql -U postgres -c "CREATE DATABASE kashmir_b2b;"

# 2. Install backend
cd backend && npm install

# 3. Copy environment file
cp ../.env.example .env
# Edit .env with your database password

# 4. Start backend
npm run start:dev
```

## User Roles
- **Agent** — Search hotels, book rooms, manage bookings
- **Hotel** — Manage rooms, inventory, pricing, confirm bookings
- **Admin** — Approve users, manage disputes, view analytics
