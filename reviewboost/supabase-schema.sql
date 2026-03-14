-- ReviewBoost: ONE table. That's it.
-- Run this in your Supabase project → SQL Editor

create table if not exists businesses (
  id           text primary key,
  name         text not null,
  emoji        text default '🏪',
  owner_phone  text,
  pin          text not null,
  discount     text default '15% OFF',
  expiry_days  int  default 7,
  google_url   text default '',
  reviews      jsonb default '[]'::jsonb,
  downloads    jsonb default '[]'::jsonb,
  recovery_code text,
  created_at   timestamptz default now()
);

-- Allow public read (customer page needs business info)
-- All writes go through the server using the service role key
alter table businesses enable row level security;

create policy "Public can read businesses"
  on businesses for select
  using (true);
