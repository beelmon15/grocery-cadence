# Privacy Policy for Stockd Importer Chrome Extension

**Last Updated:** March 15, 2026

## Overview

Stockd Importer is a Chrome extension that allows users to import their Walmart purchase history into the Stockd grocery management app. This privacy policy explains how we collect, use, and protect your data.

## Data We Collect

### Account Information
- **Email and password**: Used solely to authenticate with your existing Stockd account via Supabase Auth. Credentials are never stored in the extension — only encrypted session tokens are persisted locally.

### Purchase History Data
When you visit your Walmart order history page and initiate an import, the extension reads the following from the page:
- Item names
- Item quantities
- Item prices
- Purchase dates
- Order IDs (for deduplication only)
- Product URLs

### What We Do NOT Collect
- We do not collect browsing history
- We do not collect data from any website other than walmart.com order pages
- We do not collect payment information, addresses, or personal Walmart account details
- We do not track your browsing activity
- We do not use cookies or third-party analytics
- We do not sell, share, or transfer your data to third parties

## How We Use Your Data

Purchase history data is:
1. **Processed locally** in your browser to clean and categorize items
2. **Sent to your Stockd account** (hosted on Supabase) and stored alongside your existing grocery items
3. **Used to calculate purchase cadences** (e.g., weekly, bi-weekly, monthly) based on your buying patterns

All data is associated with your authenticated Stockd account and protected by Row Level Security — only you can access your own data.

## Data Storage

- **Session tokens** are stored in Chrome's `chrome.storage.local`, scoped to the extension and inaccessible to websites
- **Grocery and import data** is stored in Supabase (PostgreSQL) with Row Level Security enabled
- Data is encrypted in transit (HTTPS/TLS) and at rest (Supabase infrastructure)

## Data Retention

- Import history is retained in your Stockd account until you delete it
- You can delete your account and all associated data at any time through the Stockd app

## Permissions Explained

| Permission | Why |
|---|---|
| `storage` | Store your authentication session locally so you don't have to sign in every time |
| `activeTab` | Read Walmart order page content when you click the import button |
| `host_permissions: walmart.com` | The content script only runs on Walmart order pages to scrape your purchase history |

## Third-Party Services

- **Supabase** (database and authentication): [supabase.com/privacy](https://supabase.com/privacy)

## Children's Privacy

This extension is not intended for use by children under 13 years of age.

## Changes to This Policy

We may update this privacy policy from time to time. Changes will be reflected in the "Last Updated" date above.

## Contact

If you have questions about this privacy policy, please contact us at:

**Email:** support@stockdapp.com

---

© 2026 Stockd. All rights reserved.
