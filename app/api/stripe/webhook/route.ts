import { NextRequest, NextResponse } from "next/server";
import {
  fetchStripeSubscription,
  isStripeWebhookConfigured,
  syncLocalSubscriptionFromStripe,
  verifyStripeWebhookSignature,
  type StripeCheckoutSession,
  type StripeSubscription,
  type StripeWebhookEvent,
} from "@/lib/billing";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isStripeWebhookConfigured()) {
    return NextResponse.json(
      { success: false, message: "Stripe webhook is not configured" },
      { status: 503 }
    );
  }

  const payload = await req.text();
  const signature = req.headers.get("stripe-signature");
  const isValid = await verifyStripeWebhookSignature(payload, signature);

  if (!isValid) {
    return NextResponse.json(
      { success: false, message: "Invalid Stripe signature" },
      { status: 400 }
    );
  }

  const event = JSON.parse(payload) as StripeWebhookEvent;

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as unknown as StripeCheckoutSession;
        const sessionUserId =
          session.client_reference_id || session.metadata?.userId || undefined;

        if (session.subscription) {
          const stripeSubscription =
            typeof session.subscription === "string"
              ? await fetchStripeSubscription(session.subscription)
              : (session.subscription as StripeSubscription);

          await syncLocalSubscriptionFromStripe(
            stripeSubscription,
            sessionUserId
          );
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const stripeSubscription = event.data.object as unknown as StripeSubscription;
        await syncLocalSubscriptionFromStripe(stripeSubscription);
        break;
      }
      default:
        break;
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to process webhook",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}
