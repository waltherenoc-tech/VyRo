import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/supabase/admin.server";
import { getUserIdFromRequest } from "@/lib/supabase/auth.server";
import { isOwner, isStripeConfigured, membersOnly } from "@/lib/billing/stripe.server";

/** GET: the signed-in user's Premium status. */
export async function GET(req: Request) {
  const admin = getAdmin();
  const enabled = Boolean(admin && isStripeConfigured());
  const userId = await getUserIdFromRequest(req);
  if (!admin || !userId) return NextResponse.json({ enabled, membersOnly: membersOnly(), member: !membersOnly(), premium: false, status: "none" });
  const [{ data: premium }, { data: row }, owner] = await Promise.all([
    admin.rpc("is_premium", { p_user: userId }),
    admin.from("premium_subscriptions").select("status, plan, current_period_end, cancel_at_period_end, stripe_customer_id").eq("user_id", userId).maybeSingle(),
    isOwner(admin, userId),
  ]);
  return NextResponse.json({
    enabled,
    premium: premium === true,
    membersOnly: membersOnly(),
    member: !membersOnly() || premium === true || owner,
    status: row?.status ?? "none",
    plan: row?.plan ?? null,
    renewsAt: row?.current_period_end ?? null,
    cancelAtPeriodEnd: row?.cancel_at_period_end ?? false,
    hasCustomer: Boolean(row?.stripe_customer_id),
  }, { headers: { "Cache-Control": "no-store" } });
}
