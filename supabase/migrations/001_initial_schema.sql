-- ============================================================================
-- Karachi Badminton Open — Initial Supabase Schema, RLS & Atomic Booking RPCs
-- Migration: 001_initial_schema.sql
-- Run in Supabase SQL Editor (or via `supabase db push`).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Sequential reference code generators (KBO-P-0001, KBO-S-0001)
-- ----------------------------------------------------------------------------
create sequence if not exists public.player_booking_code_seq start with 1 increment by 1;
create sequence if not exists public.sponsor_enquiry_code_seq start with 1 increment by 1;

-- ----------------------------------------------------------------------------
-- 2. Shared updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Singleton Live Event Configuration (`event_settings`)
-- ----------------------------------------------------------------------------
create table if not exists public.event_settings (
  id integer primary key default 1 check (id = 1),
  registration_mode text not null default 'interest'
    check (registration_mode in ('interest', 'booking_open', 'waitlist_only', 'closed')),
  event_dates_label text not null default 'Dates TBC · 5-Day Event',
  venue_name text not null default 'Indoor Venue, Karachi (TBC)',
  entry_fee_pkr integer not null default 1000 check (entry_fee_pkr >= 0),
  winner_prize_pkr integer not null default 15000 check (winner_prize_pkr >= 0),
  max_players integer not null default 64 check (max_players >= 2),
  max_doubles_teams integer not null default 32 check (max_doubles_teams >= 2),
  organizer_phone text not null default '03161412633',
  organizer_email text not null default 'codingwithrazi@gmail.com',
  payment_instructions text not null default 'Send your entry fee via JazzCash, Easypaisa, or Bank Transfer and share the transaction reference with the organizer on WhatsApp (03161412633) to confirm your slot.',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_event_settings_updated_at on public.event_settings;
create trigger trg_event_settings_updated_at
before update on public.event_settings
for each row execute function public.set_updated_at();

insert into public.event_settings (id)
values (1)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Player Bookings & Interest Registrations (`player_bookings`)
-- ----------------------------------------------------------------------------
create table if not exists public.player_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null,
  full_name text not null,
  whatsapp_phone text not null,
  email text,
  age_group text not null
    check (age_group in ('Under 18', '18–24', '25–34', '35–44', '45+')),
  karachi_area text not null,
  play_format text not null
    check (play_format in ('Singles', 'Doubles', 'Either')),
  skill_level text not null
    check (skill_level in ('Beginner', 'Intermediate', 'Advanced')),
  partner_status text not null default 'Not applicable'
    check (partner_status in ('Not applicable', 'Yes', 'No, help me find one')),
  partner_name text,
  partner_phone text,
  fee_acknowledged boolean not null default false,
  booking_status text not null default 'new'
    check (booking_status in ('new', 'contacted', 'pending_payment', 'confirmed', 'waitlisted', 'checked_in', 'cancelled')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'submitted', 'verified', 'waived')),
  payment_method text not null default 'none'
    check (payment_method in ('none', 'easypaisa', 'jazzcash', 'bank_transfer', 'cash')),
  payment_reference text,
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_player_bookings_phone on public.player_bookings (whatsapp_phone);
create index if not exists idx_player_bookings_status on public.player_bookings (booking_status);
create index if not exists idx_player_bookings_payment on public.player_bookings (payment_status);
create index if not exists idx_player_bookings_created on public.player_bookings (created_at desc);

drop trigger if exists trg_player_bookings_updated_at on public.player_bookings;
create trigger trg_player_bookings_updated_at
before update on public.player_bookings
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Sponsorship Enquiries (`sponsor_enquiries`)
-- ----------------------------------------------------------------------------
create table if not exists public.sponsor_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  business_name text not null,
  contact_name text not null,
  whatsapp_phone text not null,
  business_category text not null,
  tier_selected text not null,
  contribution_notes text not null default '',
  estimated_value_pkr integer not null default 0 check (estimated_value_pkr >= 0),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'negotiating', 'confirmed', 'declined')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sponsor_enquiries_status on public.sponsor_enquiries (status);
create index if not exists idx_sponsor_enquiries_tier on public.sponsor_enquiries (tier_selected);
create index if not exists idx_sponsor_enquiries_created on public.sponsor_enquiries (created_at desc);

drop trigger if exists trg_sponsor_enquiries_updated_at on public.sponsor_enquiries;
create trigger trg_sponsor_enquiries_updated_at
before update on public.sponsor_enquiries
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Admin Audit Log (`admin_activity_log`)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_activity_log (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  entity_type text not null check (entity_type in ('player_booking', 'sponsor_enquiry', 'event_settings')),
  entity_id text not null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_activity_log_created on public.admin_activity_log (created_at desc);

-- ----------------------------------------------------------------------------
-- 7. Strict Row Level Security (Default Deny for Public `anon` & `authenticated`)
-- All browser traffic goes through server-side /api/* routes with validation,
-- rate-limiting, and server-side admin JWT verification.
-- ----------------------------------------------------------------------------
alter table public.event_settings enable row level security;
alter table public.player_bookings enable row level security;
alter table public.sponsor_enquiries enable row level security;
alter table public.admin_activity_log enable row level security;

revoke all on public.event_settings from anon, authenticated;
revoke all on public.player_bookings from anon, authenticated;
revoke all on public.sponsor_enquiries from anon, authenticated;
revoke all on public.admin_activity_log from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. Atomic Capacity-Checked Player Booking RPC (`create_player_booking`)
-- ----------------------------------------------------------------------------
create or replace function public.create_player_booking(
  p_full_name text,
  p_whatsapp_phone text,
  p_email text,
  p_age_group text,
  p_karachi_area text,
  p_play_format text,
  p_skill_level text,
  p_partner_status text,
  p_partner_name text,
  p_partner_phone text,
  p_fee_acknowledged boolean,
  p_payment_method text default 'none',
  p_payment_reference text default null
)
returns public.player_bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.event_settings%rowtype;
  v_existing public.player_bookings%rowtype;
  v_active_slots integer;
  v_booking_status text;
  v_payment_status text;
  v_code text;
  v_inserted public.player_bookings%rowtype;
begin
  select * into v_settings
  from public.event_settings
  where id = 1
  for update;

  if not found then
    raise exception 'EVENT_SETTINGS_MISSING';
  end if;

  if v_settings.registration_mode = 'closed' then
    raise exception 'REGISTRATION_CLOSED';
  end if;

  select * into v_existing
  from public.player_bookings
  where whatsapp_phone = p_whatsapp_phone
    and play_format = p_play_format
    and booking_status <> 'cancelled'
  limit 1;

  if found then
    raise exception 'DUPLICATE_BOOKING:%', v_existing.booking_code;
  end if;

  select count(*) into v_active_slots
  from public.player_bookings
  where booking_status in ('pending_payment', 'confirmed', 'checked_in');

  if v_settings.registration_mode = 'interest' then
    v_booking_status := 'new';
    v_payment_status := 'unpaid';
  elsif v_settings.registration_mode = 'waitlist_only' then
    v_booking_status := 'waitlisted';
    v_payment_status := 'unpaid';
  else
    if v_active_slots >= v_settings.max_players then
      v_booking_status := 'waitlisted';
      v_payment_status := 'unpaid';
    else
      v_booking_status := 'pending_payment';
      if coalesce(nullif(trim(p_payment_reference), ''), '') <> '' then
        v_payment_status := 'submitted';
      else
        v_payment_status := 'unpaid';
      end if;
    end if;
  end if;

  v_code := 'KBO-P-' || lpad(nextval('public.player_booking_code_seq')::text, 4, '0');

  insert into public.player_bookings (
    booking_code,
    full_name,
    whatsapp_phone,
    email,
    age_group,
    karachi_area,
    play_format,
    skill_level,
    partner_status,
    partner_name,
    partner_phone,
    fee_acknowledged,
    booking_status,
    payment_status,
    payment_method,
    payment_reference
  ) values (
    v_code,
    p_full_name,
    p_whatsapp_phone,
    nullif(trim(coalesce(p_email, '')), ''),
    p_age_group,
    p_karachi_area,
    p_play_format,
    p_skill_level,
    coalesce(nullif(trim(p_partner_status), ''), 'Not applicable'),
    nullif(trim(coalesce(p_partner_name, '')), ''),
    nullif(trim(coalesce(p_partner_phone, '')), ''),
    coalesce(p_fee_acknowledged, false),
    v_booking_status,
    v_payment_status,
    coalesce(nullif(trim(p_payment_method), ''), 'none'),
    nullif(trim(coalesce(p_payment_reference, '')), '')
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

-- ----------------------------------------------------------------------------
-- 9. Atomic Sponsor Enquiry RPC (`create_sponsor_enquiry`)
-- ----------------------------------------------------------------------------
create or replace function public.create_sponsor_enquiry(
  p_business_name text,
  p_contact_name text,
  p_whatsapp_phone text,
  p_business_category text,
  p_tier_selected text,
  p_contribution_notes text,
  p_estimated_value_pkr integer default 0
)
returns public.sponsor_enquiries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_inserted public.sponsor_enquiries%rowtype;
begin
  v_code := 'KBO-S-' || lpad(nextval('public.sponsor_enquiry_code_seq')::text, 4, '0');

  insert into public.sponsor_enquiries (
    reference_code,
    business_name,
    contact_name,
    whatsapp_phone,
    business_category,
    tier_selected,
    contribution_notes,
    estimated_value_pkr
  ) values (
    v_code,
    p_business_name,
    p_contact_name,
    p_whatsapp_phone,
    p_business_category,
    p_tier_selected,
    coalesce(p_contribution_notes, ''),
    greatest(coalesce(p_estimated_value_pkr, 0), 0)
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

revoke all on function public.create_player_booking(text, text, text, text, text, text, text, text, text, text, boolean, text, text) from public, anon, authenticated;
revoke all on function public.create_sponsor_enquiry(text, text, text, text, text, text, integer) from public, anon, authenticated;
