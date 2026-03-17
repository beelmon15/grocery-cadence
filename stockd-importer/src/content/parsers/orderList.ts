import { ScrapedOrder, ScrapedItem } from "../../shared/types";

/**
 * Parse Walmart's order list page (/account/wm/orders)
 *
 * Strategy 1: Try to extract data from __NEXT_DATA__ or Redux state
 * Strategy 2: Fall back to DOM scraping
 */

// ── Strategy 1: Parse embedded JSON state ──
function tryParseNextData(): ScrapedOrder[] | null {
  try {
    // Walmart often embeds order data in __NEXT_DATA__
    const nextDataEl = document.getElementById("__NEXT_DATA__");
    if (nextDataEl?.textContent) {
      const data = JSON.parse(nextDataEl.textContent);
      const orders = extractOrdersFromJson(data);
      if (orders.length > 0) return orders;
    }
  } catch (e) {
    console.log("[Stockd] __NEXT_DATA__ parsing failed, trying DOM...");
  }

  try {
    // Some Walmart pages use Redux state
    const win = window as any;
    if (win.__WM_REDUX_INITIAL_STATE__) {
      const orders = extractOrdersFromJson(win.__WM_REDUX_INITIAL_STATE__);
      if (orders.length > 0) return orders;
    }
  } catch (e) {
    console.log("[Stockd] Redux state parsing failed");
  }

  return null;
}

function extractOrdersFromJson(data: any): ScrapedOrder[] {
  const orders: ScrapedOrder[] = [];

  // Recursively search for order-like objects
  function search(obj: any, depth = 0): void {
    if (depth > 10 || !obj || typeof obj !== "object") return;

    // Look for arrays that contain order objects
    if (Array.isArray(obj)) {
      for (const item of obj) {
        if (item && item.orderId && item.orderDate && item.orderLines) {
          const order: ScrapedOrder = {
            orderId: String(item.orderId),
            orderDate: new Date(item.orderDate).toISOString().split("T")[0],
            items: (item.orderLines || []).map((line: any) => ({
              name: line.name || line.productName || line.itemName || "Unknown",
              quantity: line.quantity || line.qty || 1,
              price: parseFloat(line.unitPrice || line.price || "0") || null,
              productUrl: line.productUrl || line.canonicalUrl
                ? `https://www.walmart.com${line.canonicalUrl || line.productUrl}`
                : null,
            })),
          };
          if (order.items.length > 0) orders.push(order);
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
  return orders;
}

// ── Strategy 2: DOM-based scraping ──
function scrapeFromDom(): ScrapedOrder[] {
  const orders: ScrapedOrder[] = [];

  // Walmart order cards - try multiple selector strategies
  const orderGroups = document.querySelectorAll(
    '[data-testid="orderGroup"], [data-automation-id="orderGroup"], .order-card, [class*="OrderCard"], [class*="order-card"]'
  );

  if (orderGroups.length === 0) {
    // Try generic approach: look for sections with order dates
    return scrapeGenericDom();
  }

  orderGroups.forEach((group) => {
    const order = parseOrderGroup(group);
    if (order && order.items.length > 0) {
      orders.push(order);
    }
  });

  return orders;
}

function parseOrderGroup(group: Element): ScrapedOrder | null {
  // Extract order date
  const dateEl =
    group.querySelector('[data-testid="orderDate"], [class*="date"], time') ||
    findElementByText(group, /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2},?\s*\d{4}/i);

  let orderDate = "";
  if (dateEl) {
    const dateText = dateEl.textContent?.trim() || "";
    const parsed = new Date(dateText);
    if (!isNaN(parsed.getTime())) {
      orderDate = parsed.toISOString().split("T")[0];
    }
  }

  if (!orderDate) return null;

  // Extract order ID
  const orderIdEl = group.querySelector('[data-testid="orderId"], [class*="orderId"]');
  const orderId = orderIdEl?.textContent?.replace(/[^a-zA-Z0-9-]/g, "") || `order-${Date.now()}`;

  // Extract items
  const items: ScrapedItem[] = [];
  const itemEls = group.querySelectorAll(
    '[data-testid="orderItem"], [class*="item-info"], [class*="ItemInfo"], a[href*="/ip/"]'
  );

  itemEls.forEach((el) => {
    const item = parseItemElement(el);
    if (item) items.push(item);
  });

  return { orderId, orderDate, items };
}

function parseItemElement(el: Element): ScrapedItem | null {
  // Try to find item name
  const nameEl =
    el.querySelector('[data-testid="itemName"], [class*="product-title"], [class*="ProductTitle"]') ||
    el.querySelector("span, p");

  const name = nameEl?.textContent?.trim();
  if (!name || name.length < 2) return null;

  // Try to find quantity
  const qtyEl = el.querySelector('[class*="qty"], [class*="quantity"], [data-testid="itemQty"]');
  const qtyText = qtyEl?.textContent || "";
  const qtyMatch = qtyText.match(/(\d+)/);
  const quantity = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

  // Try to find price
  const priceEl = el.querySelector('[class*="price"], [data-testid="itemPrice"]');
  const priceText = priceEl?.textContent || "";
  const priceMatch = priceText.match(/\$?([\d,.]+)/);
  const price = priceMatch ? parseFloat(priceMatch[1].replace(",", "")) : null;

  // Try to find product URL
  const linkEl = el.closest("a[href*='/ip/']") || el.querySelector("a[href*='/ip/']");
  const productUrl = linkEl ? (linkEl as HTMLAnchorElement).href : null;

  return { name, quantity, price, productUrl };
}

function scrapeGenericDom(): ScrapedOrder[] {
  // Fallback: look for product links and date patterns
  const orders: ScrapedOrder[] = [];
  const productLinks = document.querySelectorAll('a[href*="/ip/"]');
  const items: ScrapedItem[] = [];

  productLinks.forEach((link) => {
    const name = link.textContent?.trim();
    if (name && name.length > 2) {
      items.push({
        name,
        quantity: 1,
        price: null,
        productUrl: (link as HTMLAnchorElement).href,
      });
    }
  });

  if (items.length > 0) {
    orders.push({
      orderId: `bulk-${Date.now()}`,
      orderDate: new Date().toISOString().split("T")[0],
      items,
    });
  }

  return orders;
}

function findElementByText(parent: Element, regex: RegExp): Element | null {
  const walker = document.createTreeWalker(parent, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.textContent && regex.test(node.textContent)) {
      return node.parentElement;
    }
  }
  return null;
}

// ── Main export ──
export function scrapeOrderList(): ScrapedOrder[] {
  // Try JSON-based parsing first (most reliable)
  const jsonOrders = tryParseNextData();
  if (jsonOrders && jsonOrders.length > 0) {
    console.log(`[Stockd] Found ${jsonOrders.length} orders via JSON data`);
    return jsonOrders;
  }

  // Fall back to DOM scraping
  const domOrders = scrapeFromDom();
  console.log(`[Stockd] Found ${domOrders.length} orders via DOM scraping`);
  return domOrders;
}
