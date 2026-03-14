create table if not exists businesses (
  id            text primary key,
  name          text not null,
  emoji         text default '🏪',
  owner_phone   text,
  pin           text not null,
  discount      text default '15% OFF',
  expiry_days   int default 7,
  google_url    text default '',
  reviews       jsonb default '[]'::jsonb,
  downloads     jsonb default '[]'::jsonb,
  recovery_code text,
  created_at    timestamptz default now()
);

alter table businesses enable row level security;

drop policy if exists "Public can read businesses" on businesses;
create policy "Public can read businesses"
  on businesses for select
  using (true);
