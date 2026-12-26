# Tomato Live – Order Dispatch and Live Tracking Backend

## Project Overview
Tomato Live is a backend system designed to manage food orders, assign nearby delivery riders, and track deliveries in real time.

The system uses asynchronous order dispatch, rider location tracking, and REST APIs to manage delivery operations efficiently.

## Key Features
- User Authentication using JWT
- Role-based Authorization
- Order Management
- Rider Location Tracking
- Nearest Rider Assignment
- Asynchronous Order Dispatch using BullMQ
- Redis Queue Management
- Real-time Order Tracking
- Payment Webhook Integration
- API Error Handling

## Technology Stack
- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Prisma ORM
- Redis
- BullMQ
- Socket.IO
- JWT Authentication

## Architecture
1. Customer creates an order.
2. Order API processes the request.
3. BullMQ sends the dispatch job to the worker.
4. Worker finds an available nearby rider.
5. Rider receives an offer.
6. Customer can track the order.

## Deployment

**Backend Live URL:**

https://tomato-live-backend-4fav.onrender.com

## API Documentation

API documentation endpoint:

`/docs`

## Installation

```bash
git clone https://github.com/nabinaya19092007-creator/tomato-live-backend.git

cd tomato-live-backend

npm install
```

Configure the required environment variables in a `.env` file.

Run the development server:

```bash
npm run dev
```

## Project Goal
To build a scalable and reliable backend system for food delivery, supporting efficient rider dispatch and real-time order tracking.

## Author
Abinaya
