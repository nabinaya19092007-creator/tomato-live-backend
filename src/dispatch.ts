
import { prisma } from "./db";
import { emitOrderUpdate } from "./events";

function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;

  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;

  return R * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

export async function dispatchOrder(orderId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { offers: true }
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.status !== "PENDING") {
      return { order, offer: null };
    }

    if (
      order.deliveryLat == null ||
      order.deliveryLng == null
    ) {
      throw new Error("Delivery location missing");
    }

    const existingOffer = order.offers.find(
      offer =>
        offer.status === "PENDING" &&
        offer.expiresAt > new Date()
    );

    if (existingOffer) {
      return { order, offer: existingOffer };
    }

    const riders = await tx.rider.findMany({
      where: {
        status: "AVAILABLE",
        lat: { not: null },
        lng: { not: null }
      },
      include: {
        orders: {
          where: {
            status: {
              in: ["ACCEPTED", "PREPARING", "READY", "PICKED_UP"]
            }
          }
        }
      }
    });

    const availableRiders = riders
      .filter(rider => rider.orders.length < rider.capacity)
      .sort((a, b) => {
        const distanceA = calculateDistance(
          order.deliveryLat!,
          order.deliveryLng!,
          a.lat!,
          a.lng!
        );

        const distanceB = calculateDistance(
          order.deliveryLat!,
          order.deliveryLng!,
          b.lat!,
          b.lng!
        );

        return distanceA - distanceB;
      });

    const selectedRider = availableRiders[0];

    if (!selectedRider) {
      throw new Error("No available rider found");
    }

    const offer = await tx.dispatchOffer.create({
      data: {
        orderId,
        riderId: selectedRider.id,
        expiresAt: new Date(Date.now() + 30000)
      }
    });

    return { order, offer };
  });

  if (result.offer) {
    emitOrderUpdate(orderId, "DISPATCH_OFFER_CREATED");
  }

  return result;
}
