import Stripe from "stripe";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;

  if (!secret || !key) {
    return Response.json({ error: "Stripe is not configured" }, { status: 501 });
  }

  const stripe = new Stripe(key);
  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  if (!signature) return Response.json({ error: "Missing signature" }, { status: 400 });

  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.created") {
    const subscription = event.data.object as Stripe.Subscription;
    await prisma.subscription.updateMany({
      where: { stripeSubscriptionId: subscription.id },
      data: {
        status: subscription.status.toUpperCase() as "ACTIVE",
        currentPeriodEnd: new Date(subscription.items.data[0].current_period_end * 1000),
      },
    });
  }

  return Response.json({ received: true });
}
