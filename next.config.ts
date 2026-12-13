import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PostHog via our own domain (/ingest), so analytics isn't a third-party request that ad blockers drop.
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/array/:path*", destination: "https://us-assets.i.posthog.com/array/:path*" },
      { source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*" },
      // Uli's Angebotsfinder: a static page in public/finder, served at /finder
      { source: "/finder", destination: "/finder/index.html" },
      { source: "/finder/", destination: "/finder/index.html" },
    ];
  },
  skipTrailingSlashRedirect: true, // PostHog's API paths end in "/" (e.g. /e/)
};

export default nextConfig;
