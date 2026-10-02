// Reads each provider's events page and extracts upcoming events into src/data/events.json.
// Run: npm run events   (needs OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local)
// The AI only extracts; every event is dropped unless its title and date are literally on the page
// and its link is one of the page's own links.
import { writeFileSync } from "node:fs";
import { generateText, Output } from "ai";
import { z } from "zod";
import { aiModel } from "../src/lib/ai.ts";

const SOURCES: Record<string, string> = {
  vhs: "https://www.vhs-heilbronn.de/kurssuche/",
  experimenta: "https://www.experimenta.science/besuchen/veranstaltungen/",
  stadtbibliothek: "https://stadtbibliothek.heilbronn.de/stadtbibliothek-heilbronn/veranstaltungen.html",
  uih: "https://urbaninnovationhub.de/termine/",
  hhn: "https://www.hs-heilbronn.de/de/veranstaltungskalender",
  tum: "https://chn.tum.de/de/events",
  appliedai: "https://www.appliedai-institute.de/community/events/",
  aitraqc: "https://ai-traqc.de/events",
  startupcity: "https://startupcity-heilbronn.de/events/",
  woment: "https://www.cosmos-hn.de/veranstaltungen/",
  hohenlohe: "https://innovationsregion.de/projektekurse/kurse/",
};
// Not scraped: ki-und-alter.de and ki-campus.org/termine list nationwide partner events, not the provider's own.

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

async function scrape(provider: string, url: string, today: string): Promise<Event[]> {
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 LearningCompassPilot/0.1" }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { text, links } = pageText(await res.text(), res.url);
  const { output } = await generateText({
    model: aiModel()!,
    system: `Extract upcoming events, courses and dates from this web page of "${provider}". Today is ${today}.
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
const today = new Date().toISOString().slice(0, 10);
const out: Record<string, { source: string; checked: string; events: Event[] }> = {};
await Promise.all(Object.entries(SOURCES).map(async ([provider, source]) => {
  try {
    out[provider] = { source, checked: today, events: await scrape(provider, source, today) };
    console.log(`${provider.padEnd(16)} ${out[provider].events.length} events`);
  } catch (e) {
    console.log(`${provider.padEnd(16)} failed: ${(e as Error).message}`);
  }
}));
writeFileSync(new URL("../src/data/events.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
