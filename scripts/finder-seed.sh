#!/bin/sh
# Turn an Angebotsfinder SQLite file into supabase/seed.sql (one-time data move).
# Usage: scripts/finder-seed.sh path/to/angebotsfinder.sqlite > supabase/seed.sql
set -eu
db="$1"
for t in Kosten Teilnahmeform Region Vorkenntnisse Zielgruppe Angebotsformat Thema \
         Angebot Angebot_Zielgruppe Angebot_Angebotsformat Angebot_Thema Termin Suchwort Info; do
  # Only the file's own columns, so columns added in Postgres (e.g. Termin."Automatisch") keep their defaults.
  c=$(sqlite3 "$db" "select group_concat('\"' || name || '\"', ',') from pragma_table_info('$t')")
  printf 'insert into public."%s" (%s) select %s from json_populate_recordset(null::public."%s", $j$%s$j$);\n' \
    "$t" "$c" "$c" "$t" "$(sqlite3 -json "$db" "select * from \"$t\"")"
done
for t in Angebot:AngebotID Termin:TerminID Suchwort:SuchwortID; do
  printf "select setval(pg_get_serial_sequence('public.\"%s\"', '%s'), max(\"%s\")) from public.\"%s\";\n" \
    "${t%%:*}" "${t##*:}" "${t##*:}" "${t%%:*}"
done
