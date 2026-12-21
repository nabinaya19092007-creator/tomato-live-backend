Import { prisma } from "./db";
import { emitOrderUpdate } from "./events";

export async function dispatchOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId }
  });

  if (!order) {
    throw new Error("Order not found");
  }

  if (order.status !== "PENDING") {
    return order;
  }

  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: "ACCEPTED"
    }
  });

  emitOrderUpdate(orderId, updatedOrder.status);

  return updatedOrder;
}
