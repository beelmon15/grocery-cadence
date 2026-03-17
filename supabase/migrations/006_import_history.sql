-- ============================================================
-- Migration 006: Import history table for Chrome extension
-- Tracks imported purchase data from external sources (Walmart, etc.)
-- ============================================================

-- Add 'paused' to cadence enum if not already present
DO $$
BEGIN
  ALTER TYPE cadence_type ADD VALUE IF NOT EXISTS 'paused';
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;  -- enum might not exist if using text columns
END $$;

-- Add product_url column to grocery_items if missing
ALTER TABLE grocery_items ADD COLUMN IF NOT EXISTS product_url text;

-- ── Import history table ──
CREATE TABLE IF NOT EXISTS import_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  source text NOT NULL DEFAULT 'walmart',
  source_order_id text,
  item_name text NOT NULL,
  item_price numeric(10,2),
  item_quantity integer NOT NULL DEFAULT 1,
  purchase_date date NOT NULL,
  product_url text,
  grocery_item_id uuid REFERENCES grocery_items(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending',  -- pending, imported, merged, skipped
  created_at timestamptz DEFAULT now() NOT NULL,

  -- Prevent duplicate imports of the same item from the same order
  UNIQUE(user_id, source, source_order_id, item_name)
);

-- ── Row Level Security ──
ALTER TABLE import_history ENABLE ROW LEVEL SECURITY;

-- Users can only see/manage their own import history
CREATE POLICY "Users manage own import history"
  ON import_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── Indexes ──
CREATE INDEX IF NOT EXISTS idx_import_history_user ON import_history(user_id);
CREATE INDEX IF NOT EXISTS idx_import_history_grocery_item ON import_history(grocery_item_id);
CREATE INDEX IF NOT EXISTS idx_import_history_source ON import_history(user_id, source);
CREATE INDEX IF NOT EXISTS idx_import_history_date ON import_history(user_id, purchase_date);
