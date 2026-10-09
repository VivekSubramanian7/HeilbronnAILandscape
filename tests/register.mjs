// Lets `node --test` load the app's TypeScript as-is: resolves the "@/…" alias (tsconfig paths),
// extensionless imports, and JSON imports without `with { type: "json" }`.
import { register } from "node:module";

register("data:text/javascript," + encodeURIComponent(`
  import { existsSync, readFileSync } from "node:fs";
  import { fileURLToPath, pathToFileURL } from "node:url";
  const src = new URL("../src/", ${JSON.stringify(import.meta.url)});
  const find = (base) => ["", ".ts", ".tsx", "/index.ts"].map((x) => base + x).find((p) => existsSync(p) && !p.endsWith("/"));
  export async function resolve(spec, ctx, next) {
    let base = null;
    if (spec.startsWith("@/")) base = fileURLToPath(new URL(spec.slice(2), src));
    else if (spec.startsWith(".") && ctx.parentURL?.startsWith("file:") && !/\\.[cm]?[jt]sx?$|\\.json$/.test(spec)) base = fileURLToPath(new URL(spec, ctx.parentURL));
    const hit = base && find(base);
    return hit ? { url: pathToFileURL(hit).href, shortCircuit: true } : next(spec, ctx);
  }
  export async function load(url, ctx, next) {
    if (url.endsWith(".json")) return { format: "module", source: "export default " + readFileSync(fileURLToPath(url), "utf8"), shortCircuit: true };
    return next(url, ctx);
  }
`));
