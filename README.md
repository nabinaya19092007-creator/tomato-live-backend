# Tomato Live: Order Dispatch and Live Tracking Backend

## 1. Project Overview

Tomato Live is a backend application designed to manage food orders, automatically assign nearby available delivery riders, and provide real-time order tracking.

## 2. Technology Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Prisma ORM
- Redis
- Docker
- WebSocket / Server-Sent Events (SSE)

## 3. Project Setup

### Prerequisites
- Node.js
- npm
- PostgreSQL
- Redis
- Docker

### Installation

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd tomato-live-backend
npm install
```

### Environment Setup

```bash
cp .env.example .env
```

Configure the required database and Redis environment variables.

### Run the Project

```bash
npm run dev
```

Use the actual scripts defined in package.json.

## 4. API Endpoints

| Method | Endpoint |
|---|---|
| POST | /api/orders |
| POST | /api/orders/:id/status |
| POST | /api/riders/:id/location |
| GET | /api/riders/:id/offers |
| POST | /api/riders/:id/offers/:offerId/accept |
| GET | /api/orders/:id |
| GET | /api/orders/:id/track |
| POST | /api/payments/webhook |
| POST | /api/support/ask |

## 5. Test Login Credentials

Add verified test accounts for:
- Customer
- Restaurant
- Rider
- Admin

Do not publish real passwords.

## 6. Feature Status

Update each feature after testing:

- Authentication and Roles: Pending verification
- Order Management: Pending verification
- Rider Location Tracking: Pending verification
- Automatic Order Dispatch: Pending verification
- Real-Time Tracking: Pending verification
- Payment Webhook: Pending verification
- AI Support: Pending verification

## 7. AI Usage Log

Document:
- AI tools used during development.
- Features where AI was integrated.
- How AI support answers customer order queries using actual order data.

## 8. Documentation

- API documentation: /docs
- Architecture: ARCHITECTURE.md

## 9. Expected Outcome

A reliable backend system for order management, rider dispatch, payment verification, and real-time delivery tracking.
## 10. Future Improvements

- Online payment integration
- Push notifications for order updates
- Customer rating and review system
- ## 11. How to Run the Project

1. Clone the repository
2. Install dependencies using npm install
3. Start the server using npm start
4. ## 12. Project Structure

- frontend - Customer and admin interface
- backend - Server and database
- delivery - Delivery partner module
- ## 13. Conclusion

Tomato Live makes food ordering fast, simple, and convenient for everyone.
Tomato Plant Disease Detection Project
This project helps to find disease in tomato leaves.
