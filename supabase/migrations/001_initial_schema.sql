-- Enable UUID generation
create extension if not exists "pgcrypto";

-- Enum for cadence
create type cadence_type as enum ('weekly', 'biweekly', 'monthly');

-- Grocery items: the master list of recurring items
create table grocery_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  category text,
  cadence cadence_type not null default 'weekly',
  last_added_at timestamptz,
  created_at timestamptz default now() not null
);

-- Cart items: items surfaced for a specific week
create table cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  grocery_item_id uuid references grocery_items(id) on delete cascade not null,
  week_start date not null, -- Monday of the target week
  is_purchased boolean default false not null,
  created_at timestamptz default now() not null,
  unique (grocery_item_id, week_start)
);

-- Indexes
create index idx_grocery_items_user on grocery_items(user_id);
create index idx_cart_items_user_week on cart_items(user_id, week_start);

-- Row Level Security
alter table grocery_items enable row level security;
alter table cart_items enable row level security;

-- Policies: users can only access their own data
create policy "Users manage own grocery items"
  on grocery_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own cart items"
  on cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
