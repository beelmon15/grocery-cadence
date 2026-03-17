import { supabase } from "./supabase";

function getWeekStart(): string {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Calculate days between cadence intervals */
function cadenceToDays(cadence: string, customDays?: number | null): number {
  switch (cadence) {
    case "weekly":
      return 7;
    case "biweekly":
      return 14;
    case "monthly":
      return 30;
    case "custom":
      return customDays && customDays > 0 ? customDays : 7;
    default:
      return 7;
  }
}

/** Check if an item is due this week based on smart scheduling */
function isItemDue(
  cadence: string,
  customDays: number | null,
  lastAddedAt: string | null,
  nextPurchaseDate: string | null,
  weekStart: string
): boolean {
  const weekStartDate = new Date(weekStart + "T00:00:00");
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekEndDate.getDate() + 6);

  // If next_purchase_date is set, use it
  if (nextPurchaseDate) {
    const nextDate = new Date(nextPurchaseDate + "T00:00:00");
    return nextDate <= weekEndDate;
  }

  // Fallback: calculate from last_added_at
  if (!lastAddedAt) return true; // Never added → due now

  const lastDate = new Date(lastAddedAt);
  const intervalDays = cadenceToDays(cadence, customDays);
  const diffMs = weekStartDate.getTime() - lastDate.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  return diffDays >= intervalDays - 1; // 1-day buffer
}

/** Calculate the next purchase date from a given date */
function calculateNextPurchaseDate(
  fromDate: Date,
  cadence: string,
  customDays?: number | null
): string {
  const next = new Date(fromDate);
  next.setDate(next.getDate() + cadenceToDays(cadence, customDays));
  return toDateStr(next);
}

export async function syncCartNow(userId: string): Promise<string> {
  const weekStart = getWeekStart();
  const today = new Date();
  const todayStr = toDateStr(today);

  // 1. Fetch all grocery items for this user
  const { data: items, error: fetchError } = await supabase
    .from("grocery_items")
    .select("*")
    .eq("user_id", userId);

  if (fetchError) throw new Error(fetchError.message);

  // 2. Re-activate snoozed items that are now due
  const { data: snoozedItems } = await supabase
    .from("cart_items")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "snoozed")
    .lte("snoozed_until", todayStr);

  if (snoozedItems && snoozedItems.length > 0) {
    const snoozedIds = snoozedItems.map((i: any) => i.id);
    await supabase
      .from("cart_items")
      .update({ status: "pending", snoozed_until: null })
      .in("id", snoozedIds);
  }

  // 3. Calculate which items are due this week
  const toInsert: Array<{
    user_id: string;
    grocery_item_id: string;
    week_start: string;
    status: string;
  }> = [];

  const itemsToUpdateSchedule: Array<{
    id: string;
    next_purchase_date: string;
  }> = [];

  for (const item of items ?? []) {
    // Skip paused items — they should never appear in the weekly cart
    if (item.cadence === "paused") continue;

    if (
      isItemDue(
        item.cadence,
        item.custom_days,
        item.last_added_at,
        item.next_purchase_date,
        weekStart
      )
    ) {
      toInsert.push({
        user_id: item.user_id,
        grocery_item_id: item.id,
        week_start: weekStart,
        status: "pending",
      });

      // Pre-calculate the next purchase date
      itemsToUpdateSchedule.push({
        id: item.id,
        next_purchase_date: calculateNextPurchaseDate(
          today,
          item.cadence,
          item.custom_days
        ),
      });
    }
  }

  // 4. Upsert into cart_items (skip duplicates)
  if (toInsert.length > 0) {
    for (let i = 0; i < toInsert.length; i += 50) {
      const batch = toInsert.slice(i, i + 50);
      const { error: insertError } = await supabase
        .from("cart_items")
        .upsert(batch, {
          onConflict: "grocery_item_id,week_start",
          ignoreDuplicates: true,
        });

      if (insertError) throw new Error(insertError.message);
    }

    // 5. Batch update last_added_at and next_purchase_date for synced items
    const nowIso = new Date().toISOString();
    for (let i = 0; i < itemsToUpdateSchedule.length; i += 50) {
      const batch = itemsToUpdateSchedule.slice(i, i + 50);
      const updates = batch.map((update) => ({
        id: update.id,
        last_added_at: nowIso,
        next_purchase_date: update.next_purchase_date,
      }));
      await supabase
        .from("grocery_items")
        .upsert(updates, { onConflict: "id" });
    }
  }

  return `Added ${toInsert.length} items for week of ${weekStart}. Reactivated ${snoozedItems?.length ?? 0} snoozed items.`;
}

/** Mark an item as purchased and update scheduling */
export async function markItemPurchased(
  cartItemId: string,
  groceryItemId: string,
  cadence: string,
  customDays?: number | null
): Promise<void> {
  const now = new Date();

  // Update cart item
  await supabase
    .from("cart_items")
    .update({ purchased_at: now.toISOString(), status: "purchased" })
    .eq("id", cartItemId);

  // Update grocery item with last_purchased and recalculate next_purchase_date
  const nextDate = calculateNextPurchaseDate(now, cadence, customDays);
  await supabase
    .from("grocery_items")
    .update({
      last_purchased_at: now.toISOString(),
      next_purchase_date: nextDate,
    })
    .eq("id", groceryItemId);
}
