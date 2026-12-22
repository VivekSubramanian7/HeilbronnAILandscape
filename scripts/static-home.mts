// After `next build` (static export to out/): makes the WissenKompass page the home page, since static hosting has no rewrites.
// The page links its icons and manifest from the site root (/finder/...), so the same file works at / and at /finder/.
import { copyFileSync, existsSync } from "node:fs";

if (!existsSync("out/finder/index.html")) throw new Error("out/finder/index.html missing – did next build export to out/?");
copyFileSync("out/finder/index.html", "out/index.html");
console.log("out/index.html ← out/finder/index.html");
