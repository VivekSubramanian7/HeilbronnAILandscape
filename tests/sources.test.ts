// The /quellen page must show what the solution really uses, and only to someone with the password.
import { test } from "node:test";
import assert from "node:assert/strict";
import { offers, providers } from "@/data/catalog";
import events from "@/data/events.json";
import { SOURCES } from "@/data/sources";
import { sourcesOverview } from "@/lib/sources-overview";
import { POST } from "@/app/api/sources/route";

const TODAY = "2026-11-05";
const PASSWORD = "test-password";
const overview = sourcesOverview(TODAY);
const listed = overview.flatMap((p) => p.offers);
const scraped = events as Record<string, { checked: string; events: { date: string }[] }>;

const post = (body: string, ip: string) => POST(new Request("http://localhost/api/sources", {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body,
}));
const ask = (password: unknown, ip: string) => post(JSON.stringify({ password }), ip);

test("every offer appears once, under its own provider", () => {
  assert.deepEqual(listed.map((o) => o.id).toSorted(), offers.map((o) => o.id).toSorted());
  assert.deepEqual(overview.map((p) => p.id), providers.map((p) => p.id));
  for (const p of overview) {
    for (const o of p.offers) assert.equal(offers.find((x) => x.id === o.id)?.provider, p.id, `${o.id} is under the wrong provider`);
  }
});

test("each offer shows its tags, German labels and the link visitors get", () => {
  for (const o of listed) {
    const offer = offers.find((x) => x.id === o.id)!;
    const provider = providers.find((p) => p.id === offer.provider)!;
    assert.deepEqual(o.tags, offer.tags);
    assert.equal(o.url, offer.url ?? provider.url);
    assert.equal(o.topics.length, offer.topics.length);
    assert.equal(o.audiences.length, offer.audiences.length);
  }
  const talks = listed.find((o) => o.id === "vhs-ki-gespraeche")!;
  assert.ok(talks.audiences.includes("Alle"), "audience keys must show as German labels");
});

test("offers the scraper reads show their pages, check date and upcoming events", () => {
  for (const [id, pages] of Object.entries(SOURCES)) {
    const o = listed.find((x) => x.id === id);
    assert.ok(o, `${id} is read by the scraper but is not in the catalog`);
    assert.deepEqual(o.eventPages, pages);
    assert.equal(o.checked, scraped[id].checked);
    assert.equal(o.upcoming, scraped[id].events.filter((e) => e.date >= TODAY).length);
  }
});

test("past events do not count as upcoming", () => {
  const later = sourcesOverview("2099-01-01").flatMap((p) => p.offers);
  assert.ok(later.every((o) => o.upcoming === 0));
});

test("offers the scraper does not read say so", () => {
  const unread = listed.filter((o) => !(o.id in SOURCES));
  assert.ok(unread.length > 0);
  for (const o of unread) assert.deepEqual([o.eventPages, o.checked, o.upcoming], [[], null, 0]);
});

test("the right password returns the overview, uncached", async () => {
  process.env.SOURCES_PASSWORD = PASSWORD;
  const res = await ask(PASSWORD, "10.0.0.1");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.providers.flatMap((p: { offers: unknown[] }) => p.offers).length, offers.length);
});

test("anything but the right password gets nothing", async () => {
  process.env.SOURCES_PASSWORD = PASSWORD;
  const attempts = [() => ask("wrong", "10.0.0.2"), () => ask(PASSWORD.toUpperCase(), "10.0.0.2"), () => ask("", "10.0.0.2"), () => ask(undefined, "10.0.0.2"),
    () => ask(12345, "10.0.0.2"), () => ask([PASSWORD], "10.0.0.2"), () => post("not json", "10.0.0.2")];
  for (const attempt of attempts) {
    const res = await attempt();
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: "wrong-password" });
  }
});

test("without SOURCES_PASSWORD on the server nobody gets in", async () => {
  delete process.env.SOURCES_PASSWORD;
  for (const password of ["", undefined, "undefined"]) {
    const res = await ask(password, "10.0.0.3");
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: "not-configured" });
  }
});

test("ten wrong tries block that visitor, even with the right password, but nobody else", async () => {
  process.env.SOURCES_PASSWORD = PASSWORD;
  for (let i = 0; i < 10; i++) assert.equal((await ask("wrong", "10.0.0.4")).status, 401);
  const blocked = await ask(PASSWORD, "10.0.0.4");
  assert.equal(blocked.status, 429);
  assert.deepEqual(await blocked.json(), { error: "rate-limited" });
  assert.equal((await ask(PASSWORD, "10.0.0.5")).status, 200);
});
