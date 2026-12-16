"use client";

import { useEffect, useRef, useState } from "react";

const LOOP = "/brand-anim/odincodex-bucle-pie.mp4";
const POSTER = "/brand-anim/odincodex-poster-pie.webp";

/**
 * The footer's living logo: a short loop (background baked in as night-deep, the
 * footer's ground). Its box is reserved by width and aspect ratio, so nothing
 * shifts. Nothing downloads until the footer comes near: the poster then, the
 * loop only once it is in view (it plays while on screen and pauses when it
 * leaves). With reduced motion it stays the still poster.
 */
export default function FooterMark({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const inView = useRef(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Ask for the poster a screen ahead, so it is there when the footer arrives.
    const approach = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          approach.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    approach.observe(video);

    const visibility = reduce
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            if (!entry) return;
            inView.current = entry.isIntersecting;
            if (entry.isIntersecting) video.play().catch(() => undefined);
            else if (!video.paused) video.pause();
          },
          { threshold: 0.35 },
        );
    visibility?.observe(video);

    return () => {
      approach.disconnect();
      visibility?.disconnect();
    };
  }, []);

  // The source arrives with `near`; if the footer is already on screen by then, start it.
  useEffect(() => {
    const video = ref.current;
    if (!near || !video || !inView.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.play().catch(() => undefined);
  }, [near]);

  return (
    <video
      ref={ref}
      src={near ? LOOP : undefined}
      poster={near ? POSTER : undefined}
      width={300}
      height={356}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
      className={`feather-edges block aspect-[300/356] h-auto bg-night-deep ${className}`}
    />
  );
}
