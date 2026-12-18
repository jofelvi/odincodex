"use client";

import { useEffect, useRef, useState } from "react";
import { useCopy } from "@/i18n/useCopy";
import { JOURNEY_COPY, clipPath, clipPoster, filmPath, type TourSystemId } from "./stops";

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The visitor asked the browser to spend less data: the poster is enough. */
function savesData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData === true;
}

/**
 * A glass sheet hanging in front of the scene with a muted excerpt of the system's
 * own video. It plays only while its stop is on screen and nothing downloads before
 * the stop is near. Pressing it opens the whole video with sound.
 */
export default function ClipPanel({
  id,
  name,
  near,
  playing,
}: {
  id: TourSystemId;
  name: string;
  near: boolean;
  playing: boolean;
}) {
  const c = useCopy(JOURNEY_COPY);
  const clipRef = useRef<HTMLVideoElement>(null);
  const sheetRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState(false);

  // Once near, the poster stays. With reduced motion the stops stack and no scroll
  // position is tracked, so every poster is asked for from the start.
  useEffect(() => {
    if (near || prefersReducedMotion()) setWanted(true);
  }, [near]);

  useEffect(() => {
    const clip = clipRef.current;
    if (!clip) return;
    if (playing && !open && !prefersReducedMotion() && !savesData()) clip.play().catch(() => undefined);
    else clip.pause();
  }, [playing, open]);

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
  }, [open]);

  return (
    <div className="journey-clip">
      <button
        ref={sheetRef}
        type="button"
        className="journey-sheet"
        aria-label={c.watchLabel(name)}
        onClick={() => setOpen(true)}
      >
        <video
          ref={clipRef}
          src={clipPath(id)}
          poster={wanted ? clipPoster(id) : undefined}
          width={1280}
          height={720}
          preload="none"
          muted
          loop
          playsInline
          aria-hidden="true"
          tabIndex={-1}
        />
        <span className="journey-sheet-bar">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 4.8v14.4a1 1 0 0 0 1.52.85l11.3-7.2a1 1 0 0 0 0-1.7L8.52 3.95A1 1 0 0 0 7 4.8Z" />
          </svg>
          {c.watch}
        </span>
      </button>
      {open && (
        <dialog
          ref={dialogRef}
          className="journey-film"
          aria-label={name}
          onClose={() => {
            setOpen(false);
            sheetRef.current?.focus({ preventScroll: true });
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <form method="dialog">
            <button type="submit">{c.close}</button>
          </form>
          <video src={filmPath(id)} poster={clipPoster(id)} width={1920} height={1080} controls autoPlay playsInline />
        </dialog>
      )}
    </div>
  );
}
