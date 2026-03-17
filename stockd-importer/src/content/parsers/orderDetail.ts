import { ScrapedItem } from "../../shared/types";

/**
 * Parse a single Walmart order detail page (/orders/{orderId})
 * Returns the items found on that page.
 */
export function scrapeOrderDetail(): ScrapedItem[] {
  const items: ScrapedItem[] = [];

  // Strategy 1: __NEXT_DATA__
  try {
    const nextDataEl = document.getElementById("__NEXT_DATA__");
    if (nextDataEl?.textContent) {
      const data = JSON.parse(nextDataEl.textContent);
      const found = findItemsInJson(data);
      if (found.length > 0) return found;
    }
  } catch (e) {
    // Fall through to DOM
  }

  // Strategy 2: DOM scraping
  const itemRows = document.querySelectorAll(
    '[data-testid="orderItem"], [class*="item-info"], [class*="line-item"], [class*="LineItem"]'
  );

  itemRows.forEach((row) => {
    const nameEl =
      row.querySelector('[data-testid="itemName"], [class*="product-title"]') ||
      row.querySelector("a[href*='/ip/'] span, a[href*='/ip/']");

    const name = nameEl?.textContent?.trim();
    if (!name || name.length < 2) return;

    const qtyEl = row.querySelector('[class*="qty"], [class*="quantity"]');
    const qtyMatch = qtyEl?.textContent?.match(/(\d+)/);
    const quantity = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

    const priceEl = row.querySelector('[class*="price"]');
    const priceMatch = priceEl?.textContent?.match(/\$?([\d,.]+)/);
    const price = priceMatch ? parseFloat(priceMatch[1].replace(",", "")) : null;

    const linkEl = row.querySelector("a[href*='/ip/']") as HTMLAnchorElement | null;
    const productUrl = linkEl?.href || null;

    items.push({ name, quantity, price, productUrl });
  });

  return items;
}

function findItemsInJson(data: any): ScrapedItem[] {
  const items: ScrapedItem[] = [];

  function search(obj: any, depth = 0): void {
    if (depth > 10 || !obj || typeof obj !== "object") return;

    if (Array.isArray(obj)) {
      for (const item of obj) {
        if (item?.name && (item.quantity || item.qty)) {
          items.push({
            name: item.name || item.productName || "Unknown",
            quantity: item.quantity || item.qty || 1,
            price: parseFloat(item.unitPrice || item.price || "0") || null,
            productUrl: item.canonicalUrl
              ? `https://www.walmart.com${item.canonicalUrl}`
              : null,
          });
        }
        search(item, depth + 1);
      }
      return;
    }

    for (const key of Object.keys(obj)) {
      search(obj[key], depth + 1);
    }
  }

  search(data);
  return items;
}
