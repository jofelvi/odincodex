import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { systems } from "@/data/systems";
import { faqs } from "@/data/faq";
import { SITE_CONFIG, SECTION_IDS } from "@/lib/constants";
import { breadcrumbLd, faqPageLd, softwareApplicationLd, videoLd } from "@/lib/seo";
import { systemSeo } from "@/data/seo";
import { findGuide } from "@/data/guides";
import { isPlanSystem } from "@/data/plans";
import { VIDEO_PUBLISHED, isoDuration } from "@/data/videos";
import JsonLd from "@/components/seo/JsonLd";
import ClientProviders from "@/components/layout/ClientProviders";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SystemPage from "@/components/sections/SystemPage/SystemPage";
import { videoSources } from "@/lib/videos";
import type { SystemEntry } from "@/types";

type Params = { slug: string };

const LIVE: SystemEntry[] = systems.filter((s) => s.stage === "live");

// Only the systems in production get a page; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return LIVE.map((s) => ({ slug: s.id }));
}

function findLive(slug: string): SystemEntry | undefined {
  return LIVE.find((s) => s.id === slug);
}

/** Cuts at a word boundary so the snippet never ends mid-word. */
function clampDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.—-]+$/, "");
  return `${base}…`;
}

export async function generateMetadata(
  { params }: { params: Promise<Params> },
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { slug } = await params;
  const system = findLive(slug);
  if (!system) return {};
  // The card image comes from ./opengraph-image.tsx (one per system); file-based
  // metadata wins over this object, and Twitter falls back to og:image.
  void parent;
  const copy = system.copy.es;
  const seo = isPlanSystem(system.id) ? systemSeo[system.id] : undefined;
  const title = seo ? seo.title : `${system.name} — ${copy.sector}`;
  const description = clampDescription(seo ? seo.description : copy.summary);
  const path = `/sistemas/${system.id}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: path,
      siteName: SITE_CONFIG.name,
      type: "website",
      locale: "es_419",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
    },
  };
}

export default async function SystemRoute({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const system = findLive(slug);
  if (!system) notFound();

  const url = `${SITE_CONFIG.url}/sistemas/${system.id}`;
  // The page renders in Spanish first, so the FAQ markup uses the Spanish answers.
  const faq = faqs[system.id]?.es ?? [];
  const video = videoSources(system.id);
  const seo = isPlanSystem(system.id) ? systemSeo[system.id] : undefined;
  const pageTitle = seo?.title ?? system.name;
  const videoNodes = [
    video.short && { cut: video.short, label: "resumen" },
    video.long && { cut: video.long, label: "recorrido completo" },
  ]
    .filter((v) => Boolean(v))
    .map((v) => {
      const { cut, label } = v as { cut: NonNullable<typeof video.short>; label: string };
      return videoLd({
        title: `${system.name}: ${label}`,
        summary: `${pageTitle}. ${system.copy.es.summary}`,
        src: cut.src,
        poster: cut.poster ?? "/images/logo-mark.png",
        duration: isoDuration(cut.seconds),
        published: VIDEO_PUBLISHED,
      });
    });

  return (
    <ClientProviders>
      <JsonLd
        data={[
          softwareApplicationLd(system, "es"),
          breadcrumbLd([
            { name: "Inicio", url: `${SITE_CONFIG.url}/` },
            { name: "Sistemas", url: `${SITE_CONFIG.url}/#${SECTION_IDS.systems}` },
            { name: system.name, url },
          ]),
          ...(faq.length > 0 ? [faqPageLd(url, faq)] : []),
          ...videoNodes,
        ]}
      />
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <SystemPage
          id={system.id}
          video={video}
          tagline={seo?.tagline}
          relatedGuides={(seo?.guides ?? []).flatMap((slug) => {
            const g = findGuide(slug);
            return g ? [{ slug: g.slug, title: g.title, summary: g.summary }] : [];
          })}
        />
      </main>
      <Footer />
    </ClientProviders>
  );
}
