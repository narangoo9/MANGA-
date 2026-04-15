import { NextRequest } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/response";
import {
  getSubscriptionWithUser,
  serializeSubscription,
} from "@/lib/billing";

// GET /api/subscription - Get current user's subscription
export async function GET(req: NextRequest) {
  try {
    const currentUser = requireAuth(req);

    const subscription = await getSubscriptionWithUser(currentUser.userId);
    if (!subscription) return errorResponse("Subscription not found", 404);

    return successResponse(serializeSubscription(subscription));
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}
