Import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "./config";

export const connection = new IORedis(config.redisUrl, {
  maxRetriesPerRequest: null
});

export const orderQueue = new Queue("order-dispatch", {
  connection
});

export async function addOrderJob(orderId: string) {
  await orderQueue.add(
    "dispatch-order",
    { orderId },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000
      },
      removeOnComplete: true
    }
  );
}
