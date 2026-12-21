Import express from "express";
import cors from "cors";
import { prisma } from "./db";
import { authenticate } from "./auth";
import { addOrderJob } from "./queue";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "Tomato Backend API is running" });
});

app.post("/orders", authenticate, async (req, res) => {
  try {
    const { total } = req.body;
    const userId = (req as any).userId;

    const order = await prisma.order.create({
      data: {
        userId,
        total: Number(total)
      }
    });

    await addOrderJob(order.id);

    res.status(201).json(order);
  } catch {
    res.status(500).json({ message: "Could not create order" });
  }
});

app.get("/orders/:id", authenticate, async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id }
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch {
    res.status(500).json({ message: "Could not fetch order" });
  }
});

export default app;
