import { useState, type FormEvent } from "react";
import { ArrowRight, Globe, HeartHandshake, ShieldCheck, UserRound, LockKeyhole, Sparkles } from "lucide-react";
import { loadProfile } from "../App";
import type { Profile, Tr } from "../lib/i18n";

export default function Onboarding({
  lang,
  tr,
  onToggleLang,
  onDone,
}: {
  lang: "en" | "hi";
  tr: Tr;
  onToggleLang: () => void;
  onDone: (profile: Profile) => void;
}) {
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [protects, setProtects] = useState<Profile["protects"]>("me");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) {
      setError(tr("Please enter your name.", "कृपया अपना नाम दर्ज करें।"));
      return;
    }
    if (mode === "signin") {
      const saved = loadProfile();
      if (!saved || saved.name.toLowerCase() !== clean.toLowerCase()) {
        setError(tr("No saved account on this device. Sign up instead.", "इस डिवाइस पर कोई सेव अकाउंट नहीं मिला। साइन अप करें।"));
        return;
      }
      onDone(saved);
      return;
    }
    onDone({ name: clean, protects });
  };

  const options: Array<{ id: Profile["protects"]; icon: typeof UserRound; label: string; note: string }> = [
    {
      id: "me",
      icon: UserRound,
      label: tr("Just me", "सिर्फ मैं"),
      note: tr("Scams aimed at your inbox, DMs and job offers.", "आपके इनबॉक्स, DM और जॉब ऑफर पर नज़र।"),
    },
    {
      id: "parents",
      icon: HeartHandshake,
      label: tr("Me and my parents", "मैं और मेरे माता-पिता"),
      note: tr("Calls about money, KYC, and 'urgent' bank links.", "पैसे, KYC और 'तुरंत' बैंक लिंक वाली कॉल।"),
    },
  ];

  return (
    <section className="onboarding">
      <div className="onboarding-copy">
        <button className="lang-button" onClick={onToggleLang} type="button">
          <Globe size={14} /> {lang === "en" ? "हिन्दी" : "English"}
        </button>
        <div className="eyebrow">
          <span className="eyebrow-dash" /> {tr("SCAM SHIELD AI", "स्कैम शील्ड AI")}
          <span className="eyebrow-tag">v2.0</span>
        </div>
        <h1 className="display">
          {tr("Check before you ", "क्लिक करने से पहले ")}
          <span className="accent">click.</span>
        </h1>
        <p className="lede">
          {tr(
            "Paste the message, link, or screenshot. Get a verdict in three words, the receipts behind it, and the number to call if it goes wrong.",
            "संदेश, लिंक या स्क्रीनशॉट पेस्ट करें। तीन शब्दों में निर्णय, उसके पीछे के सबूत, और गड़बड़ हो तो कॉल करने का नंबर।",
          )}
        </p>

        <div className="onboarding-buddy" aria-hidden="true">
          <div className="onboarding-buddy-glow" />
          <svg viewBox="0 0 240 250" className="onboarding-buddy-svg">
            <defs>
              <linearGradient id="ob-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#243244" />
                <stop offset="100%" stopColor="#111922" />
              </linearGradient>
              <radialGradient id="ob-aura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#d7ff64" stopOpacity="0.22" />
                <stop offset="70%" stopColor="#d7ff64" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#d7ff64" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="120" cy="128" rx="112" ry="112" fill="url(#ob-aura)" />
            <ellipse cx="120" cy="112" rx="92" ry="34" fill="none" stroke="#d7ff64" strokeOpacity="0.45" strokeWidth="1.4" />
            <rect x="66" y="132" width="108" height="100" rx="36" fill="url(#ob-body)" stroke="rgba(255,255,255,0.14)" />
            <path d="M120 156 l22 10 v18 c0 14 -10 23 -22 29 c-12 -6 -22 -15 -22 -29 v-18 z" fill="#d7ff64" />
            <rect x="46" y="146" width="16" height="46" rx="8" fill="#17202b" stroke="rgba(255,255,255,0.12)" transform="rotate(10 54 169)" />
            <rect x="178" y="146" width="16" height="46" rx="8" fill="#17202b" stroke="rgba(255,255,255,0.12)" transform="rotate(-10 186 169)" />
            <rect x="60" y="34" width="120" height="100" rx="40" fill="url(#ob-body)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
            <rect x="76" y="62" width="88" height="52" rx="24" fill="#070b11" />
            <g fill="#e8ffab">
              <rect x="96" y="78" width="15" height="20" rx="7.5" />
              <rect x="129" y="78" width="15" height="20" rx="7.5" />
            </g>
            <path d="M106 108 q14 10 28 0" fill="none" stroke="#d7ff64" strokeWidth="3" strokeLinecap="round" />
            <line x1="120" y1="34" x2="120" y2="18" stroke="rgba(255,255,255,0.3)" strokeWidth="3" />
            <circle cx="120" cy="14" r="6" fill="#d7ff64" />
          </svg>
        </div>

        <ul className="trust-list">
          <li><ShieldCheck size={16} /> {tr("Every point traced to a named signal", "हर अंक किसी नामित संकेत से जुड़ा")}</li>
          <li><LockKeyhole size={16} /> {tr("Raw content is never stored in history", "कच्चा कंटेंट इतिहास में कभी सेव नहीं होता")}</li>
          <li><Sparkles size={16} /> {tr("Works for English and Hindi messages", "अंग्रेज़ी और हिंदी संदेशों पर काम करता है")}</li>
        </ul>
      </div>

      <form className="onboarding-card" onSubmit={submit}>
        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "auth-tab active" : "auth-tab"} onClick={() => { setMode("signup"); setError(""); }}>
            {tr("Sign up", "साइन अप")}
          </button>
          <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "auth-tab active" : "auth-tab"} onClick={() => { setMode("signin"); setError(""); }}>
            {tr("Sign in", "साइन इन")}
          </button>
        </div>

        <label className="field">
          <span>{tr("What should the buddy call you?", "बडी आपको क्या कहे?")}</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={tr("e.g. Aarav", "जैसे: आरव")}
            autoComplete="given-name"
            autoFocus
          />
        </label>

        {mode === "signup" && (
          <fieldset className="protect-field">
            <legend>{tr("Who are you protecting?", "आप किसकी सुरक्षा कर रहे हैं?")}</legend>
            <div className="protect-options">
              {options.map(({ id, icon: Icon, label, note }) => (
                <button
                  type="button"
                  key={id}
                  className={protects === id ? "protect-option active" : "protect-option"}
                  onClick={() => setProtects(id)}
                  aria-pressed={protects === id}
                >
                  <span className="protect-icon"><Icon size={18} /></span>
                  <span className="protect-label">{label}</span>
                  <span className="protect-note">{note}</span>
                  <span className="protect-check" aria-hidden="true">✓</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {error && <p className="auth-error" role="alert">{error}</p>}

        <button className="btn btn-primary btn-lg" type="submit">
          {mode === "signup" ? tr("Start checking", "जाँच शुरू करें") : tr("Sign in", "साइन इन")}
          <ArrowRight size={18} />
        </button>

        <p className="auth-fineprint">
          {tr("Saved on this device only. No password, no email, nothing to verify.", "सिर्फ इस डिवाइस पर सेव होता है। कोई पासवर्ड नहीं, कोई ईमेल नहीं, कुछ सत्यापित नहीं।")}
        </p>
      </form>
    </section>
  );
}
