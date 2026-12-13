import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Angebotsfinder (public/finder/index.html) is the home page. /finder stays for bookmarks and the editors' /finder?pflege.
  async rewrites() {
    return [
      { source: "/", destination: "/finder/index.html" },
      { source: "/finder", destination: "/finder/index.html" },
    ];
  },
};

export default nextConfig;
