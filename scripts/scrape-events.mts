// Reads each offer's pages and extracts upcoming events into src/data/events.json, keyed by offer id.
// Run: npm run events   (needs OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local)
// The AI only extracts; every event is dropped unless its title is on the page with its date close by
// (see extract-events.mts).
import { readFileSync, writeFileSync } from "node:fs";
import { aiModel } from "../src/lib/ai.ts";
import { SOURCES } from "../src/data/sources.ts";
import { scrape, norm, berlinToday, type Event } from "./extract-events.mts";
import { closeBrowser } from "./page-text.mts";

if (!aiModel()) throw new Error("Set OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local");
const { offers, providerById } = await import("../src/data/catalog.ts");
const today = berlinToday();
const file = new URL("../src/data/events.json", import.meta.url);
type Entry = { source: string; checked: string; events: Event[] };
const previous: Record<string, Entry> = JSON.parse(readFileSync(file, "utf8"));
const out: Record<string, Entry> = {};

// Each page is read once, even when several offers share it (e.g. the AIM homepage).
const pages = new Map<string, Promise<Event[]>>();
const page = (name: string, url: string) => {
  if (!pages.has(url)) pages.set(url, scrape(name, url, today).then((p) => p.events));
  return pages.get(url)!;
};

await Promise.all(Object.entries(SOURCES).map(async ([offerId, urls]) => {
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) return console.log(`${offerId.padEnd(24)} skipped: not in catalog`);
  const name = providerById[offer.provider].name;
  const results = await Promise.allSettled(urls.map((u) => page(name, u)));
  const failed = results.flatMap((r, i) => (r.status === "rejected" ? [`${urls[i]}: ${(r.reason as Error).message}`] : []));
  if (failed.length === urls.length) {
    // Every page failed: keep the last good result rather than dropping the offer's dates.
    if (previous[offerId]) out[offerId] = previous[offerId];
    return console.log(`${offerId.padEnd(24)} failed (${failed.join("; ")})${previous[offerId] ? ", kept previous" : ""}`);
  }
  const seen = new Set<string>();
  const events = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((e) => !seen.has(e.date + norm(e.title)) && seen.add(e.date + norm(e.title)))
    .sort((a, b) => a.date.localeCompare(b.date));
  out[offerId] = { source: urls[0], checked: today, events };
  console.log(`${offerId.padEnd(24)} ${events.length} events${failed.length ? ` (failed: ${failed.join("; ")})` : ""}`);
}));
await closeBrowser();
writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
