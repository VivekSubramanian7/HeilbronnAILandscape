import { createHash, timingSafeEqual } from "node:crypto";
import { sourcesOverview } from "@/lib/sources-overview";

// Only the server knows the password (SOURCES_PASSWORD); the overview leaves the server only after it matches.
// ponytail: per-instance memory like /api/interpret, so the limit multiplies across serverless instances.
const WINDOW = 10 * 60_000, MAX_FAILS = 10;
const fails = new Map<string, number[]>();

const digest = (s: string) => createHash("sha256").update(s).digest();
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: Request) {
  const expected = process.env.SOURCES_PASSWORD;
  if (!expected) return reply({ error: "not-configured" }, 503);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const recent = (fails.get(ip) ?? []).filter((t) => Date.now() - t < WINDOW);
  if (recent.length >= MAX_FAILS) return reply({ error: "rate-limited" }, 429);

  const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
  if (typeof password !== "string" || !timingSafeEqual(digest(password), digest(expected))) {
    fails.set(ip, [...recent, Date.now()]);
    if (fails.size > 10_000) fails.clear();
    return reply({ error: "wrong-password" }, 401);
  }
  return reply({ providers: sourcesOverview(new Date().toISOString().slice(0, 10)) });
}
