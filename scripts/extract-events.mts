// Reads one web page and returns the upcoming events written on it. Shared by scrape-events.mts (pilot)
// and finder-events.mts (Angebotsfinder). The AI only extracts; an event is dropped unless its title is on
// the page with its date close by, and its link is one of the page's own links next to that title.
import { generateText, Output } from "ai";
import { z } from "zod";
import { aiModel } from "../src/lib/ai.ts";
import { readPage } from "./page-text.mts";

export type Event = { title: string; date: string; time: string | null; location: string | null; url: string };

const schema = z.object({
  events: z.array(z.object({
    title: z.string().describe("exactly as written on the page"),
    date: z.string().describe("start date as YYYY-MM-DD; for a series, one entry per date"),
    time: z.string().nullable().describe("start time HH:MM if given"),
    location: z.string().nullable().describe("venue or 'Online' if given"),
    url: z.string().nullable().describe("the event's link, copied exactly from the (link: …) next to it"),
  })),
});

const MONTHS = ["januar|january|jan", "februar|february|feb", "märz|maerz|march|mär|mar", "april|apr", "mai|may", "juni|june|jun", "juli|july|jul", "august|aug", "september|sept|sep", "oktober|october|okt|oct", "november|nov", "dezember|december|dez|dec"];
const CHUNK = 40_000, MAX_CHUNKS = 8;   // ~10k tokens a call; longer pages are read in parts

export const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const berlinToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

// Where the title is written on the page, ignoring case, punctuation and line breaks.
function titleSpans(title: string, text: string) {
  const words = title.match(/[\p{L}\p{N}]+/gu);
  if (!words) return [];
  const re = new RegExp(words.join("[^\\p{L}\\p{N}]+"), "giu");
  return [...text.matchAll(re)].map((m) => [m.index, m.index + m[0].length]);
}

// The date as people write it: 6.10. / 06.10.2026 / 2026-10-06 / 6. Okt. 2026 / Oct 6, 2026. A written year
// must be the right one; without one, only this year or next counts (a December page lists January).
function hasDate(iso: string, text: string) {
  const [y, m, d] = iso.split("-").map(Number), mon = MONTHS[m - 1], thisYear = +berlinToday().slice(0, 4);
  return [
    new RegExp(`(?<![\\d.])0?${d}\\.\\s?0?${m}\\.(?:\\s?(\\d{4})(?!\\d)|(\\d\\d)(?![\\d:]))?`, "g"),
    new RegExp(`(?<!\\d)0?${d}\\.?\\s+(?:${mon})\\.?(?:\\s+(\\d{4}))?(?![\\p{L}])`, "giu"),
    new RegExp(`(?<![\\p{L}])(?:${mon})\\.?\\s+0?${d}(?:st|nd|rd|th)?(?!\\d)(?:,?\\s+(\\d{4}))?`, "giu"),
  ].some((re) => [...text.matchAll(re)].some(([, y4, y2]) =>
    y4 ? +y4 === y : y2 ? +y2 === y % 100 : y === thisYear || y === thisYear + 1))
    || text.includes(iso);
}

// An event counts if its title is on the page with its date within a few lines; a link counts if it is
// one of the page's own and follows that title (not a shared PDF elsewhere on the page).
export function check(e: { title: string; date: string; url: string | null }, text: string, links: Set<string>) {
  const spans = titleSpans(e.title, text).filter(([a, b]) => hasDate(e.date, text.slice(Math.max(0, a - 300), b + 600)));
  if (!spans.length) return null;
  const url = e.url && links.has(e.url) && spans.some(([a, b]) => text.slice(a, b + 800).includes(`(link: ${e.url})`)) ? e.url : null;
  return { url };
}

// Parts end at a line break and overlap a little, so an event on a cut is whole in one of them.
function chunks(text: string) {
  const parts: string[] = [];
  let i = 0;
  while (i < text.length && parts.length < MAX_CHUNKS) {
    const nl = text.lastIndexOf("\n", i + CHUNK);
    const end = i + CHUNK >= text.length ? text.length : nl > i + CHUNK / 2 ? nl : i + CHUNK;
    parts.push(text.slice(Math.max(0, i - 1500), end));
    i = end;
  }
  return { parts, cut: i < text.length };
}

// scope: what the offer is about; events on the page that belong to something else are left out.
export async function scrape(name: string, url: string, today: string, scope?: string) {
  const { text, links } = await readPage(url);
  const { parts, cut } = chunks(text);
  const outputs = await Promise.all(parts.map((part) => generateText({
    model: aiModel()!,
    temperature: 0,
    maxOutputTokens: 16_000,
    system: `Extract upcoming events, courses and dates from this web page of "${name}". Today is ${today}.
${scope ? `Only events that belong to this offer: ${scope}\n` : ""}Only list events whose title and start date are written on the page. Never guess or complete missing data. If there are none, return an empty list.`,
    prompt: part,
    output: Output.object({ schema }),
  })));
  const last = new Date(Date.parse(today) + 548 * 864e5).toISOString().slice(0, 10);   // 18 months ahead
  const seen = new Set<string>(), events: Event[] = [];
  for (const e of outputs.flatMap((o) => o.output.events)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(e.date) || e.date < today || e.date > last || seen.has(e.date + norm(e.title))) continue;
    const ok = check(e, text, links);
    if (!ok) continue;
    seen.add(e.date + norm(e.title));
    events.push({ title: e.title.trim(), date: e.date, time: /^\d\d:\d\d$/.test(e.time ?? "") ? e.time : null, location: e.location, url: ok.url ?? url });
  }
  return { events: events.sort((a, b) => a.date.localeCompare(b.date)), text, links, cut };
}
