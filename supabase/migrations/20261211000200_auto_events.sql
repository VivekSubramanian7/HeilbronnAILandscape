-- Events written by the nightly scraper (scripts/finder-events.mts) are marked, so it only ever
-- replaces its own events and never touches the ones editors entered.
alter table public."Termin" add column "Automatisch" boolean not null default false;

create or replace function public.import_events(remove int[] default '{}', add jsonb default '[]') returns jsonb
language sql set search_path = '' as $$
  with d as (delete from public."Termin" where "TerminID" = any(remove) returning 1),
  i as (
    insert into public."Termin" ("AngebotID", "Titel", "Datum", "Beginn", "Ende", "TeilnahmeformID", "Ort",
                                 "FormatID", "KostenID", "Anmeldung", "Link", "Beschreibung", "Automatisch")
    select "AngebotID", "Titel", "Datum", "Beginn", "Ende", "TeilnahmeformID", "Ort",
           "FormatID", "KostenID", "Anmeldung", "Link", "Beschreibung", coalesce("Automatisch", false)
    from jsonb_populate_recordset(null::public."Termin", add)
    returning 1)
  select jsonb_build_object('added', (select count(*) from i), 'removed', (select count(*) from d))
$$;
