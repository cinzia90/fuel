-- Fuel - tabella dei pesi/dati salvati dall'utente.
-- iPhone, Apple Watch e app leggono/scrivono qui gli stessi valori.
-- Esegui questo SQL nel progetto Supabase (SQL Editor).

create table if not exists public.fuel_dati (
  owner text not null,              -- identificativo utente (per ora "cinzia")
  k text not null,                  -- chiave: "<exId>|<campo>" es. g1-e1|w1
  v text,                           -- valore (peso o testo), null = vuoto
  updated_at timestamptz not null default now(),
  primary key (owner, k)
);

alter table public.fuel_dati enable row level security;

-- Personale: consenti lettura/scrittura con la chiave anon.
-- (Per una versione multi-utente servira un'autenticazione vera per utente.)
drop policy if exists "fuel anon all" on public.fuel_dati;
create policy "fuel anon all" on public.fuel_dati
  for all to anon using (true) with check (true);

grant all on public.fuel_dati to anon;
