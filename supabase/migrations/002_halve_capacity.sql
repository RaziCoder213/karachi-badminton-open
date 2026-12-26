-- ============================================================================
-- Karachi Badminton Open — Halve Edition 01 Capacity (32 Players / 16 Teams)
-- Migration: 002_halve_capacity.sql
-- Safe non-destructive configuration update for live event_settings row.
-- ============================================================================

alter table public.event_settings
  alter column max_players set default 32,
  alter column max_doubles_teams set default 16;

update public.event_settings
set max_players = 32,
    max_doubles_teams = 16
where id = 1;
