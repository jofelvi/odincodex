import type { Metadata, ResolvingMetadata } from "next";
import { VIDEO_PUBLISHED, isoDuration, videoSets } from "@/data/videos";
import { SITE_CONFIG } from "@/lib/constants";
import { VIDEOS_URL, breadcrumbLd, videoLd } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import ClientProviders from "@/components/layout/ClientProviders";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Breadcrumb } from "@/components/sections/Guides/GuideParts";
import VideoSetPlayer from "@/components/sections/Videos/VideoSetPlayer";

const TITLE = "Videos de sistemas POS, nómina y facturación";
const DESCRIPTION =
  "Mira cómo funcionan Valhalla ERP, Bifrost ERP, Heimdall, Thor, Asgard y Forseti en recorridos completos y cortos. Elige tu sistema y pide una demo.";

export async function generateMetadata(_: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const inherited = await parent;
  const ogImages = inherited.openGraph?.images ?? [];
  const twitterImages = inherited.twitter?.images?.length ? inherited.twitter.images : ogImages;
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/videos" },
    openGraph: {
      title: `${TITLE} | ${SITE_CONFIG.name}`,
      description: DESCRIPTION,
      url: "/videos",
      siteName: SITE_CONFIG.name,
      type: "website",
      locale: "es_419",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${TITLE} | ${SITE_CONFIG.name}`,
      description: DESCRIPTION,
      images: twitterImages,
    },
  };
}

export default function VideosRoute() {
  const videoNodes = videoSets.flatMap((set) => {
    const main = set.files.find((f) => f.cut === "full" && f.format === "landscape");
    if (!main) return [];
    return [
      videoLd({
        title: `${set.title}: video de presentación`,
        summary: set.summary,
        src: main.src,
        poster: main.poster,
        duration: isoDuration(main.seconds),
        published: VIDEO_PUBLISHED,
      }),
    ];
  });

  return (
    <ClientProviders>
      <JsonLd
        data={[
          ...videoNodes,
          breadcrumbLd([
            { name: "Inicio", url: `${SITE_CONFIG.url}/` },
            { name: "Videos", url: VIDEOS_URL },
          ]),
        ]}
      />
      <Navbar />
      <main id="main" tabIndex={-1} lang="es" className="outline-none">
        <div className="page pt-26 pb-20 lg:pt-30 lg:pb-28">
          <Breadcrumb items={[{ label: "Inicio", href: "/" }, { label: "Videos" }]} />

          <header className="mt-8 mb-12 max-w-[46rem] lg:mb-16">
            <h1 className="text-[clamp(2.4rem,5.2vw,4rem)] leading-[1.03] font-semibold tracking-[-0.03em] text-parchment [text-wrap:balance]">
              Videos de los sistemas: punto de venta, nómina y facturación
            </h1>
            <p className="mt-6 max-w-[58ch] text-[1.1875rem] leading-[1.55] text-mist md:text-xl">
              Cada video recorre un negocio real de principio a fin. Elige la versión completa o la corta, en
              horizontal para la web o en vertical para redes y estados de WhatsApp.
            </p>
          </header>

          <div className="border-b border-line">
            {videoSets.map((set) => (
              <VideoSetPlayer key={set.id} set={set} />
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </ClientProviders>
  );
}
