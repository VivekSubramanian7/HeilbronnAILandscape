// Reads each offer's pages and extracts upcoming events into src/data/events.json, keyed by offer id.
// Run: npm run events   (needs OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local)
// The AI only extracts; every event is dropped unless its title and date are literally on the page
// and its link is one of the page's own links.
import { readFileSync, writeFileSync } from "node:fs";
import { generateText, Output } from "ai";
import { z } from "zod";
import { aiModel } from "../src/lib/ai.ts";

// Offer id → pages to read. First link per offer comes from LernKompass_Daten_20261007.ods (institute + link per offer);
// later links are the providers' dedicated event pages, kept from the earlier per-provider list.
// Not in the sheet's list on purpose: KI-Campus hub for companies/administration ("always the same page"),
// Kursnet and appliedAI consulting (no matching offer in the catalog).
const SOURCES: Record<string, string[]> = {
  "vhs-ki-gespraeche": ["https://www.vhs-heilbronn.de/heilbronner-ki-gespraeche/"],
  "vhs-kurse": ["https://www.vhs-heilbronn.de/programm/edv-internet-digitale-medien-2/", "https://www.vhs-heilbronn.de/kurssuche/"],
  "exp-mitmachen": ["https://www.experimenta.science/", "https://www.experimenta.science/besuchen/veranstaltungen/"],
  "exp-ki-pavillon": ["https://www.experimenta.science/ki/"],
  "exp-jfz-kurse": ["https://jfz.experimenta.science/"],
  stabi: ["https://stadtbibliothek.heilbronn.de/stadtbibliothek-heilbronn.html", "https://stadtbibliothek.heilbronn.de/stadtbibliothek-heilbronn/veranstaltungen.html"],
  "kic-kurse": ["https://ki-campus.org/"],
  "kic-weiterbildung": ["https://ki-campus.org/zielgruppen/unternehmen"],
  "kic-hub-regional": ["https://ki-campus.org/ueber-uns/hubs/hub-bw"],
  "aim-paedagogen": [
    "https://www.aim-akademie.org/kurse?kathaupt=18&suchesetzen=false&kfs_sonderrubrik=1272",
    "https://www.aim-akademie.org/kurse?kathaupt=18&suchesetzen=false&kfs_sonderrubrik=1263",
  ],
  "aim-kinder": ["https://www.aim-akademie.org/"],
  "aim-eltern": ["https://www.aim-akademie.org/"],
  "hhn-studium": ["https://www.hs-heilbronn.de/de", "https://www.hs-heilbronn.de/de/veranstaltungskalender"],
  "hhn-jugend": ["https://www.hs-heilbronn.de/de/jugendliche-und-eltern"],
  "hhn-schulen": ["https://www.hs-heilbronn.de/de/schulen-und-bildungstraeger"],
  "senioren-weiterbildung": ["https://ki-und-alter.de/ki-lernort/seniorenbuero-heilbronn/"],
  "senioren-beratung": ["https://senioren-fuer-andere.de/"],
  "tum-events": ["https://chn.tum.de/de/events"],
  "tum-ai-pioneers": ["https://ai-pioneers.io/"],
  "aai-online": ["https://www.appliedai-institute.de/", "https://www.appliedai-institute.de/community"],
  "aai-praesenz": ["https://www.appliedai-institute.de/community/aai-studio-heilbronn/", "https://www.appliedai-institute.de/community/events/"],
  "aai-meetup": ["https://share-eu1.hsforms.com/1EPFsVkYiSYOIk-zDEiCvRw2d7pp1"],
  "fh-quanten": ["https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-angewandte-quanten-ki.html"],
  "ba-seminare": ["https://web.arbeitsagentur.de/vermittlung/vdb-ui/pc/veranstaltungen/uebersicht?art=SEMINAR"],
  "42": ["https://www.42heilbronn.de/de/"],
  "uih-workshops": ["https://urbaninnovationhub.de/", "https://urbaninnovationhub.de/termine/"],
  "hoh-kinder": ["https://innovationsregion.de/"],
  "hoh-weiterbildung": ["https://innovationsregion.de/projektekurse/kurse/"],
  // Providers not in the sheet: their event pages from the earlier list.
  aitraqc: ["https://ai-traqc.de/events"],
  startupcity: ["https://startupcity-heilbronn.de/events/"],
  woment: ["https://www.cosmos-hn.de/veranstaltungen/"],
};

export type Event = { title: string; date: string; time: string | null; location: string | null; url: string };

const schema = z.object({
  events: z.array(z.object({
    title: z.string().describe("exactly as written on the page"),
    date: z.string().describe("start date as YYYY-MM-DD"),
    time: z.string().nullable().describe("start time HH:MM if given"),
    location: z.string().nullable().describe("venue or 'Online' if given"),
    url: z.string().nullable().describe("the event's link, copied exactly from the (link: …) next to it"),
  })),
});

const MONTHS = ["januar|january|jan", "februar|february|feb", "märz|maerz|march|mär|mar", "april|apr", "mai|may", "juni|june|jun", "juli|july|jul", "august|aug", "september|sept|sep", "oktober|october|okt|oct", "november|nov", "dezember|december|dez|dec"];

// Page text with links kept inline, so the model can cite them.
function pageText(html: string, base: string) {
  const links = new Set<string>();
  const text = html
    .replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<a\b[^>]*href="([^"#][^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
      try { const u = new URL(href.replace(/&amp;/g, "&"), base).href; links.add(u); return ` ${inner} (link: ${u}) `; } catch { return inner; }
    })
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#8211;|&ndash;/g, "–").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/\s+/g, " ");
  return { text, links };
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// The date must appear on the page as 6.10. / 06.10.2026 / 2026-10-06 / "6. Oktober" / "October 6".
function dateOnPage(iso: string, text: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const mon = MONTHS[m - 1];
  return [
    new RegExp(`\\b0?${d}\\.\\s?0?${m}\\.`),
    new RegExp(`\\b${iso}\\b`),
    new RegExp(`\\b0?${d}\\.?\\s+(${mon})\\b`, "i"),
    new RegExp(`\\b(${mon})\\.?\\s+0?${d}\\b`, "i"),
  ].some((re) => re.test(text)) && (!/\b20\d\d\b/.test(text) || text.includes(String(y)) || y === new Date().getFullYear());
}

// A link counts only if it follows right after the event's title (not a shared PDF elsewhere on the page).
function nearTitle(title: string, link: string, text: string) {
  const i = text.toLowerCase().indexOf(title.toLowerCase().slice(0, 40));
  return i >= 0 && text.slice(i, i + title.length + 300).includes(`(link: ${link})`);
}

async function scrape(name: string, url: string, today: string): Promise<Event[]> {
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 LearningCompassPilot/0.1" }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { text, links } = pageText(await res.text(), res.url);
  const { output } = await generateText({
    model: aiModel()!,
    system: `Extract upcoming events, courses and dates from this web page of "${name}". Today is ${today}.
Only list events whose title and start date are written on the page. Never guess or complete missing data. If there are none, return an empty list.`,
    prompt: text.slice(0, 60000), // ponytail: truncates long pages; paginate if a provider's list is cut off
    output: Output.object({ schema }),
  });
  const page = norm(text);
  return output.events
    .filter((e) => /^\d{4}-\d\d-\d\d$/.test(e.date) && e.date >= today)
    .filter((e) => page.includes(norm(e.title)) && dateOnPage(e.date, text))
    .map((e) => ({ ...e, url: e.url && links.has(e.url) && nearTitle(e.title, e.url, text) ? e.url : url }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

if (!aiModel()) throw new Error("Set OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local");
const { offers, providerById } = await import("../src/data/catalog.ts");
const today = new Date().toISOString().slice(0, 10);
const file = new URL("../src/data/events.json", import.meta.url);
type Entry = { source: string; checked: string; events: Event[] };
const previous: Record<string, Entry> = JSON.parse(readFileSync(file, "utf8"));
const out: Record<string, Entry> = {};

// Each page is read once, even when several offers share it (e.g. the AIM homepage).
const pages = new Map<string, Promise<Event[]>>();
const page = (name: string, url: string) => {
  if (!pages.has(url)) pages.set(url, scrape(name, url, today));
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
writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
