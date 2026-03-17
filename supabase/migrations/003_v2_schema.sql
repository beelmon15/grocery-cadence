-- V2 Schema Changes

-- Add new columns to grocery_items
alter table grocery_items add column quantity integer not null default 1;
alter table grocery_items add column preferred_store text;
alter table grocery_items add column notes text;

-- Add status enum to replace is_purchased boolean
create type cart_status as enum ('pending', 'purchased', 'skipped', 'snoozed');

-- Add new columns to cart_items
alter table cart_items add column status cart_status not null default 'pending';
alter table cart_items add column purchased_at timestamptz;
alter table cart_items add column snoozed_until date;

-- Backfill existing data: convert is_purchased boolean to status
update cart_items set status = 'purchased', purchased_at = now() where is_purchased = true;

-- Index for snoozed items lookup
create index idx_cart_items_snoozed on cart_items(snoozed_until) where status = 'snoozed';
