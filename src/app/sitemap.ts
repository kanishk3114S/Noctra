import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site-url";

/** Only the landing page is public. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteUrl().href }];
}
