// Supabase Edge Function — runs nightly via pg_cron or on-demand via Sync Now
// Calculates which grocery items are due this week and inserts them into cart_items
// V2: supports status-based cart items and snoozed item re-addition

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req) => {
  // Allow invocations with service role key, cron header, or user JWT
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Get the Monday of the current week
  const now = new Date();
  const dayOfWeek = now.getUTCDay();
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - ((dayOfWeek + 6) % 7));
  const weekStart = monday.toISOString().split("T")[0];
  const today = now.toISOString().split("T")[0];

  // Fetch all grocery items
  const { data: items, error: fetchError } = await supabase
    .from("grocery_items")
    .select("*");

  if (fetchError) {
    return new Response(JSON.stringify({ error: fetchError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Also check for snoozed items that are now due
  const { data: snoozedItems } = await supabase
    .from("cart_items")
    .select("*")
    .eq("status", "snoozed")
    .lte("snoozed_until", today);

  // Re-activate snoozed items
  if (snoozedItems && snoozedItems.length > 0) {
    const snoozedIds = snoozedItems.map((i) => i.id);
    await supabase
      .from("cart_items")
      .update({ status: "pending", snoozed_until: null })
      .in("id", snoozedIds);
  }

  const toInsert: Array<{
    user_id: string;
    grocery_item_id: string;
    week_start: string;
    status: string;
  }> = [];

  for (const item of items ?? []) {
    const isDue = isItemDue(item.cadence, item.last_added_at, weekStart);
    if (isDue) {
      toInsert.push({
        user_id: item.user_id,
        grocery_item_id: item.id,
        week_start: weekStart,
        status: "pending",
      });
    }
  }

  if (toInsert.length > 0) {
    // upsert to avoid duplicates (unique constraint on grocery_item_id + week_start)
    // ignoreDuplicates so we don't overwrite items already purchased/skipped
    const { error: insertError } = await supabase
      .from("cart_items")
      .upsert(toInsert, {
        onConflict: "grocery_item_id,week_start",
        ignoreDuplicates: true,
      });

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Update last_added_at for inserted items
    const itemIds = toInsert.map((i) => i.grocery_item_id);
    await supabase
      .from("grocery_items")
      .update({ last_added_at: new Date().toISOString() })
      .in("id", itemIds);
  }

  return new Response(
    JSON.stringify({
      message: `Processed ${items?.length ?? 0} items, added ${toInsert.length} to cart for week ${weekStart}. Reactivated ${snoozedItems?.length ?? 0} snoozed items.`,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
});

function isItemDue(
  cadence: string,
  lastAddedAt: string | null,
  weekStart: string
): boolean {
  if (!lastAddedAt) return true;

  const lastDate = new Date(lastAddedAt);
  const currentWeek = new Date(weekStart);
  const diffMs = currentWeek.getTime() - lastDate.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  switch (cadence) {
    case "weekly":
      return diffDays >= 6;
    case "biweekly":
      return diffDays >= 13;
    case "monthly":
      return diffDays >= 27;
    default:
      return false;
  }
}
