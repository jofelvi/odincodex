"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatDuration } from "@/data/videos";

export interface VideoClip {
  src: string;
  poster: string | null;
  seconds: number;
}

/** Built on the server (src/lib/videos.ts): only files that exist. */
export interface VideoPlayerSources {
  short: VideoClip | null;
  long: VideoClip | null;
}

export interface VideoPlayerLabels {
  label: string;
  play: string;
  shortCaption: string;
  longCaption: string;
  openLong: string;
  backToShort: string;
  pendingTitle: string;
  pendingBody: string;
  unsupported: string;
}

type Cut = "short" | "long";

/**
 * The presentation video of a system: the short cut first, and a control that
 * swaps the same frame to the full walkthrough. Nothing downloads until the
 * visitor presses play (preload="none" behind the poster), it never autoplays
 * on load, and a missing or broken file turns into a quiet «in production»
 * state instead of a dead player.
 */
export default function VideoPlayer({
  sources,
  labels,
  fallbackMark,
  className = "",
}: {
  sources: VideoPlayerSources;
  labels: VideoPlayerLabels;
  /** Drawn in the empty frame when there is no poster (the system's mark). */
  fallbackMark?: ReactNode;
  className?: string;
}) {
  const [failed, setFailed] = useState<Record<Cut, boolean>>({ short: false, long: false });
  const usable: Record<Cut, VideoClip | null> = {
    short: failed.short ? null : sources.short,
    long: failed.long ? null : sources.long,
  };
  const first: Cut | null = usable.short ? "short" : usable.long ? "long" : null;

  const [cut, setCut] = useState<Cut | null>(first);
  const [started, setStarted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  /** Play as soon as the new source mounts (the visitor asked for it). */
  const playOnMount = useRef(false);

  const active: Cut | null = cut && usable[cut] ? cut : first;
  const clip = active ? usable[active] : null;
  const src = clip?.src ?? null;

  useEffect(() => {
    if (!playOnMount.current) return;
    playOnMount.current = false;
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => {
      // Autoplay policies may refuse; the native controls are already showing.
    });
  }, [src]);

  if (!active || !clip || !src) {
    const poster = sources.short?.poster ?? sources.long?.poster ?? null;
    return (
      <figure
        aria-label={labels.label}
        className={`relative grid aspect-video place-items-center overflow-hidden rounded-2xl border border-line bg-night-deep ${className}`}
      >
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element -- poster of a file that may not exist in every deploy
          <img src={poster} alt="" className="absolute inset-0 size-full object-cover opacity-40" />
        )}
        <figcaption className="relative flex max-w-[34ch] flex-col items-center gap-3 px-6 text-center">
          {!poster && fallbackMark && <span className="text-bronze">{fallbackMark}</span>}
          <span className="text-lg font-semibold text-parchment">{labels.pendingTitle}</span>
          <span className="text-[0.9375rem] leading-snug text-mist">{labels.pendingBody}</span>
        </figcaption>
      </figure>
    );
  }

  const start = () => {
    playOnMount.current = false;
    setStarted(true);
    const video = videoRef.current;
    video?.play().catch(() => undefined);
  };

  const swap = (next: Cut) => {
    playOnMount.current = true;
    setStarted(true);
    setCut(next);
  };

  const other: Cut = active === "short" ? "long" : "short";
  const canSwap = Boolean(usable[other]);

  return (
    <figure aria-label={labels.label} className={className}>
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-night-deep">
        <video
          // A new key remounts the element, so the poster frame and the source change together.
          key={src}
          ref={videoRef}
          src={src}
          poster={clip.poster ?? undefined}
          preload="none"
          playsInline
          controls={started}
          onError={() => {
            setStarted(false);
            setFailed((prev) => ({ ...prev, [active]: true }));
          }}
          className="absolute inset-0 size-full object-cover"
        >
          {labels.unsupported}
        </video>

        {/* Before the first play: the poster with one clear action. */}
        <button
          type="button"
          onClick={start}
          aria-label={labels.play}
          tabIndex={started ? -1 : 0}
          aria-hidden={started || undefined}
          className={`group absolute inset-0 grid place-items-center transition-opacity duration-200 ease-[var(--ease-out-strong)] ${
            started ? "pointer-events-none opacity-0" : "opacity-100"
          } ${clip.poster ? "bg-night-deep/25" : ""}`}
        >
          {!clip.poster && fallbackMark && (
            <span aria-hidden="true" className="absolute text-bronze/40">
              {fallbackMark}
            </span>
          )}
          <span className="press relative grid size-18 place-items-center rounded-full bg-bronze text-night-deep shadow-[0_12px_32px_-12px_rgb(0_0_0/0.7)] group-hover:bg-bronze-bright group-active:scale-[0.97] motion-reduce:group-active:scale-100">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor">
              <path d="M7 4.8v14.4a1 1 0 0 0 1.52.85l11.3-7.2a1 1 0 0 0 0-1.7L8.52 3.95A1 1 0 0 0 7 4.8Z" />
            </svg>
          </span>
        </button>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <span className="text-[0.9375rem] text-mist">
          {active === "short" ? labels.shortCaption : labels.longCaption}
          <span className="figures text-mist-dim">, {formatDuration(clip.seconds)}</span>
        </span>
        {canSwap && (
          <button
            type="button"
            onClick={() => swap(other)}
            className="press -mx-2 inline-flex min-h-11 items-center rounded-lg px-2 text-[0.9375rem] font-semibold text-parchment hover:text-bronze-bright"
          >
            {other === "long" ? (
              <>
                {labels.openLong}
                <span className="figures ml-1.5 font-normal text-mist">{formatDuration(usable.long?.seconds ?? 0)}</span>
              </>
            ) : (
              labels.backToShort
            )}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
