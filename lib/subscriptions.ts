import Stripe from "stripe";

export const PLAN_LIMITS = {
  FREE: { dailyMessages: 20, premiumModels: false, analytics: false, teamWorkspace: false },
  PRO: { dailyMessages: Number.POSITIVE_INFINITY, premiumModels: true, analytics: false, teamWorkspace: false },
  BUSINESS: { dailyMessages: Number.POSITIVE_INFINITY, premiumModels: true, analytics: true, teamWorkspace: true },
} as const;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe is not configured.");
  return new Stripe(key);
}
