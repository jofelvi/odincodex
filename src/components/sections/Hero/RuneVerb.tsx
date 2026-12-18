"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * The hero's closing words, cycling without end: each letter rises through a mask as
 * its Elder Futhark rune (a real transliteration, not random glyphs), then
 * turns into the Latin letter. The last phrase, which completes the sentence, holds longer.
 * A phrase that already left goes back below the mask unseen, ready for its next turn.
 *
 * Every phrase is rendered stacked in one grid cell, so the block is as tall as
 * the longest phrase from the first paint and nothing below it moves while the
 * words change. It sits next to the h1, not inside it, and is aria-hidden: the
 * heading itself carries the finished sentence for readers and crawlers.
 *
 * Motion lives in globals.css (`.rune-verb`): CSS transitions keyed on
 * `data-state`, so a swap retargets instead of restarting. The first phrase
 * enters with a keyframe that ships in the server HTML and waits for the
 * first-visit intro, like the rest of the hero.
 */

/** Elder Futhark by sound. Letters without their own rune borrow the nearest. */
const RUNES: Record<string, string> = {
  a: "ᚨ", b: "ᛒ", c: "ᚲ", d: "ᛞ", e: "ᛖ", f: "ᚠ", g: "ᚷ", h: "ᚺ", i: "ᛁ",
  j: "ᛃ", k: "ᚲ", l: "ᛚ", m: "ᛗ", n: "ᚾ", ñ: "ᛜ", o: "ᛟ", p: "ᛈ", q: "ᚲ",
  r: "ᚱ", s: "ᛊ", t: "ᛏ", u: "ᚢ", v: "ᚹ", w: "ᚹ", x: "ᛉ", y: "ᛃ", z: "ᛉ",
  ".": "᛫",
};

function toRune(char: string): string {
  const lower = char.toLowerCase();
  if (lower === "ñ") return RUNES.ñ ?? char;
  const plain = lower.normalize("NFD").replace(/\p{M}/gu, "");
  return RUNES[plain] ?? "";
}

/** Letter stagger and timing, in ms. Mirrors the transition delays in globals.css. */
const LETTER_MS = 40;
const ENTER_MS = 800;
const INTRO_DELAY_MS = 150;
/** A swapped-in phrase waits this long for the outgoing one to clear the mask. */
const SWAP_DELAY_MS = 180;
const HOLD_MS = 1500;
const LAST_HOLD_MS = 4500;
/** From a phrase's swap to its last letter settled as Latin. */
const enterDuration = (letters: number) => letters * LETTER_MS + ENTER_MS;

export type PhraseState = "current" | "past" | "idle";

export function Phrase({ text, state, last }: { text: string; state: PhraseState; last: boolean }) {
  let letter = 0;
  const words = text.split(" ");
  return (
    <span className="rune-verb-phrase" data-state={state} data-last={last || undefined}>
      {words.map((word, w) => (
        <span key={w}>
          {w > 0 && " "}
          <span className="rune-verb-word">
            {[...word].map((char, c) => {
              const style = { "--l": letter++ } as CSSProperties;
              const rune = toRune(char);
              // The rune is drawn by CSS (::after from data-rune), so it is never page text.
              return (
                <span key={c} className="rune-verb-letter" style={style} data-rune={rune || undefined}>
                  <span className="rune-verb-glyph">{char}</span>
                </span>
              );
            })}
          </span>
        </span>
      ))}
    </span>
  );
}

export default function RuneVerb({ phrases }: { phrases: readonly string[] }) {
  const [{ index, previous }, setTurn] = useState({ index: 0, previous: -1 });
  // The first phrase rides the server-rendered keyframe until the first swap.
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    if (phrases.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.documentElement;
    let timer: number | undefined;
    let observer: MutationObserver | undefined;

    const letters = (i: number) => (phrases[i] ?? "").replace(/ /g, "").length;

    const advance = (i: number) => {
      const next = (i + 1) % phrases.length;
      setIntro(false);
      setTurn({ index: next, previous: i });
      timer = window.setTimeout(
        () => advance(next),
        SWAP_DELAY_MS + enterDuration(letters(next)) + (next === phrases.length - 1 ? LAST_HOLD_MS : HOLD_MS),
      );
    };

    const start = () => {
      timer = window.setTimeout(
        () => advance(0),
        INTRO_DELAY_MS + enterDuration(letters(0)) + HOLD_MS,
      );
    };

    // While the first-visit intro is on screen the hero waits (its rise is paused).
    if (root.getAttribute("data-intro") === "on") {
      observer = new MutationObserver(() => {
        if (root.getAttribute("data-intro") !== "on") {
          observer?.disconnect();
          start();
        }
      });
      observer.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    } else {
      start();
    }

    return () => {
      observer?.disconnect();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [phrases]);

  return (
    <div className="rune-verb" data-intro={intro || undefined} aria-hidden="true">
      {phrases.map((text, i) => (
        <Phrase
          key={text}
          text={text}
          last={i === phrases.length - 1}
          state={i === index ? "current" : i === previous ? "past" : "idle"}
        />
      ))}
    </div>
  );
}
