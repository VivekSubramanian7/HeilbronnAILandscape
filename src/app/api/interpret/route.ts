import { interpret } from "@/lib/interpret";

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

  return Response.json(await interpret(text));
}
