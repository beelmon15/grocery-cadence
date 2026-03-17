/**
 * Background service worker
 *
 * Owns the Supabase client, handles auth, and processes imports.
 */

import { supabase } from "../shared/supabase";
import {
  MessageType,
  ScrapedOrder,
  ImportResult,
  ImportStatusResponse,
} from "../shared/types";
import { inferCategory, cleanItemName, CATEGORY_ICONS } from "../shared/categories";

// ── Import state ──
let isImporting = false;
let importProgress = { current: 0, total: 0, phase: "" };
let lastImportResult: ImportResult | null = null;

// ── Message handler ──
chrome.runtime.onMessage.addListener(
  (message: MessageType, _sender, sendResponse) => {
    handleMessage(message).then(sendResponse);
    return true; // Keep the message channel open for async response
  }
);

async function handleMessage(message: MessageType): Promise<any> {
  switch (message.type) {
    case "AUTH_LOGIN":
      return handleLogin(message.email, message.password);

    case "AUTH_LOGOUT":
      await supabase.auth.signOut();
      return { success: true };

    case "AUTH_STATUS":
      return handleAuthStatus();

    case "ORDERS_SCRAPED":
      return handleImport(message.orders);

    case "IMPORT_STATUS":
      return getImportStatus();

    default:
      return { error: "Unknown message type" };
  }
}

// ── Auth handlers ──
async function handleLogin(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return { success: false, error: error.message };
  return { success: true };
}

async function handleAuthStatus() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return {
    isLoggedIn: !!user,
    email: user?.email,
    userId: user?.id,
  };
}

// ── Import processing ──
function getImportStatus(): ImportStatusResponse {
  return {
    isImporting,
    progress: isImporting ? importProgress : undefined,
    lastResult: lastImportResult || undefined,
  };
}

async function handleImport(
  orders: ScrapedOrder[]
): Promise<{ success: boolean; result?: ImportResult; error?: string }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not signed in. Open the extension popup to sign in." };
  }

  if (isImporting) {
    return { success: false, error: "Import already in progress" };
  }

  try {
    isImporting = true;
    const result = await processImport(user.id, orders);
    lastImportResult = result;
    isImporting = false;
    return { success: true, result };
  } catch (e: any) {
    isImporting = false;
    return { success: false, error: e.message || "Import failed" };
  }
}

async function processImport(
  userId: string,
  orders: ScrapedOrder[]
): Promise<ImportResult> {
  const result: ImportResult = {
    total: 0,
    imported: 0,
    merged: 0,
    skipped: 0,
    errors: [],
  };

  // Flatten all items with their order dates
  const allItems: Array<{
    name: string;
    cleanName: string;
    quantity: number;
    price: number | null;
    productUrl: string | null;
    purchaseDate: string;
    orderId: string;
  }> = [];

  for (const order of orders) {
    for (const item of order.items) {
      allItems.push({
        name: item.name,
        cleanName: cleanItemName(item.name),
        quantity: item.quantity,
        price: item.price,
        productUrl: item.productUrl,
        purchaseDate: order.orderDate,
        orderId: order.orderId,
      });
    }
  }

  result.total = allItems.length;
  importProgress = { current: 0, total: allItems.length, phase: "Checking for duplicates..." };

  // Step 1: Insert into import_history (dedup by unique constraint)
  importProgress.phase = "Recording import history...";
  for (let i = 0; i < allItems.length; i += 50) {
    const batch = allItems.slice(i, i + 50);
    const rows = batch.map((item) => ({
      user_id: userId,
      source: "walmart",
      source_order_id: item.orderId,
      item_name: item.name,
      item_price: item.price,
      item_quantity: item.quantity,
      purchase_date: item.purchaseDate,
      product_url: item.productUrl,
      status: "pending",
    }));

    const { error } = await supabase
      .from("import_history")
      .upsert(rows, {
        onConflict: "user_id,source,source_order_id,item_name",
        ignoreDuplicates: true,
      });

    if (error) {
      console.error("[Stockd] import_history upsert error:", error);
      // Continue — this might fail if the table doesn't exist yet
    }
  }

  // Step 2: Fetch existing grocery items for matching
  importProgress.phase = "Matching existing items...";
  const { data: existingItems } = await supabase
    .from("grocery_items")
    .select("id, name, last_purchased_at")
    .eq("user_id", userId);

  const existingMap = new Map<string, { id: string; lastPurchased: string | null }>();
  for (const item of existingItems || []) {
    existingMap.set(item.name.toLowerCase().trim(), {
      id: item.id,
      lastPurchased: item.last_purchased_at,
    });
  }

  // Step 3: Group scraped items by cleaned name to find purchase frequency
  const itemGroups = new Map<
    string,
    {
      cleanName: string;
      dates: string[];
      quantity: number;
      price: number | null;
      productUrl: string | null;
    }
  >();

  for (const item of allItems) {
    const key = item.cleanName.toLowerCase();
    const existing = itemGroups.get(key);
    if (existing) {
      if (!existing.dates.includes(item.purchaseDate)) {
        existing.dates.push(item.purchaseDate);
      }
      existing.quantity = Math.max(existing.quantity, item.quantity);
      if (!existing.productUrl && item.productUrl) {
        existing.productUrl = item.productUrl;
      }
    } else {
      itemGroups.set(key, {
        cleanName: item.cleanName,
        dates: [item.purchaseDate],
        quantity: item.quantity,
        price: item.price,
        productUrl: item.productUrl,
      });
    }
  }

  // Step 4: Process each unique item
  importProgress.phase = "Importing items...";
  let processed = 0;

  for (const [key, group] of itemGroups) {
    processed++;
    importProgress.current = processed;

    const existing = existingMap.get(key) || existingMap.get(group.cleanName.toLowerCase());

    // Sort dates chronologically
    group.dates.sort();
    const latestDate = group.dates[group.dates.length - 1];

    // Calculate cadence from purchase frequency
    const cadence = calculateCadenceFromDates(group.dates);

    if (existing) {
      // Item already exists — update last_purchased if our data is newer
      const shouldUpdate =
        !existing.lastPurchased || latestDate > existing.lastPurchased;

      if (shouldUpdate) {
        const nextDate = calculateNextDate(latestDate, cadence.cadence, cadence.customDays);

        const { error } = await supabase
          .from("grocery_items")
          .update({
            last_purchased_at: latestDate,
            cadence: cadence.cadence,
            custom_days: cadence.customDays,
            next_purchase_date: nextDate,
            product_url: group.productUrl || undefined,
          })
          .eq("id", existing.id);

        if (error) {
          result.errors.push(`Failed to update "${group.cleanName}": ${error.message}`);
        } else {
          result.merged++;
        }
      } else {
        result.skipped++;
      }
    } else {
      // New item — insert
      const category = inferCategory(group.cleanName);
      const icon = CATEGORY_ICONS[category] || "ellipsis-horizontal";
      const nextDate = calculateNextDate(latestDate, cadence.cadence, cadence.customDays);

      const { error } = await supabase.from("grocery_items").insert({
        user_id: userId,
        name: group.cleanName,
        category,
        icon,
        preferred_store: "Walmart",
        cadence: cadence.cadence,
        custom_days: cadence.customDays,
        quantity: group.quantity,
        product_url: group.productUrl,
        last_purchased_at: latestDate,
        next_purchase_date: nextDate,
      });

      if (error) {
        result.errors.push(`Failed to import "${group.cleanName}": ${error.message}`);
      } else {
        result.imported++;
      }
    }
  }

  importProgress.phase = "Complete!";
  return result;
}

// ── Cadence calculation from purchase dates ──
function calculateCadenceFromDates(
  dates: string[]
): { cadence: string; customDays: number | null } {
  if (dates.length < 2) {
    return { cadence: "monthly", customDays: null }; // Default for single purchase
  }

  // Calculate average interval between purchases
  const sortedDates = dates
    .map((d) => new Date(d).getTime())
    .sort((a, b) => a - b);

  let totalInterval = 0;
  for (let i = 1; i < sortedDates.length; i++) {
    totalInterval += sortedDates[i] - sortedDates[i - 1];
  }

  const avgDays = totalInterval / (sortedDates.length - 1) / (1000 * 60 * 60 * 24);

  if (avgDays <= 9) return { cadence: "weekly", customDays: null };
  if (avgDays <= 18) return { cadence: "biweekly", customDays: null };
  if (avgDays <= 45) return { cadence: "monthly", customDays: null };

  return { cadence: "custom", customDays: Math.round(avgDays) };
}

function calculateNextDate(
  fromDate: string,
  cadence: string,
  customDays: number | null
): string {
  const date = new Date(fromDate);
  let days: number;

  switch (cadence) {
    case "weekly": days = 7; break;
    case "biweekly": days = 14; break;
    case "monthly": days = 30; break;
    case "custom": days = customDays || 30; break;
    default: days = 30;
  }

  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ── Extension install handler ──
chrome.runtime.onInstalled.addListener(() => {
  console.log("[Stockd] Extension installed");
});
