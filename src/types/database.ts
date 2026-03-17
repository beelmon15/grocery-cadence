export type Cadence = "weekly" | "biweekly" | "monthly" | "custom" | "paused";
export type CartStatus = "pending" | "selected" | "purchased" | "skipped" | "snoozed";

export const CATEGORIES = [
  "Produce",
  "Dairy",
  "Meat",
  "Pantry",
  "Frozen",
  "Snacks",
  "Beverages",
  "Household",
  "Bakery",
  "Deli",
  "Other",
] as const;

export const STORES = [
  "Walmart",
  "Costco",
  "Whole Foods",
  "Sam's Club",
  "Target",
  "Kroger",
  "Aldi",
  "Trader Joe's",
] as const;

export const CATEGORY_ICONS: Record<string, string> = {
  Produce: "leaf",
  Dairy: "water",
  Meat: "flame",
  Pantry: "cube",
  Frozen: "snow",
  Snacks: "pizza",
  Beverages: "beer",
  Household: "home",
  Bakery: "cafe",
  Deli: "restaurant",
  Other: "ellipsis-horizontal",
};

export interface GroceryItem {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  cadence: Cadence;
  custom_days: number | null; // for "custom" cadence — e.g. every 10 days
  quantity: number;
  preferred_store: string | null;
  notes: string | null;
  product_url: string | null;
  last_added_at: string | null;
  last_purchased_at: string | null;
  next_purchase_date: string | null;
  created_at: string;
}

export type ImportStatus = "pending" | "imported" | "merged" | "skipped";

export interface ImportHistoryItem {
  id: string;
  user_id: string;
  source: string;
  source_order_id: string | null;
  item_name: string;
  item_price: number | null;
  item_quantity: number;
  purchase_date: string;
  product_url: string | null;
  grocery_item_id: string | null;
  status: ImportStatus;
  created_at: string;
}

export interface CartItem {
  id: string;
  user_id: string;
  grocery_item_id: string;
  week_start: string;
  is_purchased: boolean;
  status: CartStatus;
  purchased_at: string | null;
  snoozed_until: string | null;
  created_at: string;
  grocery_item?: GroceryItem;
}
