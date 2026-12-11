import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RiskBand, ScanResult } from "../lib/api";
import { bandLabel, categoryLabel, scoreNoteText, shortSignal, topSignals, verdictText, type Lang, type Tr } from "../lib/i18n";

const W = 1080;
const H = 1350;

const PALETTE: Record<RiskBand, { accent: string; glow: string }> = {
  high: { accent: "#ff725e", glow: "rgba(255,114,94,0.22)" },
  medium: { accent: "#ffc062", glow: "rgba(255,192,98,0.18)" },
  low: { accent: "#d7ff64", glow: "rgba(215,255,100,0.18)" },
  uncertain: { accent: "#ffc062", glow: "rgba(255,192,98,0.16)" },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = next;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:]$/, "")}…`;
  }
  return lines;
}

function drawBuddy(ctx: CanvasRenderingContext2D, cx: number, cy: number, accent: string, band: RiskBand) {
  const eye = band === "high" ? "#ffd9d3" : band === "low" ? "#d6ffe9" : "#eff7c8";
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
  glow.addColorStop(0, `${accent}55`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 190, 0, Math.PI * 2);
  ctx.fill();

  // halo
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 6, 138, 34, 0, 0, Math.PI * 2);
  ctx.stroke();

  // body
  const body = ctx.createLinearGradient(0, 20, 0, 200);
  body.addColorStop(0, band === "high" ? "#4a2129" : "#2a3a4c");
  body.addColorStop(1, "#101820");
  ctx.fillStyle = body;
  roundRect(ctx, -84, -4, 168, 192, 54);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // shield emblem
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, 62);
  ctx.lineTo(34, 77);
  ctx.lineTo(34, 108);
  ctx.quadraticCurveTo(34, 140, 0, 154);
  ctx.quadraticCurveTo(-34, 140, -34, 108);
  ctx.lineTo(-34, 77);
  ctx.closePath();
  ctx.fill();

  // head
  const headGrad = ctx.createLinearGradient(0, -150, 0, 20);
  headGrad.addColorStop(0, band === "high" ? "#3a1a20" : "#22303f");
  headGrad.addColorStop(1, "#141d27");
  ctx.fillStyle = headGrad;
  roundRect(ctx, -100, -146, 200, 170, 66);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // visor
  ctx.fillStyle = "#070b11";
  roundRect(ctx, -74, -110, 148, 92, 40);
  ctx.fill();

  // eyes
  ctx.fillStyle = eye;
  const eyeH = band === "high" ? 38 : band === "low" ? 16 : 30;
  roundRect(ctx, -42, -66 - eyeH / 2, 26, eyeH, 13);
  ctx.fill();
  roundRect(ctx, 16, -66 - eyeH / 2, 26, eyeH, 13);
  ctx.fill();

  // mouth
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (band === "high") {
    ctx.moveTo(-20, 84);
    ctx.quadraticCurveTo(0, 70, 20, 84);
  } else {
    ctx.moveTo(-20, 74);
    ctx.quadraticCurveTo(0, 90, 20, 74);
  }
  ctx.stroke();

  // antenna
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -146);
  ctx.lineTo(0, -176);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, -186, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws the WhatsApp-sized verdict card entirely on the client. */
export function drawVerdictCard(
  ctx: CanvasRenderingContext2D,
  result: ScanResult,
  lang: Lang,
  strings: { headline: string; checked: string; report: string; score: string; signals: string; brand: string },
) {
  const palette = PALETTE[result.band];
  ctx.clearRect(0, 0, W, H);

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0d1117");
  bg.addColorStop(0.55, "#0e141c");
  bg.addColorStop(1, "#0b0f15");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const halo = ctx.createRadialGradient(760, 250, 0, 760, 250, 620);
  halo.addColorStop(0, palette.glow);
  halo.addColorStop(1, "transparent");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // grid
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  ctx.textBaseline = "alphabetic";

  // brand row
  ctx.fillStyle = "#f2f5ef";
  ctx.font = "700 30px 'Space Grotesk', ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("SCAM//SHIELD", 72, 96);
  ctx.fillStyle = "rgba(242,245,239,0.45)";
  ctx.font = "500 22px 'DM Mono', ui-monospace, monospace";
  ctx.fillText(strings.brand.toUpperCase(), 366, 96);

  drawBuddy(ctx, 828, 300, palette.accent, result.band);

  // kicker
  ctx.fillStyle = palette.accent;
  ctx.font = "600 22px 'DM Mono', ui-monospace, monospace";
  ctx.fillText(`${bandLabel(result.band, lang).toUpperCase()} · ${categoryLabel(result.category, lang).toUpperCase()}`, 72, 236);

  // verdict
  ctx.fillStyle = "#f6f8f2";
  ctx.font = "700 104px 'Space Grotesk', ui-sans-serif, system-ui, sans-serif";
  const verdictLines = wrap(ctx, verdictText(result.band, lang), 660, 3);
  verdictLines.forEach((line, i) => ctx.fillText(line, 72, 350 + i * 108));

  const verdictBottom = 350 + (verdictLines.length - 1) * 108;
  ctx.fillStyle = "rgba(242,245,239,0.62)";
  ctx.font = "400 30px 'DM Sans', ui-sans-serif, system-ui, sans-serif";
  const subLines = wrap(ctx, strings.headline, 640, 2);
  subLines.forEach((line, i) => ctx.fillText(line, 72, verdictBottom + 66 + i * 42));

  // score block
  const scoreY = verdictBottom + (subLines.length > 1 ? 210 : 168);
  ctx.fillStyle = "rgba(242,245,239,0.4)";
  ctx.font = "500 20px 'DM Mono', ui-monospace, monospace";
  ctx.fillText(strings.score.toUpperCase(), 72, scoreY);
  ctx.fillStyle = palette.accent;
  ctx.font = "700 132px 'Space Grotesk', ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(String(result.score), 68, scoreY + 124);
  ctx.fillStyle = "rgba(242,245,239,0.45)";
  ctx.font = "500 36px 'DM Mono', ui-monospace, monospace";
  ctx.fillText("/100", 72 + ctx.measureText(String(result.score)).width + 96, scoreY + 124);

  // signals
  const listTop = scoreY + 190;
  ctx.fillStyle = "rgba(242,245,239,0.4)";
  ctx.font = "500 20px 'DM Mono', ui-monospace, monospace";
  ctx.fillText(strings.signals.toUpperCase(), 72, listTop);
  const signals = topSignals(result, 3);
  signals.forEach((signal, index) => {
    const y = listTop + 74 + index * 116;
    ctx.fillStyle = index === 0 ? palette.accent : "rgba(242,245,239,0.55)";
    ctx.beginPath();
    ctx.arc(80, y - 10, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#eef1e9";
    ctx.font = "500 32px 'DM Sans', ui-sans-serif, system-ui, sans-serif";
    const lines = wrap(ctx, shortSignal(signal, lang), 720, 2);
    lines.forEach((line, li) => ctx.fillText(line, 108, y + li * 40));
    ctx.fillStyle = "rgba(242,245,239,0.35)";
    ctx.font = "500 24px 'DM Mono', ui-monospace, monospace";
    ctx.fillText(`+${signal.weight}`, 940, y);
  });

  // footer
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, H - 148);
  ctx.lineTo(W - 72, H - 148);
  ctx.stroke();

  ctx.fillStyle = "rgba(242,245,239,0.5)";
  ctx.font = "400 24px 'DM Sans', ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(strings.checked, 72, H - 96);
  ctx.fillText(strings.report, 72, H - 56);
  ctx.fillStyle = palette.accent;
  ctx.font = "600 22px 'DM Mono', ui-monospace, monospace";
  ctx.fillText("SCAM//SHIELD AI", W - 330, H - 76);
}

export default function ShareCard({ result, lang, tr, onClose, onToast }: {
  result: ScanResult;
  lang: Lang;
  tr: Tr;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const strings = useMemo(
    () => ({
      headline: result.band === "high"
        ? tr("Three signals are enough to stop. Send this to whoever needs to see it.", "तीन संकेत रुकने के लिए काफी हैं। इसे उसी को भेजें जिसे यह देखना चाहिए।")
        : result.band === "low"
          ? tr("No strong scam signals. Still check the sender before you share anything.", "कोई मजबूत स्कैम संकेत नहीं। फिर भी कुछ साझा करने से पहले भेजने वाले की जाँच करें।")
          : tr("Enough warning signs to check before you reply, pay, or share a code.", "जवाब देने, भुगतान करने या कोड साझा करने से पहले जाँचने लायक संकेत हैं।"),
      checked: tr(`Checked ${result.createdAt} with Scam Shield AI`, `${result.createdAt} पर Scam Shield AI से जाँचा`),
      report: tr("Report fraud: 1930 · cybercrime.gov.in", "धोखाधड़ी की रिपोर्ट: 1930 · cybercrime.gov.in"),
      score: tr("risk score", "जोखिम स्कोर"),
      signals: tr("top signals", "मुख्य संकेत"),
      brand: tr("verdict card", "निर्णय कार्ड"),
    }),
    [result, tr],
  );

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    drawVerdictCard(ctx, result, lang, strings);
    if (node.toBlob) {
      node.toBlob((next) => setBlob(next), "image/png");
    }
  }, [result, lang, strings]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const fileName = `scamshield-verdict-${result.score}.png`;

  const download = useCallback(() => {
    if (!blob) {
      onToast(tr("The card is still rendering — try again in a second.", "कार्ड अभी बन रहा है — एक सेकंड बाद फिर कोशिश करें।"));
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    onToast(tr("Verdict card saved. Send it wherever it helps.", "निर्णय कार्ड सेव हो गया। जहाँ मदद हो वहाँ भेजें।"));
  }, [blob, fileName, onToast, tr]);

  const share = useCallback(async () => {
    if (!blob) {
      download();
      return;
    }
    const file = new File([blob], fileName, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({
          files: [file],
          title: tr("Scam Shield verdict", "Scam Shield निर्णय"),
          text: `${verdictText(result.band, lang)} ${tr("Checked with Scam Shield AI.", "Scam Shield AI से जाँचा।")}`,
        });
        return;
      } catch {
        // User cancelled or the share sheet refused: fall back to download.
      }
    }
    download();
  }, [blob, download, fileName, lang, result.band, tr]);

  return (
    <div className="card-modal" role="dialog" aria-modal="true" aria-label={tr("Shareable verdict card", "साझा करने योग्य निर्णय कार्ड")}>
      <div className="card-modal-backdrop" onClick={onClose} />
      <div className="card-modal-body">
        <div className="card-modal-head">
          <div>
            <span className="label-mono">{tr("SHARE CARD", "शेयर कार्ड")}</span>
            <h2>{tr("Send the verdict, not the scam.", "निर्णय भेजें, स्कैम नहीं।")}</h2>
          </div>
          <button ref={closeRef} className="icon-button" onClick={onClose} aria-label={tr("Close", "बंद करें")}>✕</button>
        </div>
        <div className="card-modal-preview">
          <canvas ref={canvas} width={W} height={H} aria-label={tr("Preview of the verdict card", "निर्णय कार्ड का प्रीव्यू")} />
        </div>
        <p className="card-modal-note">
          {tr("1080 × 1350 — fits a WhatsApp status and forwards as one image. Built on your device; nothing is uploaded.", "1080 × 1350 — WhatsApp स्टेटस में फिट होता है और एक इमेज के रूप में फॉरवर्ड होता है। आपके डिवाइस पर बनता है; कुछ अपलोड नहीं होता।")}
        </p>
        <div className="card-modal-actions">
          <button className="btn btn-primary" onClick={share}>{tr("Share the card", "कार्ड शेयर करें")}</button>
          <button className="btn btn-ghost" onClick={download}>{tr("Download PNG", "PNG डाउनलोड करें")}</button>
        </div>
        <p className="card-modal-fineprint">{scoreNoteText(lang) || tr("Scores are heuristic, not proof of fraud.", "स्कोर अनुमानित हैं, धोखाधड़ी का प्रमाण नहीं।")}</p>
      </div>
    </div>
  );
}
