import { NextRequest } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { billingConfirmSchema } from "@/lib/validation";
import { errorResponse, successResponse } from "@/lib/response";
import {
  fetchCheckoutSession,
  fetchStripeSubscription,
  getSubscriptionWithUser,
  isStripeCheckoutConfigured,
  serializeSubscription,
  syncLocalSubscriptionFromStripe,
  type StripeSubscription,
} from "@/lib/billing";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const currentUser = requireAuth(req);

    if (!isStripeCheckoutConfigured()) {
      return errorResponse("Stripe checkout is not configured.", 503);
    }

    const body = await req.json();
    const parsed = billingConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const session = await fetchCheckoutSession(parsed.data.sessionId);
    const sessionUserId =
      session.client_reference_id || session.metadata?.userId || null;

    if (sessionUserId !== currentUser.userId) {
      return errorResponse("This checkout session does not belong to the current user.", 403);
    }

    if (session.status !== "complete" || !session.subscription) {
      return errorResponse("Checkout has not completed yet.", 409);
    }

    const stripeSubscription =
      typeof session.subscription === "string"
        ? await fetchStripeSubscription(session.subscription)
        : (session.subscription as StripeSubscription);

    await syncLocalSubscriptionFromStripe(
      stripeSubscription,
      currentUser.userId
    );

    const updatedSubscription = await getSubscriptionWithUser(currentUser.userId);
    if (!updatedSubscription) {
      return errorResponse("Subscription not found", 404);
    }

    return successResponse(
      serializeSubscription(updatedSubscription),
      "Subscription synchronized"
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }

    return errorResponse(
      error instanceof Error ? error.message : "Failed to confirm checkout",
      500
    );
  }
}
