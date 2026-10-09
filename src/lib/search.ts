import {
  AUDIENCES, COSTS, FORMATS, REGIONS, TOPICS, offers, providerById,
  type Audience, type Cost, type Format, type Offer, type Provider, type Region, type Topic,
} from "@/data/catalog";
import events from "@/data/events.json";

// Scraped event titles per offer, so a keyword like "Schlaue Mittagspause" finds its offer.
const eventText: Record<string, string> = Object.fromEntries(
  Object.entries(events as Record<string, { events: { title: string }[] }>).map(([id, e]) => [id, e.events.map((x) => x.title).join(" ")]),
);

export type Filters = {
  audiences: Audience[];
  maxLevel: number | null; // 0..3
  cost: Cost | null; // only "kostenlos" is a meaningful filter; others show all
  format: Format | null;
  region: Region | null;
  topics: Topic[];
  keywords: string[];
};

export const emptyFilters = (): Filters => ({
  audiences: [], maxLevel: null, cost: null, format: null, region: null, topics: [], keywords: [],
});

export type Hit = { offer: Offer; provider: Provider; score: number; reasons: string[] };

const norm = (s: string) => umlautless(s);

export function search(f: Filters): Hit[] {
  const hits: Hit[] = [];
  for (const offer of offers) {
    const provider = providerById[offer.provider];
    const region = offer.format === "online" ? "online" : (offer.region ?? provider.region);
    const reasons: string[] = [];
    let score = 0;

    if (f.audiences.length) {
      const match = f.audiences.filter((a) => offer.audiences.includes(a));
      // "Everyone" offers are open to every audience.
      if (!match.length && !offer.audiences.includes("oeffentlichkeit")) continue;
      score += match.length * 4;
      reasons.push(match.length ? `${match.map((a) => AUDIENCES[a]).join(", ")}` : "Open to everyone");
    }
    if (f.maxLevel !== null) {
      if (offer.level > f.maxLevel) continue;
      reasons.push("Suitable level");
    }
    if (f.cost === "kostenlos") {
      if (offer.cost !== "kostenlos" && offer.cost !== "teils") continue;
      reasons.push(offer.cost === "kostenlos" ? "Free" : "Partly free");
    }
    if (f.format) {
      if (offer.format !== f.format) continue;
      reasons.push(FORMATS[f.format]);
    }
    if (f.region) {
      if (region !== f.region && region !== "online") continue;
      reasons.push(region === "online" ? "Available online" : REGIONS[f.region]);
    }

    if (f.topics.length) {
      const match = f.topics.filter((t) => offer.topics.includes(t));
      if (!match.length) continue;
      score += match.length * 3;
      reasons.push(`${match.map((t) => TOPICS[t]).join(", ")}`);
    }
    if (f.keywords.length) {
      const hay = norm([offer.title, offer.description, ...offer.tags, provider.name, provider.description, eventText[offer.id] ?? ""].join(" "));
      const match = f.keywords.filter((k) => k.length > 2 && hay.includes(norm(k)));
      if (!match.length) continue; // a keyword narrows the list, it doesn't just reorder it
      // Matches in the offer itself beat matches only in the provider text or its events.
      const own = norm([offer.title, ...offer.tags].join(" "));
      score += match.length * 2 + match.filter((k) => own.includes(norm(k))).length * 3;
      reasons.push(`“${match.join("”, “")}”`);
    }
    score += reasons.length;
    hits.push({ offer, provider, score, reasons });
  }
  // Equally good matches: offers with upcoming dates first, then the easier level.
  const today = new Date().toISOString().slice(0, 10);
  const dated = (h: Hit) => Number((events as Record<string, { events: { date: string }[] }>)[h.offer.id]?.events.some((e) => e.date >= today) ?? false);
  return hits.sort((a, b) => b.score - a.score || dated(b) - dated(a) || a.offer.level - b.offer.level);
}

// ---- Offline parser (used when no AI key is configured) --------------------

const RULES: [RegExp, Partial<Filters>][] = [
  // German and English patterns side by side; input is lower-cased with umlauts spelled out.
  [/kind|kita|grundsch|child|kids?\b|daughter|\bson\b|nursery|primary school/, { audiences: ["kinder"] }],
  [/jugend|schuel|teen|pupil/, { audiences: ["jugendliche"] }],
  [/eltern|parent/, { audiences: ["eltern"] }],
  [/\b(6[5-9]|[7-9][0-9]) ?(jahre|years)|\b(ist|is) (6[5-9]|[7-9][0-9])\b/, { audiences: ["senioren"], maxLevel: 0 }],
  [/lehrer|lehrkra|paedagog|erzieh|teacher|educator/, { audiences: ["paedagogen"] }],
  [/senior|rentner|aelter|oma|opa|ruhestand|retire|elderly|grandm|grandp|pension/, { audiences: ["senioren"] }],
  [/frau|weiblich|female|\bwom[ae]n\b/, { audiences: ["frauen"] }],
  [/student|studier/, { audiences: ["studierende"] }],
  [/arbeitslos|arbeitsuch|jobverlust|verlor|entlass|gekuendigt|kuendigung|umschul|quereinst|neuorient|unemploy|lost my job|laid off|redundan|job ?seek|looking for (a )?job|looking for work|career change|retrain/, { audiences: ["arbeitnehmer"], topics: ["karriere"] }],
  [/fachkraft|fachkraefte|ingenieur|mitarbeit|engineer|employee|professional/, { audiences: ["fachkraefte"] }],
  [/fuehrung|manager|executive/, { audiences: ["fuehrungskraefte"] }],
  [/unternehm|firma|betrieb|kmu|mittelstand|company|business|\bsmes?\b|\bfirm\b|employer/, { audiences: ["unternehmen"] }],
  [/gruend|startup|start-up|selbststaend|founder|start a business|own business/, { audiences: ["gruender"], topics: ["gruendung"] }],
  [/verwaltung|behoerde|kommune|administration|municipal|public sector/, { audiences: ["verwaltung"] }],
  [/auto|zuliefer|fahrzeug|\bcars?\b|supplier|vehicle/, { topics: ["transformation"] }],
  [/programm|coding|coden|\bcode\b|python|software|entwickl|developer/, { topics: ["programmierung"] }],
  [/quant/, { topics: ["quanten"] }],
  [/robot/, { topics: ["robotik"] }],
  [/cyber|sicherheit|security/, { topics: ["cybersicherheit"] }],
  [/foerder|finanzier|zuschuss|stipend|funding|grant|financ|subsid|scholarship/, { topics: ["foerderung"] }],
  [/studium|bachelor|master|degree|university/, { topics: ["studium"] }],
  [/mint|naturwiss|forsch|experiment|\bstem\b|science|research/, { topics: ["mint"] }],
  [/\bki\b|kuenstliche intelligenz|\bai\b|artificial intelligence|chatgpt|machine learning/, { topics: ["ki-grundlagen", "ki-anwendung"] }],
  [/kostenlos|gratis|umsonst|kostenfrei|\bfree\b|no cost|without cost/, { cost: "kostenlos" }],
  [/online|digital lernen|von zuhause|remote|from home/, { format: "online" }],
  [/vor ort|praesenz|persoenlich|in person|on[ -]site|face to face/, { format: "praesenz" }],
  [/anfaeng|einsteig|ohne vorkenntnis|keine ahnung|neuling|grundlagen|beginner|no prior|no experience|from scratch|basics/, { maxLevel: 0 }],
  [/fortgeschritten|grundkenntnis|intermediate|some experience/, { maxLevel: 1 }],
  [/experte|profi|expert/, { maxLevel: 3 }],
  [/hohenlohe|kuenzelsau|oehringen/, { region: "hohenlohe" }],
  [/heilbronn|neckarsulm/, { region: "heilbronn" }],
];

export function mergeFilters(a: Filters, b: Partial<Filters>): Filters {
  const u = <T,>(x: T[], y?: T[]) => [...new Set([...x, ...(y ?? [])])];
  return {
    audiences: u(a.audiences, b.audiences),
    topics: u(a.topics, b.topics),
    keywords: u(a.keywords, b.keywords),
    maxLevel: b.maxLevel ?? a.maxLevel,
    cost: b.cost ?? a.cost,
    format: b.format ?? a.format,
    region: b.region ?? a.region,
  };
}

const STOP = new Set("free small parts wants the and for with want learn something looking some about have lost would like course courses offer offers what where which year years understand mother father daughter would could should please need help this that from into your their there more very just also something anything wants learning verstehen mutter vater tochter sohn einem meinem meiner deine unser unsere habe hatte verloren moechten gern gerne etwas mehr sehr ich suche fuer mein meine meinen einen eine einer und oder mit ohne der die das den dem ein wie was wo gibt es bin habe ist sind im in zu zum zur auf von bei nach ueber mich mir wir uns sie etwas lernen moechte will kann angebot angebote kurs kurse you how can get who are has had her his our out all not but any old new".split(" "));

export function parseLocal(text: string): Filters {
  const t = umlautless(text);
  let f = emptyFilters();
  for (const [re, patch] of RULES) if (re.test(t)) f = mergeFilters(f, patch);
  const words = t.split(/[^a-z0-9-]+/).filter((w) => w.length > 2 && !STOP.has(w));
  return { ...f, keywords: words.slice(0, 6) };
}

function umlautless(s: string) {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

export { AUDIENCES, COSTS, FORMATS, REGIONS, TOPICS };
