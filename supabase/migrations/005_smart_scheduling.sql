-- Smart scheduling: add custom cadence support and purchase tracking

-- Allow custom cadence (every N days)
ALTER TABLE grocery_items ADD COLUMN IF NOT EXISTS custom_days integer;

-- Track last purchase and next calculated purchase date
ALTER TABLE grocery_items ADD COLUMN IF NOT EXISTS last_purchased_at timestamptz;
ALTER TABLE grocery_items ADD COLUMN IF NOT EXISTS next_purchase_date date;

-- Update cadence enum to support 'custom'
ALTER TYPE cadence_type ADD VALUE IF NOT EXISTS 'custom';
