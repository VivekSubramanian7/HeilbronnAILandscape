-- Filter "Region": remove the value "Hohenlohe" (wish of Uli, 23.12.2026 – the value was not helpful:
-- only one offer used it, so a strict search for it found next to nothing).
-- Everything that pointed to Hohenlohe moves one level up, to "Region Heilbronn-Franken":
--   1. offers with Region = Hohenlohe (in the data of 30.11.2026: Nr. 73 Innovationsregion Hohenlohe)
--   2. the search-help words that set Region = Hohenlohe (hohenlohe*, Öhringen, Künzelsau, Kupferzell, Neuenstein)
--   3. any region that names Hohenlohe as its parent (none known)
-- Matched by name, not by ID, so it works whatever IDs the database holds. Does nothing if Hohenlohe is gone already.
do $$
declare
  alt int;
  neu int;
begin
  select "RegionID" into alt from public."Region" where "Bezeichnung" = 'Hohenlohe';
  if alt is null then
    return;
  end if;
  select "RegionID" into neu from public."Region" where "Bezeichnung" = 'Region Heilbronn-Franken';
  if neu is null then
    raise exception 'Region "Region Heilbronn-Franken" not found – Hohenlohe left unchanged';
  end if;

  update public."Angebot"  set "RegionID" = neu where "RegionID" = alt;
  update public."Suchwort" set "Wert" = neu::text where "Filter" = 'Region' and "Wert" = alt::text;
  update public."Region"   set "UebergeordneteRegionID" = neu where "UebergeordneteRegionID" = alt;
  delete from public."Region" where "RegionID" = alt;
end $$;
