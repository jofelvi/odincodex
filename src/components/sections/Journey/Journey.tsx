"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { SECTION_IDS } from "@/lib/constants";
import { scrollToSection } from "@/lib/scroll";
import { systems } from "@/data/systems";
import { useI18n } from "@/i18n";
import { useCopy } from "@/i18n/useCopy";
import Button from "@/components/ui/Button";
import NorseIcon from "@/components/ui/NorseIcon";
import RuneVerb, { Phrase, type PhraseState } from "@/components/sections/Hero/RuneVerb";
import { HERO_COPY, HERO_TARGETS } from "@/components/sections/Hero/copy";
import type { JourneyEngine } from "./shared";
import ClipPanel from "./ClipPanel";
import { JOURNEY_COPY, LARGE_MEDIA, PORTRAIT_MEDIA, STARTS, STOPS, TOTAL_LENGTH, scenePath, type Look, type Stop, type StopId } from "./stops";

/** viaje: full-screen scenes (proposal A, the home). columna: glass sheets around a column (B). */
export type JourneyVariant = "viaje" | "columna";

/** Copy waits for the scene to settle and leaves before the next change begins. */
const TEXT_IN = 0.12;
const TEXT_OUT = 0.42;
/** Where the side menu leaves the reader inside a stop. */
const REST = 0.62;

const LAST = STOPS.length - 1;
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function activeAt(pos: number): { index: number; shown: boolean } {
  let index = 0;
  STARTS.forEach((start, i) => {
    if (i > 0 && pos >= start + TEXT_IN) index = i;
  });
  const end = (STARTS[index] ?? 0) + (STOPS[index]?.length ?? 0);
  return { index, shown: index === LAST || pos < end - TEXT_OUT };
}

/** A real GPU behind WebGL 2; software renderers get the pictures instead. */
function hasGpu(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/SwiftShader|llvmpipe|Basic Render/i.test(name);
}

/** A stop's picture as page content, in the size the screen needs. */
function ScenePicture({ stop, look, className, on, lazy }: { stop: Stop; look: Look; className?: string; on?: boolean; lazy?: boolean }) {
  if (!stop.scene) return null;
  return (
    <picture>
      <source media={PORTRAIT_MEDIA} srcSet={scenePath(stop.scene, "v", look)} />
      <source media={LARGE_MEDIA} srcSet={scenePath(stop.scene, "xl", look)} />
      <img
        src={scenePath(stop.scene, "md", look)}
        alt=""
        className={className}
        data-on={on || undefined}
        loading={lazy ? "lazy" : undefined}
        style={{ objectPosition: `${stop.subject * 100}% 50%` }}
      />
    </picture>
  );
}

/**
 * The home's scroll journey. The copy is real page text over a pinned stage; the
 * canvas behind it is decoration and loads after the page. Without WebGL the same
 * stage crossfades the pictures, and with reduced motion the stops simply stack.
 */
export default function Journey({ variant = "viaje", look = "stone" }: { variant?: JourneyVariant; look?: Look }) {
  const { locale } = useI18n();
  const hero = useCopy(HERO_COPY);
  const c = useCopy(JOURNEY_COPY);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState({ index: 0, shown: true });
  const [mode, setMode] = useState<"waiting" | "live" | "pictures">("waiting");
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas || prefersReducedMotion()) return;

    let engine: JourneyEngine | null = null;
    let disposed = false;
    let frame = 0;
    let startTimer: number | undefined;
    let inView = true;
    let last = performance.now();
    let time = 0;
    let pos = -1;
    const size = { w: 0, h: 0 };
    const aim = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      time += Math.min(dt, 0.05);
      const goal = Math.min(TOTAL_LENGTH - 1, Math.max(0, -section.getBoundingClientRect().top / stage.offsetHeight));
      // The wheel gives steps; the camera follows with weight. Native scroll is untouched.
      pos = pos < 0 || Math.abs(goal - pos) > 4 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * 5.5));
      const next = activeAt(pos);
      setActive((prev) => (prev.index === next.index && prev.shown === next.shown ? prev : next));
      const k = 1 - Math.exp(-dt * 3);
      pointer.x += (aim.x - pointer.x) * k;
      pointer.y += (aim.y - pointer.y) * k;
      // The sheet hangs in the same air as the scene: it drifts with the scroll and the pointer.
      const sheet = stage.querySelector<HTMLElement>('.journey-stop[data-state="current"] .journey-sheet');
      if (sheet) {
        const through = (pos - (STARTS[next.index] ?? 0)) / (STOPS[next.index]?.length ?? 1) - 0.5;
        sheet.style.transform = `translateY(${(-through * 5).toFixed(2)}vh) rotateX(${(2 - pointer.y * 4).toFixed(2)}deg) rotateY(${(-11 + through * 7 + pointer.x * 5).toFixed(2)}deg)`;
      }
      if (engine) {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (w !== size.w || h !== size.h) {
          size.w = w;
          size.h = h;
          engine.resize(w, h);
        }
        engine.render(pos, pointer, time, dt);
      }
      wake();
    };
    const wake = () => {
      if (frame || disposed || !inView || document.hidden) return;
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      setOnScreen(inView);
      wake();
    });
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      aim.x = (e.clientX / window.innerWidth) * 2 - 1;
      aim.y = 1 - (e.clientY / window.innerHeight) * 2;
    };

    const start = async () => {
      if (!hasGpu()) {
        setMode("pictures");
        return;
      }
      try {
        const create =
          variant === "viaje" ? (await import("./viaje")).createViaje : (await import("./columna")).createColumna;
        if (disposed) return;
        const small = Math.min(window.innerWidth, window.innerHeight) < 700;
        engine = create({ canvas, small, look, onReady: () => setMode("live") });
        wake();
      } catch {
        if (!disposed) setMode("pictures");
      }
    };
    // Decoration never competes with the first paint.
    const schedule = () => {
      startTimer = window.setTimeout(() => void start(), 60);
    };

    observer.observe(section);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pointermove", onPointer, { passive: true });
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(startTimer);
      window.removeEventListener("load", schedule);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", wake);
      observer.disconnect();
      engine?.dispose();
    };
  }, [variant, look]);

  const goTo = (i: number) => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    if (prefersReducedMotion()) {
      document.getElementById(`parada-${STOPS[i]?.id}`)?.scrollIntoView();
      return;
    }
    const at = i === 0 ? 0 : Math.min((STARTS[i] ?? 0) + REST, TOTAL_LENGTH - 1);
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + at * stage.offsetHeight, behavior: "smooth" });
  };

  const stateOf = (i: number): PhraseState => {
    if (i === active.index) return active.shown ? "current" : "past";
    return i < active.index ? "past" : "idle";
  };

  const step = (i: number) => ({ "--i": i }) as CSSProperties;

  const menuOf = (id: StopId): string => (id === "hero" ? c.heroMenu : c.stops[id].menu);

  const heroBody = (
    <>
      <div
        style={step(0)}
        className="rise max-w-[16ch] text-[clamp(2.5rem,5.2vw,4.75rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-parchment"
      >
        <h1 id="hero-title" className="[text-wrap:balance]">
          {hero.titleLead} <span className="sr-only">{hero.verbs[hero.verbs.length - 1]}</span>
        </h1>
        <RuneVerb key={locale} phrases={hero.verbs} />
      </div>
      <p style={step(1)} className="rise mt-6 max-w-[46ch] text-lg leading-relaxed text-mist">
        {hero.lede}
      </p>
      <div style={step(2)} className="rise mt-8 flex flex-wrap gap-3">
        <Button size="large" onClick={() => scrollToSection(HERO_TARGETS.primary)}>
          {hero.primary}
        </Button>
        <Button size="large" variant="secondary" onClick={() => goTo(1)}>
          {c.hint}
        </Button>
      </div>
    </>
  );

  const stopBody = (i: number, id: Exclude<StopId, "hero">): ReactNode => {
    const system = systems.find((s) => s.id === id);
    const copy = system?.copy[locale];
    const { title, body } = c.stops[id];
    return (
      <>
        <h2 className="sr-only">{system ? `${system.name}: ${title}` : title}</h2>
        {system && copy && (
          <div className="journey-who">
            <div aria-hidden="true" className="rune-verb journey-name">
              <Phrase text={system.name} state={stateOf(i)} last />
            </div>
            <p className="journey-copy">{copy.sector}</p>
          </div>
        )}
        <div aria-hidden="true" className="rune-verb journey-title">
          <Phrase text={title} state={stateOf(i)} last />
        </div>
        <div className="journey-copy">
          <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-mist">
            {copy ? (body ?? copy.summary) : id === "odin" ? c.suiteBody : c.brandBody}
          </p>
          {copy && (
            <ul className="journey-points">
              {copy.highlights.map((point, n) => (
                <li key={point} style={step(n)}>{point}</li>
              ))}
            </ul>
          )}
          {system && (
            <Link
              href={`/sistemas/${system.id}`}
              className="press mt-7 inline-flex min-h-12 items-center rounded-lg border border-line-strong bg-night/60 px-6 font-semibold text-parchment hover:border-mist hover:bg-surface"
            >
              {c.see(system.name)}
            </Link>
          )}
          {id === "drakkar" && (
            <Button size="large" className="mt-7" onClick={() => scrollToSection(SECTION_IDS.contact)}>
              {c.brandCta}
            </Button>
          )}
        </div>
      </>
    );
  };

  /** The hall ships with the page; the rest only when there is no WebGL. */
  const showsPicture = (i: number) =>
    (i === 0 && variant === "viaje") || (mode === "pictures" && Math.abs(i - active.index) < 2);

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.hero}
      aria-labelledby="hero-title"
      className="journey"
      data-variant={variant}
      data-look={look}
      data-mode={mode}
      style={{ "--journey-length": TOTAL_LENGTH } as CSSProperties}
    >
      <div ref={stageRef} className="journey-stage">
        <div className="journey-back" aria-hidden="true">
          {STOPS.map((stop, i) => showsPicture(i) && <ScenePicture key={stop.id} stop={stop} look={look} on={i === active.index} />)}
          <canvas ref={canvasRef} />
        </div>

        <nav aria-label={c.nav} className="journey-rail">
          <ul>
            {STOPS.map((stop, i) => {
              const system = systems.find((s) => s.id === stop.id);
              return (
                <li key={stop.id}>
                  <button type="button" aria-current={i === active.index ? "step" : undefined} onClick={() => goTo(i)}>
                    <span className="journey-rail-mark" aria-hidden="true">
                      {system && <NorseIcon id={system.id} className="h-5 w-5" />}
                    </span>
                    <span className="journey-rail-name">{menuOf(stop.id)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {STOPS.map((stop, i) => (
          <div key={stop.id} id={`parada-${stop.id}`} className="journey-stop" data-state={stateOf(i)}>
            {/* Painted only when the stops stack (reduced motion); lazy, so nobody else pays for it. */}
            <ScenePicture stop={stop} look={look} className="journey-still" lazy />
            <div className="page">
              <div className="journey-text">{stop.id === "hero" ? heroBody : stopBody(i, stop.id)}</div>
              {/* In B the clip already hangs inside the 3D scene. */}
              {(variant === "viaje" || mode === "pictures") && stop.id !== "hero" && stop.id !== "odin" && stop.id !== "drakkar" && (
                <ClipPanel
                  id={stop.id}
                  name={systems.find((s) => s.id === stop.id)?.name ?? ""}
                  near={Math.abs(i - active.index) < 2}
                  playing={onScreen && active.shown && i === active.index}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
