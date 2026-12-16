"use client";

import { useCopy, type Bilingual } from "@/i18n/useCopy";
import VideoPlayer, { type VideoPlayerSources } from "@/components/ui/VideoPlayer";

const COPY: Bilingual<{
  title: string;
  body: string;
  label: string;
  play: string;
  shortCaption: string;
  longCaption: string;
  openLong: string;
  backToShort: string;
  pending: string;
  unsupported: string;
}> = {
  es: {
    title: "Quiénes somos y qué hacemos.",
    body: "Digitalizamos negocios y automatizamos sus procesos: del cuaderno y la hoja de cálculo al cierre del día desde el teléfono. Cada sistema tiene además su propio recorrido y sus planes en su página.",
    label: "Video de presentación de OdinCodex",
    play: "Reproducir el video de presentación de OdinCodex",
    shortCaption: "Presentación de OdinCodex",
    longCaption: "Presentación completa",
    openLong: "Ver presentación completa",
    backToShort: "Volver a la versión corta",
    pending: "Video en preparación",
    unsupported: "Tu navegador no puede reproducir este video.",
  },
  en: {
    title: "Who we are and what we do.",
    body: "We digitize businesses and automate their processes: from the notebook and the spreadsheet to closing the day from a phone. Each system also has its own walkthrough and plans on its page.",
    label: "OdinCodex presentation video",
    play: "Play the OdinCodex presentation video",
    shortCaption: "OdinCodex presentation",
    longCaption: "Full presentation",
    openLong: "Watch the full presentation",
    backToShort: "Back to the short version",
    pending: "Video in production",
    unsupported: "Your browser cannot play this video.",
  },
};

/**
 * The home's presentation film (src/data/videos.ts, set "odincodex"). Rendered
 * only when its short cut is on the server (the page checks at build), so the
 * home never shows an empty frame.
 */
export default function Film({ sources }: { sources: VideoPlayerSources }) {
  const c = useCopy(COPY);
  return (
    <section aria-labelledby="film-title" className="border-t border-line py-24 md:py-28">
      <div className="page grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="max-w-[30rem]">
          <h2
            id="film-title"
            className="text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-balance text-parchment"
          >
            {c.title}
          </h2>
          <p className="mt-5 text-[1.0625rem] leading-[1.6] text-mist">{c.body}</p>
        </div>
        <VideoPlayer
          sources={sources}
          labels={{
            label: c.label,
            play: c.play,
            shortCaption: c.shortCaption,
            longCaption: c.longCaption,
            openLong: c.openLong,
            backToShort: c.backToShort,
            pendingTitle: c.pending,
            pendingBody: "",
            unsupported: c.unsupported,
          }}
        />
      </div>
    </section>
  );
}
