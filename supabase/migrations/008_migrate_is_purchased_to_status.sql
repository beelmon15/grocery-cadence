-- Backfill: convert is_purchased boolean to status enum
-- Items that were "selected" (is_purchased = true) but not yet purchased (no purchased_at)
-- should be set to 'selected' status
UPDATE cart_items SET status = 'selected' WHERE is_purchased = true AND purchased_at IS NULL;

-- Items that were purchased (have purchased_at) should be 'purchased'
UPDATE cart_items SET status = 'purchased' WHERE purchased_at IS NOT NULL AND status = 'pending';
