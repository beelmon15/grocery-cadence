-- Enable pg_cron and pg_net (already available on Supabase)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a database function that syncs carts for ALL users
-- This does the same thing as syncCartNow() in the app, but runs server-side
CREATE OR REPLACE FUNCTION sync_weekly_carts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  week_start date;
  today date;
  item record;
  interval_days integer;
  next_date date;
BEGIN
  -- Calculate Monday of current week
  today := CURRENT_DATE;
  week_start := today - ((EXTRACT(DOW FROM today)::integer + 6) % 7);

  -- Loop through all non-paused grocery items for all users
  FOR item IN
    SELECT id, user_id, cadence, custom_days, last_added_at, next_purchase_date
    FROM grocery_items
    WHERE cadence != 'paused'
  LOOP
    -- Determine the cadence interval in days
    interval_days := CASE item.cadence
      WHEN 'weekly' THEN 7
      WHEN 'biweekly' THEN 14
      WHEN 'monthly' THEN 30
      WHEN 'custom' THEN COALESCE(item.custom_days, 7)
      ELSE 7
    END;

    -- Check if item is due this week
    -- Due if: next_purchase_date <= end of week, OR no next_purchase_date and interval has elapsed
    IF (
      item.next_purchase_date IS NOT NULL AND item.next_purchase_date <= (week_start + 6)
    ) OR (
      item.next_purchase_date IS NULL AND (
        item.last_added_at IS NULL
        OR (today - item.last_added_at::date) >= (interval_days - 1)
      )
    ) THEN
      -- Insert into cart_items (skip if already exists for this week)
      INSERT INTO cart_items (user_id, grocery_item_id, week_start, status)
      VALUES (item.user_id, item.id, week_start, 'pending')
      ON CONFLICT (grocery_item_id, week_start) DO NOTHING;

      -- Calculate next purchase date
      next_date := today + interval_days;

      -- Update the grocery item's schedule
      UPDATE grocery_items
      SET last_added_at = NOW(),
          next_purchase_date = next_date
      WHERE id = item.id
        AND (last_added_at IS NULL OR last_added_at::date < today);
    END IF;
  END LOOP;
END;
$$;

-- Schedule it to run every day at 2 AM UTC
-- This ensures carts are ready before users wake up
SELECT cron.schedule(
  'sync-weekly-carts',
  '0 2 * * *',
  'SELECT sync_weekly_carts()'
);

-- To check if it's running: SELECT * FROM cron.job;
-- To see run history:      SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
-- To remove:               SELECT cron.unschedule('sync-weekly-carts');
