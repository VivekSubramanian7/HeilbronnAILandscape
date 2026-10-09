// Runs every persona request in tests/descriptions.ts through the real AI (same prompt and schema as /api/interpret)
// and the same result checks as the offline tests. Prints a scorecard; exits 1 below the pass threshold.
// Run: npm run test:ai            (needs OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local; costs a few cents)
//      RUNS=3 npm run test:ai     (repeat each case to measure consistency)
import { aiModel } from "../src/lib/ai.ts";
import { interpret } from "../src/lib/interpret.ts";
import { searchInterpreted } from "../src/lib/form.ts";
import { CASES, check } from "../tests/descriptions.ts";

if (!aiModel()) throw new Error("Set OPENAI_API_KEY or AI_GATEWAY_API_KEY in .env.local");
const RUNS = Number(process.env.RUNS ?? 1), THRESHOLD = Number(process.env.THRESHOLD ?? 0.9), PARALLEL = 6;
// LANG=de / LANG=en limits the run to German or English requests.
const GERMAN = /[äöüß]|\b(ich|und|für|fuer|mein|meine|wir|ist|will|möchte|lernen|kurse|sucht|suche|kostenlose|unser|unserem|gibt|zu|der|die|das|im)\b/i;
const cases = CASES.filter((c) => !process.env.LANG_FILTER || (process.env.LANG_FILTER === "de") === GERMAN.test(c.q));

type Row = { q: string; passes: number; problems: string[][]; fellBack: number };
const rows: Row[] = cases.map((c) => ({ q: c.q, passes: 0, problems: [], fellBack: 0 }));
const jobs = cases.flatMap((c, i) => Array.from({ length: RUNS }, () => ({ c, row: rows[i] })));
const ms: number[] = [];

let next = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (next < jobs.length) {
    const { c, row } = jobs[next++];
    const t0 = performance.now();
    const r = await interpret(c.q);
    ms.push(performance.now() - t0);
    if (r.mode !== "ai") row.fellBack++;
    const { filters, hits } = searchInterpreted(r.filters);
    const p = check(c, filters, hits);
    if (p.length) row.problems.push([...p, `understood ${JSON.stringify(r.filters)}`, `top: ${hits.slice(0, 6).map((h) => h.offer.id).join(", ")}`]);
    else row.passes++;
  }
}));

const total = rows.reduce((s, r) => s + r.passes, 0), all = cases.length * RUNS;
for (const r of rows) {
  const mark = r.passes === RUNS ? "✔" : r.passes === 0 ? "✖" : "~";
  console.log(`${mark} ${r.passes}/${RUNS}  ${r.q}${r.fellBack ? `  (AI failed ${r.fellBack}×, offline parser used)` : ""}`);
  if (r.problems.length) for (const line of r.problems[0]) console.log(`        ${line}`);
}
const unstable = rows.filter((r) => r.passes > 0 && r.passes < RUNS).length;
const q = (p: number) => Math.round(ms.toSorted((a, b) => a - b)[Math.min(ms.length - 1, Math.floor(p * ms.length))] / 100) / 10;
console.log(`\n${process.env.OPENAI_MODEL || "default model"}${process.env.OPENAI_REASONING_EFFORT ? ` (reasoning ${process.env.OPENAI_REASONING_EFFORT})` : ""}: ` +
  `${total}/${all} passed (${Math.round((100 * total) / all)}%), ${unstable} inconsistent, answer time median ${q(0.5)} s, slowest 10% ≥ ${q(0.9)} s, threshold ${THRESHOLD * 100}%`);
process.exit(total / all >= THRESHOLD ? 0 : 1);
