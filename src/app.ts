import express from "express";
import cors from "cors";
import { prisma } from "./db";
import {
  authenticate,
  authorize,
  AuthRequest,
  generateToken,
  hashPassword,
  comparePassword
} from "./auth";
import { addOrderJob } from "./queue";
import { emitOrderUpdate } from "./events";

const app = express();

app.use(cors());
app.use(express.json());

// Home
app.get("/", (_req, res) => {
  res.json({
    message: "Tomato Live Backend API is running"
  });
});

// Health Check
app.get("/health", (_req, res) => {
  res.json({
    status: "OK",
    message: "Backend is healthy"
  });
});

// Signup
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const allowedRoles = ["CUSTOMER", "RESTAURANT", "RIDER"];
    const userRole = allowedRoles.includes(role) ? role : "CUSTOMER";

    const existing = await prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashed = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role: userRole
      }
    });

    const token = generateToken(user.id, user.role);

    return res.status(201).json({
      message: "Signup successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({
      message: "Could not signup"
    });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const ok = await comparePassword(password, user.password);

    if (!ok) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = generateToken(user.id, user.role);

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      message: "Could not login"
    });
  }
});

// My Profile
app.get("/api/auth/me", authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.json(user);
  } catch (error) {
    console.error("Profile error:", error);
    return res.status(500).json({
      message: "Could not fetch profile"
    });
  }
});

// Browse Restaurants
app.get("/api/restaurants", async (_req, res) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      orderBy: { name: "asc" }
    });

    return res.json(restaurants);
  } catch (error) {
    console.error("Restaurants error:", error);
    return res.status(500).json({
      message: "Could not fetch restaurants"
    });
  }
});

// Get One Restaurant
app.get("/api/restaurants/:id", async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id }
    });

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found"
      });
    }

    return res.json(restaurant);
  } catch (error) {
    console.error("Restaurant error:", error);
    return res.status(500).json({
      message: "Could not fetch restaurant"
    });
  }
});

// Create Restaurant
app.post(
  "/api/restaurants",
  authenticate,
  authorize("RESTAURANT", "ADMIN"),
  async (req: AuthRequest, res) => {
    try {
      const { name, address, lat, lng } = req.body;

      if (!name || !address) {
        return res.status(400).json({
          message: "Name and address are required"
        });
      }

      const existing = await prisma.restaurant.findUnique({
        where: { userId: req.userId! }
      });

      if (existing) {
        return res.status(409).json({
          message: "Restaurant already exists for this user"
        });
      }

      const restaurant = await prisma.restaurant.create({
        data: {
          userId: req.userId!,
          name,
          address,
          lat: Number(lat) || 0,
          lng: Number(lng) || 0
        }
      });

      return res.status(201).json(restaurant);
    } catch (error) {
      console.error("Create restaurant error:", error);
      return res.status(500).json({
        message: "Could not create restaurant"
      });
    }
  }
);

// Create Order
app.post(
  "/api/orders",
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const {
        total,
        deliveryLat,
        deliveryLng,
        restaurantId
      } = req.body;

      if (req.userRole !== "CUSTOMER") {
        return res.status(403).json({
          message: "Customer access required"
        });
      }

      if (
        !Number.isFinite(Number(total)) ||
        Number(total) <= 0 ||
        !Number.isFinite(Number(deliveryLat)) ||
        !Number.isFinite(Number(deliveryLng)) ||
        Number(deliveryLat) < -90 ||
        Number(deliveryLat) > 90 ||
        Number(deliveryLng) < -180 ||
        Number(deliveryLng) > 180
      ) {
        return res.status(400).json({
          message: "Valid order details are required"
        });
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

    } catch (error) {
      console.error("Create order error:", error);

      return res.status(500).json({
        message: "Could not create order"
      });
    }
  }
);

// Get Order
app.get(
  "/api/orders/:id",
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const order = await prisma.order.findUnique({
        where: {
          id: req.params.id
        },
        include: {
          rider: true,
          restaurant: true,
          payment: true
        }
      });

      if (!order) {
        return res.status(404).json({
          message: "Order not found"
        });
      }

      if (
        req.userRole !== "ADMIN" &&
        order.userId !== req.userId
      ) {
        return res.status(403).json({
          message: "Access denied"
        });
      }

      return res.json(order);

    } catch (error) {
      console.error("Get order error:", error);

      return res.status(500).json({
        message: "Could not fetch order"
      });
    }
  }
);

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
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return res.status(400).json({
          message: "Invalid coordinates"
        });
      }

      const rider = await prisma.rider.findUnique({
        where: {
          userId: req.userId!
        }
      });

      if (!rider) {
        return res.status(404).json({
          message: "Rider account not found"
        });
      }

      const updated = await prisma.rider.update({
        where: {
          id: rider.id
        },
        data: {
          lat,
          lng
        }
      });

      await prisma.riderLocation.create({
        data: {
          riderId: rider.id,
          lat,
          lng
        }
      });

      return res.json({
        message: "Rider location updated",
        rider: updated
      });

    } catch (error) {
      console.error("Location update error:", error);

      return res.status(500).json({
        message: "Location update failed"
      });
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
      const rider = await prisma.rider.findUnique({
        where: {
          userId: req.userId!
        }
      });

      if (!rider) {
        return res.status(404).json({
          message: "Rider account not found"
        });
      }

      const offer = await prisma.dispatchOffer.findUnique({
        where: {
          id: req.params.offerId
        }
      });

      if (!offer || offer.riderId !== rider.id) {
        return res.status(404).json({
          message: "Offer unavailable"
        });
      }

      if (offer.status !== "PENDING") {
        return res.status(409).json({
          message: "Offer already processed"
        });
      }

      if (offer.expiresAt <= new Date()) {
        return res.status(410).json({
          message: "Offer expired"
        });
      }

      const order = await prisma.$transaction(async (tx) => {
        const accepted = await tx.dispatchOffer.updateMany({
          where: {
            id: offer.id,
            riderId: rider.id,
            status: "PENDING",
            expiresAt: {
              gt: new Date()
            }
          },
          data: {
            status: "ACCEPTED"
          }
        });

        if (accepted.count !== 1) {
          throw new Error("Offer already processed");
        }

        const assigned = await tx.order.updateMany({
          where: {
            id: offer.orderId,
            status: "PENDING",
            riderId: null
          },
          data: {
            riderId: rider.id,
            status: "ACCEPTED"
          }
        });

        if (assigned.count !== 1) {
          throw new Error("Order already assigned");
        }

        await tx.dispatchOffer.updateMany({
          where: {
            orderId: offer.orderId,
            id: {
              not: offer.id
            },
            status: "PENDING"
          },
          data: {
            status: "EXPIRED"
          }
        });

        return tx.order.findUnique({
          where: {
            id: offer.orderId
          }
        });
      });

      if (order) {
        emitOrderUpdate(order.id, order.status);
      }

      return res.json({
        message: "Order accepted",
        order
      });

    } catch (error) {
      console.error("Accept offer error:", error);

      return res.status(409).json({
        message: "Could not accept offer"
      });
    }
  }
);

// Live Tracking
app.get(
  "/api/orders/:id/track",
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const order = await prisma.order.findUnique({
        where: {
          id: req.params.id
        },
        include: {
          rider: true
        }
      });

      if (!order) {
        return res.status(404).json({
          message: "Order not found"
        });
      }

      if (
        req.userRole !== "ADMIN" &&
        order.userId !== req.userId
      ) {
        return res.status(403).json({
          message: "Access denied"
        });
      }

      return res.json({
        orderId: order.id,
        status: order.status,
        riderLocation: order.rider
          ? {
              lat: order.rider.lat,
              lng: order.rider.lng
            }
          : null
      });

    } catch (error) {
      console.error("Tracking error:", error);

      return res.status(500).json({
        message: "Tracking unavailable"
      });
    }
  }
);

export default app;
