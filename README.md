
# Tomato Live Backend

A food delivery backend with order creation, automatic dispatch,
and real-time order tracking.

## Features

- User authentication
- Password hashing
- JWT authentication
- Order creation
- Automatic order dispatch
- Redis queue using BullMQ
- Real-time updates using Socket.IO
- PostgreSQL database
- Prisma ORM

## Technologies

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Prisma
- Redis
- Socket.IO

## Installation

Install dependencies:

npm install

Generate Prisma client:

npm run db:generate

Run database migration:

npm run db:migrate

Start development server:

npm run dev

Start worker in another terminal:

npm run worker

## Environment Variables

Create a `.env` file using `.env.example`.

Configure:

PORT=3000
DATABASE_URL=your_database_url
REDIS_URL=your_redis_url
JWT_SECRET=your_secret

## API

GET /

POST /orders

GET /orders/:id

## License

MIT
