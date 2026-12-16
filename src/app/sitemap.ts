import type { MetadataRoute } from "next";
import { systems } from "@/data/systems";
import { guides } from "@/data/guides";
import { guideLinks } from "@/data/guide-links";
import { SITE_UPDATED } from "@/data/seo";
import { VIDEO_PUBLISHED } from "@/data/videos";
import { SITE_CONFIG } from "@/lib/constants";

/**
 * lastmod comes from content dates, not the build time, so search engines see a
 * page as changed only when it really changed: SITE_UPDATED for the home and the
 * system pages, each guide's own `updated`/`published`, and the video date.
 * /api routes are never listed (robots.ts also disallows them).
 */

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

// The footer's short guide list must cover exactly the guides that exist.
const missing = guides.filter((g) => !guideLinks.some((l) => l.slug === g.slug)).map((g) => g.slug);
const stale = guideLinks.filter((l) => !guides.some((g) => g.slug === l.slug)).map((l) => l.slug);
if (missing.length > 0 || stale.length > 0) {
  throw new Error(`src/data/guide-links.ts is out of sync. Missing: ${missing.join(", ")}. Unknown: ${stale.join(", ")}.`);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const guideDates = guides.map((g) => g.updated ?? g.published).sort();
  const latestGuide = guideDates[guideDates.length - 1] ?? SITE_UPDATED;

  const systemPages: MetadataRoute.Sitemap = systems
    .filter((system) => system.stage === "live")
    .map((system) => ({
      url: `${SITE_CONFIG.url}/sistemas/${system.id}`,
      lastModified: day(SITE_UPDATED),
      changeFrequency: "monthly",
      priority: 0.9,
    }));

  const guidePages: MetadataRoute.Sitemap = guides.map((guide) => ({
    url: `${SITE_CONFIG.url}/guias/${guide.slug}`,
    lastModified: day(guide.updated ?? guide.published),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    { url: SITE_CONFIG.url, lastModified: day(SITE_UPDATED), changeFrequency: "weekly", priority: 1 },
    ...systemPages,
    { url: `${SITE_CONFIG.url}/guias`, lastModified: day(latestGuide), changeFrequency: "weekly", priority: 0.8 },
    ...guidePages,
    { url: `${SITE_CONFIG.url}/videos`, lastModified: day(VIDEO_PUBLISHED), changeFrequency: "monthly", priority: 0.6 },
  ];
}
