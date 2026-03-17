-- Push notification tokens table
create table push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  token text not null,
  platform text not null, -- 'ios', 'android', 'web'
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table push_tokens enable row level security;

create policy "Users manage own push tokens"
  on push_tokens for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
