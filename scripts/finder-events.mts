// Nightly: reads the providers' pages (SOURCES) and updates the Angebotsfinder's events in Supabase.
// Only events marked "Automatisch" are ever removed, and only when their title and date are gone from every
// page of the offer; events editors entered stay. If any page of an offer fails, that offer only gains events.
// The run fails (and GitHub sends an email) when half the pages or more could not be read, e.g. an expired AI key.
// Run: npm run finder-events   (needs SUPABASE_URL, SUPABASE_SECRET_KEY and OPENAI_API_KEY or AI_GATEWAY_API_KEY)
import { aiModel } from "../src/lib/ai.ts";
import { SOURCES, FINDER_OFFERS } from "../src/data/sources.ts";
import { scrape, check, norm, berlinToday, type Event } from "./extract-events.mts";
import { closeBrowser } from "./page-text.mts";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !aiModel()) throw new Error("Set SUPABASE_URL, SUPABASE_SECRET_KEY and an AI key");

const db = async (path: string, body?: unknown) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { apikey: SUPABASE_SECRET_KEY, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${await r.text()}`);
  return r.json();
};

type Termin = { TerminID: number; AngebotID: number; Datum: string; Titel: string | null; Automatisch: boolean };
type Angebot = { AngebotID: number; Anbieter: string; Angebotsbeschreibung: string | null };
const today = berlinToday();
const key = (date: string, title: string | null) => date + " " + norm(title ?? "");

const urlsById = new Map<number, Set<string>>();
for (const [offer, id] of Object.entries(FINDER_OFFERS))
  for (const u of SOURCES[offer] ?? []) (urlsById.get(id) ?? urlsById.set(id, new Set()).get(id)!).add(u);
const ids = [...urlsById.keys()].join(",");
const offers = new Map<number, Angebot>((await db(`Angebot?select=AngebotID,Anbieter,Angebotsbeschreibung&AngebotID=in.(${ids})`)).map((a: Angebot) => [a.AngebotID, a]));
const upcoming: Termin[] = await db(`Termin?select=TerminID,AngebotID,Datum,Titel,Automatisch&Datum=gte.${today}&AngebotID=in.(${ids})`);

type Row = { id: number; offer: string; found?: number; added?: number; removed?: number; note?: string };
const remove: number[] = [], add: object[] = [], report: Row[] = [];
let pages = 0, failedPages = 0;

await Promise.all([...urlsById].map(async ([id, set]) => {
  const offer = offers.get(id), urls = [...set];
  if (!offer) return report.push({ id, offer: "not in the database" });
  // The offer's own description keeps out the rest of a provider's programme (e.g. theatre shows on a science centre's page).
  const scope = `${offer.Anbieter}: ${(offer.Angebotsbeschreibung ?? "").slice(0, 400)}`;
  const results = await Promise.allSettled(urls.map((u) => scrape(offer.Anbieter, u, today, scope)));
  const read = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const failed = results.flatMap((r, i) => (r.status === "rejected" ? [`${urls[i]}: ${String((r.reason as Error).message).split("\n")[0].slice(0, 120)}`] : []));
  pages += urls.length; failedPages += failed.length;

  const found = new Map<string, Event>();
  for (const page of read) for (const e of page.events) found.set(key(e.date, e.title), e);
  const mine = upcoming.filter((t) => t.AngebotID === id);
  // Removed only if the AI missed it and its title with date is really gone from every page: a model
  // overlooking an event one night must not make it vanish.
  const stillThere = (t: Termin) => read.some((p) => check({ title: t.Titel ?? "", date: t.Datum, url: null }, p.text, p.links));
  const gone = failed.length ? [] : mine.filter((t) => t.Automatisch && !found.has(key(t.Datum, t.Titel)) && !stillThere(t));
  const known = new Set(mine.map((t) => key(t.Datum, t.Titel)));
  const fresh = [...found].filter(([k]) => !known.has(k)).map(([, e]) => ({
    AngebotID: id, Titel: e.title, Datum: e.date, Beginn: e.time, Ort: e.location, Link: e.url, Automatisch: true,
  }));
  remove.push(...gone.map((t) => t.TerminID));
  add.push(...fresh);
  report.push({ id, offer: offer.Anbieter.slice(0, 34), found: found.size, added: fresh.length, removed: gone.length,
    note: [...failed, ...read.filter((p) => p.cut).map(() => "page cut, too long")].join("; ") });
}));

await closeBrowser();
console.table(report.sort((a, b) => a.id - b.id));
console.log(remove.length || add.length ? await db("rpc/import_events", { remove, add }) : "No changes.");
if (failedPages * 2 >= pages) {
  console.error(`${failedPages} of ${pages} pages could not be read. Check the AI key and the network.`);
  process.exitCode = 1;
}
