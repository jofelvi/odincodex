import { systems } from "@/data/systems";
import type { SystemId } from "@/types";

/**
 * The presentation videos rendered from the odincodex-videos Remotion project.
 * Every set ships in two cuts (the full route and a short one for social media),
 * each in landscape (16:9) and portrait (9:16).
 *
 * The MP4 files and their posters are NOT in git: they are uploaded straight to
 * the server's public/videos/ folder (see .gitignore). File names follow
 * `<id>-<cut>-<format>.mp4` and `<id>-<cut>-<format>.jpg`.
 */

export type VideoCut = "full" | "short";
export type VideoFormat = "landscape" | "portrait";

export interface VideoFile {
  cut: VideoCut;
  format: VideoFormat;
  src: string;
  poster: string;
  seconds: number;
  width: number;
  height: number;
}

export interface VideoSet {
  id: SystemId | "odincodex";
  title: string;
  summary: string;
  /** System page, when the set belongs to a system. */
  href?: string;
  files: VideoFile[];
}

export const VIDEO_PUBLISHED = "2026-11-30";

const DIR = "/videos";
const CUTS: VideoCut[] = ["full", "short"];
const FORMATS: VideoFormat[] = ["landscape", "portrait"];

function videoFiles(id: VideoSet["id"], seconds: Record<VideoCut, number>): VideoFile[] {
  return CUTS.flatMap((cut) =>
    FORMATS.map((format) => {
      const base = `${DIR}/${id}-${cut}-${format}`;
      return {
        cut,
        format,
        src: `${base}.mp4`,
        poster: `${base}.jpg`,
        seconds: seconds[cut],
        width: format === "landscape" ? 1920 : 1080,
        height: format === "landscape" ? 1080 : 1920,
      };
    }),
  );
}

/** Durations of each cut, in seconds, as rendered (Remotion composition length / 30 fps). */
const SYSTEM_SECONDS: Partial<Record<SystemId, Record<VideoCut, number>>> = {
  valhalla: { full: 104.5, short: 58 },
  bifrost: { full: 127.1, short: 54 },
  heimdall: { full: 111.9, short: 54.5 },
  thor: { full: 97.6, short: 53.1 },
  asgard: { full: 210.9, short: 53.6 },
  forseti: { full: 123, short: 53.8 },
};

const systemSets: VideoSet[] = systems.flatMap((system) => {
  const seconds = SYSTEM_SECONDS[system.id];
  if (!seconds) return [];
  return [
    {
      id: system.id,
      title: system.name,
      summary: system.copy.es.summary,
      href: `/sistemas/${system.id}`,
      files: videoFiles(system.id, seconds),
    },
  ];
});

export const videoSets: VideoSet[] = [
  {
    id: "odincodex",
    title: "OdinCodex",
    summary:
      "Quiénes somos y qué hacemos: digitalizamos negocios y automatizamos sus procesos, del cuaderno y la hoja de cálculo al cierre del día desde el teléfono.",
    files: videoFiles("odincodex", { full: 123.3, short: 68.3 }),
  },
  ...systemSets,
];

/** "104.5" → "1:45" */
export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** "104.5" → "PT1M45S" (ISO 8601, for schema.org). */
export function isoDuration(seconds: number): string {
  const total = Math.round(seconds);
  return `PT${Math.floor(total / 60)}M${total % 60}S`;
}
