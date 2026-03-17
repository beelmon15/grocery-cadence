// ── Types shared across the extension ──

export type Cadence = "weekly" | "biweekly" | "monthly" | "custom" | "paused";

export interface ScrapedItem {
  name: string;
  quantity: number;
  price: number | null;
  productUrl: string | null;
}

export interface ScrapedOrder {
  orderId: string;
  orderDate: string; // ISO date string
  items: ScrapedItem[];
}

export interface ImportResult {
  total: number;
  imported: number;
  merged: number;
  skipped: number;
  errors: string[];
}

// ── Chrome message types ──

export type MessageType =
  | { type: "AUTH_LOGIN"; email: string; password: string }
  | { type: "AUTH_LOGOUT" }
  | { type: "AUTH_STATUS" }
  | { type: "ORDERS_SCRAPED"; orders: ScrapedOrder[] }
  | { type: "IMPORT_STATUS" }
  | { type: "SCRAPE_ORDERS" };

export interface AuthStatusResponse {
  isLoggedIn: boolean;
  email?: string;
  userId?: string;
}

export interface ImportStatusResponse {
  isImporting: boolean;
  progress?: {
    current: number;
    total: number;
    phase: string;
  };
  lastResult?: ImportResult;
}
