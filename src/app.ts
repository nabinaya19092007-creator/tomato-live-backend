
import express from "express";
import cors from "cors";
import { prisma } from "./db";
import { authenticate, authorize, AuthRequest } from "./auth";
import { addOrderJob } from "./queue";
import { emitOrderUpdate } from "./events";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "Tomato Live Backend API is running" });
});
app.get("/health", (_req, res) => {
  res.json({ status: "OK" });
});

// Create Order
app.post("/api/orders", authenticate, async (req: AuthRequest, res) => {
  try {
    const { total, deliveryLat, deliveryLng, restaurantId } = req.body;

    if (
      !Number.isFinite(Number(total)) ||
      Number(total) <= 0 ||
      !Number.isFinite(Number(deliveryLat)) ||
      !Number.isFinite(Number(deliveryLng))
    ) {
      return res.status(400).json({
        message: "Valid total and delivery location are required"
      });
    }

    if (req.userRole !== "CUSTOMER") {
      return res.status(403).json({ message: "Customer access required" });
    }

    const order = await prisma.order.create({
      data: {
        userId: req.userId!,
        total: Number(total),
        deliveryLat: Number(deliveryLat),
        deliveryLng: Number(deliveryLng),
        ...(restaurantId ? { restaurantId } : {})
      }
    });

    await addOrderJob(order.id);

    return res.status(201).json(order);
  } catch {
    return res.status(500).json({ message: "Could not create order" });
  }
});

// Get Order
app.get("/api/orders/:id", authenticate, async (req: AuthRequest, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        rider: true,
        restaurant: true,
        payment: true
      }
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (req.userRole !== "ADMIN" && order.userId !== req.userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.json(order);
  } catch {
    return res.status(500).json({ message: "Could not fetch order" });
  }
});

// Update Rider Location
app.post(
  "/api/riders/me/location",
  authenticate,
  authorize("RIDER"),
  async (req: AuthRequest, res) => {
    try {
      const { lat, lng } = req.body;

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 || lat > 90 ||
        lng < -180 || lng > 180
      ) {
        return res.status(400).json({ message: "Invalid coordinates" });
      }

      const rider = await prisma.rider.findFirst({
        where: { phone: req.body.phone }
      });

      if (!rider) {
        return res.status(404).json({ message: "Rider not found" });
      }

      const updated = await prisma.rider.update({
        where: { id: rider.id },
        data: { lat, lng }
      });

      await prisma.riderLocation.create({
        data: {
          riderId: rider.id,
          lat,
          lng
        }
      });

      return res.json(updated);
    } catch {
      return res.status(500).json({ message: "Location update failed" });
    }
  }
);

// Accept Dispatch Offer
app.post(
  "/api/riders/me/offers/:offerId/accept",
  authenticate,
  authorize("RIDER"),
  async (req: AuthRequest, res) => {
    try {
      const offer = await prisma.dispatchOffer.findUnique({
        where: { id: req.params.offerId },
        include: { rider: true }
      });

      if (!offer || offer.status !== "PENDING") {
        return res.status(404).json({ message: "Offer unavailable" });
      }

      if (offer.expiresAt <= new Date()) {
        return res.status(410).json({ message: "Offer expired" });
      }

      return await prisma.$transaction(async (tx) => {
        const accepted = await tx.dispatchOffer.updateMany({
          where: {
            id: offer.id,
            riderId: offer.riderId,
            status: "PENDING",
            expiresAt: { gt: new Date() }
          },
          data: { status: "ACCEPTED" }
        });

        if (accepted.count !== 1) {
          return res.status(409).json({ message: "Offer already processed" });
        }

        const assigned = await tx.order.updateMany({
          where: {
            id: offer.orderId,
            status: "PENDING",
            riderId: null
          },
          data: {
            riderId: offer.riderId,
            status: "ACCEPTED"
          }
        });

        if (assigned.count !== 1) {
          throw new Error("Order already assigned");
        }

        await tx.dispatchOffer.updateMany({
          where: {
            orderId: offer.orderId,
            id: { not: offer.id },
            status: "PENDING"
          },
          data: { status: "EXPIRED" }
        });

        const order = await tx.order.findUnique({
          where: { id: offer.orderId }
        });

        if (order) {
          emitOrderUpdate(order.id, order.status);
        }

        return res.json({ message: "Order accepted", order });
      });
    } catch {
      return res.status(500).json({ message: "Could not accept offer" });
    }
  }
);

// Live Tracking
app.get("/api/orders/:id/track", authenticate, async (req: AuthRequest, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { rider: true }
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (req.userRole !== "ADMIN" && order.userId !== req.userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.json({
      orderId: order.id,
      status: order.status,
      riderLocation: order.rider
        ? { lat: order.rider.lat, lng: order.rider.lng }
        : null
    });
  } catch {
    return res.status(500).json({ message: "Tracking unavailable" });
  }
});

export default app;
