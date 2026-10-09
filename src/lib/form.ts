import type { Audience, Format, Region, Topic } from "@/data/catalog";
import { emptyFilters, search, type Filters, type Hit } from "@/lib/search";

export const ANY = "any";

// The classic form holds one value per field; "any" means no filter.
export type Form = { audience: string; topic: string; level: string; format: string; region: string; cost: string };
export const emptyForm: Form = { audience: ANY, topic: ANY, level: ANY, format: ANY, region: ANY, cost: ANY };

export function formToFilters(f: Form): Filters {
  return {
    ...emptyFilters(),
    audiences: f.audience === ANY ? [] : [f.audience as Audience],
    topics: f.topic === ANY ? [] : [f.topic as Topic],
    maxLevel: f.level === ANY ? null : Number(f.level),
    format: f.format === ANY ? null : (f.format as Format),
    region: f.region === ANY ? null : (f.region as Region),
    cost: f.cost === ANY ? null : "kostenlos",
  };
}

// Shows what the AI understood in the form so the user can adjust and re-run (one value per field fits the form).
export function filtersToForm(f: Filters): Form {
  return {
    audience: f.audiences[0] ?? ANY,
    topic: f.topics[0] ?? ANY,
    level: f.maxLevel === null ? ANY : String(f.maxLevel),
    format: f.format ?? ANY,
    region: f.region ?? ANY,
    cost: f.cost ? "kostenlos" : ANY,
  };
}

// Results for interpreted filters. Keywords are guesses; if they rule everything out, fall back to the other filters.
export function searchInterpreted(raw: Partial<Filters>): { filters: Filters; hits: Hit[] } {
  const filters: Filters = { ...emptyFilters(), ...raw };
  const hits = search(filters);
  if (hits.length || !filters.keywords.length) return { filters, hits };
  const relaxed = { ...filters, keywords: [] };
  return { filters: relaxed, hits: search(relaxed) };
}
