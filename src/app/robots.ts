import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/sleep", "/goals", "/insights", "/settings", "/api/"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
