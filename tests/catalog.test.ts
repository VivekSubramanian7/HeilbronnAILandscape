// Data integrity: the catalog, the scraped events and the German labels must be consistent,
// otherwise filters silently miss offers or the UI shows raw keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUDIENCES, COSTS, FORMATS, REGIONS, TOPICS, offers, providers, providerById } from "@/data/catalog";
import events from "@/data/events.json";
import { dict } from "@/lib/i18n";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (d: string) => ISO.test(d) && !Number.isNaN(Date.parse(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
const https = (u: string) => { try { return new URL(u).protocol === "https:"; } catch { return false; } };

test("offer and provider ids are unique", () => {
  assert.equal(new Set(offers.map((o) => o.id)).size, offers.length);
  assert.equal(new Set(providers.map((p) => p.id)).size, providers.length);
});

test("every offer belongs to a known provider and every provider has an offer", () => {
  for (const o of offers) assert.ok(providerById[o.provider], `${o.id}: unknown provider ${o.provider}`);
  for (const p of providers) assert.ok(offers.some((o) => o.provider === p.id), `${p.id}: provider without offers`);
});

test("every offer field holds a valid value", () => {
  for (const o of offers) {
    assert.ok(o.audiences.length, `${o.id}: no audience`);
    assert.ok(o.topics.length, `${o.id}: no topic`);
    for (const a of o.audiences) assert.ok(a in AUDIENCES, `${o.id}: audience ${a}`);
    for (const t of o.topics) assert.ok(t in TOPICS, `${o.id}: topic ${t}`);
    assert.equal(new Set(o.audiences).size, o.audiences.length, `${o.id}: duplicate audience`);
    assert.equal(new Set(o.topics).size, o.topics.length, `${o.id}: duplicate topic`);
    assert.ok([0, 1, 2, 3].includes(o.level), `${o.id}: level ${o.level}`);
    assert.ok(o.cost in COSTS, `${o.id}: cost ${o.cost}`);
    assert.ok(o.format in FORMATS, `${o.id}: format ${o.format}`);
    if (o.region) assert.ok(o.region in REGIONS, `${o.id}: region ${o.region}`);
    assert.ok(o.title.trim() && o.description.trim(), `${o.id}: empty title/description`);
  }
  for (const p of providers) assert.ok(p.region in REGIONS, `${p.id}: region ${p.region}`);
});

test("an in-person offer never sits in the 'online' region", () => {
  for (const o of offers) {
    const region = o.region ?? providerById[o.provider].region;
    if (o.format === "praesenz") assert.notEqual(region, "online", `${o.id}: in person but region online`);
  }
});

test("every offer links to an https page", () => {
  for (const o of offers) assert.ok(https(o.url ?? providerById[o.provider].url), `${o.id}: bad url ${o.url ?? providerById[o.provider].url}`);
});

test("every audience and topic in the form has at least one dedicated offer", () => {
  for (const a of Object.keys(AUDIENCES)) assert.ok(offers.some((o) => o.audiences.includes(a as never)), `audience ${a} unused`);
  for (const t of Object.keys(TOPICS)) assert.ok(offers.some((o) => o.topics.includes(t as never)), `topic ${t} unused`);
});

test("scraped events are keyed by real offers and well-formed", () => {
  for (const [id, e] of Object.entries(events as Record<string, { source: string; checked: string; events: { title: string; date: string; time: string | null; url: string }[] }>)) {
    assert.ok(offers.some((o) => o.id === id), `events.json: ${id} is not an offer id`);
    assert.ok(https(e.source), `${id}: source ${e.source}`);
    assert.ok(validDate(e.checked), `${id}: checked ${e.checked}`);
    const seen = new Set<string>();
    for (const ev of e.events) {
      assert.ok(ev.title.trim(), `${id}: event without title`);
      assert.ok(validDate(ev.date), `${id}: "${ev.title}" has date ${ev.date}`);
      if (ev.time !== null) assert.match(ev.time, /^([01]\d|2[0-3]):[0-5]\d$/, `${id}: "${ev.title}" time ${ev.time}`);
      assert.ok(https(ev.url), `${id}: "${ev.title}" url ${ev.url}`);
      assert.ok(!seen.has(ev.date + ev.title), `${id}: duplicate "${ev.title}" on ${ev.date}`);
      seen.add(ev.date + ev.title);
    }
    assert.deepEqual(e.events.map((x) => x.date), e.events.map((x) => x.date).toSorted(), `${id}: events not sorted by date`);
  }
});

test("German and English texts have the same keys and label every filter value", () => {
  const de = dict("de"), en = dict("en");
  assert.deepEqual(Object.keys(de).toSorted(), Object.keys(en).toSorted());
  for (const t of [de, en]) {
    for (const k of Object.keys(AUDIENCES)) assert.ok(t.AUDIENCES[k as keyof typeof AUDIENCES], `${t.locale}: audience ${k}`);
    for (const k of Object.keys(TOPICS)) assert.ok(t.TOPICS[k as keyof typeof TOPICS], `${t.locale}: topic ${k}`);
    for (const k of Object.keys(COSTS)) assert.ok(t.COSTS[k as keyof typeof COSTS], `${t.locale}: cost ${k}`);
    for (const k of Object.keys(FORMATS)) assert.ok(t.FORMATS[k as keyof typeof FORMATS], `${t.locale}: format ${k}`);
    for (const k of Object.keys(REGIONS)) assert.ok(t.REGIONS[k as keyof typeof REGIONS], `${t.locale}: region ${k}`);
    assert.equal(t.LEVELS.length, 4, `${t.locale}: levels`);
  }
});
