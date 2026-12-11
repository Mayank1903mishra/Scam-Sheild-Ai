import { useEffect, useMemo, useRef } from "react";
import type { RiskBand } from "../lib/api";
import type { Tr } from "../lib/i18n";

type Vec = { x: number; y: number };

type Particle = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; size: number; held: boolean; seed: number };
type Word = { text: string; x: number; y: number; speed: number; alpha: number };
type Shard = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; life: number };
type Crack = { points: Vec[] };

/** Clean shield outline: flat top, straight shoulders, tapered point. */
function shieldPoints(cx: number, cy: number, w: number, h: number, count: number): Vec[] {
  const left = cx - w / 2;
  const right = cx + w / 2;
  const top = cy - h / 2;
  const point = cy + h / 2;
  const shoulder = cy + h * 0.1;
  const keys: Vec[] = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: shoulder },
    { x: cx, y: point },
    { x: left, y: shoulder },
  ];
  // Curved bottom edges are sampled as quadratics through a control point.
  const segments: Array<{ a: Vec; b: Vec; c?: Vec; weight: number }> = [
    { a: keys[0], b: keys[1], weight: w },
    { a: keys[1], b: keys[2], weight: h * 0.4 },
    { a: keys[2], b: keys[3], c: { x: right - w * 0.06, y: cy + h * 0.42 }, weight: h * 0.55 },
    { a: keys[3], b: keys[4], c: { x: left + w * 0.06, y: cy + h * 0.42 }, weight: h * 0.55 },
    { a: keys[4], b: keys[0], weight: h * 0.4 },
  ];
  const total = segments.reduce((sum, segment) => sum + segment.weight, 0);
  const points: Vec[] = [];
  for (const segment of segments) {
    const n = Math.max(2, Math.round((segment.weight / total) * count));
    for (let i = 0; i < n; i += 1) {
      const t = i / n;
      if (segment.c) {
        const u = 1 - t;
        points.push({
          x: u * u * segment.a.x + 2 * u * t * segment.c.x + t * t * segment.b.x,
          y: u * u * segment.a.y + 2 * u * t * segment.c.y + t * t * segment.b.y,
        });
      } else {
        points.push({ x: segment.a.x + (segment.b.x - segment.a.x) * t, y: segment.a.y + (segment.b.y - segment.a.y) * t });
      }
    }
  }
  return points;
}

function makeCracks(cx: number, cy: number, w: number, h: number, count: number): Crack[] {
  // One impact point, cracks radiating out from it like broken glass.
  const impact = { x: cx + w * 0.04, y: cy - h * 0.08 };
  const cracks: Crack[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    let x = impact.x;
    let y = impact.y;
    const points: Vec[] = [{ x, y }];
    for (let s = 0; s < 4; s += 1) {
      x += Math.cos(angle) * w * (0.09 + Math.random() * 0.05) + (Math.random() - 0.5) * 10;
      y += Math.sin(angle) * w * (0.09 + Math.random() * 0.05) + (Math.random() - 0.5) * 10;
      points.push({ x, y });
    }
    cracks.push({ points });
  }
  return cracks;
}

export default function ScanSpectacle({
  text,
  outcome,
  label,
  tr,
  onFinished,
}: {
  text: string;
  outcome: RiskBand | null;
  label: string;
  tr: Tr;
  onFinished: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const outcomeRef = useRef<RiskBand | null>(null);
  const finished = useRef(false);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;
  const reduced = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useEffect(() => {
    outcomeRef.current = outcome;
  }, [outcome]);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node && !reduced && import.meta.env.MODE !== "test" ? node.getContext("2d") : null;
    if (!node) return;

    // Reduced motion / test / no 2D context: hand over as soon as the verdict lands.
    if (!ctx) {
      const timer = window.setInterval(() => {
        if (outcomeRef.current && !finished.current) {
          finished.current = true;
          window.clearInterval(timer);
          finishedRef.current();
        }
      }, 120);
      return () => window.clearInterval(timer);
    }

    let width = 320;
    let height = 260;
    let dpr = 1;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      width = Math.max(280, Math.round(rect.width));
      height = Math.max(220, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      node.width = Math.round(width * dpr);
      node.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(node);

    const small = width < 560;
    const shieldW = Math.min(width * 0.4, small ? 200 : 270);
    const shieldH = shieldW * 1.16;
    const cx = width / 2;
    const cy = height / 2 - 6;
    const targets = shieldPoints(cx, cy, shieldW, shieldH, small ? 84 : 120);
    const tokens = text.split(/\s+/).filter(Boolean).slice(0, 120);
    const words = tokens.length > 0 ? tokens : ["message", "link", "screenshot"];

    const particles: Particle[] = [];
    const floating: Word[] = [];
    const shards: Shard[] = [];
    let cracks: Crack[] = [];
    let assigned = 0;
    let lastWord = 0;
    let lastDust = 0;
    let lastOutcome: RiskBand | null = null;
    let outcomeAt = 0;
    let elapsed = 0;
    let started = 0;
    let raf = 0;

    const accentFor = (band: RiskBand | null) =>
      band === "high" ? "#ff725e" : band === "medium" || band === "uncertain" ? "#ffc062" : "#d7ff64";

    const spawnWord = () => {
      const token = words[Math.floor(Math.random() * words.length)] ?? "signal";
      const fromLeft = Math.random() > 0.5;
      floating.push({
        text: token.length > 16 ? `${token.slice(0, 15)}…` : token,
        x: fromLeft ? 40 : width - 40,
        y: cy + (Math.random() - 0.5) * shieldH * 1.05,
        speed: (fromLeft ? 1 : -1) * (300 + Math.random() * 170),
        alpha: 0.35 + Math.random() * 0.4,
      });
    };

    const spawnParticle = (x: number, y: number) => {
      const target = targets[Math.floor(Math.random() * targets.length)];
      assigned += 1;
      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        tx: target.x,
        ty: target.y,
        size: 2.1 + Math.random() * 2.2,
        held: false,
        seed: Math.random() * Math.PI * 2,
      });
    };

    const draw = (dt: number) => {
      elapsed += dt;
      const accent = accentFor(lastOutcome);
      const sinceOutcome = lastOutcome ? elapsed - outcomeAt : 0;
      const built = Math.min(1, elapsed / 1.15);

      ctx.clearRect(0, 0, width, height);

      // ambient glow behind the shield
      const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.6);
      halo.addColorStop(0, `${accent}1c`);
      halo.addColorStop(0.55, `${accent}08`);
      halo.addColorStop(1, "transparent");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // grid
      ctx.strokeStyle = lastOutcome === "high" ? "rgba(255,114,94,0.07)" : "rgba(255,255,255,0.04)";
      ctx.lineWidth = 1;
      for (let x = (width % 48) / 2; x < width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // scanning beam down the middle
      const beam = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
      beam.addColorStop(0, "transparent");
      beam.addColorStop(0.5, `${accent}22`);
      beam.addColorStop(1, "transparent");
      ctx.fillStyle = beam;
      ctx.fillRect(cx - 46, 0, 92, height);
      ctx.fillStyle = lastOutcome ? `${accent}44` : "rgba(215,255,100,0.32)";
      ctx.fillRect(cx - 0.5, 0, 1, height);

      // the read line sweeping up and down
      if (!lastOutcome) {
        const sweep = (Math.sin(elapsed * 1.4) * 0.5 + 0.5) * height;
        const band = ctx.createLinearGradient(0, sweep - 40, 0, sweep + 40);
        band.addColorStop(0, "transparent");
        band.addColorStop(0.5, `${accent}18`);
        band.addColorStop(1, "transparent");
        ctx.fillStyle = band;
        ctx.fillRect(0, sweep - 40, width, 80);
      }

      // words flying in
      if (!lastOutcome) {
        let guard = 0;
        while (elapsed - lastWord > 0.16 && floating.length < (small ? 10 : 18) && guard < 6) {
          spawnWord();
          lastWord += 0.16;
          guard += 1;
        }
        guard = 0;
        while (elapsed - lastDust > 0.03 && particles.length < (small ? 220 : 360) && guard < 12) {
          spawnParticle(cx + (Math.random() - 0.5) * 18, cy + (Math.random() - 0.5) * shieldH * 1.15);
          lastDust += 0.03;
          guard += 1;
        }
      }
      ctx.textAlign = "center";
      ctx.font = `500 ${small ? 11 : 12}px "DM Mono", ui-monospace, monospace`;
      for (let i = floating.length - 1; i >= 0; i -= 1) {
        const word = floating[i];
        word.x += word.speed * dt;
        const distance = Math.abs(word.x - cx);
        if (distance < 10) {
          if (!lastOutcome) {
            for (let p = 0; p < 5; p += 1) spawnParticle(cx, word.y);
          }
          floating.splice(i, 1);
          continue;
        }
        if (word.x < -80 || word.x > width + 80) {
          floating.splice(i, 1);
          continue;
        }
        const fade = lastOutcome ? Math.max(0, 1 - sinceOutcome * 2.4) : 1;
        ctx.fillStyle = `rgba(232,238,247,${(word.alpha + 0.15) * Math.min(1, distance / 70) * fade})`;
        ctx.fillText(word.text, word.x, word.y);
      }

      // particles seek the outline
      ctx.globalCompositeOperation = "lighter";
      for (const particle of particles) {
        if (!particle.held) {
          const k = 1 - Math.exp(-7 * Math.min(dt, 0.2));
          particle.x += (particle.tx - particle.x) * k;
          particle.y += (particle.ty - particle.y) * k;
          if (Math.abs(particle.tx - particle.x) < 1.6 && Math.abs(particle.ty - particle.y) < 1.6) particle.held = true;
        } else if (lastOutcome === "high") {
          const angle = Math.atan2(particle.y - cy, particle.x - cx);
          particle.x += Math.cos(angle) * dt * (180 + particle.seed * 60);
          particle.y += Math.sin(angle) * dt * (180 + particle.seed * 60) + dt * 90;
        }
        const twinkle = 0.8 + Math.sin(elapsed * 4 + particle.seed) * 0.2;
        if (particle.held) {
          ctx.fillStyle = `${accent}22`;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `${accent}${particle.held ? "ff" : "aa"}`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * (particle.held ? 1 : 1.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = twinkle;
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // outline + fill
      const builtCount = Math.floor(targets.length * built);
      ctx.beginPath();
      targets.slice(0, Math.max(2, builtCount)).forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      if (built >= 1) {
        ctx.strokeStyle = `${accent}22`;
        ctx.lineWidth = 9;
        ctx.stroke();
      }
      ctx.strokeStyle = `${accent}${built >= 1 ? "cc" : "66"}`;
      ctx.lineWidth = built >= 1 ? 2 : 1.2;
      ctx.stroke();

      if (built >= 1) {
        const fill = Math.min(1, sinceOutcome > 0 ? 1 : (elapsed - 1.15) / 0.5);
        ctx.beginPath();
        targets.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
        ctx.closePath();
        const grad = ctx.createLinearGradient(cx, cy - shieldH / 2, cx, cy + shieldH / 2);
        grad.addColorStop(0, `${accent}${Math.round(fill * 62).toString(16).padStart(2, "0")}`);
        grad.addColorStop(1, `${accent}06`);
        ctx.fillStyle = grad;
        ctx.fill();
        // travelling glint
        if (!lastOutcome) {
          const t = (elapsed * 0.9) % 1;
          const index = Math.floor(t * targets.length);
          const point = targets[index];
          ctx.fillStyle = `${accent}ee`;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // outcome art
      if (lastOutcome && (lastOutcome === "high" || lastOutcome === "medium")) {
        if (cracks.length === 0) cracks = makeCracks(cx, cy, shieldW, shieldH, lastOutcome === "high" ? 7 : 3);
        const progress = Math.min(1, sinceOutcome / 0.45);
        ctx.save();
        ctx.beginPath();
        targets.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
        ctx.closePath();
        ctx.clip();
        ctx.strokeStyle = lastOutcome === "high" ? "rgba(255,114,94,0.95)" : "rgba(255,192,98,0.8)";
        ctx.lineWidth = lastOutcome === "high" ? 1.7 : 1.1;
        for (const crack of cracks) {
          ctx.beginPath();
          const last = Math.max(2, Math.floor(crack.points.length * progress));
          crack.points.slice(0, last).forEach((point, index) => {
            if (index === 0) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
          });
          ctx.stroke();
        }
        // a soft wide pass reads as heat without the shadow cost
        ctx.globalAlpha = 0.25;
        ctx.lineWidth *= 3.5;
        for (const crack of cracks) {
          ctx.beginPath();
          const last = Math.max(2, Math.floor(crack.points.length * progress));
          crack.points.slice(0, last).forEach((point, index) => {
            if (index === 0) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
          });
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      if (lastOutcome && lastOutcome !== "high") {
        const progress = Math.min(1, sinceOutcome / 0.7);
        ctx.strokeStyle = lastOutcome === "low" ? "rgba(139,247,199,0.9)" : "rgba(255,192,98,0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, shieldW * (0.58 + progress * 0.3), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.stroke();
        if (lastOutcome === "low" && progress > 0.4) {
          const draw = Math.min(1, (progress - 0.4) / 0.6);
          ctx.strokeStyle = "#d7ff64";
          ctx.lineWidth = 3.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx - shieldW * 0.14, cy + shieldH * 0.02);
          ctx.lineTo(cx - shieldW * 0.14 + shieldW * 0.1 * Math.min(1, draw * 2), cy + shieldH * 0.02 + shieldH * 0.07 * Math.min(1, draw * 2));
          if (draw > 0.5) {
            ctx.lineTo(cx - shieldW * 0.14 + shieldW * 0.3 * draw, cy - shieldH * 0.06 * draw);
          }
          ctx.stroke();
        }
      }

      // shards on a hard verdict
      for (let i = shards.length - 1; i >= 0; i -= 1) {
        const shard = shards[i];
        shard.x += shard.vx;
        shard.y += shard.vy;
        shard.vy += 0.3;
        shard.rot += shard.vr;
        shard.life -= dt * 0.55;
        if (shard.life <= 0) {
          shards.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(shard.x, shard.y);
        ctx.rotate(shard.rot);
        ctx.fillStyle = `rgba(255,114,94,${shard.life})`;
        ctx.beginPath();
        ctx.moveTo(-shard.size / 2, -shard.size / 2);
        ctx.lineTo(shard.size / 2, 0);
        ctx.lineTo(-shard.size / 3, shard.size / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      if (!started) started = now;
      const t = (now - started) / 1000;
      const dt = Math.min(0.22, Math.max(0, t - elapsed));
      elapsed = t;

      if (outcomeRef.current !== lastOutcome) {
        lastOutcome = outcomeRef.current;
        if (lastOutcome) {
          outcomeAt = elapsed;
          if (lastOutcome === "high") {
            for (let i = 0; i < (small ? 10 : 16); i += 1) {
              const angle = Math.random() * Math.PI * 2;
              const force = 2.4 + Math.random() * 5.5;
              shards.push({
                x: cx + shieldW * 0.16 + (Math.random() - 0.5) * 20,
                y: cy - shieldH * 0.24 + (Math.random() - 0.5) * 20,
                vx: Math.cos(angle) * force,
                vy: Math.sin(angle) * force - 1.8,
                rot: Math.random() * Math.PI,
                vr: (Math.random() - 0.5) * 0.24,
                size: 7 + Math.random() * 12,
                life: 1,
              });
            }
          }
        }
      }

      draw(Math.max(0, dt));

      if (lastOutcome) {
        const settle = lastOutcome === "high" ? 1.3 : lastOutcome === "medium" ? 1.05 : 0.95;
        if (elapsed - outcomeAt > settle && !finished.current) {
          finished.current = true;
          finishedRef.current();
          return;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [reduced, text]);

  return (
    <div className="spectacle" role="status" aria-live="polite">
      <div className="spectacle-backdrop" />
      <div className="spectacle-body">
        <div className="spectacle-topline">
          <span className="spectacle-pip" />
          <span>{tr("live analysis", "लाइव विश्लेषण")}</span>
          <span className="spectacle-sep" />
          <span>{tr("your text is filtered here, not stored", "आपका टेक्स्ट यहीं छनता है, सेव नहीं होता")}</span>
        </div>
        <canvas ref={canvas} className="spectacle-canvas" aria-hidden="true" />
        <p className="spectacle-label">{label}</p>
        <div className="spectacle-bars" aria-hidden="true">
          <span /><span /><span /><span />
        </div>
      </div>
    </div>
  );
}
