
import { Queue } from "bullmq";
import IORedis from "ioredis";

export const connection = new IORedis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  {
    maxRetriesPerRequest: null
  }
);

export const orderQueue = new Queue("order-dispatch", {
  connection
});

export async function addOrderJob(orderId: string) {
  return orderQueue.add(
    "dispatch-order",
    { orderId },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000
      },
      removeOnComplete: 100,
      removeOnFail: 500
    }
  );
}
