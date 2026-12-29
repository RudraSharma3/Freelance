"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AMP, AMP_PEN } from "@/components/site/LogoMark";
import StartButton from "@/components/site/StartButton";
import { SITE } from "@/data/config";
import styles from "./PaperStory.module.css";

/** `at` is when the line shows, in screens scrolled. `side` is where it sits on wide screens. */
const SCENES = [
  {
    at: [0.95, 1.85],
    side: "l",
    label: "The problem",
    line: "It usually arrives like this.",
    alt: "A crumpled ball of paper with handwriting on it",
  },
  {
    at: [2.55, 3.3],
    side: "l",
    label: "The brief",
    line: "So we open it up and listen.",
    alt: "The paper opened out. The notes on it say: our business needs a proper website",
  },
  {
    at: [3.75, 4.6],
    side: "l",
    label: "The plan",
    line: "The creases become a plan.",
    alt: "The creases have straightened into a drawn plan of a website",
  },
  {
    at: [5.05, 5.85],
    side: "r",
    label: "The design",
    line: "You see it before we build it.",
    alt: "The plan filled in as a coloured website design",
  },
  {
    at: [6.35, 7.75],
    side: "l",
    label: "Build and test",
    line: "We catch the bugs before your customers do.",
    alt: "Three bugs circled on the design, now fixed and ticked in green",
  },
  {
    at: [8.75, 9.95],
    side: "l",
    label: "Live",
    line: "Brief to build. You’re on it now.",
    alt: "The same sheet folded into a laptop showing this website, with a phone beside it",
  },
] as const;

/** Browsers that draw 3D on the processor instead of a graphics chip name it like this. Far too slow for the story. */
const NO_CHIP = "swiftshader|llvmpipe|softpipe|software|basic render";

/**
 * Runs while the page is parsed, before the first paint, so the page doesn't
 * change height later: the moving story when this visitor allows motion and
 * the browser has WebGL 2, otherwise a still picture and its line per scene.
 * The graphics chip is checked here only for links to a section (#services),
 * where a later change of height would lose the visitor's place. Everyone
 * else is checked when the scene loads, to keep the first paint fast.
 */
const PICK = `(function(){
if(!window.WebGL2RenderingContext||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(location.hash.length>1&&location.hash!=="#top"){
var g=document.createElement("canvas").getContext("webgl2");if(!g)return;
var i=g.getExtension("WEBGL_debug_renderer_info"),n=String(g.getParameter(i?i.UNMASKED_RENDERER_WEBGL:g.RENDERER)),l=g.getExtension("WEBGL_lose_context");
if(l)l.loseContext();if(/${NO_CHIP}/i.test(n))return}
document.getElementById("story").dataset.mode="live"})()`;

/** The scroll story behind and after the first screen. `children` is the first screen itself. */
export default function PaperStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || el.dataset.mode !== "live") return;
    let stop: (() => void) | undefined;
    let gone = false;
    const stills = () => {
      // The page gets shorter. Someone already reading below the story should stay where they are,
      // so the browser's own correction is switched off for a moment and done here instead.
      const page = document.documentElement;
      const before = el.getBoundingClientRect().bottom;
      page.style.setProperty("overflow-anchor", "none");
      delete el.dataset.mode;
      el.querySelectorAll<HTMLElement>("figure, figure button").forEach((n) => n.removeAttribute("style"));
      if (before <= window.innerHeight / 2) {
        window.scrollBy({ top: el.getBoundingClientRect().bottom - before, behavior: "instant" });
      }
      requestAnimationFrame(() => requestAnimationFrame(() => page.style.removeProperty("overflow-anchor")));
    };
    // Also ends in stills when there's no real graphics chip (scene.ts refuses to draw in slow software mode).
    const load = () =>
      import("./scene")
        .then(({ startStory }) => {
          if (!gone) stop = startStory(el, stills, new RegExp(NO_CHIP, "i"));
        })
        .catch(stills);

    // The first screen's own text and button come first; the 3D code and pictures load after the page has settled.
    const later = () =>
      window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 1200 }) : window.setTimeout(load, 200);
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });

    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onQuiet = () => {
      if (!quiet.matches) return;
      gone = true;
      stop?.();
      stop = undefined;
      stills();
    };
    quiet.addEventListener("change", onQuiet);
    return () => {
      gone = true;
      window.removeEventListener("load", later);
      quiet.removeEventListener("change", onQuiet);
      stop?.();
    };
  }, []);

  return (
    // The script above sets data-mode before React starts, so that one attribute may differ from the server's HTML.
    <div ref={root} id="story" className={styles.story} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: PICK }} suppressHydrationWarning />
      <div data-pin className={`${styles.pin} ombre-hero`} aria-hidden>
        <div data-warm className={styles.warm} />
        <canvas className={styles.canvas} />
      </div>
      <div data-small-screen className={styles.small} aria-hidden />
      <div className={styles.first}>{children}</div>
      <div className={styles.lines}>
        {SCENES.map((s, i) => (
          <figure
            key={s.label}
            data-in={s.at[0]}
            data-out={s.at[1]}
            className={s.side === "l" ? styles.left : styles.right}
          >
            {/* Only shown when nothing moves; hidden pictures with loading="lazy" are never downloaded. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/story/still-${i + 1}.webp`} alt={s.alt} width={1800} height={1800} loading="lazy" />
            <figcaption>
              <p className="eyebrow">{s.label}</p>
              <h2 className="font-display font-bold">{s.line}</h2>
            </figcaption>
          </figure>
        ))}
        {/* The ending: the closed laptop becomes the logo. Drawn as vectors, so it's sharp on every screen. */}
        <figure data-logo data-in={10.42} data-out={99} className={styles.logo}>
          <span className="sr-only">{SITE.name}</span>
          <div className={`${styles.lockup} font-display font-bold`} aria-hidden>
            <span className={styles.brief}>Brief</span>
            <span data-cell className={styles.cell}>
              <span className={styles.tile}>
                <svg viewBox="0 0 64 64">
                  <mask id="story-pen" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
                    <path className={styles.pen} d={AMP_PEN} pathLength={1} />
                  </mask>
                  <path className={styles.amp} d={AMP} mask="url(#story-pen)" />
                  <path className={`${styles.amp} ${styles.whole}`} d={AMP} />
                </svg>
              </span>
            </span>
            <span className={styles.build}>Build</span>
          </div>
          <figcaption>
            <p>{SITE.tagline}</p>
            <StartButton size="lg" from="story" className={styles.button}>
              Start a project
              <span className="transition-transform group-hover:translate-x-1" aria-hidden>
                →
              </span>
            </StartButton>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
