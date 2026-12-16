import { existsSync } from "node:fs";
import { join } from "node:path";
import { videoSets, type VideoCut, type VideoSet } from "@/data/videos";

/**
 * Picks the presentation clips a page shows, from the catalogue in
 * src/data/videos.ts, and keeps only the files that are really on disk.
 *
 * The MP4s and posters are NOT in git: they live in the server's public/videos/
 * and must be there before `pnpm build`, because Next.js serves only what public/
 * held at build time. Pages call this while rendering (at build), so a local
 * build without the files shows the quiet «Video en preparación» state instead
 * of a player pointing at nothing.
 *
 * Inline players use the landscape cuts on every screen: a 9:16 clip inline on
 * a phone would fill most of the viewport and push the plans and «Contratar» a
 * whole screen further down, while the landscape clip goes full screen with one
 * tap. The portrait cuts stay on /videos, which is built for watching.
 */

const PUBLIC_DIR = join(process.cwd(), "public");

function onDisk(publicPath: string): boolean {
  return existsSync(join(PUBLIC_DIR, ...publicPath.split("/").filter(Boolean)));
}

export interface ClipSource {
  src: string;
  /** null when the poster file is missing. */
  poster: string | null;
  seconds: number;
}

export interface VideoSources {
  /** Short landscape cut (45 to 70 s), shown first. */
  short: ClipSource | null;
  /** Full landscape walkthrough, behind «Ver recorrido completo». */
  long: ClipSource | null;
}

function clip(set: VideoSet, cut: VideoCut): ClipSource | null {
  const file = set.files.find((f) => f.cut === cut && f.format === "landscape");
  if (!file || !onDisk(file.src)) return null;
  return { src: file.src, poster: onDisk(file.poster) ? file.poster : null, seconds: file.seconds };
}

export function videoSources(id: VideoSet["id"]): VideoSources {
  const set = videoSets.find((s) => s.id === id);
  if (!set) return { short: null, long: null };
  return { short: clip(set, "short"), long: clip(set, "full") };
}
