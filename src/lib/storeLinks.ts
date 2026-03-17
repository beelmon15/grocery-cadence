import { Linking } from "react-native";

const STORE_SEARCH_URLS: Record<string, (query: string) => string> = {
  Walmart: (q) => `https://www.walmart.com/search?q=${encodeURIComponent(q)}`,
  Costco: (q) => `https://www.costco.com/CatalogSearch?dept=All&keyword=${encodeURIComponent(q)}`,
  "Whole Foods": (q) => `https://www.amazon.com/wholefoodsmarket/s?k=${encodeURIComponent(q)}`,
  "Sam's Club": (q) => `https://www.samsclub.com/s/${encodeURIComponent(q)}`,
  Target: (q) => `https://www.target.com/s?searchTerm=${encodeURIComponent(q)}`,
  Kroger: (q) => `https://www.kroger.com/search?query=${encodeURIComponent(q)}&searchType=default_search`,
  Aldi: (q) => `https://www.aldi.us/search/?q=${encodeURIComponent(q)}`,
  "Trader Joe's": (q) => `https://www.traderjoes.com/home/search?q=${encodeURIComponent(q)}&global=yes`,
};

const STORE_COLORS: Record<string, string> = {
  Walmart: "#0071dc",
  Costco: "#e31837",
  "Whole Foods": "#00674b",
  "Sam's Club": "#0060a9",
  Target: "#cc0000",
  Kroger: "#e35205",
  Aldi: "#00005f",
  "Trader Joe's": "#ba2026",
};

const STORE_ICONS: Record<string, string> = {
  Walmart: "storefront-outline",
  Costco: "business-outline",
  "Whole Foods": "leaf-outline",
  "Sam's Club": "cube-outline",
  Target: "ellipse-outline",
  Kroger: "basket-outline",
  Aldi: "pricetag-outline",
  "Trader Joe's": "boat-outline",
};

export function openStoreSearch(store: string, itemName: string, productUrl?: string | null) {
  if (productUrl) {
    Linking.openURL(productUrl);
    return;
  }
  const urlBuilder = STORE_SEARCH_URLS[store];
  if (urlBuilder) {
    Linking.openURL(urlBuilder(itemName));
  }
}

export function getStoreSearchUrl(store: string, itemName: string): string | null {
  const urlBuilder = STORE_SEARCH_URLS[store];
  return urlBuilder ? urlBuilder(itemName) : null;
}

export function getStoreColor(store: string): string {
  return STORE_COLORS[store] || "#666";
}

export function getStoreIcon(store: string): string {
  return STORE_ICONS[store] || "storefront-outline";
}

export const ALL_STORES = Object.keys(STORE_SEARCH_URLS);
