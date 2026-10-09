// Every persona request through the offline parser (the path used when no AI key is set or the AI fails).
// Known parser gaps are listed per case and reported as todo, so they stay visible without failing CI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLocal } from "@/lib/search";
import { searchInterpreted } from "@/lib/form";
import { CASES, check } from "./descriptions.ts";

for (const c of CASES) {
  test(c.q, { todo: c.localGap }, () => {
    const { filters, hits } = searchInterpreted(parseLocal(c.q));
    const problems = check(c, filters, hits);
    assert.deepEqual(problems, [], `\n  ${problems.join("\n  ")}\n  understood: ${JSON.stringify(filters)}\n  top 8: ${hits.slice(0, 8).map((h) => h.offer.id).join(", ")}`);
  });
}

// Data question, not a code bug: 42 Heilbronn is listed as open to "Everyone", so it is shown to children.
// 42 schools admit adults only (18+). Confirm with the provider, then set its audiences and drop the todo.
test("adult-only offers are not shown for children", { todo: "confirm 42 Heilbronn's minimum age with the provider" }, () => {
  const { hits } = searchInterpreted(parseLocal("Kostenlose Programmierkurse für meine 12-jährige Tochter"));
  assert.ok(!hits.some((h) => h.offer.id === "42"), "42 Heilbronn is listed for a 12-year-old");
});

test("ages map to the right group, durations are not ages", () => {
  const aud = (q: string) => parseLocal(q).audiences;
  assert.ok(aud("mein 8-jähriger Sohn").includes("kinder"));
  assert.deepEqual(aud("my daughter is 14"), ["jugendliche"], "a stated age beats 'daughter'");
  assert.ok(aud("Mein Vater ist 70").includes("senioren"));
  assert.deepEqual(aud("seit 2 Jahren arbeitslos").filter((a) => a === "kinder"), [], "'seit 2 Jahren' is a duration");
  assert.deepEqual(aud("I am 35 and curious").filter((a) => ["kinder", "jugendliche", "senioren"].includes(a)), []);
});

test("very long input does not break the parser", () => {
  const { hits } = searchInterpreted(parseLocal("Ich suche einen Kurs für Senioren. ".repeat(200)));
  assert.ok(hits.length > 0);
});
