import { Suspense, lazy, useEffect, useRef, useState } from "react";
import type { RiskBand } from "../lib/api";
import type { Tr } from "../lib/i18n";
import type { Mood } from "./BuddyScene";

const LazyScene = lazy(() => import("./BuddyScene"));

const BUDDY_LINE: Record<RiskBand, [string, string]> = {
  high: ["I'd stop here. Nothing about this feels right.", "यहीं रुक जाओ। इस संदेश में कुछ ठीक नहीं लगता।"],
  medium: ["Two things don't add up. Check before you reply.", "दो बातें मेल नहीं खा रहीं। जवाब देने से पहले जाँच लो।"],
  low: ["I didn't find anything nasty. Still read it twice.", "कुछ खतरनाक नहीं मिला। फिर भी एक बार और पढ़ लो।"],
  uncertain: ["I can't see enough to judge. Ask before you act.", "इतना कम दिख रहा है कि फैसला नहीं कर सकता। पहले पूछ लो।"],
};

export function moodFor(band: RiskBand): Mood {
  return band === "high" ? "alarmed" : band === "low" ? "relieved" : band === "medium" ? "thinking" : "idle";
}

function webglAvailable() {
  if (typeof window === "undefined" || !window.WebGLRenderingContext) return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Static twin of the 3D buddy: same silhouette, no WebGL. */
function BuddySvg({ mood }: { mood: Mood }) {
  return (
    <svg className={`buddy-svg ${mood}`} viewBox="0 0 200 230" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="buddy-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--buddy-body-top)" />
          <stop offset="100%" stopColor="var(--buddy-body-bottom)" />
        </linearGradient>
        <radialGradient id="buddy-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--buddy-accent)" stopOpacity="0.34" />
          <stop offset="70%" stopColor="var(--buddy-accent)" stopOpacity="0.05" />
          <stop offset="100%" stopColor="var(--buddy-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="120" rx="96" ry="104" fill="url(#buddy-aura)" />
      <ellipse className="buddy-svg-halo" cx="100" cy="104" rx="82" ry="30" fill="none" stroke="var(--buddy-accent)" strokeWidth="1.2" strokeOpacity="0.5" />
      <rect className="buddy-svg-body" x="56" y="118" width="88" height="86" rx="30" fill="url(#buddy-body)" stroke="var(--buddy-edge)" />
      <path
        className="buddy-svg-emblem"
        d="M100 138 l19 8 v16 c0 12 -9 20 -19 25 c-10 -5 -19 -13 -19 -25 v-16 z"
        fill="var(--buddy-accent)"
        fillOpacity="0.9"
      />
      <rect x="42" y="128" width="14" height="40" rx="7" fill="var(--buddy-body-bottom)" stroke="var(--buddy-edge)" transform="rotate(12 49 148)" />
      <rect x="144" y="128" width="14" height="40" rx="7" fill="var(--buddy-body-bottom)" stroke="var(--buddy-edge)" transform="rotate(-12 151 148)" />
      <rect className="buddy-svg-head" x="48" y="30" width="104" height="88" rx="34" fill="url(#buddy-body)" stroke="var(--buddy-edge)" />
      <rect x="63" y="56" width="74" height="44" rx="20" fill="#070b11" stroke="var(--buddy-edge)" />
      <g className="buddy-svg-eyes" fill="var(--buddy-eye)">
        <rect className="buddy-svg-eye" x="80" y="70" width="13" height="17" rx="6.5" />
        <rect className="buddy-svg-eye" x="107" y="70" width="13" height="17" rx="6.5" />
      </g>
      <path className="buddy-svg-mouth" d="M92 105 q8 6 16 0" fill="none" stroke="var(--buddy-accent)" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="100" y1="30" x2="100" y2="16" stroke="var(--buddy-edge)" strokeWidth="2.4" />
      <circle className="buddy-svg-orb" cx="100" cy="12" r="5.4" fill="var(--buddy-accent)" />
    </svg>
  );
}

export default function Buddy({
  band,
  score,
  tr,
  theme = "dark",
  mood: forcedMood,
  showScore = true,
  showLine = true,
  className = "",
}: {
  band: RiskBand;
  score: number;
  tr: Tr;
  theme?: "dark" | "light";
  mood?: Mood;
  showScore?: boolean;
  showLine?: boolean;
  className?: string;
}) {
  const light = theme === "light";
  const mood = forcedMood ?? moodFor(band);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const testMode = import.meta.env.MODE === "test";
    if (reduced || testMode || !webglAvailable()) return;
    // Let the first paint land before pulling in three.js.
    const timer = window.setTimeout(() => setReady(true), 260);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const node = stage.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: "120px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={stage}
      className={`buddy-stage band-${band} ${className}`}
      data-buddy-mood={mood}
      style={{ ["--buddy-accent" as string]: `var(--band-accent, var(--lime))` }}
    >
      <div className="buddy-aura" aria-hidden="true" />
      <div className="buddy-canvas">
        {ready ? (
          <Suspense fallback={<BuddySvg mood={mood} />}>
            <LazyScene mood={mood} active={active} light={light} />
          </Suspense>
        ) : (
          <BuddySvg mood={mood} />
        )}
      </div>
      {showScore && (
        <div className="buddy-badge" aria-hidden="true">
          <span>{tr("risk", "जोखिम")}</span>
          <strong>{score}</strong>
          <small>/100</small>
        </div>
      )}
      {showLine && (
        <p className="buddy-line">
          <span className="buddy-line-mark" aria-hidden="true" />
          {tr(BUDDY_LINE[band][0], BUDDY_LINE[band][1])}
        </p>
      )}
    </div>
  );
}
