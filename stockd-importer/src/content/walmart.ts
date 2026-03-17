/**
 * Content script injected on walmart.com/account/wm/orders*
 *
 * Waits for the page to render order data, scrapes it,
 * and injects a floating "Import to Stockd" button.
 */

import { scrapeOrderList } from "./parsers/orderList";
import { ScrapedOrder } from "../shared/types";

// ── Inject the floating import banner ──
function injectImportBanner(): void {
  // Don't inject twice
  if (document.getElementById("stockd-import-banner")) return;

  const banner = document.createElement("div");
  banner.id = "stockd-import-banner";
  banner.innerHTML = `
    <div style="
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 99999;
      background: linear-gradient(135deg, #2D1B69, #4A2D8F);
      color: white;
      padding: 16px 24px;
      border-radius: 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      box-shadow: 0 8px 32px rgba(45, 27, 105, 0.4);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 12px;
      transition: transform 0.2s, box-shadow 0.2s;
      max-width: 320px;
    " id="stockd-import-btn">
      <div style="
        width: 40px;
        height: 40px;
        background: rgba(255,255,255,0.15);
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        flex-shrink: 0;
      ">📦</div>
      <div>
        <div style="font-weight: 700; font-size: 15px;">Import to Stockd</div>
        <div style="opacity: 0.8; font-size: 12px; margin-top: 2px;" id="stockd-status">
          Scanning your orders...
        </div>
      </div>
      <div style="
        margin-left: auto;
        opacity: 0.6;
        font-size: 18px;
        cursor: pointer;
        padding: 4px;
      " id="stockd-close">✕</div>
    </div>
  `;

  document.body.appendChild(banner);

  // Hover effect
  const btn = document.getElementById("stockd-import-btn")!;
  btn.addEventListener("mouseenter", () => {
    btn.style.transform = "translateY(-2px)";
    btn.style.boxShadow = "0 12px 40px rgba(45, 27, 105, 0.5)";
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.transform = "translateY(0)";
    btn.style.boxShadow = "0 8px 32px rgba(45, 27, 105, 0.4)";
  });

  // Close button
  document.getElementById("stockd-close")!.addEventListener("click", (e) => {
    e.stopPropagation();
    banner.remove();
  });

  // Click to import
  btn.addEventListener("click", () => {
    triggerImport();
  });
}

// ── Wait for orders to render and scan ──
function waitForOrders(callback: (orders: ScrapedOrder[]) => void): void {
  let attempts = 0;
  const maxAttempts = 30; // 15 seconds max

  const check = () => {
    attempts++;
    const orders = scrapeOrderList();

    if (orders.length > 0) {
      callback(orders);
      return;
    }

    if (attempts < maxAttempts) {
      setTimeout(check, 500);
    } else {
      updateStatus("No orders found on this page", "warning");
    }
  };

  // Initial delay for React to hydrate
  setTimeout(check, 1000);
}

// ── Update the banner status text ──
function updateStatus(text: string, type: "info" | "success" | "warning" | "error" = "info"): void {
  const status = document.getElementById("stockd-status");
  if (!status) return;

  const colors: Record<string, string> = {
    info: "rgba(255,255,255,0.8)",
    success: "#4ADE80",
    warning: "#FCD34D",
    error: "#F87171",
  };

  status.textContent = text;
  status.style.color = colors[type];
}

// ── Trigger import via background worker ──
let scrapedOrders: ScrapedOrder[] = [];

function triggerImport(): void {
  if (scrapedOrders.length === 0) {
    updateStatus("No orders to import", "warning");
    return;
  }

  updateStatus("Sending to Stockd...", "info");

  chrome.runtime.sendMessage(
    { type: "ORDERS_SCRAPED", orders: scrapedOrders },
    (response) => {
      if (chrome.runtime.lastError) {
        updateStatus("Please sign in via the extension popup first", "error");
        return;
      }

      if (response?.success) {
        const r = response.result;
        updateStatus(
          `✓ ${r.imported} imported, ${r.merged} updated, ${r.skipped} skipped`,
          "success"
        );
      } else {
        updateStatus(response?.error || "Import failed", "error");
      }
    }
  );
}

// ── Scroll-to-load handler ──
// Walmart lazy-loads orders as you scroll — we re-scrape periodically
function setupScrollWatcher(): void {
  let lastCount = 0;

  const observer = new MutationObserver(() => {
    const orders = scrapeOrderList();
    if (orders.length > lastCount) {
      lastCount = orders.length;
      scrapedOrders = orders;
      const totalItems = orders.reduce((sum, o) => sum + o.items.length, 0);
      updateStatus(`Found ${totalItems} items in ${orders.length} orders`, "info");
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Stop observing after 2 minutes to save resources
  setTimeout(() => observer.disconnect(), 120000);
}

// ── Initialize ──
function init(): void {
  console.log("[Stockd] Content script loaded on Walmart orders page");

  // Inject the import banner
  injectImportBanner();

  // Start scanning for orders
  waitForOrders((orders) => {
    scrapedOrders = orders;
    const totalItems = orders.reduce((sum, o) => sum + o.items.length, 0);
    updateStatus(`Found ${totalItems} items in ${orders.length} orders`, "info");
  });

  // Watch for newly loaded orders as user scrolls
  setupScrollWatcher();
}

// Run when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
