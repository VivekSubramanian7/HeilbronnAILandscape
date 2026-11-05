// The scraper keeps an event only if its title is on the page, and compares against this text.
// So it must read the way a person reads the page: no HTML codes, no invisible hyphens.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pageText } from "../scripts/page-text.mts";

const read = (html: string) => pageText(html, "https://example.org/").text.trim();

test("decodes German letters written as HTML codes", () => {
  assert.equal(read("<p>bed&uuml;rfnisorientiert gr&ouml;&szlig;er f&auml;hig &Auml;rzte &Ouml;l &Uuml;bung</p>"),
    "bedürfnisorientiert größer fähig Ärzte Öl Übung");
});

test("decodes punctuation written as HTML codes", () => {
  assert.equal(read("&quot;Hilf mir&quot; &bdquo;Mut&ldquo; weiter&hellip; SAP&reg; 2 &times; 3 caf&eacute;"),
    "\"Hilf mir\" „Mut“ weiter… SAP® 2 × 3 café");
});

test("decodes number codes, including hex and emoji", () => {
  assert.equal(read("&#x27;KI&#x27; &#8211; &#x2013; &#128994;"), "'KI' – – 🟢");
});

test("removes invisible soft hyphens, however they are written", () => {
  assert.equal(read("BERA&shy;TUNGS FÖR­DE­RUNG Ver&#173;an&#xad;staltung"), "BERATUNGS FÖRDERUNG Veranstaltung");
});

test("decodes an ampersand once, so a code in the text stays text", () => {
  assert.equal(read("Q&amp;A &amp;uuml;"), "Q&A &uuml;");
});

test("leaves unknown codes as they are", () => {
  assert.equal(read("&unbekannt; AT&T;"), "&unbekannt; AT&T;");
});

test("keeps links inline and decodes the text around them", () => {
  const { text, links } = pageText('<a href="/kurs?a=1&amp;b=2">L&ouml;tkurs</a>', "https://example.org/");
  assert.equal(text.trim(), "Lötkurs (link: https://example.org/kurs?a=1&b=2)");
  assert.deepEqual([...links], ["https://example.org/kurs?a=1&b=2"]);
});
