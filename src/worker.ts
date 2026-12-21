Import { Worker } from "bullmq";
import { connection } from "./queue";
import { dispatchOrder } from "./dispatch";

const worker = new Worker(
  "order-dispatch",
  async (job) => {
    if (job.name === "dispatch-order") {
      const { orderId } = job.data;
      console.log("Processing order:", orderId);

      await dispatchOrder(orderId);
    }
  },
  {
    connection
  }
);

worker.on("completed", (job) => {
  console.log("Order job completed:", job.id);
});

worker.on("failed", (job, error) => {
  console.error("Order job failed:", job?.id, error);
});

console.log("Tomato order worker started");
