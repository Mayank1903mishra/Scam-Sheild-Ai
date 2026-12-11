import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileSearch2,
  Flag,
  Info,
  LockKeyhole,
  Network,
  Phone,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { ScanResult } from "../lib/api";
import {
  categoryLabel,
  disclaimerText,
  evidenceText,
  levelLabel,
  moduleText,
  planSteps,
  recommendationsFor,
  scoreNoteText,
  shortSignal,
  summaryText,
  topSignals,
  uncertaintyText,
  VERDICT,
  bandLabel,
  type Lang,
  type Profile,
  type Tr,
} from "../lib/i18n";
import Buddy from "./Buddy";
import ShareCard from "./ShareCard";

export default function ResultView({
  result,
  profile,
  lang,
  tr,
  onBack,
  onNewScan,
  onToast,
  onFeedback,
  theme,
}: {
  result: ScanResult;
  profile: Profile;
  lang: Lang;
  tr: Tr;
  onBack: () => void;
  onNewScan: () => void;
  onToast: (message: string) => void;
  onFeedback: (id: string, helpful: boolean) => Promise<boolean>;
  theme: "dark" | "light";
}) {
  const [level, setLevel] = useState<"simple" | "expert">("simple");
  const [feedback, setFeedback] = useState<boolean | undefined>();
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState<string | undefined>();
  const [shareOpen, setShareOpen] = useState(false);
  const [score, setScore] = useState(0);
  const plan = useRef<HTMLDivElement>(null);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const verdict = VERDICT[result.band];
  const signals = topSignals(result, 3);

  useEffect(() => {
    setLevel("simple");
    setFeedback(undefined);
    setExpanded(undefined);
    if (reduced) {
      setScore(result.score);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      const eased = 1 - Math.pow(1 - t, 3);
      setScore(Math.round(eased * result.score));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [result, reduced]);

  const copy = async () => {
    const text = [
      tr(verdict.words[0], verdict.words[1]),
      tr(verdict.line[0], verdict.line[1]),
      `${tr("risk score", "जोखिम स्कोर")}: ${result.score}/100 · ${bandLabel(result.band, lang)} · ${categoryLabel(result.category, lang)}`,
      ...signals.map((signal) => `• ${shortSignal(signal, lang)}`),
      tr("Checked with Scam Shield AI. Report fraud: 1930.", "Scam Shield AI से जाँचा। धोखाधड़ी रिपोर्ट: 1930।"),
    ].join("\n");
    try {
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      onToast(tr("Verdict copied — paste it in the chat.", "निर्णय कॉपी हो गया — चैट में पेस्ट करें।"));
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast(tr("The clipboard is blocked in this browser.", "इस ब्राउज़र में क्लिपबोर्ड ब्लॉक है।"));
    }
  };

  const handleFeedback = async (helpful: boolean) => {
    if (result.mode === "demo") {
      onToast(tr("This is a demo result — feedback is only recorded for real scans.", "यह डेमो परिणाम है — फीडबैक केवल असली स्कैन के लिए दर्ज होता है।"));
      return;
    }
    setFeedback(helpful);
    const delivered = await onFeedback(result.id, helpful);
    if (!delivered) {
      setFeedback(undefined);
      onToast(tr("Couldn't send that feedback — nothing was recorded.", "फीडबैक नहीं भेजा जा सका — कुछ दर्ज नहीं हुआ।"));
      return;
    }
    onToast(helpful ? tr("Thanks — that keeps the explanations honest.", "धन्यवाद — इससे व्याख्याएँ ईमानदार रहती हैं।") : tr("Got it. That signal helps us tune the read.", "समझ गए। यह संकेत सुधार में मदद करेगा।"));
  };

  const toPlan = () => {
    plan.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    plan.current?.focus({ preventScroll: true });
  };

  return (
    <section className={`result-layout band-${result.band}`}>
      <div className="result-topbar">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={15} /> {tr("New scan", "नया स्कैन")}
        </button>
        <div className="result-meta">
          <span className="live-label"><span className="live-dot" /> {result.mode === "demo" ? tr("demo result", "डेमो परिणाम") : tr("analysis complete", "विश्लेषण पूरा")}</span>
          <span className="meta-sep" />
          <span>{result.createdAt}</span>
        </div>
        <div className="result-tools">
          {result.mode === "demo" && <span className="demo-pill">{tr("DEMO DATA", "डेमो डेटा")}</span>}
          <button className="btn btn-ghost btn-sm" onClick={copy}>
            {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? tr("Copied", "कॉपी हुआ") : tr("Copy verdict", "निर्णय कॉपी करें")}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setShareOpen(true)}>
            <Share2 size={15} /> {tr("Share card", "कार्ड शेयर करें")}
          </button>
        </div>
      </div>

      <div className={`verdict-hero ${result.band}`}>
        <div className="verdict-copy">
          <div className="verdict-kicker">
            <span className={`band-dot ${result.band}`} />
            {tr(verdict.kicker[0], verdict.kicker[1])}
            <span className="kicker-sep" />
            {categoryLabel(result.category, lang)}
          </div>
          <h1 className="verdict-title">{tr(verdict.words[0], verdict.words[1])}</h1>
          <p className="verdict-line">{tr(verdict.line[0], verdict.line[1])}</p>

          <div className="verdict-actions">
            <button className="btn btn-primary btn-lg" onClick={toPlan}>
              {tr(verdict.action[0], verdict.action[1])} <ArrowUpRight size={17} />
            </button>
            <button className="btn btn-ghost btn-lg" onClick={() => setShareOpen(true)}>
              <Share2 size={16} /> {tr("Send this to someone", "किसी को भेजें")}
            </button>
          </div>

          <dl className="verdict-facts">
            <div>
              <dt>{tr("risk score", "जोखिम स्कोर")}</dt>
              <dd><b>{result.score}</b><span>/100</span></dd>
            </div>
            <div>
              <dt>{tr("band", "स्तर")}</dt>
              <dd>{bandLabel(result.band, lang)}</dd>
            </div>
            <div>
              <dt>{tr("confidence", "विश्वास")}</dt>
              <dd>{levelLabel(result.uncertainty, lang)}</dd>
            </div>
            <div>
              <dt>{tr("signals", "संकेत")}</dt>
              <dd>{result.evidence.length}</dd>
            </div>
          </dl>

          {result.uncertaintyReasons.length > 0 && (
            <p className="confidence-note">
              <Info size={14} />
              <span>{tr("Confidence notes:", "विश्वास नोट:")}</span>
              {result.uncertaintyReasons.map((reason) => <em key={reason}>{uncertaintyText(reason, lang)}</em>)}
            </p>
          )}
        </div>

        <Buddy band={result.band} score={score} tr={tr} theme={theme} showScore={false} />
      </div>

      <div className="evidence-block" ref={plan} tabIndex={-1} aria-label={tr("What tripped it", "किसने फ्लैग किया")}>
        <div className="block-head">
          <div>
            <span className="label-mono">01 · {tr("THE RECEIPTS", "सबूत")}</span>
            <h2>{tr("What tripped it", "किसने फ्लैग किया")}</h2>
          </div>
          <div className="segmented" role="tablist" aria-label={tr("Detail level", "विवरण स्तर")}>
            <button role="tab" aria-selected={level === "simple"} className={level === "simple" ? "segment active" : "segment"} onClick={() => setLevel("simple")}>
              {tr("Simple", "आसान")}
            </button>
            <button role="tab" aria-selected={level === "expert"} className={level === "expert" ? "segment active" : "segment"} onClick={() => setLevel("expert")}>
              {tr("Expert", "विस्तृत")}
            </button>
          </div>
        </div>

        {level === "simple" ? (
          <div className="simple-block">
            <ul className="signal-list">
              {signals.length === 0 && (
                <li className="signal-empty">
                  <ShieldCheck size={18} /> {tr("No individual signal was strong enough to list. That is a good sign, not a pass.", "कोई भी संकेत सूची में आने लायक मजबूत नहीं था। यह अच्छा संकेत है, पास नहीं।")}
                </li>
              )}
              {signals.map((signal, index) => (
                <li key={signal.id} className={`signal-item ${signal.tone}`}>
                  <span className="signal-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="signal-text">
                    <b>{shortSignal(signal, lang)}</b>
                    <small>{signal.snippet ? `“${signal.snippet}”` : evidenceText(signal, lang)}</small>
                  </span>
                  <span className="signal-weight">+{signal.weight}</span>
                </li>
              ))}
            </ul>

            <div className="plan">
              <div className="plan-head">
                <span className="label-mono">{tr("WHAT TO DO NOW", "अब क्या करें")}</span>
                <h3>{tr("Three moves, in order.", "तीन कदम, इसी क्रम में।")}</h3>
              </div>
              <ol>
                {planSteps(result.band, lang).map((step, index) => (
                  <li key={step.title}>
                    <span className="plan-number">{index + 1}</span>
                    <span>
                      <b>{step.title}</b>
                      <small>{step.body}</small>
                    </span>
                  </li>
                ))}
              </ol>
              {profile.protects === "parents" && result.band !== "low" && (
                <p className="plan-share-note">
                  <Share2 size={14} />
                  {tr("Send the verdict card to your parents — it explains this in one image.", "यह कार्ड अपने माता-पिता को भेजें — एक इमेज में पूरी बात समझ आ जाएगी।")}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="expert-block">
            <div className="evidence-list">
              {result.evidence.map((item) => (
                <button
                  key={item.id}
                  className={expanded === item.id ? "evidence-row expanded" : "evidence-row"}
                  onClick={() => setExpanded(expanded === item.id ? undefined : item.id)}
                  aria-expanded={expanded === item.id}
                >
                  <span className={`evidence-icon ${item.tone}`}>
                    {item.tone === "danger" ? <AlertTriangle size={15} /> : item.tone === "warning" ? <Zap size={15} /> : <Check size={15} />}
                  </span>
                  <span className="evidence-copy">
                    <span className="evidence-title">
                      {evidenceText(item, lang)}
                      <em>{item.source}</em>
                    </span>
                    {expanded === item.id ? (
                      <span className="evidence-detail">
                        {evidenceText(item, lang)}
                        <code>{item.snippet}</code>
                      </span>
                    ) : (
                      <span className="evidence-snippet">{item.snippet}</span>
                    )}
                  </span>
                  <span className={`evidence-weight ${item.tone}`}>+{item.weight}</span>
                  <ChevronRight className={expanded === item.id ? "chevron rotate" : "chevron"} size={16} />
                </button>
              ))}
            </div>

            <div className="expert-grid">
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <span className="label-mono">{tr("SIGNAL MIX", "संकेत मिश्रण")}</span>
                    <h3>{tr("Module breakdown", "मॉड्यूल विवरण")}</h3>
                  </div>
                  <BarChart3 size={17} />
                </div>
                <div className="module-bars">
                  {result.modules.map((module) => (
                    <div className="module-row" key={module.name}>
                      <div className="module-label"><span>{moduleText(module.name, lang)}</span><b>{module.score}</b></div>
                      <div className="module-track"><span className={`module-fill ${module.color}`} style={{ width: `${module.score}%` }} /></div>
                      <small>{moduleText(module.label, lang)}</small>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <span className="label-mono">{tr("EXTRACTED", "निकाला गया")}</span>
                    <h3>{tr("Entities found", "मिली जानकारी")}</h3>
                  </div>
                  <Network size={17} />
                </div>
                <div className="entity-cloud">
                  {result.entities.length === 0 ? <span className="muted">{tr("No links, emails or numbers in this input.", "इस इनपुट में कोई लिंक, ईमेल या नंबर नहीं।")}</span> : result.entities.map((entity) => <span key={entity}>{entity}</span>)}
                </div>
                <div className="recommendations">
                  {recommendationsFor(result, lang).map((line) => (
                    <p key={line}><CheckCircle2 size={14} /> {line}</p>
                  ))}
                </div>
              </section>

              <section className="panel panel-wide">
                <div className="panel-head">
                  <div>
                    <span className="label-mono">{tr("PRIVACY CHECK", "प्राइवेसी जाँच")}</span>
                    <h3>{tr("What left this device", "इस डिवाइस से क्या गया")}</h3>
                  </div>
                  <LockKeyhole size={17} />
                </div>
                <p className="privacy-copy">
                  {lang === "hi" ? "बाहरी जाँच वैकल्पिक हैं और आपका कच्चा कंटेंट स्थानीय रहता है।" : result.intel.detail}
                </p>
                {result.ocrText && (
                  <div className="ocr">
                    <span className="label-mono"><FileSearch2 size={12} /> {tr("OCR TEXT", "OCR टेक्स्ट")}</span>
                    <p>{result.ocrText}</p>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      <section className="helplines">
        <div className="helplines-head">
          <div>
            <span className="label-mono">02 · {tr("IF MONEY ALREADY MOVED", "अगर पैसे जा चुके हैं")}</span>
            <h2>{tr("Call now. It is free.", "अभी कॉल करें। मुफ्त है।")}</h2>
          </div>
          <Phone size={18} />
        </div>
        <div className="helpline-grid">
          <a className="helpline cyber" href="tel:1930">
            <span className="helpline-label">{tr("Cyber crime", "साइबर क्राइम")}</span>
            <strong>1930</strong>
            <span className="helpline-hint">{tr("report money lost", "पैसे जाने की रिपोर्ट")}</span>
          </a>
          <a className="helpline police" href="tel:100">
            <span className="helpline-label">{tr("Police", "पुलिस")}</span>
            <strong>100</strong>
            <span className="helpline-hint">{tr("local emergency", "स्थानीय आपातकाल")}</span>
          </a>
          <a className="helpline emergency" href="tel:112">
            <span className="helpline-label">{tr("Emergency", "इमरजेंसी")}</span>
            <strong>112</strong>
            <span className="helpline-hint">{tr("one number, all services", "एक नंबर, सभी सेवाएँ")}</span>
          </a>
          <a className="helpline web" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">
            <span className="helpline-label">{tr("Online report", "ऑनलाइन रिपोर्ट")}</span>
            <strong>cybercrime.gov.in</strong>
            <span className="helpline-hint">{tr("takes 5 minutes", "5 मिनट लगते हैं")} <ArrowUpRight size={12} /></span>
          </a>
        </div>
      </section>

      <div className="result-footer">
        <div className="feedback">
          <span>{tr("Was this read useful?", "क्या यह जानकारी उपयोगी थी?")}</span>
          <button className={feedback === true ? "feedback-button selected" : "feedback-button"} onClick={() => handleFeedback(true)}>
            <Check size={14} /> {tr("Yep", "हाँ")}
          </button>
          <button className={feedback === false ? "feedback-button selected negative" : "feedback-button"} onClick={() => handleFeedback(false)}>
            <Flag size={14} /> {tr("Not quite", "नहीं")}
          </button>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onNewScan}>
          <RotateCcw size={15} /> {tr("Run another scan", "एक और स्कैन करें")}
        </button>
      </div>

      <section className="fineprint">
        <span className="label-mono"><Info size={12} /> {tr("READ THE FINE PRINT", "बारीक अक्षर पढ़ें")}</span>
        <p>{lang === "hi" ? disclaimerText(lang) : result.disclaimer}</p>
        <p className="fineprint-note">{lang === "hi" ? scoreNoteText(lang) : result.scoreNote}</p>
        <p className="fineprint-note">
          <Sparkles size={12} /> {summaryText(result, lang)}
        </p>
      </section>

      {shareOpen && <ShareCard result={result} lang={lang} tr={tr} onClose={() => setShareOpen(false)} onToast={onToast} />}
    </section>
  );
}
