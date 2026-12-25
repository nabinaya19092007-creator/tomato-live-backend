# Tomato Live – System Architecture

## 1. Architecture Overview

Tomato Live follows a modular backend architecture using Node.js, TypeScript and Express.js.

The system manages food orders, rider assignments, delivery locations and real-time tracking.

## 2. Architecture Diagram

```text
          Customer / Restaurant / Rider
                     |
                     v
                Express API
                     |
          Authentication (JWT)
                     |
          ---------------------
          |        |          |
       Orders   Dispatch   Location
          |        |          |
          v        v          v
       Database   Queue    Redis GEO
          |        |
          |        v
          |    Dispatch Worker
          |        |
          v        v
       PostgreSQL
          |
          v
     Realtime Gateway
       (SSE / WebSocket)
          |
          v
       Customer
```

## 3. Main Modules

### Authentication
Manages customer, restaurant, rider and admin roles using JWT authentication.

### Order Management
Creates orders and manages order status transitions.

### Dispatch Management
Finds the nearest available rider and manages order offers.

### Rider Location
Stores rider location updates and identifies offline riders.

### Real-Time Tracking
Provides live rider location and order status updates.

### Payment Management
Verifies payment webhook signatures and prevents duplicate processing.

### AI Support
Provides order-related support using actual order information.

## 4. Database Model

Main entities:

- User
- Restaurant
- Rider
- Order
- OrderItem
- RiderLocation
- DispatchOffer
- Payment

Relationships:

- A customer can create multiple orders.
- A restaurant can receive multiple orders.
- An order can contain multiple order items.
- A rider can receive multiple dispatch offers.
- An order has payment information.

## 5. Design Trade-offs

### PostgreSQL
Used for reliable relational data storage and transactions.

### Redis
Used for efficient rider location storage and queue management.

### Queue-based Dispatch
Separates order creation from rider assignment to avoid delaying HTTP requests.

### SSE / WebSocket
Supports real-time order tracking updates.

### Modular Architecture
Keeps authentication, orders, dispatch and tracking modules separate for easier maintenance.

## 6. Reliability and Scalability

- Prevent duplicate order assignments.
- Enforce rider capacity limits.
- Handle concurrent dispatch requests safely.
- Detect riders who stop sending location updates.
- Process payment webhooks idempotently.
- ## API Flow

1. User registers and logs in.
2. User selects a restaurant and menu items.
3. User places an order.
4. Restaurant accepts the order.
5. Rider is assigned for delivery.
6. Payment is completed.
7. Order status is updated to delivered.

## Error Handling

- Invalid input returns 400 error.
- Unauthorized user returns 401 error.
- Data not found returns 404 error.
- Server problem returns 500 error.

## 7. Conclusion

Tomato Live provides a modular and scalable backend architecture for food order dispatch, rider management and real-time delivery tracking.
