/**
 * First-visit intro: the OdinCodex logo assembling, over the real page.
 *
 * The page underneath is the normal server-rendered page (same HTML, same LCP
 * element); this is only an overlay on top of it. Everything is decided by an
 * inline script that runs while the HTML is parsed, before the first paint:
 * - shown once per browser session (sessionStorage), never with reduced motion;
 * - otherwise the overlay stays `hidden` and its video never gets a source, so a
 *   repeat visit downloads nothing and never flashes it.
 * It leaves when the animation has ended and the page has loaded (whichever is
 * later), at the latest after HARD_CAP_MS, or at once on any click, key, wheel or
 * touch. The clip runs at 1.5x so its 5 s fit inside the cap. The final-frame
 * poster appears only if the clip cannot play (autoplay refused, decode error).
 *
 * Plain HTML plus a script, rendered through dangerouslySetInnerHTML so React
 * never hydrates or re-renders it (the script edits it before hydration).
 */

const VIDEO = "/brand-anim/odincodex-armado.mp4";
const POSTER = "/brand-anim/odincodex-poster.webp";
const STORAGE_KEY = "odincodex-intro";
const HARD_CAP_MS = 3400;
const PLAYBACK_RATE = 1.5;
/** Exit: faster than the entrance would be (Emil: the system responding is quick). */
const EXIT_MS = 280;

// The overlay's ground is exactly the night token: the clip has that colour baked in.
const MARKUP = `
<div id="odx-intro" hidden aria-hidden="true" class="intro fixed inset-0 z-[100] grid cursor-pointer place-items-center bg-night">
  <video id="odx-intro-video" muted playsinline preload="none" width="440" height="523" class="intro-video feather-edges h-auto w-[200px] sm:w-[220px]"></video>
</div>
<script>
(function () {
  var d = document, root = d.documentElement;
  var el = d.getElementById("odx-intro"), v = d.getElementById("odx-intro-video");
  if (!el || !v) return;
  try {
    if (sessionStorage.getItem("${STORAGE_KEY}")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sessionStorage.setItem("${STORAGE_KEY}", "1");
  } catch (e) { return; }

  root.setAttribute("data-intro", "on");
  el.hidden = false;
  var ended = false, loaded = d.readyState === "complete", gone = false;

  function leave() {
    if (gone) return;
    gone = true;
    root.setAttribute("data-intro", "leaving");
    el.classList.add("is-leaving");
    off();
    setTimeout(function () {
      el.hidden = true;
      try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {}
      root.removeAttribute("data-intro");
      if (el.parentNode) el.parentNode.removeChild(el);
    }, ${EXIT_MS});
  }
  function check() { if (ended && loaded) leave(); }
  function onKey(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " " || e.key === "Tab") leave(); }
  var events = ["pointerdown", "wheel", "touchstart"];
  function off() {
    for (var i = 0; i < events.length; i++) window.removeEventListener(events[i], leave, true);
    window.removeEventListener("keydown", onKey, true);
  }
  for (var i = 0; i < events.length; i++) window.addEventListener(events[i], leave, { capture: true, passive: true });
  window.addEventListener("keydown", onKey, true);

  v.addEventListener("ended", function () { ended = true; check(); });
  // The poster is the finished logo: shown only when the clip cannot play, so it never
  // spoils the assembly and never becomes the page's largest paint on a normal visit.
  function still() { v.poster = "${POSTER}"; ended = true; check(); }
  v.addEventListener("error", still);
  window.addEventListener("load", function () { loaded = true; check(); });
  setTimeout(leave, ${HARD_CAP_MS});

  v.defaultPlaybackRate = ${PLAYBACK_RATE};
  v.src = "${VIDEO}";
  v.playbackRate = ${PLAYBACK_RATE};
  var p = v.play();
  if (p && p.catch) p.catch(still);
})();
</script>`;

export default function Intro() {
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
