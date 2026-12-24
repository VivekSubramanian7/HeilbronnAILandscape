# heilbronnerwissenskompass – KI- & Quanten-Ökosystem Heilbronn-Franken

heilbronnerwissenskompass (built on Uli's Angebotsfinder), running on one Supabase database. The site is exported as static files (`npm run build` → `out/`)
and hosted on IONOS web hosting at https://heilbronnerwissenskompass.de. Vercel still deploys it too.

- **The page:** `public/finder/index.html`, served as the home page (`/`, also `/finder`). Static hosting has no rewrites,
  so the build copies it to `out/index.html` (`scripts/static-home.mts`); `npm run dev` rewrites `/` to it instead. Visitors get the read-only version;
  editors open `/?pflege` and sign in (Supabase account with `app_metadata.role = "editor"`).
- **Legal pages:** `/impressum` and `/datenschutz` (`src/app`), drafts with placeholders in [brackets].
- **Database:** `supabase/migrations` – tables, row-level security and the functions the page calls
  (`app_start`, `search_offers`, `get_offer`, `save_offer`, `import_events`). `supabase/seed.sql` holds contact data and is not in git.
- **Nightly events:** `.github/workflows/finder-events.yml` runs `scripts/finder-events.mts`, which reads the providers' pages in
  `src/data/sources.ts` and adds or removes events marked "Automatisch". Events entered by editors are never removed.
  Needs repository variable `SUPABASE_URL` and secrets `SUPABASE_SECRET_KEY` and `AI_GATEWAY_API_KEY`.
- **Deploy:** every push to `main` runs `.github/workflows/deploy-ionos.yml`, which builds the site and uploads it over SFTP
  (`scripts/upload-ionos.sh`; adds and overwrites files, never deletes). Needs secrets `IONOS_SFTP_USER` and `IONOS_SFTP_PASSWORD`,
  and repository variable `IONOS_SFTP_DIR` if the domain's web space folder is not `Heilbronnerwissenskompass`.

## Local

```bash
npm install
npm run dev
```

`npm test` checks the page reader the nightly import uses.
