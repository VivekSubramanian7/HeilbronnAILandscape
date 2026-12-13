-- Wissenskompass (Angebotsfinder): the calls the app makes.
--   public:  app_start(), search_offers(f, ext), get_offer(id)
--   editors: save_offer(o), import_events(remove, add)
--            (deleting an offer is a plain DELETE on "Angebot"; links and events cascade)
-- All functions run with the caller's rights, so row-level security always applies.

create function private.today() returns date language sql stable as $$
  select (now() at time zone 'Europe/Berlin')::date
$$;

-- Region with all its parents and all regions inside it ("auch überregionale Angebote").
create view private.region_scope with (security_invoker = true) as
with recursive up(region, scope) as (
  select "RegionID", "RegionID" from public."Region"
  union
  select u.region, r."UebergeordneteRegionID" from up u join public."Region" r on r."RegionID" = u.scope
  where r."UebergeordneteRegionID" is not null
), down(region, scope) as (
  select "RegionID", "RegionID" from public."Region"
  union
  select d.region, r."RegionID" from down d join public."Region" r on r."UebergeordneteRegionID" = d.scope
)
select * from up union select * from down;

-- One row per active offer with everything the filters look at. The *_ext arrays hold the
-- filter values an offer matches under "extended search", so matching is array membership only.
create view private.offer_facts with (security_invoker = true) as
select a."AngebotID" as id, a."KostenID" as kosten, a."TeilnahmeformID" as tf, a."RegionID" as region, a."VorkenntnisseID" as vk,
       array(select x."ZielgruppeID"     from public."Angebot_Zielgruppe"     x where x."AngebotID" = a."AngebotID") as zg,
       array(select x."AngebotsformatID" from public."Angebot_Angebotsformat" x where x."AngebotID" = a."AngebotID") as fm,
       array(select x."ThemaID"          from public."Angebot_Thema"          x where x."AngebotID" = a."AngebotID") as th,
       (select min(t."Datum") from public."Termin" t where t."AngebotID" = a."AngebotID" and t."Datum" >= private.today()) as next_termin,
       -- Teilnahmeform: a combined offer ("Präsenz und online") also matches every other form
       array(select x."TeilnahmeformID" from public."Teilnahmeform" x
             where x."TeilnahmeformID" = a."TeilnahmeformID"
                or (select "Kombiniert" from public."Teilnahmeform" where "TeilnahmeformID" = a."TeilnahmeformID")) as tf_ext,
       -- Region: matches every region whose scope (itself, parents, children) contains the offer's region
       array(select s.region from private.region_scope s where s.scope = a."RegionID") as region_ext,
       -- Vorkenntnisse: matches every level at or above the offer's level
       array(select x."VorkenntnisseID" from public."Vorkenntnisse" x, public."Vorkenntnisse" own
             where own."VorkenntnisseID" = a."VorkenntnisseID" and x."Stufe" >= own."Stufe") as vk_ext
from public."Angebot" a
where a."Aktiv";


-- The single definition of "offer o matches value val of filter dim".
create function private.matches(o private.offer_facts, dim text, val text, ext boolean) returns boolean
language sql stable as $$
  select coalesce(case dim
    when 'Zielgruppe'     then val::int = any(o.zg)
    when 'Thema'          then val::int = any(o.th)
    when 'Angebotsformat' then val::int = any(o.fm)
    when 'Kosten'         then o.kosten = val::int
    when 'Teilnahmeform'  then case when ext then val::int = any(o.tf_ext)     else o.tf = val::int end
    when 'Region'         then case when ext then val::int = any(o.region_ext) else o.region = val::int end
    when 'Vorkenntnisse'  then case when ext then val::int = any(o.vk_ext)     else o.vk = val::int end
    when 'Termine'        then o.next_termin <= case val when 'any' then 'infinity'::date else private.today() + val::int end
  end, false)
$$;

-- All set filters except `skip` hold.
create function private.ok(o private.offer_facts, f jsonb, ext jsonb, skip text default null) returns boolean
language sql stable as $$
  select coalesce(bool_and(private.matches(o, e.key, e.value, coalesce((ext ->> e.key)::boolean, false))), true)
  from jsonb_each_text(f) e
  where e.value <> '' and e.key is distinct from skip
$$;

-- Events with their labels.
create view private.termine with (security_invoker = true) as
select t.*, tf."Bezeichnung" as "_tf", fm."Bezeichnung" as "_fm", k."Bezeichnung" as "_ko"
from public."Termin" t
left join public."Teilnahmeform"  tf on tf."TeilnahmeformID" = t."TeilnahmeformID"
left join public."Angebotsformat" fm on fm."FormatID"        = t."FormatID"
left join public."Kosten"         k  on k."KostenID"         = t."KostenID";

-- App start: filter lists as [id, label] in display order, search-help words, data date.
create function public.app_start() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'stand', (select "Wert" from public."Info" where "Schluessel" = 'Stand'),
    'lookups', jsonb_build_object(
      'Kosten',         (select jsonb_agg(jsonb_build_array("KostenID",        "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Kosten"),
      'Teilnahmeform',  (select jsonb_agg(jsonb_build_array("TeilnahmeformID", "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Teilnahmeform"),
      'Region',         (select jsonb_agg(jsonb_build_array("RegionID",        "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Region"),
      'Vorkenntnisse',  (select jsonb_agg(jsonb_build_array("VorkenntnisseID", "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Vorkenntnisse"),
      'Zielgruppe',     (select jsonb_agg(jsonb_build_array("ZielgruppeID",    "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Zielgruppe"),
      'Angebotsformat', (select jsonb_agg(jsonb_build_array("FormatID",        "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Angebotsformat"),
      'Thema',          (select jsonb_agg(jsonb_build_array("ThemaID",         "Bezeichnung") order by "Sortierung", "Bezeichnung") from public."Thema")),
    'suchwort', (select jsonb_agg(jsonb_build_array("Wort", "Filter", "Wert", "Erweitert"::int) order by "SuchwortID") from public."Suchwort"))
$$;

-- One filter change: result cards, the count behind every filter option, and the
-- "without this filter" counts for the zero-hit hint.
--   f   = {"Zielgruppe": "3", "Region": "1", "Termine": "28", ...}   ("" or missing = Alle)
--   ext = {"Region": true, ...}                                       (extended search ticks)
create function public.search_offers(f jsonb default '{}', ext jsonb default '{}') returns jsonb
language sql stable set search_path = '' as $$
  with o as materialized (select x as r from private.offer_facts x),
  hit as (select (o.r).* from o where private.ok(o.r, f, ext)),
  opts(dim, val) as (
    select 'Zielgruppe',     "ZielgruppeID"::text    from public."Zielgruppe"     union all
    select 'Thema',          "ThemaID"::text         from public."Thema"          union all
    select 'Vorkenntnisse',  "VorkenntnisseID"::text from public."Vorkenntnisse"  union all
    select 'Teilnahmeform',  "TeilnahmeformID"::text from public."Teilnahmeform"  union all
    select 'Region',         "RegionID"::text        from public."Region"         union all
    select 'Kosten',         "KostenID"::text        from public."Kosten"         union all
    select 'Angebotsformat', "FormatID"::text        from public."Angebotsformat" union all
    select 'Termine', unnest(array['28', '90', 'any']) union all
    select unnest(array['Zielgruppe','Thema','Vorkenntnisse','Teilnahmeform','Region','Kosten','Angebotsformat','Termine']), ''
  ),
  counts as (
    select p.dim, p.val,
           count(*) filter (where private.ok(o.r, f, ext, p.dim)
                              and (p.val = '' or private.matches(o.r, p.dim, p.val, coalesce((ext ->> p.dim)::boolean, false)))) as n
    from opts p cross join o
    group by p.dim, p.val
  ),
  win as (
    select case when coalesce(f ->> 'Termine', '') in ('', 'any') then 'infinity'::date
                else private.today() + (f ->> 'Termine')::int end as d
  )
  select jsonb_build_object(
    'offers', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a."AngebotID", 'anbieter', a."Anbieter", 'website', a."AngebotsWebseite",
               'beschreibung', a."Angebotsbeschreibung", 'zugang', a."Zugangsvoraussetzungen",
               'key', coalesce(nullif(trim(a."AnbieterGruppe"), ''), trim(a."Anbieter")),
               'next', h.next_termin, 'ohneZG', cardinality(h.zg) = 0, 'ohneFM', cardinality(h.fm) = 0,
               'termine', coalesce((select jsonb_agg(to_jsonb(t) order by t."Datum", t."Beginn")
                                    from private.termine t, win
                                    where t."AngebotID" = a."AngebotID" and t."Datum" between private.today() and win.d), '[]'))
             order by case when coalesce(f ->> 'Termine', '') <> '' then h.next_termin end,
                      case when (ext ->> 'Region')::boolean and coalesce(f ->> 'Region', '') <> '' then r."Sortierung" end,
                      case when (ext ->> 'Vorkenntnisse')::boolean and coalesce(f ->> 'Vorkenntnisse', '') <> '' then v."Stufe" end desc,
                      a."Anbieter" collate "C")
      from hit h
      join public."Angebot" a on a."AngebotID" = h.id
      left join public."Region" r on r."RegionID" = a."RegionID"
      left join public."Vorkenntnisse" v on v."VorkenntnisseID" = a."VorkenntnisseID"), '[]'),
    'facets', (select jsonb_object_agg(dim, vals) from (select dim, jsonb_object_agg(val, n) as vals from counts group by dim) x),
    'without', (select coalesce(jsonb_object_agg(e.key, (select count(*) from o where private.ok(o.r, f, ext, e.key))), '{}')
                from jsonb_each_text(f) e where e.value <> '')
  )
$$;

-- One offer with labels and all its events (null if not visible to the caller).
create function public.get_offer(id int) returns jsonb language sql stable set search_path = '' as $$
  select to_jsonb(a) || jsonb_build_object(
    'Kosten',        (select "Bezeichnung" from public."Kosten"        where "KostenID"        = a."KostenID"),
    'Teilnahmeform', (select "Bezeichnung" from public."Teilnahmeform" where "TeilnahmeformID" = a."TeilnahmeformID"),
    'Region',        (select "Bezeichnung" from public."Region"        where "RegionID"        = a."RegionID"),
    'Vorkenntnisse', (select "Bezeichnung" from public."Vorkenntnisse" where "VorkenntnisseID" = a."VorkenntnisseID"),
    'Zielgruppen', array(select z."Bezeichnung" from public."Angebot_Zielgruppe" x join public."Zielgruppe" z using ("ZielgruppeID")
                         where x."AngebotID" = a."AngebotID" order by z."Sortierung"),
    'Formate',     array(select z."Bezeichnung" from public."Angebot_Angebotsformat" x join public."Angebotsformat" z on z."FormatID" = x."AngebotsformatID"
                         where x."AngebotID" = a."AngebotID" order by z."Sortierung"),
    'Themen',      array(select z."Bezeichnung" from public."Angebot_Thema" x join public."Thema" z using ("ThemaID")
                         where x."AngebotID" = a."AngebotID" order by z."Sortierung"),
    'Termine', coalesce((select jsonb_agg(to_jsonb(t) order by t."Datum", t."Beginn") from private.termine t
                         where t."AngebotID" = a."AngebotID"), '[]'))
  from public."Angebot" a
  where a."AngebotID" = get_offer.id
$$;

-- Save an offer with its links and events in one transaction; returns its id.
-- o = an "Angebot" row as JSON plus "Zielgruppen", "Formate", "Themen" (id arrays) and "Termine" (rows).
-- The old row is replaced, which also drops its links and events (cascade) before the new ones go in.
create function public.save_offer(o jsonb) returns int language plpgsql set search_path = '' as $$
declare
  new_id int := coalesce((o ->> 'AngebotID')::int, nextval(pg_get_serial_sequence('public."Angebot"', 'AngebotID')));
begin
  delete from public."Angebot" where "AngebotID" = new_id;
  insert into public."Angebot"
    select (jsonb_populate_record(null::public."Angebot", o || jsonb_build_object('AngebotID', new_id))).*;
  insert into public."Angebot_Zielgruppe"     select new_id, v::int from jsonb_array_elements_text(o -> 'Zielgruppen') v;
  insert into public."Angebot_Angebotsformat" select new_id, v::int from jsonb_array_elements_text(o -> 'Formate') v;
  insert into public."Angebot_Thema"          select new_id, v::int from jsonb_array_elements_text(o -> 'Themen') v;
  perform public.import_events('{}', (select coalesce(jsonb_agg(e || jsonb_build_object('AngebotID', new_id)), '[]')
                                      from jsonb_array_elements(o -> 'Termine') e));
  return new_id;
end $$;

-- Add and remove events in one transaction (event import by hand, nightly scraper).
create function public.import_events(remove int[] default '{}', add jsonb default '[]') returns jsonb
language sql set search_path = '' as $$
  with d as (delete from public."Termin" where "TerminID" = any(remove) returning 1),
  i as (
    insert into public."Termin" ("AngebotID", "Titel", "Datum", "Beginn", "Ende", "TeilnahmeformID", "Ort",
                                 "FormatID", "KostenID", "Anmeldung", "Link", "Beschreibung")
    select "AngebotID", "Titel", "Datum", "Beginn", "Ende", "TeilnahmeformID", "Ort",
           "FormatID", "KostenID", "Anmeldung", "Link", "Beschreibung"
    from jsonb_populate_recordset(null::public."Termin", add)
    returning 1)
  select jsonb_build_object('added', (select count(*) from i), 'removed', (select count(*) from d))
$$;

revoke execute on function public.save_offer(jsonb), public.import_events(int[], jsonb) from public, anon;
grant execute on function public.save_offer(jsonb), public.import_events(int[], jsonb) to authenticated, service_role;

grant select on all tables in schema private to anon, authenticated;
