// Search correctness, checked exhaustively against an independent oracle.
// The oracle restates the rules from the product spec; search() must agree with it on every input.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUDIENCES, TOPICS, offers, providerById, type Offer } from "@/data/catalog";
import events from "@/data/events.json";
import { emptyFilters, search, type Filters } from "@/lib/search";
import { ANY, emptyForm, filtersToForm, formToFilters, searchInterpreted, type Form } from "@/lib/form";

const EV = events as Record<string, { events: { title: string; date: string }[] }>;
const today = new Date().toISOString().slice(0, 10);
const fold = (s: string) => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

// ---- Oracle: the rules as the spec states them ------------------------------------------
const effectiveRegion = (o: Offer) => (o.format === "online" ? "online" : (o.region ?? providerById[o.provider].region));
const haystack = (o: Offer) => fold([o.title, o.description, ...o.tags, providerById[o.provider].name, providerById[o.provider].description,
  ...(EV[o.id]?.events.map((e) => e.title) ?? [])].join(" "));

function oracle(o: Offer, f: Filters): boolean {
  // Audience: the offer names one of the wanted audiences, or is open to everyone.
  if (f.audiences.length && !f.audiences.some((a) => o.audiences.includes(a)) && !o.audiences.includes("oeffentlichkeit")) return false;
  // Level: "up to" the chosen prior knowledge.
  if (f.maxLevel !== null && o.level > f.maxLevel) return false;
  // Free: free or partly free; unknown or paid costs are excluded.
  if (f.cost === "kostenlos" && !["kostenlos", "teils"].includes(o.cost)) return false;
  if (f.format && o.format !== f.format) return false;
  // Region: "<region> and online".
  if (f.region && effectiveRegion(o) !== f.region && effectiveRegion(o) !== "online") return false;
  if (f.topics.length && !f.topics.some((t) => o.topics.includes(t))) return false;
  // Keywords narrow only when nothing structured was set: then at least one keyword longer than 2 letters
  // must appear in the offer, its provider or its events. Otherwise they only rank.
  const structured = f.audiences.length || f.topics.length || f.maxLevel !== null || f.cost || f.format || f.region;
  // A keyword is found when each of its words longer than 2 letters is in the text.
  const found = (k: string) => { const ws = fold(k).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2); return ws.length > 0 && ws.every((w) => haystack(o).includes(w)); };
  if (!structured && f.keywords.length && !f.keywords.some(found)) return false;
  return true;
}

const ids = (f: Filters) => search(f).map((h) => h.offer.id);
const expected = (f: Filters) => offers.filter((o) => oracle(o, f)).map((o) => o.id);
const dated = (id: string) => EV[id]?.events.some((e) => e.date >= today) ?? false;

function assertWellFormed(f: Filters, label: string) {
  const hits = search(f);
  const got = hits.map((h) => h.offer.id);
  assert.equal(new Set(got).size, got.length, `${label}: duplicate results`);
  assert.deepEqual(got.toSorted(), expected(f).toSorted(), `${label}: results differ from the rules`);
  for (let i = 1; i < hits.length; i++) {
    const [a, b] = [hits[i - 1], hits[i]];
    const ok = a.score > b.score || (a.score === b.score && (dated(a.offer.id) > dated(b.offer.id)
      || (dated(a.offer.id) === dated(b.offer.id) && a.offer.level <= b.offer.level)));
    assert.ok(ok, `${label}: ${a.offer.id} (score ${a.score}) ranked above ${b.offer.id} (score ${b.score}) out of order`);
  }
}

// ---- Every combination the form can produce -----------------------------------------------
const FORM_VALUES: Record<keyof Form, string[]> = {
  audience: [ANY, ...Object.keys(AUDIENCES)],
  topic: [ANY, ...Object.keys(TOPICS)],
  level: [ANY, "0", "1", "2", "3"],
  format: [ANY, "praesenz", "online"],
  region: [ANY, "heilbronn", "hohenlohe", "stuttgart"], // the form's options
  cost: [ANY, "kostenlos"],
};
function* allForms(): Generator<Form> {
  for (const audience of FORM_VALUES.audience) for (const topic of FORM_VALUES.topic) for (const level of FORM_VALUES.level)
    for (const format of FORM_VALUES.format) for (const region of FORM_VALUES.region) for (const cost of FORM_VALUES.cost)
      yield { audience, topic, level, format, region, cost };
}

test("every form combination returns exactly the matching offers, ranked consistently", () => {
  let n = 0;
  for (const form of allForms()) { assertWellFormed(formToFilters(form), JSON.stringify(form)); n++; }
  assert.equal(n, 16 * 14 * 5 * 3 * 4 * 2);
});

test("narrowing the form never adds results (each field, every combination)", () => {
  for (const form of allForms()) {
    const narrow = new Set(ids(formToFilters(form)));
    for (const k of Object.keys(form) as (keyof Form)[]) {
      if (form[k] === ANY) continue;
      const wide = new Set(ids(formToFilters({ ...form, [k]: ANY })));
      for (const id of narrow) assert.ok(wide.has(id), `${JSON.stringify(form)}: ${id} disappears when ${k} is reset to any`);
    }
  }
});

test("higher 'up to' level never shows fewer offers", () => {
  for (const form of allForms()) {
    if (form.level === ANY || form.level === "3") continue;
    const lower = ids(formToFilters(form)), higher = new Set(ids(formToFilters({ ...form, level: String(+form.level + 1) })));
    for (const id of lower) assert.ok(higher.has(id), `${JSON.stringify(form)}: ${id} lost at higher level`);
  }
});

test("form ⇄ filters round trip is lossless", () => {
  for (const form of allForms()) assert.deepEqual(filtersToForm(formToFilters(form)), form);
  assert.deepEqual(formToFilters(emptyForm), emptyFilters());
});

test("no filters shows the whole catalog", () => {
  assert.equal(search(emptyFilters()).length, offers.length);
});

test("offers naming the audience rank above offers only open to everyone", () => {
  for (const a of Object.keys(AUDIENCES)) {
    if (a === "oeffentlichkeit") continue;
    const hits = search({ ...emptyFilters(), audiences: [a as never] });
    const firstOpen = hits.findIndex((h) => !h.offer.audiences.includes(a as never));
    if (firstOpen < 0) continue;
    for (const h of hits.slice(firstOpen)) assert.ok(!h.offer.audiences.includes(a as never), `${a}: ${h.offer.id} names the audience but ranks below an open offer`);
  }
});

test("online offers appear for every region; regional offers only in their region", () => {
  for (const region of ["heilbronn", "hohenlohe", "stuttgart"] as const) {
    const got = new Set(ids({ ...emptyFilters(), region }));
    for (const o of offers) assert.equal(got.has(o.id), [region, "online"].includes(effectiveRegion(o)), `${region}: ${o.id}`);
  }
});

// ---- Multi-value filters as the AI produces them (seeded, reproducible) --------------------
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const VOCAB = ["Python", "python", "PYTHON", "ChatGPT", "chatgpt", "Künstliche", "kuenstliche", "Robotik", "robot", "Quanten", "KI", "AI", "IT", "Mentoring",
  "makerspace", "Schlaue Mittagspause", "EU AI Act", "Bachelor", "Gründung", "gruendung", "Startup", "zzzqqq", "Heilbronn", "über", "Straße", "lab", "x", "",
  ...Object.values(EV).flatMap((e) => e.events.slice(0, 2).map((x) => x.title.split(" ")[0]))];

test("10,000 random multi-value filter sets (AI-shaped) match the rules", () => {
  const r = rng(20261009);
  const pick = <T,>(xs: readonly T[], max: number) => [...new Set(Array.from({ length: Math.floor(r() * (max + 1)) }, () => xs[Math.floor(r() * xs.length)]))];
  const maybe = <T,>(xs: readonly T[]) => (r() < 0.6 ? null : xs[Math.floor(r() * xs.length)]);
  for (let i = 0; i < 10_000; i++) {
    const f: Filters = {
      audiences: pick(Object.keys(AUDIENCES), 3) as never, topics: pick(Object.keys(TOPICS), 3) as never,
      maxLevel: maybe([0, 1, 2, 3]), cost: maybe(["kostenlos"] as const), format: maybe(["online", "praesenz"] as const),
      region: maybe(["heilbronn", "hohenlohe", "stuttgart", "online"] as const), keywords: pick(VOCAB, 3),
    };
    assertWellFormed(f, `#${i} ${JSON.stringify(f)}`);
  }
});

// ---- Keywords ---------------------------------------------------------------------------
test("keywords ignore case and umlaut spelling", () => {
  for (const [a, b] of [["Gründung", "gruendung"], ["KÜNSTLICHE", "kuenstliche"], ["Python", "PYTHON"], ["Straße", "strasse"]]) {
    assert.deepEqual(ids({ ...emptyFilters(), keywords: [a] }), ids({ ...emptyFilters(), keywords: [b] }), `${a} vs ${b}`);
  }
});

test("with any structured filter set, keywords never hide an offer – they only reorder (every form combination)", () => {
  for (const form of allForms()) {
    const f = formToFilters(form);
    if (!f.audiences.length && !f.topics.length && f.maxLevel === null && !f.cost && !f.format && !f.region) continue;
    const base = ids(f).toSorted();
    for (const keywords of [["ChatGPT"], ["job", "use"], ["zzzqqq"], ["Verwaltung"]]) {
      assert.deepEqual(ids({ ...f, keywords }).toSorted(), base, `${JSON.stringify(form)} + ${keywords}`);
    }
  }
});

test("a matching keyword lifts its offer above equally filtered offers", () => {
  const plain = ids({ ...emptyFilters(), topics: ["ki-grundlagen"] });
  const boosted = ids({ ...emptyFilters(), topics: ["ki-grundlagen"], keywords: ["Pavilion"] });
  assert.notEqual(plain[0], "exp-ki-pavillon", "pick a keyword whose offer is not already first");
  assert.equal(boosted[0], "exp-ki-pavillon", `Pavilion should lead: ${boosted.slice(0, 3)}`);
  assert.deepEqual(boosted.toSorted(), plain.toSorted(), "boosting must not change which offers are listed");
});

test("multi-word keywords match word by word, in any order", () => {
  for (const k of ["AI meetup", "meetup developer", "Developer MeetUp"]) {
    assert.ok(ids({ ...emptyFilters(), keywords: [k] }).includes("aai-meetup"), `"${k}"`);
  }
  assert.ok(!ids({ ...emptyFilters(), keywords: ["meetup quantum"] }).includes("aai-meetup"), "every word must be present");
});

test("a scraped event title finds its offer", () => {
  for (const [id, e] of Object.entries(EV)) {
    const word = e.events.flatMap((x) => x.title.split(/\s+/)).find((w) => w.length > 6 && offers.filter((o) => oracle(o, { ...emptyFilters(), keywords: [w] })).length <= 3);
    if (word) assert.ok(ids({ ...emptyFilters(), keywords: [word] }).includes(id), `${id}: keyword "${word}" from its events does not find it`);
  }
});

test("keywords of 2 letters or fewer never narrow on their own (they fall back)", () => {
  for (const k of ["KI", "AI", "IT", "x", ""]) {
    const r = searchInterpreted({ keywords: [k] });
    assert.equal(r.hits.length, offers.length, `"${k}"`);
    assert.deepEqual(r.filters.keywords, [], `"${k}": fallback should drop the keyword`);
  }
});

test("AI fallback: unmatched keywords are dropped, matching ones kept", () => {
  const none = searchInterpreted({ keywords: ["zzzqqq"] });
  assert.deepEqual(none.filters.keywords, []);
  assert.equal(none.hits.length, offers.length);
  const withAudience = searchInterpreted({ audiences: ["senioren"], keywords: ["zzzqqq"] });
  assert.deepEqual(withAudience.hits.map((h) => h.offer.id), ids({ ...emptyFilters(), audiences: ["senioren"] }));
  const some = searchInterpreted({ keywords: ["Python"] });
  assert.deepEqual(some.filters.keywords, ["Python"]);
  assert.ok(some.hits.length > 0 && some.hits.length < offers.length);
});

test("search is deterministic", () => {
  const f: Filters = { ...emptyFilters(), audiences: ["arbeitnehmer"], topics: ["karriere"] };
  assert.deepEqual(ids(f), ids(f));
});
