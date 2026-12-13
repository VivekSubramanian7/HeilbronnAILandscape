// The event scraper reads pages in a real browser and keeps an event only if its title is on the page with
// its date close by. These tests pin down both: what text the browser reading gives, and what the check accepts.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { htmlText, closeBrowser } from "../scripts/page-text.mts";
import { check } from "../scripts/extract-events.mts";

after(closeBrowser);

test("decodes HTML codes and drops invisible soft hyphens", async () => {
  assert.equal(await htmlText("<p>gr&ouml;&szlig;er &bdquo;Mut&ldquo; Q&amp;A BERA&shy;TUNG Ver&#173;an&#xad;staltung</p>"),
    "größer „Mut“ Q&A BERATUNG Veranstaltung");
});

test("drops menus, page header and footer, but keeps an event card's own header", async () => {
  const text = await htmlText(`<header><nav>Start Kurse Kontakt</nav></header>
    <main><article><header><h2>KI-Sprechstunde</h2></header><p>14.12.2026</p></article></main><footer>Impressum</footer>`);
  assert.equal(text, "KI-Sprechstunde\n14.12.2026");
});

test("drops hidden text but shows cards that only wait for a scroll animation", async () => {
  const text = await htmlText(`<div style="display:none">Altes Menü</div>
    <h2 class="animate" style="visibility:hidden">Python für Lehrkräfte</h2><p>16.12.2026</p>`);
  assert.equal(text, "Python für Lehrkräfte\n16.12.2026");
});

test("keeps links inline as written, even under capital-letter styling", async () => {
  assert.equal(await htmlText('<a style="text-transform:uppercase" href="https://example.org/Kurs/A1?x=1&amp;y=2">Lötkurs</a>'),
    "LÖTKURS (link: https://example.org/Kurs/A1?x=1&y=2)");
});

const links = new Set(["https://example.org/kurs", "https://example.org/flyer.pdf"]);
const ok = (title: string, date: string, text: string, url: string | null = null) => check({ title, date, url }, text, links);

test("accepts the date in the ways providers write it", () => {
  for (const [date, text] of [
    ["2026-12-14", "14. Dez. 2026 (17.30–18.15 Uhr)\nOnline Info-Session Maschinenbau"],
    ["2026-12-16", "Online Info-Session Maschinenbau\n1 Termin: Mi. 16.12.2026 14:00 - 17:00 Uhr"],
    ["2026-12-16", "Online Info-Session Maschinenbau am 16.12. um 14:00"],
    ["2026-11-24", "Nov\n24\nOnline Info-Session Maschinenbau"],
    ["2027-01-05", "Online Info-Session Maschinenbau, January 5th, 2027"],
    ["2027-01-05", "Online Info-Session Maschinenbau 2027-01-05"],
  ]) assert.ok(ok("Online Info-Session: Maschinenbau", date, text), `${date} in ${JSON.stringify(text)}`);
});

test("rejects a date that is not written next to the title", () => {
  const far = "Online Info-Session Maschinenbau\n" + "Beschreibung ".repeat(100) + "\n14.12.2026 Anderes Event";
  assert.equal(ok("Online Info-Session Maschinenbau", "2026-12-14", far), null);
});

test("rejects the right day with the wrong year, and a far-off year without one", () => {
  assert.equal(ok("Lötkurs", "2027-12-14", "Lötkurs 14.12.2026"), null);
  assert.equal(ok("Lötkurs", "2027-12-14", "Lötkurs 14.12.26"), null);
  assert.equal(ok("Lötkurs", "2030-12-14", "Lötkurs am 14.12."), null);
  assert.equal(ok("Lötkurs", "2026-12-04", "Lötkurs 14.12.2026"), null);
});

test("keeps an event's link only if it follows the title", () => {
  assert.deepEqual(ok("Lötkurs", "2026-12-14", "Lötkurs 14.12.2026 (link: https://example.org/kurs)", "https://example.org/kurs"), { url: "https://example.org/kurs" });
  assert.deepEqual(ok("Lötkurs", "2026-12-14", "Flyer (link: https://example.org/flyer.pdf)\nLötkurs 14.12.2026", "https://example.org/flyer.pdf"), { url: null });
  assert.deepEqual(ok("Lötkurs", "2026-12-14", "Lötkurs 14.12.2026 (link: https://evil.example/x)", "https://evil.example/x"), { url: null });
});
