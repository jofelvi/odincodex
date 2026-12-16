import type { Locale } from "@/i18n";
import type { FaqItem, SystemEntry } from "@/types";
import { systems } from "@/data/systems";
import { PLAN_CYCLES, isPlanSystem, isValidPrice, plans } from "@/data/plans";
import { SECTION_IDS, SITE_CONFIG } from "@/lib/constants";

/**
 * schema.org structured data (JSON-LD) builders. Pure functions: each returns
 * a plain node that <JsonLd> serialises. Only facts the owner has confirmed go
 * here; anything not provided (address, phone, profiles, prices, ratings) is
 * left out on purpose and marked where it would go.
 */

export type JsonLdPrimitive = string | number | boolean;
export type JsonLdValue = JsonLdPrimitive | JsonLdObject | JsonLdValue[];
export interface JsonLdObject {
  [key: string]: JsonLdValue;
}
export interface JsonLdNode extends JsonLdObject {
  "@type": string | string[];
}

const SITE_URL = SITE_CONFIG.url;
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const ORGANIZATION_REF: JsonLdObject = { "@id": ORGANIZATION_ID };

const ORGANIZATION_DESCRIPTION =
  "Estudio de software que adapta sus propios sistemas de gestión a la marca y la operación de cada negocio: punto de venta para restaurantes, gestión de clubes privados, verificación de pago móvil, autopago con pago móvil, recursos humanos y facturación. Y software a medida cuando ningún sistema encaja.";

const AREA_SERVED: JsonLdValue[] = [
  { "@type": "Country", name: "Venezuela" },
  { "@type": "Place", name: "Latinoamérica" },
];

/** Public URL of a system's own page. */
export function systemUrl(id: SystemEntry["id"]): string {
  return `${SITE_URL}/sistemas/${id}`;
}

export function organizationLd(): JsonLdNode {
  return {
    // A software company with a visitable office: Organization + LocalBusiness
    // (ProfessionalService), so the address can back the Google Business Profile.
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORGANIZATION_ID,
    name: SITE_CONFIG.name,
    url: `${SITE_URL}/`,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/images/logo-mark.png`,
      contentUrl: `${SITE_URL}/images/logo-mark.png`,
      width: 512,
      height: 512,
    },
    email: SITE_CONFIG.email,
    description: ORGANIZATION_DESCRIPTION,
    areaServed: AREA_SERVED,
    knowsAbout: [
      "Punto de venta",
      "ERP",
      "Facturación SENIAT",
      "Pago móvil",
      "Recursos humanos",
      "Gestión de clubes privados",
      "Software a medida",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      email: SITE_CONFIG.email,
      availableLanguage: ["es", "en"],
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE_CONFIG.address.street,
      addressLocality: SITE_CONFIG.address.city,
      addressRegion: SITE_CONFIG.address.region,
      addressCountry: SITE_CONFIG.address.country,
    },
    // Pending from the owner, add only with real data:
    // telephone: "+58…" (also inside contactPoint),
    // sameAs: [Google Business Profile, LinkedIn, Instagram… profile URLs],
  };
}

export function websiteLd(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: SITE_CONFIG.name,
    inLanguage: "es",
    publisher: ORGANIZATION_REF,
  };
}

/** The systems in production, in display order, each pointing to its page. */
export function systemsItemListLd(): JsonLdNode {
  const live = systems.filter((system) => system.stage === "live");
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/#sistemas`,
    name: "Sistemas de gestión de OdinCodex",
    numberOfItems: live.length,
    itemListElement: live.map((system, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: system.name,
      url: systemUrl(system.id),
    })),
  };
}

/** Maps the free-text platform lines of a system to operating systems. */
function operatingSystems(platforms: string[]): string[] {
  const text = platforms.join(" ").toLowerCase();
  const found: string[] = [];
  if (/web|navegador|browser|pwa/.test(text)) found.push("Web");
  if (text.includes("android")) found.push("Android");
  if (/\bios\b/.test(text)) found.push("iOS");
  return found;
}

export function softwareApplicationLd(
  system: SystemEntry,
  locale: Locale = "es",
): JsonLdNode {
  const copy = system.copy[locale];
  const url = systemUrl(system.id);
  const node: JsonLdNode = {
    "@type": "SoftwareApplication",
    "@id": `${url}#software`,
    name: system.name,
    url,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: copy.sector,
    description: copy.summary,
    inLanguage: locale,
    provider: ORGANIZATION_REF,
    publisher: ORGANIZATION_REF,
    // No aggregateRating: there are no published reviews. Offers appear only for
    // plans with a real price in src/data/plans.ts (see planOffers).
  };
  const offers = planOffers(system, url);
  if (offers.length > 0) node.offers = offers;
  const os = operatingSystems(copy.platforms);
  if (os.length > 0) node.operatingSystem = os.join(", ");
  if (copy.modules.length > 0) {
    node.featureList = copy.modules.map((module) => module.title);
  }
  return node;
}

const CYCLE_NAME = { monthly: "Plan mensual", annual: "Plan anual" } as const;
const CYCLE_UNIT = { monthly: "MON", annual: "ANN" } as const;

/** One Offer per plan that has a published price; none while prices are «Consultar». */
function planOffers(system: SystemEntry, url: string): JsonLdValue[] {
  if (!isPlanSystem(system.id)) return [];
  const systemPlans = plans[system.id];
  return PLAN_CYCLES.flatMap((cycle): JsonLdValue[] => {
    const price = systemPlans[cycle].priceUsd;
    if (!isValidPrice(price)) return [];
    return [
      {
        "@type": "Offer",
        name: `${system.name}, ${CYCLE_NAME[cycle].toLowerCase()}`,
        url: `${url}#planes`,
        price: price.toFixed(2),
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        seller: ORGANIZATION_REF,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: price.toFixed(2),
          priceCurrency: "USD",
          referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: CYCLE_UNIT[cycle] },
        },
      },
    ];
  });
}

export function breadcrumbLd(items: { name: string; url: string }[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Questions and answers shown on a page, as a FAQPage. The text must match what
 * is visible on that page. Google limits FAQ rich results to a few site types,
 * so this mainly helps search engines and AI answers read the Q&A pairs.
 */
export function faqPageLd(url: string, items: FaqItem[]): JsonLdNode {
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    inLanguage: "es",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** The custom-software offer, provided by the organization. */
export function serviceLd(): JsonLdNode {
  return {
    "@type": "Service",
    "@id": `${SITE_URL}/#software-a-medida`,
    name: "Software a medida",
    serviceType: "Desarrollo de software a medida",
    url: `${SITE_URL}/#${SECTION_IDS.services}`,
    description:
      "Aplicaciones web, apps para Android e iOS, APIs e integraciones construidas para la operación de cada negocio cuando ningún sistema hecho encaja, con la misma ingeniería que sostiene nuestros sistemas en producción.",
    provider: ORGANIZATION_REF,
    areaServed: AREA_SERVED,
    inLanguage: "es",
  };
}

/** Public URL of a guide; the index lives at /guias. */
export function guideUrl(slug?: string): string {
  return slug ? `${SITE_URL}/guias/${slug}` : `${SITE_URL}/guias`;
}

/** A guide as an Article written and published by the organization. */
export function articleLd(guide: {
  slug: string;
  title: string;
  description: string;
  published: string;
  updated?: string;
  sections: { heading: string }[];
}): JsonLdNode {
  const url = guideUrl(guide.slug);
  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: guide.title,
    description: guide.description,
    url,
    mainEntityOfPage: url,
    datePublished: guide.published,
    dateModified: guide.updated ?? guide.published,
    inLanguage: "es",
    image: `${SITE_URL}/opengraph-image`,
    // Named inline: the full organization node lives on the home page, not on this one.
    author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE_CONFIG.name, url: `${SITE_URL}/` },
    publisher: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE_CONFIG.name,
      url: `${SITE_URL}/`,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/images/logo-mark.png` },
    },
    isPartOf: { "@id": WEBSITE_ID },
    articleSection: guide.sections.map((section) => section.heading),
  };
}

/** The guides index: an ItemList pointing to each guide. */
export function guidesItemListLd(items: { slug: string; title: string }[]): JsonLdNode {
  return {
    "@type": "ItemList",
    "@id": `${guideUrl()}#guias`,
    name: "Guías de OdinCodex",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.title,
      url: guideUrl(item.slug),
    })),
  };
}

/** Public URL of the videos page. */
export const VIDEOS_URL = `${SITE_URL}/videos`;

/** One presentation video, as a VideoObject. Uses the full landscape cut as the canonical file. */
export function videoLd(video: {
  title: string;
  summary: string;
  src: string;
  poster: string;
  duration: string;
  published: string;
}): JsonLdNode {
  return {
    "@type": "VideoObject",
    name: video.title,
    description: video.summary,
    contentUrl: `${SITE_URL}${video.src}`,
    thumbnailUrl: `${SITE_URL}${video.poster}`,
    uploadDate: video.published,
    duration: video.duration,
    inLanguage: "es",
    publisher: ORGANIZATION_REF,
  };
}
