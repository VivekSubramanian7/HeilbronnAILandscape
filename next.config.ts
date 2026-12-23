import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// The site is exported as plain files (out/) for IONOS web hosting: no server, no rewrites.
// The WissenKompass (public/finder/index.html) is the home page: on build, scripts/static-home.mts copies it to out/index.html.
// /finder stays for bookmarks and the editors' /finder?pflege (served as out/finder/index.html).
export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    // npm run dev: the dev server has no out/index.html, so it rewrites / to the page instead.
    return {
      async rewrites() {
        return [
          { source: "/", destination: "/finder/index.html" },
          { source: "/finder", destination: "/finder/index.html" },
        ];
      },
    };
  }
  return { output: "export", trailingSlash: true };
}
