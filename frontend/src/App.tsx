import { useCallback, useEffect, useRef, useState } from "react";
import { History, Info, LogOut, Moon, ScanLine, Shield, Sun, Globe } from "lucide-react";
import { analyzeScan, deleteScan, getMockResult, getScan, listScans, sendFeedback, type HistoryItem, type InputKind, type RiskBand, type ScanResult } from "./lib/api";
import { makeTr, verdictText, type Lang, type Profile } from "./lib/i18n";
import Onboarding from "./components/Onboarding";
import ScanView from "./components/ScanView";
import ResultView from "./components/ResultView";
import HistoryView from "./components/HistoryView";
import ScanSpectacle from "./components/ScanSpectacle";

type View = "scan" | "result" | "history";

const USER_KEY = "scamshield-user";
const IS_TEST = import.meta.env.MODE === "test";

export function loadProfile(): Profile | undefined {
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Profile> & { name?: string };
        if (parsed?.name) {
          return { name: parsed.name, protects: parsed.protects === "parents" ? "parents" : "me" };
        }
      }
    } catch {
      // Ignore broken local profiles.
    }
  }
  return IS_TEST ? { name: "Test Student", protects: "me" } : undefined;
}

function initialView(): View {
  return window.location.pathname === "/history" ? "history" : "scan";
}

const STAGES: Array<[string, string]> = [
  ["Reading the words", "शब्द पढ़े जा रहे हैं"],
  ["Filtering the bait", "चारा छाना जा रहा है"],
  ["Weighing the signals", "संकेत तौले जा रहे हैं"],
  ["Forging the shield", "शील्ड बन रही है"],
  ["Writing the verdict", "निर्णय लिखा जा रहा है"],
];

export default function App() {
  const [view, setView] = useState<View>(initialView);
  const [profile, setProfile] = useState<Profile | undefined>(loadProfile);
  const [inputKind, setInputKind] = useState<InputKind>("paste");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | undefined>();
  const [filePreview, setFilePreview] = useState<string | undefined>();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stage, setStage] = useState(0);
  const [spectacleText, setSpectacleText] = useState("");
  const [outcome, setOutcome] = useState<RiskBand | null>(null);
  const [result, setResult] = useState<ScanResult | undefined>();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [toast, setToast] = useState<string | undefined>();
  const [theme, setTheme] = useState<"dark" | "light">(() => (localStorage.getItem("scamshield-theme") === "light" ? "light" : "dark"));
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("scamshield-lang") === "hi" ? "hi" : "en"));
  const tr = makeTr(lang);
  const pending = useRef<ScanResult | null>(null);

  useEffect(() => {
    localStorage.setItem("scamshield-lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.toggle("light", theme === "light");
    localStorage.setItem("scamshield-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onPop = () => setView(window.location.pathname === "/history" ? "history" : "scan");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!isAnalyzing) return;
    const timer = window.setInterval(() => setStage((value) => (value + 1) % STAGES.length), 1100);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  useEffect(() => {
    if (view !== "history") return;
    listScans().then((items) => {
      setHistory(items);
      setHistoryLoaded(true);
    });
  }, [view]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(
    () => () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    },
    [filePreview],
  );

  const go = (next: View) => {
    if (next === "scan") {
      setContent("");
      setFile(undefined);
      setFilePreview(undefined);
      setResult(undefined);
      window.history.pushState({}, "", "/");
    }
    if (next === "history") window.history.pushState({}, "", "/history");
    setView(next);
  };

  const finishSpectacle = useCallback(() => {
    const next = pending.current;
    pending.current = null;
    if (next) setResult(next);
    setIsAnalyzing(false);
    setOutcome(null);
    setView("result");
    if (!IS_TEST) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const analyze = async () => {
    if (inputKind !== "screenshot" && content.trim().length < 5) {
      setToast(tr("Add a little more context so the scanner can find meaningful signals.", "थोड़ा और संदर्भ जोड़ें ताकि स्कैनर को अर्थपूर्ण संकेत मिल सकें।"));
      return;
    }
    if (inputKind === "url" && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(content.trim())) {
      setToast(tr("That doesn't look like a full http(s) URL yet.", "यह पूरा http(s) लिंक नहीं लगता।"));
      return;
    }
    if (inputKind === "screenshot" && !file) {
      setToast(tr("Choose a PNG, JPG, or WebP screenshot first.", "पहले PNG, JPG या WebP स्क्रीनशॉट चुनें।"));
      return;
    }
    setSpectacleText(inputKind === "screenshot" ? "" : content);
    setOutcome(null);
    setStage(0);
    setIsAnalyzing(true);
    const started = performance.now();
    try {
      const next = await analyzeScan({ kind: inputKind, content, file });
      setHistory((prev) => {
        const item: HistoryItem = {
          id: next.id,
          createdAt: next.createdAt,
          score: next.score,
          band: next.band,
          category: next.category,
          inputType: next.inputType,
          summary: next.summary,
        };
        const exists = prev.some((entry) => entry.id === next.id);
        return exists ? prev.map((entry) => (entry.id === next.id ? item : entry)) : [item, ...prev];
      });
      setHistoryLoaded(false);
      pending.current = next;
      // Let the shield finish forming before the verdict lands.
      const minimum = IS_TEST ? 0 : 1450;
      const wait = Math.max(0, minimum - (performance.now() - started));
      window.setTimeout(() => setOutcome(next.band), wait);
    } catch (error) {
      const message = error instanceof Error ? error.message : tr("The scan could not be completed. Please try again.", "स्कैन पूरा नहीं हो सका। कृपया फिर कोशिश करें।");
      setIsAnalyzing(false);
      setOutcome(null);
      setToast(message);
    }
  };

  const openHistoryItem = async (item: HistoryItem) => {
    if (result?.id === item.id) {
      setView("result");
      return;
    }
    window.history.pushState({}, "", "/");
    try {
      setResult(await getScan(item.id));
    } catch {
      setToast(tr("Couldn't load that scan from the server — showing a demo preview.", "वह स्कैन सर्वर से लोड नहीं हो सका — डेमो प्रीव्यू दिखाया जा रहा है।"));
      setResult({
        ...getMockResult(item.inputType, item.id),
        id: item.id,
        createdAt: item.createdAt,
        score: item.score,
        band: item.band,
        category: item.category,
        summary: item.summary,
        verdict: verdictText(item.band, lang),
      });
    }
    setView("result");
    if (!IS_TEST) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const removeHistoryItem = async (id: string) => {
    const removed = await deleteScan(id);
    if (!removed) {
      setToast(tr("The server refused that delete — the scan is still in your history.", "सर्वर ने डिलीट नहीं किया — स्कैन अभी भी आपके इतिहास में है।"));
      return;
    }
    setHistory((items) => items.filter((item) => item.id !== id));
    if (result?.id === id) setResult(undefined);
    setToast(tr("Scan removed from your history.", "स्कैन आपके इतिहास से हटा दिया गया।"));
  };

  const signOut = () => {
    localStorage.removeItem(USER_KEY);
    setProfile(undefined);
    setResult(undefined);
    setContent("");
    setFile(undefined);
    setFilePreview(undefined);
    window.history.pushState({}, "", "/");
    setView("scan");
  };

  if (!profile) {
    return (
      <div className="app-shell">
        <div className="grain" aria-hidden="true" />
        <Onboarding
          lang={lang}
          tr={tr}
          onToggleLang={() => setLang(lang === "en" ? "hi" : "en")}
          onDone={(next) => {
            localStorage.setItem(USER_KEY, JSON.stringify(next));
            setProfile(next);
          }}
        />
        <Footer tr={tr} lang={lang} />
      </div>
    );
  }

  return (
    <div className={`app-shell view-${view}`}>
      <div className="grain" aria-hidden="true" />
      <div className="aurora" aria-hidden="true" />
      <Header
        view={view}
        profile={profile}
        lang={lang}
        theme={theme}
        tr={tr}
        onNavigate={go}
        onLang={() => setLang(lang === "en" ? "hi" : "en")}
        onTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
        onSignOut={signOut}
      />
      <main className="main-stage">
        {view === "scan" && (
          <ScanView
            profile={profile}
            inputKind={inputKind}
            content={content}
            fileName={file?.name}
            filePreview={filePreview}
            isAnalyzing={isAnalyzing}
            onTab={(kind) => {
              setInputKind(kind);
              setContent("");
              setFile(undefined);
              setFilePreview(undefined);
            }}
            onContent={setContent}
            onFileChange={(event) => {
              const next = event.target.files?.[0];
              if (!next) return;
              if (!/^image\/(png|jpeg|webp)$/.test(next.type) || next.size > 5 * 1024 * 1024) {
                setToast(tr("Use a PNG, JPG, or WebP under 5 MB.", "5 MB से कम का PNG, JPG या WebP इस्तेमाल करें।"));
                return;
              }
              setFile(next);
              setFilePreview(URL.createObjectURL(next));
            }}
            onDrop={(next) => {
              if (!/^image\/(png|jpeg|webp)$/.test(next.type) || next.size > 5 * 1024 * 1024) {
                setToast(tr("Use a PNG, JPG, or WebP under 5 MB.", "5 MB से कम का PNG, JPG या WebP इस्तेमाल करें।"));
                return;
              }
              setFile(next);
              setFilePreview(URL.createObjectURL(next));
            }}
            onAnalyze={analyze}
            onHistory={() => go("history")}
            tr={tr}
            lang={lang}
            theme={theme}
          />
        )}
        {view === "result" && result && (
          <ResultView
            result={result}
            profile={profile}
            lang={lang}
            tr={tr}
            onBack={() => go("scan")}
            onNewScan={() => go("scan")}
            onToast={setToast}
            onFeedback={sendFeedback}
            theme={theme}
          />
        )}
        {view === "history" && (
          <HistoryView
            items={history}
            loaded={historyLoaded}
            lang={lang}
            tr={tr}
            onOpen={openHistoryItem}
            onDelete={removeHistoryItem}
            onNewScan={() => go("scan")}
          />
        )}
      </main>
      <Footer tr={tr} lang={lang} />
      {isAnalyzing && (
        <ScanSpectacle
          text={spectacleText}
          outcome={outcome}
          onFinished={finishSpectacle}
          tr={tr}
          label={lang === "hi" ? STAGES[stage][1] : STAGES[stage][0]}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <Info size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

function Header({
  view,
  profile,
  lang,
  theme,
  tr,
  onNavigate,
  onLang,
  onTheme,
  onSignOut,
}: {
  view: View;
  profile: Profile;
  lang: Lang;
  theme: "dark" | "light";
  tr: (en: string, hi: string) => string;
  onNavigate: (view: View) => void;
  onLang: () => void;
  onTheme: () => void;
  onSignOut: () => void;
}) {
  return (
    <header className="topbar">
      <button className="wordmark" onClick={() => onNavigate("scan")} aria-label={tr("Scam Shield home", "Scam Shield होम")}>
        <span className="mark">
          <Shield size={16} strokeWidth={2.8} />
          <span className="mark-dot" />
        </span>
        <span className="wordmark-text">
          SCAM<span className="wordmark-slash">//</span>SHIELD
        </span>
        <span className="wordmark-beta">AI</span>
      </button>

      <nav className="nav-actions" aria-label={tr("Primary navigation", "मुख्य नेविगेशन")}>
        <button className={view === "history" ? "nav-link" : "nav-link active"} onClick={() => onNavigate("scan")}>
          <ScanLine size={15} /> {tr("Scan", "स्कैन")}
        </button>
        <button className={view === "history" ? "nav-link active" : "nav-link"} onClick={() => onNavigate("history")}>
          <History size={15} /> {tr("History", "इतिहास")}
        </button>
      </nav>

      <div className="topbar-right">
        <span className="status-chip">
          <span className="status-pip" />
          {tr("engine online", "इंजन ऑनलाइन")}
        </span>
        <div className="topbar-toggles">
          <button className="icon-button" onClick={onTheme} aria-label={theme === "dark" ? tr("Switch to light", "लाइट मोड") : tr("Switch to dark", "डार्क मोड")}>
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button className="icon-button" onClick={onLang} aria-label={lang === "en" ? "हिन्दी" : "English"}>
            <Globe size={15} />
          </button>
        </div>
        <div className="topbar-user">
          <span className="user-avatar">{profile.name.trim().charAt(0).toUpperCase()}</span>
          <span className="user-meta">
            <b>{profile.name}</b>
            <small>{profile.protects === "parents" ? tr("protecting my parents", "माता-पिता की सुरक्षा") : tr("protecting me", "अपनी सुरक्षा")}</small>
          </span>
          <button className="icon-button" onClick={onSignOut} aria-label={tr("Sign out", "साइन आउट")} title={tr("Sign out", "साइन आउट")}>
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}

function Footer({ tr, lang }: { tr: (en: string, hi: string) => string; lang: Lang }) {
  return (
    <footer className="footer">
      <span className="footer-brand">
        SCAM<span className="wordmark-slash">//</span>SHIELD
        <span className="footer-muted">{tr("signals, not a crystal ball", "संकेत, कोई क्रिस्टल बॉल नहीं")}</span>
      </span>
      <span className="footer-links">
        <a href="tel:1930">{tr("helpline 1930", "हेल्पलाइन 1930")}</a>
        <span className="footer-sep" />
        <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">{tr("cybercrime.gov.in", "cybercrime.gov.in")}</a>
        <span className="footer-sep" />
        <span>{lang === "hi" ? "कुछ भी बिकता नहीं" : "nothing is brokered"}</span>
      </span>
    </footer>
  );
}
