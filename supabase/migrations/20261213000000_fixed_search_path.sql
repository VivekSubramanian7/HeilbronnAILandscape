-- Supabase security advisor: helper functions get a fixed search_path, so no object on the caller's path can
-- stand in for the ones they use. private.matches and private.ok are left as they are: a SET clause stops
-- Postgres from inlining them into search_offers, which runs them for every offer and filter option. They
-- live in the private schema, which callers cannot create objects in.
alter function private.is_editor() set search_path = '';
alter function private.touch() set search_path = '';
alter function private.today() set search_path = '';
