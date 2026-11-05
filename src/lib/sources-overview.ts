import { offers, providers } from "@/data/catalog";
import events from "@/data/events.json";
import { SOURCES } from "@/data/sources";
import { dict } from "@/lib/i18n";

// What the solution really uses, per provider and offer, read from the same data the app and the scraper run on.
// Server-only, because of SOURCES: client code may import the type below, nothing else.
export function sourcesOverview(today: string) {
  const t = dict("de");
  const scraped = events as Record<string, { checked: string; events: { date: string }[] }>;
  return providers.map((p) => ({
    id: p.id,
    name: p.name,
    url: p.url,
    offers: offers.filter((o) => o.provider === p.id).map((o) => ({
      id: o.id,
      title: o.title,
      url: o.url ?? p.url,
      tags: o.tags,
      topics: o.topics.map((x) => t.TOPICS[x]),
      audiences: o.audiences.map((x) => t.AUDIENCES[x]),
      eventPages: SOURCES[o.id] ?? [],
      checked: scraped[o.id]?.checked ?? null,
      upcoming: scraped[o.id]?.events.filter((e) => e.date >= today).length ?? 0,
    })),
  }));
}

export type SourcesOverview = ReturnType<typeof sourcesOverview>;
