import { generateText, Output } from "ai";
import { z } from "zod";
import { AUDIENCES, REGIONS, TOPICS } from "@/data/catalog";
import { aiModel } from "@/lib/ai";
import { parseLocal, type Filters } from "@/lib/search";

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

// The model may only answer inside these enums – anything else fails validation.
const schema = z.object({
  audiences: z.array(z.enum(keys(AUDIENCES))),
  topics: z.array(z.enum(keys(TOPICS))),
  maxLevel: z.number().int().min(0).max(3).nullable().describe("0=no prior knowledge … 3=expert; null if unclear"),
  cost: z.enum(["kostenlos"]).nullable().describe("set only if the user explicitly wants it free"),
  format: z.enum(["online", "praesenz"]).nullable().describe("praesenz = in person / on site (German: vor Ort, Präsenz, persönlich); online = from home"),
  region: z.enum(keys(REGIONS)).nullable(),
  keywords: z.array(z.string()).max(6).describe("subject terms only (e.g. ChatGPT, Python), in English; never words already captured by another field"),
  improvedQuery: z.string().describe("the request rewritten as one precise, complete English sentence"),
  unsupported: z.array(z.string()).describe("wishes that fit no field, e.g. a time period or date"),
});

const SYSTEM = `You turn search requests for a learning guide in the Heilbronn-Franken region into filters.
Requests may be in English or German. Only set fields that clearly follow from the request – otherwise null or an empty list. Never invent anything.
format: null unless the user explicitly asks for online or in person. "vor Ort" means in person ("praesenz").
If someone lost their job (e.g. in the automotive or supplier industry) or wants a new direction: audiences "arbeitnehmer", topics including "karriere" and, if relevant, "transformation".
Audiences (key: label): ${JSON.stringify(AUDIENCES)}
Topics (key: label): ${JSON.stringify(TOPICS)}`;

// Caps AI spend: per visitor (by IP) and overall. No IP is stored beyond this in-memory window.
// ponytail: per-instance memory, so limits multiply across serverless instances; move to Upstash/Vercel KV if abuse shows up.
const WINDOW = 10 * 60_000, PER_IP = 20, GLOBAL_PER_HOUR = 600;
const hits = new Map<string, number[]>();
let global: number[] = [];
function allowed(ip: string) {
  const now = Date.now();
  global = global.filter((t) => now - t < 3_600_000);
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (mine.length >= PER_IP || global.length >= GLOBAL_PER_HOUR) return false;
  hits.set(ip, [...mine, now]);
  global.push(now);
  if (hits.size > 10_000) hits.clear();
  return true;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (!allowed(ip)) return Response.json({ error: "rate-limited" }, { status: 429 });
  const { query } = (await req.json()) as { query?: string };
  const text = (query ?? "").slice(0, 1000).trim();
  if (!text) return Response.json({ error: "Empty request" }, { status: 400 });

  const model = aiModel();
  if (model) {
    try {
      const { output } = await generateText({
        model,
        system: SYSTEM,
        prompt: text,
        output: Output.object({ schema }),
      });
      const { improvedQuery, unsupported, ...filters } = output;
      return Response.json({ mode: "ai", filters: filters satisfies Filters, improvedQuery, unsupported });
    } catch (e) {
      console.error("AI interpretation failed, falling back to keyword parser", e);
    }
  }
  return Response.json({ mode: "local", filters: parseLocal(text), improvedQuery: null, unsupported: [] });
}
