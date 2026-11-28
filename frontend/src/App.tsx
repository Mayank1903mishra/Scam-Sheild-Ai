import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  FileImage,
  FileSearch2,
  Fingerprint,
  Flag,
  History,
  Inbox,
  Info,
  LaptopMinimalCheck,
  Link2,
  LockKeyhole,
  MessageCircleWarning,
  MousePointer2,
  Network,
  RotateCcw,
  ScanLine,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  Moon,
  Globe,
  Trash2,
  UploadCloud,
  WandSparkles,
  Zap,
  Phone,
  LogOut,
  UserRound,
  ShieldCheck,
} from "lucide-react";
import { analyzeScan, deleteScan, getMockResult, getScan, listScans, sendFeedback, type HistoryItem, type InputKind, type ScanResult, type Signal } from "./lib/api";

type View = "scan" | "result" | "history";
type Lang = "en" | "hi";
type Tr = (en: string, hi: string) => string;
type Gender = "boy" | "girl" | "other";
type UserProfile = { name: string; age: number; gender: Gender };

const USER_KEY = "scamshield-user";
const IS_TEST = import.meta.env.MODE === "test";

function loadUser(): UserProfile | undefined {
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as UserProfile;
        if (parsed?.name) return parsed;
      }
    } catch {
      // Ignore broken local profiles.
    }
  }
  return IS_TEST ? { name: "Test Student", age: 18, gender: "other" } : undefined;
}

const BAND_LABEL: Record<ScanResult["band"], [string, string]> = {
  high: ["high", "उच्च"],
  medium: ["medium", "मध्यम"],
  low: ["low", "कम"],
  uncertain: ["uncertain", "अनिश्चित"],
};

function bandLabel(band: ScanResult["band"], lang: Lang): string {
  return lang === "hi" ? BAND_LABEL[band][1] : BAND_LABEL[band][0];
}

function levelLabel(level: string, lang: Lang): string {
  if (lang === "en") return level;
  return level === "high" ? "उच्च" : level === "medium" ? "मध्यम" : level === "low" ? "कम" : level;
}

const CATEGORY_HI: Record<string, string> = {
  FAKE_INTERNSHIP: "फर्जी इंटर्नशिप",
  FAKE_JOB: "फर्जी नौकरी",
  FAKE_OFFER_LETTER: "फर्जी ऑफर लेटर",
  FAKE_AMBASSADOR: "फर्जी एंबेसडर प्रोग्राम",
  FAKE_SCHOLARSHIP: "फर्जी छात्रवृत्ति",
  FAKE_TRAINING: "फर्जी ट्रेनिंग",
  FAKE_PLACEMENT: "फर्जी प्लेसमेंट",
  PHISHING: "फिशिंग",
  PAYMENT_SCAM: "पेमेंट स्कैम",
  LEGITIMATE_LIKELY: "संभवतः वैध",
  "No strong indicators": "कोई मजबूत संकेत नहीं",
};

function categoryLabel(category: string, lang: Lang): string {
  return lang === "hi" ? CATEGORY_HI[category] || category : category;
}

const EVIDENCE_HI: Record<string, string> = {
  URGENCY: "संदेश जल्दी कार्रवाई करने का दबाव डालता है।",
  URGENCY_LANGUAGE: "संदेश जल्दी कार्रवाई करने का दबाव डालता है।",
  UPFRONT_PAYMENT: "काम या ऑफर से पहले भुगतान/फीस/जमा की मांग की गई है।",
  GUARANTEED_SELECTION: "चयन या नियुक्ति की गारंटी दी गई है — असली नियोक्ता ऐसा दुर्लभ ही करते हैं।",
  UNREALISTIC_SALARY: "बताई गई सैलरी या कमाई भूमिका के हिसाब से असामान्य रूप से ज़्यादा है।",
  CREDENTIAL_REQUEST: "संदेश पासवर्ड, OTP, बैंक विवरण या अन्य संवेदनशील जानकारी मांगता है।",
  BRAND_IMPERSONATION: "संदेश किसी जानी-मानी कंपनी की नकल जैसा दिखता है।",
  FREEMAIL_SENDER: "आधिकारिक कंपनियाँ आमतौर पर कॉर्पोरेट ईमेल डोमेन इस्तेमाल करती हैं, फ्री ईमेल नहीं।",
  PAYMENT_PRESSURE: "UPI, वॉलेट या वायर ट्रांसफर से भुगतान का दबाव डाला जा रहा है।",
  OFF_PLATFORM_CONTACT: "बातचीत को आधिकारिक प्लेटफॉर्म से हटाकर निजी चैनल पर ले जाया जा रहा है।",
  REWARD_PROMISE: "भुगतान के बदले इनाम, सर्टिफिकेट या उपहार का वादा किया गया है।",
  FAKE_INTERNSHIP: "फीस मांगने वाली फर्जी इंटर्नशिप जैसे संकेत मौजूद हैं।",
  FAKE_SCHOLARSHIP: "छात्रवृत्ति 'जारी' कराने के लिए फीस या बैंक विवरण मांगा जा रहा है।",
  FAKE_AMBASSADOR: "एंबेसडर प्रोग्राम में जमा या किट खरीदने की मांग है।",
  FAKE_TRAINING: "पेड ट्रेनिंग के साथ प्लेसमेंट की गारंटी एक आम स्कैम पैटर्न है।",
  FAKE_JOB: "बिना इंटरव्यू या जॉइनिंग से पहले फीस मांगने वाला फर्जी जॉब ऑफर जैसा दिखता है।",
  FAKE_PLACEMENT: "सामूहिक भर्ती में पहले फीस मांगना फर्जी प्लेसमेंट ड्राइव का संकेत है।",
  FAKE_OFFER_LETTER: "ऑफर लेटर में ब्रांड की नकल या फ्री ईमेल जैसे संकेत हैं।",
  URL_IP_HOST: "लिंक में डोमेन की जगह IP पता है, जो आमतौर पर वैध साइटों में नहीं होता।",
  URL_PUNYCODE: "लिंक में punycode (xn--) है, जो मिलते-जुलते डोमेन बनाने में इस्तेमाल होता है।",
  URL_MANY_SUBDOMAINS: "लिंक में असामान्य रूप से कई सबडोमेन हैं।",
  URL_AT_SYMBOL: "लिंक में @ चिह्न है, जो असली गंतव्य छिपा सकता है।",
  URL_SUSPICIOUS_TLD: "लिंक में स्पैम/धोखाधड़ी से जुड़ा TLD इस्तेमाल हुआ है।",
  URL_BRAND_LOOKALIKE: "डोमेन किसी जानी-मानी ब्रांड जैसा दिखता है — टाइपोस्क्वॉटिंग का संकेत।",
  URL_SHORTENER: "लिंक शॉर्टनर से है, जो असली गंतव्य छिपाता है।",
  URL_HIGH_ENTROPY: "डोमेन नाम यादृच्छिक लगता है, जो मैलिशियस साइटों में आम है।",
  URL_SUSPICIOUS_TOKENS: "लिंक के पाथ में login, verify, secure जैसे फिशिंग शब्द हैं।",
  URL_LONG_LENGTH: "लिंक असामान्य रूप से लंबा है, जो छिपाने या ट्रैकिंग का संकेत हो सकता है।",
  OFFICIAL_DOMAIN: "संदेश में आधिकारिक कंपनी डोमेन है, जो सकारात्मक संकेत है।",
  VERIFIABLE_CONTACT: "संदेश में संस्था के सत्यापन योग्य संपर्क दिए गए हैं।",
  I4C_ADVISORY: "I4C की आधिकारिक सलाह में मिलता-जुलता धोखाधड़ी पैटर्न है (केवल समानता, पक्का मैच नहीं)।",
  SB_URL_MATCH: "यह लिंक Google Safe Browsing खतरा सूची में मिला है (पक्का मैच)।",
  TINYFISH_URL_ASSESSMENT: "TinyFish एजेंट ने पेज पर स्कैम जैसा कंटेंट देखा (सलाहकारी आकलन, प्रमाण नहीं)।",
  ML_CLASSIFIER: "मशीन लर्निंग मॉडल ने पैटर्न के आधार पर जोखिम का अनुमान लगाया है।",
  PAYMENT_SCAM: "भुगतान से जुड़े स्कैम पैटर्न मिले हैं।",
  PERSONAL_INFO_REQUEST: "संदेश व्यक्तिगत जानकारी मांगता है।",
  PHISHING: "संदेश फिशिंग पैटर्न दिखाता है।",
};

function evidenceText(item: { id: string; reason: string }, lang: Lang): string {
  return lang === "hi" ? EVIDENCE_HI[item.id] || item.reason : item.reason;
}

const SOURCE_HI: Record<string, string> = {
  text: "टेक्स्ट",
  url: "लिंक",
  ocr: "स्क्रीनशॉट",
  intel: "बाहरी स्रोत",
  ml: "ML",
};

const MODULE_HI: Record<string, string> = {
  "Message signals": "संदेश संकेत",
  "Link structure": "लिंक संरचना",
  "OCR read quality": "OCR पठन गुणवत्ता",
  "Strong pressure language": "तेज़ दबाव भरी भाषा",
  "Some urgency detected": "कुछ तात्कालिकता मिली",
  "No urgency language": "कोई तात्कालिकता नहीं",
  "Suspicious URL structure": "संदिग्ध लिंक संरचना",
  "Minor URL anomalies": "मामूली लिंक असामान्यताएँ",
  "No suspicious link": "कोई संदिग्ध लिंक नहीं",
  "Screenshot text clarity (not risk)": "स्क्रीनशॉट टेक्स्ट स्पष्टता (जोखिम नहीं)",
};

function moduleText(text: string, lang: Lang): string {
  return lang === "hi" ? MODULE_HI[text] || text : text;
}

const UNCERTAINTY_HI: Record<string, string> = {
  "Very short input text": "बहुत छोटा इनपुट टेक्स्ट",
  "No text could be extracted from the image; analysis is limited": "इमेज से कोई टेक्स्ट नहीं निकला; विश्लेषण सीमित है",
  "Very little text was extracted from the image; analysis is limited": "इमेज से बहुत कम टेक्स्ट निकला; विश्लेषण सीमित है",
  "Conflicting signals from different analysis modules": "अलग-अलग मॉड्यूल से विरोधाभासी संकेत मिले",
  "No risk indicators detected": "कोई जोखिम संकेत नहीं मिला",
};

function uncertaintyText(reason: string, lang: Lang): string {
  if (lang === "en") return reason;
  if (reason.startsWith("Low OCR confidence")) return "कम OCR विश्वास";
  return UNCERTAINTY_HI[reason] || reason;
}

const KEYWORD_HI: Record<string, string> = {
  "OTP / password": "OTP / पासवर्ड",
  "Money request": "पैसे की मांग",
  "Urgent pressure": "तुरंत दबाव",
  "Suspicious link": "संदिग्ध लिंक",
  "Job / internship": "नौकरी / इंटर्नशिप",
  "Prize / scholarship": "इनाम / छात्रवृत्ति",
  "Personal info": "व्यक्तिगत जानकारी",
  "High risk": "उच्च जोखिम",
  "Needs checking": "जाँच आवश्यक",
};

function keywordLabel(keyword: string, lang: Lang): string {
  return lang === "hi" ? KEYWORD_HI[keyword] || categoryLabel(keyword, lang) : keyword;
}

function verdictText(band: ScanResult["band"], lang: Lang): string {
  if (lang === "en") {
    return band === "high" ? "High risk — do not click or reply." : band === "medium" ? "Pause here — verify before you act." : band === "low" ? "No strong scam signals found." : "Not enough information to assess confidently.";
  }
  return band === "high" ? "उच्च जोखिम — क्लिक या जवाब न दें।" : band === "medium" ? "रुकें — कार्रवाई से पहले पुष्टि करें।" : band === "low" ? "कोई मजबूत स्कैम संकेत नहीं मिला।" : "भरोसेमंद आकलन के लिए पर्याप्त जानकारी नहीं है।";
}

function summaryText(result: ScanResult, lang: Lang): string {
  if (lang === "en") return result.summary;
  return result.evidence.length > 0
    ? `${result.evidence.length} संकेत मिले — कुल जोखिम स्कोर ${result.score}/100 (${categoryLabel(result.category, "hi")})।`
    : "आपके इनपुट में कोई जोखिम संकेत नहीं मिला।";
}

const RECOMMENDATIONS_HI: Record<ScanResult["band"], string[]> = {
  low: ["व्यक्तिगत जानकारी या भुगतान की मांग पर सतर्क रहें।", "संदेह हो तो आधिकारिक चैनल से भेजने वाले की पुष्टि करें।"],
  medium: ["सावधानी बरतें। व्यक्तिगत या वित्तीय जानकारी साझा न करें।", "कंपनी की आधिकारिक वेबसाइट या संपर्क से अवसर की पुष्टि करें।", "अपने कॉलेज प्लेसमेंट सेल या करियर सलाहकार से सलाह लें।"],
  high: ["उच्च जोखिम। कोई भुगतान न करें और क्रेडेंशियल साझा न करें।", "संदेश के लिंक से नहीं, संस्था की आधिकारिक वेबसाइट से स्वतंत्र पुष्टि करें।", "कॉलेज प्लेसमेंट सेल और साइबर क्राइम पोर्टल पर रिपोर्ट करें।"],
  uncertain: ["जोखिम स्तर भरोसेमंद तरीके से तय नहीं हो सका।", "कोई कार्रवाई करने से पहले स्वतंत्र पुष्टि करें।", "अगर यह नौकरी/इंटर्नशिप ऑफर है तो कंपनी के आधिकारिक करियर पेज से पुष्टि करें।"],
};

function recommendationsFor(result: ScanResult, lang: Lang): string[] {
  return lang === "hi" ? RECOMMENDATIONS_HI[result.band] : result.recommendations;
}

function historySummary(item: HistoryItem, lang: Lang): string {
  return lang === "hi" ? `स्कोर ${item.score}/100 — ${categoryLabel(item.category, "hi")}।` : item.summary;
}

function disclaimerText(lang: Lang): string {
  return lang === "hi" ? "जोखिम संकेत धोखाधड़ी का प्रमाण नहीं हैं। वैध संदेश भी फ्लैग हो सकते हैं; नए स्कैम छूट सकते हैं। हमेशा स्वतंत्र पुष्टि करें।" : "";
}

function scoreNoteText(lang: Lang): string {
  return lang === "hi" ? "यह स्कोर अनुमानित है, संभावना नहीं; सीमाएँ अस्थायी हैं।" : "";
}

function alertCopy(band: ScanResult["band"], lang: Lang): { title: string; text: string; tone: string } {
  if (lang === "en") {
    return {
      high: { title: "STOP - This looks like a scam", text: "Do not click links, send money, or share OTP/passwords. Block the sender and tell a trusted adult.", tone: "danger" },
      medium: { title: "Be careful - some warning signs", text: "Check with a trusted adult or the official app before you reply, pay, or share anything.", tone: "warning" },
      low: { title: "Looks mostly safe", text: "Still double-check the sender and never share OTP, passwords, or money without verifying.", tone: "safe" },
      uncertain: { title: "Not sure - verify first", text: "There is not enough information. Ask a trusted adult before acting.", tone: "warning" },
    }[band];
  }
  return {
    high: { title: "रुकें - यह स्कैम लगता है", text: "लिंक पर क्लिक न करें, पैसे न भेजें और OTP/पासवर्ड साझा न करें। भेजने वाले को ब्लॉक करें और किसी भरोसेमंद बड़े को बताएं।", tone: "danger" },
    medium: { title: "सावधान रहें - कुछ चेतावनी संकेत", text: "जवाब देने, भुगतान करने या कुछ साझा करने से पहले भरोसेमंद बड़े या आधिकारिक ऐप से जाँचें।", tone: "warning" },
    low: { title: "ज़्यादातर सुरक्षित लगता है", text: "फिर भी भेजने वाले की जाँच करें और बिना पुष्टि OTP, पासवर्ड या पैसे कभी साझा न करें।", tone: "safe" },
    uncertain: { title: "पक्का नहीं - पहले पुष्टि करें", text: "पर्याप्त जानकारी नहीं है। कुछ करने से पहले किसी भरोसेमंद बड़े से पूछें।", tone: "warning" },
  }[band];
}

function studentKeywords(result: ScanResult): string[] {
  const found: string[] = [];
  const push = (keyword: string) => {
    if (!found.includes(keyword)) found.push(keyword);
  };
  const ids = [...result.negativeSignals.map((signal) => signal.id), ...result.evidence.map((item) => item.id)];
  for (const raw of ids) {
    const id = raw.toUpperCase();
    if (/OTP|CREDENTIAL|PASSWORD/.test(id)) push("OTP / password");
    if (/PAYMENT|UPFRONT|FEE/.test(id)) push("Money request");
    if (/URGENCY|PRESSURE/.test(id)) push("Urgent pressure");
    if (/URL|LINK/.test(id)) push("Suspicious link");
    if (/JOB|SALARY|INTERNSHIP/.test(id)) push("Job / internship");
    if (/SCHOLARSHIP|PRIZE|PROMO/.test(id)) push("Prize / scholarship");
    if (/PERSONAL|INFO/.test(id)) push("Personal info");
  }
  if (result.band === "high") push("High risk");
  if (result.band === "medium") push("Needs checking");
  if (result.category && !/no strong/i.test(result.category)) push(result.category);
  return found.slice(0, 6);
}

function getInitialView(): View {
  return window.location.pathname === "/history" ? "history" : "scan";
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function App() {
  const [view, setView] = useState<View>(getInitialView);
  const [inputKind, setInputKind] = useState<InputKind>("paste");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | undefined>();
  const [filePreview, setFilePreview] = useState<string | undefined>();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanningStage, setScanningStage] = useState(0);
  const [result, setResult] = useState<ScanResult | undefined>();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [toast, setToast] = useState<string | undefined>();
  const [lang, setLang] = useState<Lang>(() => {
    const stored = localStorage.getItem("scamshield-lang");
    return stored === "hi" ? "hi" : "en";
  });
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const stored = localStorage.getItem("scamshield-theme");
    return stored === "light" ? "light" : "dark";
  });
  const [user, setUser] = useState<UserProfile | undefined>(loadUser);

  const tr: Tr = (en, hi) => (lang === "hi" ? hi : en);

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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const moveCursor = (event: MouseEvent) => {
      document.documentElement.style.setProperty("--cursor-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--cursor-y", `${event.clientY}px`);
    };
    window.addEventListener("mousemove", moveCursor, { passive: true });
    return () => window.removeEventListener("mousemove", moveCursor);
  }, []);

  useEffect(() => {
    const onPopState = () => setView(window.location.pathname === "/history" ? "history" : "scan");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!isAnalyzing) { setScanningStage(0); return; }
    const timer = setInterval(() => setScanningStage((s) => (s + 1) % 5), 900);
    return () => clearInterval(timer);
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
    const timeout = window.setTimeout(() => setToast(undefined), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => () => {
    if (filePreview) URL.revokeObjectURL(filePreview);
  }, [filePreview]);

  const analyze = async () => {
    if (inputKind !== "screenshot" && content.trim().length < 5) {
      setToast(tr("Add a little more context so the scanner can find meaningful signals.", "थोड़ा और संदर्भ जोड़ें ताकि स्कैनर को अर्थपूर्ण संकेत मिल सकें।"));
      return;
    }
    if (inputKind === "url" && !isValidUrl(content)) {
      setToast(tr("That doesn't look like a full http(s) URL yet.", "यह पूरा http(s) लिंक नहीं लगता।"));
      return;
    }
    if (inputKind === "screenshot" && !file) {
      setToast(tr("Choose a PNG, JPG, or WebP screenshot first.", "पहले PNG, JPG या WebP स्क्रीनशॉट चुनें।"));
      return;
    }
    setIsAnalyzing(true);
    try {
      const next = await analyzeScan({ kind: inputKind, content, file });
      setResult(next);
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
        const exists = prev.some((p) => p.id === next.id);
        return exists ? prev.map((p) => (p.id === next.id ? item : p)) : [item, ...prev];
      });
      setHistoryLoaded(false);
      setView("result");
    } catch (error) {
      const message = error instanceof Error ? error.message : tr("The scan could not be completed. Please try again.", "स्कैन पूरा नहीं हो सका। कृपया फिर कोशिश करें।");
      setToast(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetScan = () => {
    window.history.pushState({}, "", "/scan");
    setView("scan");
    setContent("");
    setFile(undefined);
    setFilePreview(undefined);
  };

  const selectTab = (kind: InputKind) => {
    setInputKind(kind);
    setContent("");
    setFile(undefined);
    setFilePreview(undefined);
  };

  const acceptFile = (next?: File) => {
    if (!next) return;
    if (!/^image\/(png|jpeg|webp)$/.test(next.type) || next.size > 5 * 1024 * 1024) {
      setToast(tr("Use a PNG, JPG, or WebP under 5 MB.", "5 MB से कम का PNG, JPG या WebP इस्तेमाल करें।"));
      return;
    }
    setFile(next);
    setFilePreview(URL.createObjectURL(next));
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => acceptFile(event.target.files?.[0]);

  const openHistoryItem = async (item: HistoryItem) => {
    if (result?.id === item.id) {
      setView("result");
      return;
    }
    window.history.pushState({}, "", "/scan");
    try {
      setResult(await getScan(item.id));
    } catch {
      setToast(tr("Couldn't load that scan from the server — showing a demo preview.", "वह स्कैन सर्वर से लोड नहीं हो सका — डेमो प्रीव्यू दिखाया जा रहा है।"));
      setResult({ ...getMockResult(item.inputType, item.id), id: item.id, createdAt: item.createdAt, score: item.score, band: item.band, category: item.category, summary: item.summary, verdict: verdictText(item.band, lang) });
    }
    setView("result");
  };

  const deleteHistoryItem = async (id: string) => {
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
    setUser(undefined);
    resetScan();
  };

  if (!user) {
    return (
      <div className="app-shell">
        <div className="noise" aria-hidden="true" />
        <AuthView
          tr={tr}
          lang={lang}
          onToggleLang={() => setLang(lang === "en" ? "hi" : "en")}
          onDone={(profile) => {
            localStorage.setItem(USER_KEY, JSON.stringify(profile));
            setUser(profile);
          }}
        />
        <Footer tr={tr} />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="cursor-orb" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />
      <Header view={view} onNavigate={(next) => next === "scan" ? resetScan() : (window.history.pushState({}, "", "/history"), setView(next))} lang={lang} theme={theme} setLang={setLang} setTheme={setTheme} tr={tr} user={user} onSignOut={signOut} />
      <main className="main-stage">
        {view === "scan" && <ScanView inputKind={inputKind} content={content} filePreview={filePreview} fileName={file?.name} isAnalyzing={isAnalyzing} onTab={selectTab} onContentChange={setContent} onFileChange={onFileChange} onFileDrop={acceptFile} onAnalyze={analyze} onHistory={() => { window.history.pushState({}, "", "/history"); setView("history"); }} user={user} tr={tr} lang={lang} />}
        {view === "result" && result && <ResultView result={result} onBack={() => setView("scan")} onNewScan={resetScan} onToast={setToast} lang={lang} tr={tr} user={user} />}
        {view === "history" && <HistoryView items={history} loaded={historyLoaded} onOpen={openHistoryItem} onDelete={deleteHistoryItem} onNewScan={resetScan} tr={tr} lang={lang} />}
        {isAnalyzing && <ScanningOverlay stage={scanningStage} filePreview={filePreview} inputKind={inputKind} tr={tr} />}
      </main>
      <Footer tr={tr} />
      {toast && <div className="toast" role="status"><Info size={16} />{toast}</div>}
    </div>
  );
}

function AuthView({ tr, lang, onToggleLang, onDone }: { tr: Tr; lang: Lang; onToggleLang: () => void; onDone: (user: UserProfile) => void }) {
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("boy");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) {
      setError(tr("Please enter your name.", "कृपया अपना नाम दर्ज करें।"));
      return;
    }
    if (mode === "signin") {
      const saved = loadUser();
      if (!saved || saved.name.toLowerCase() !== clean.toLowerCase()) {
        setError(tr("No saved account found. Please sign up first.", "कोई सेव किया हुआ अकाउंट नहीं मिला। पहले साइन अप करें।"));
        return;
      }
      onDone(saved);
      return;
    }
    const ageNumber = Number(age);
    if (!Number.isFinite(ageNumber) || ageNumber < 5 || ageNumber > 100) {
      setError(tr("Enter an age between 5 and 100.", "5 से 100 के बीच उम्र दर्ज करें।"));
      return;
    }
    onDone({ name: clean, age: ageNumber, gender });
  };

  return (
    <section className="slide-frame auth-layout">
      <div className="auth-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> SCAMSHIELD AI</div>
        <h1>{tr("Check before you ", "क्लिक करने से पहले ")}<span className="headline-highlight">{tr("click.", "जाँचें।")}</span></h1>
        <p className="hero-lede">{tr("A simple safety buddy for students. Spot scams, learn the warning words, and know who to call.", "छात्रों के लिए एक आसान सुरक्षा साथी। स्कैम पहचानें, चेतावनी वाले शब्द सीखें और जानें किसे कॉल करना है।")}</p>
        <ul className="auth-points">
          <li>{tr("Alerts explained in simple words", "अलर्ट आसान शब्दों में समझाए गए")}</li>
          <li>{tr("Main scam keywords highlighted", "मुख्य स्कैम कीवर्ड हाइलाइट")}</li>
          <li>{tr("One-tap cyber crime and police calling", "एक टैप में साइबर क्राइम और पुलिस कॉल")}</li>
        </ul>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="text-button" onClick={onToggleLang}><Globe size={14} /> {lang === "en" ? "हिन्दी" : "English"}</button>
        </div>
        <div className="auth-tabs">
          <button type="button" className={mode === "signup" ? "auth-tab active" : "auth-tab"} onClick={() => { setMode("signup"); setError(""); }}>{tr("Sign up", "साइन अप")}</button>
          <button type="button" className={mode === "signin" ? "auth-tab active" : "auth-tab"} onClick={() => { setMode("signin"); setError(""); }}>{tr("Sign in", "साइन इन")}</button>
        </div>
        <label className="field"><span>{tr("Your name", "आपका नाम")}</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder={tr("e.g. Aarav", "जैसे: आरव")} autoComplete="name" /></label>
        {mode === "signup" && <>
          <label className="field"><span>{tr("Age", "उम्र")}</span><input type="number" min={5} max={100} value={age} onChange={(event) => setAge(event.target.value)} placeholder={tr("e.g. 17", "जैसे: 17")} /></label>
          <div className="field"><span>{tr("Gender", "लिंग")}</span><div className="gender-row">
            {(["boy", "girl", "other"] as Gender[]).map((option) => <button type="button" key={option} className={gender === option ? "gender-option active" : "gender-option"} onClick={() => setGender(option)}>{option === "boy" ? tr("Boy", "लड़का") : option === "girl" ? tr("Girl", "लड़की") : tr("Other", "अन्य")}</button>)}
          </div></div>
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="scan-button" type="submit">{mode === "signup" ? tr("Create account", "अकाउंट बनाएं") : tr("Sign in", "साइन इन")} <ArrowUpRight size={17} /></button>
        <p className="auth-fineprint">{tr("Saved only on this device. No password needed.", "केवल इस डिवाइस पर सेव होता है। पासवर्ड की जरूरत नहीं।")}</p>
      </form>
    </section>
  );
}

function ScoreBuddy({ user, score, band, tr }: { user: UserProfile; score: number; band: ScanResult["band"]; tr: Tr }) {
  const kind = user.gender === "girl" ? "girl" : user.gender === "boy" ? "boy" : "neutral";
  const mood = band === "high" ? "scared" : band === "medium" || band === "uncertain" ? "worried" : "happy";
  return (
    <div className={`score-buddy ${kind} ${mood}`}>
      <div className="buddy-figure" aria-hidden="true">
        <span className="buddy-hair" />
        <div className="buddy-head">
          <span className="buddy-brow left" /><span className="buddy-brow right" />
          <span className="buddy-eye left" /><span className="buddy-eye right" />
          <span className="buddy-mouth" />
        </div>
        <div className="buddy-body"><Shield size={14} /></div>
      </div>
      <span className="buddy-label">
        {mood === "scared" ? tr("Danger! Do not reply", "खतरा! जवाब न दें") : mood === "worried" ? tr("Careful - check twice", "सावधान - दो बार जाँचें") : tr("You handled it well", "आपने अच्छा किया")}
        <span className="buddy-score">{tr("score", "स्कोर")} {score}/100</span>
      </span>
    </div>
  );
}

function SimpleResultPanel({ result, lang, tr }: { result: ScanResult; lang: Lang; tr: Tr }) {
  const alert = alertCopy(result.band, lang);
  const keywords = studentKeywords(result);
  return (
    <section className={`panel simple-result reveal ${alert.tone}`}>
      <div className="simple-alert">
        <span className="simple-alert-icon">{result.band === "low" ? <ShieldCheck size={24} /> : <AlertTriangle size={24} />}</span>
        <div>
          <span className="section-label">{tr("SIMPLE ALERT", "आसान अलर्ट")}</span>
          <h2>{alert.title}</h2>
          <p>{alert.text}</p>
        </div>
      </div>
      <div className="simple-keywords">
        <span className="section-label">{tr("MAIN KEYWORDS", "मुख्य कीवर्ड")}</span>
        <div className="keyword-row">{keywords.map((keyword) => <span className="keyword-chip" key={keyword}>{keywordLabel(keyword, lang)}</span>)}</div>
      </div>
      <div className="simple-steps">
        <span className="section-label">{tr("WHAT TO DO NOW", "अब क्या करें")}</span>
        <ol>
          <li>{tr("Do not click links or share OTP / passwords.", "लिंक पर क्लिक न करें या OTP / पासवर्ड साझा न करें।")}</li>
          <li>{tr("Verify with the official app or a trusted adult.", "आधिकारिक ऐप या किसी भरोसेमंद बड़े से पुष्टि करें।")}</li>
          <li>{tr("Report and block the sender if it feels wrong.", "अगर गलत लगे तो भेजने वाले को रिपोर्ट और ब्लॉक करें।")}</li>
        </ol>
      </div>
    </section>
  );
}

function HelpPanel({ band, tr }: { band: ScanResult["band"]; tr: Tr }) {
  return (
    <section className={`panel help-panel reveal ${band === "high" ? "urgent" : ""}`}>
      <div className="panel-head compact">
        <div><span className="section-label">{tr("NEED HELP NOW?", "अभी मदद चाहिए?")}</span><h2>{tr("Call cyber crime or police", "साइबर क्राइम या पुलिस को कॉल करें")}</h2></div>
        <Phone size={18} />
      </div>
      <p className="help-note">{tr("If you lost money or shared an OTP/password, call right away. These calls are free.", "अगर पैसे गए हैं या OTP/पासवर्ड साझा किया है, तुरंत कॉल करें। ये कॉल मुफ्त हैं।")}</p>
      <div className="help-actions">
        <a className="call-button cyber" href="tel:1930"><Phone size={19} /><span><b>{tr("Cyber Crime Helpline", "साइबर क्राइम हेल्पलाइन")}</b><strong>{tr("Call 1930", "1930 पर कॉल करें")}</strong></span></a>
        <a className="call-button police" href="tel:100"><Phone size={19} /><span><b>{tr("Police", "पुलिस")}</b><strong>{tr("Call 100", "100 पर कॉल करें")}</strong></span></a>
        <a className="call-button emergency" href="tel:112"><Phone size={19} /><span><b>{tr("Emergency", "इमरजेंसी")}</b><strong>{tr("Call 112", "112 पर कॉल करें")}</strong></span></a>
      </div>
      <a className="report-link" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">{tr("Report online at cybercrime.gov.in", "cybercrime.gov.in पर ऑनलाइन रिपोर्ट करें")} <ArrowUpRight size={14} /></a>
    </section>
  );
}

function Header({ view, onNavigate, lang, theme, setLang, setTheme, tr, user, onSignOut }: { view: View; onNavigate: (view: View) => void; lang: Lang; theme: "dark" | "light"; setLang: (l: Lang) => void; setTheme: (t: "dark" | "light") => void; tr: Tr; user: UserProfile; onSignOut: () => void }) {
  return (
    <header className="topbar">
      <button className="wordmark" onClick={() => onNavigate("scan")} aria-label={tr("ScamShield home", "ScamShield होम")}>
        <span className="mark"><Shield size={17} strokeWidth={2.8} /><span className="mark-dot" /></span>
        <span>SCAM<span className="wordmark-slash">//</span>SHIELD</span>
        <span className="wordmark-beta">AI</span>
      </button>
      <div className="topbar-center"><span className="status-pip" /> {tr("analysis engine online", "विश्लेषण इंजन ऑनलाइन")} <span className="topbar-divider" /> {tr("privacy-aware by default", "डिफ़ॉल्ट रूप से प्राइवेसी-सुरक्षित")}</div>
      <nav className="nav-actions" aria-label={tr("Primary navigation", "मुख्य नेविगेशन")}>
        <button className={view === "scan" || view === "result" ? "nav-link active" : "nav-link"} onClick={() => onNavigate("scan")}><ScanLine size={15} /> {tr("Scan", "स्कैन")}</button>
        <button className={view === "history" ? "nav-link active" : "nav-link"} onClick={() => onNavigate("history")}><History size={15} /> {tr("History", "इतिहास")}</button>
      </nav>
      <div className="topbar-user">
        <span className={`user-avatar ${user.gender}`}>{user.name.trim().charAt(0).toUpperCase()}</span>
        <span className="user-name">{user.name}</span>
        <button className="icon-button" title={tr("Sign out", "साइन आउट")} onClick={onSignOut} aria-label={tr("Sign out", "साइन आउट")}><LogOut size={15} /></button>
      </div>
      <div className="topbar-toggles">
        <button className="icon-button" title={tr("Light mode", "लाइट मोड")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={tr("Light mode", "लाइट मोड")}>{theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}</button>
        <button className="icon-button" title={lang === "en" ? "हिन्दी" : "English"} onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label={lang === "en" ? "हिन्दी" : "English"}><Globe size={15} /></button>
      </div>
    </header>
  );
}

function ScanView({ inputKind, content, filePreview, fileName, isAnalyzing, onTab, onContentChange, onFileChange, onFileDrop, onAnalyze, onHistory, user, tr, lang }: {
  inputKind: InputKind; content: string; filePreview?: string; fileName?: string; isAnalyzing: boolean; onTab: (kind: InputKind) => void; onContentChange: (value: string) => void; onFileChange: (event: ChangeEvent<HTMLInputElement>) => void; onFileDrop: (file: File) => void; onAnalyze: () => void; onHistory: () => void; user: UserProfile; tr: Tr; lang: Lang;
}) {
  const tabs: Array<{ id: InputKind; label: string; icon: typeof MessageCircleWarning }> = [
    { id: "paste", label: tr("Paste text", "टेक्स्ट पेस्ट करें"), icon: MessageCircleWarning },
    { id: "url", label: tr("Check a URL", "लिंक जाँचें"), icon: Link2 },
    { id: "screenshot", label: tr("Upload screenshot", "स्क्रीनशॉट अपलोड करें"), icon: FileImage },
  ];
  return (
    <section className="slide-frame scan-layout">
      <div className="hero-copy">
        <div className="profile-strip"><UserRound size={16} /><span><b>{user.name}</b> · {user.age} {tr("yrs", "वर्ष")} · {user.gender === "other" ? tr("student", "छात्र") : user.gender === "boy" ? tr("boy", "लड़का") : tr("girl", "लड़की")}</span></div>
        <div className="eyebrow"><span className="eyebrow-line" /> {tr("SCAN THE VIBE", "माहौल स्कैन करें")} <span className="eyebrow-count">v1.4</span></div>
        <h1>{tr("Trust your ", "अपनी ")}<span className="headline-highlight">{tr("gut.", "भावना")}</span><br />{tr("Then check the ", "पर भरोसा करें। फिर ")}<span className="headline-outline">{tr("signals.", "संकेतों")}</span>{tr("", " की जाँच करें।")}</h1>
        <p className="hero-lede">{tr("ScamShield breaks down sketchy messages, links, and screenshots into receipts you can actually understand.", "ScamShield संदिग्ध संदेशों, लिंक और स्क्रीनशॉट को ऐसे सबूतों में बदलता है जिन्हें आप आसानी से समझ सकें।")}</p>
        <div className="hero-meta"><div className="meta-item"><span className="meta-icon mint"><LockKeyhole size={14} /></span><span><b>{tr("privacy-aware by default", "डिफ़ॉल्ट रूप से प्राइवेसी-सुरक्षित")}</b><small>{tr("content follows your API policy", "कंटेंट आपकी API नीति के अनुसार")}</small></span></div><div className="meta-item"><span className="meta-icon violet"><Fingerprint size={14} /></span><span><b>{tr("40+ signals", "40+ संकेत")}</b><small>{tr("every point is explainable", "हर अंक समझाया गया है")}</small></span></div></div>
        <button className="history-tease" onClick={onHistory}><Clock3 size={15} /> {tr("See your recent scans", "अपने हाल के स्कैन देखें")} <ChevronRight size={15} /></button>
      </div>
      <div className="detector-wrap">
        <div className="detector-glow" />
        <div className="detector-card tilt-card">
          <div className="detector-topline"><span className="card-kicker"><span className="live-dot" /> {tr("READY TO CHECK", "जाँच के लिए तैयार")}</span><span className="card-id">#SS-014</span></div>
          <div className="input-tabs" role="tablist" aria-label={tr("Scan input type", "स्कैन इनपुट प्रकार")}>
            {tabs.map(({ id, label, icon: Icon }) => <button key={id} className={inputKind === id ? "input-tab active" : "input-tab"} onClick={() => onTab(id)} role="tab" aria-selected={inputKind === id}><Icon size={15} />{label}</button>)}
          </div>
          {inputKind === "screenshot" ? <UploadZone filePreview={filePreview} fileName={fileName} onFileChange={onFileChange} onFileDrop={onFileDrop} tr={tr} /> : <div className="textarea-shell"><textarea value={content} onChange={(event) => onContentChange(event.target.value)} onKeyDown={(event) => { if ((event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); onAnalyze(); } }} placeholder={inputKind === "url" ? tr("Paste a link you're not sure about...", "जिस लिंक पर भरोसा न हो उसे पेस्ट करें...") : tr("Paste the message, DM, email, or offer that feels off...", "जो संदेश, DM, ईमेल या ऑफर संदिग्ध लगे उसे पेस्ट करें...")} aria-label={inputKind === "url" ? tr("URL to scan", "जाँचने के लिए URL") : tr("Text to scan", "जाँचने के लिए टेक्स्ट")} /><div className="textarea-footer"><span>{content.length > 0 ? (lang === "hi" ? `${content.length} अक्षर` : `${content.length} characters`) : tr("No content is stored by default", "डिफ़ॉल्ट रूप से कोई कंटेंट सेव नहीं होता")}</span><span className="shortcut"><kbd>⌘</kbd><kbd>↵</kbd> {tr("scan", "स्कैन")}</span></div></div>}
          <button className="scan-button" onClick={onAnalyze} disabled={isAnalyzing}>{isAnalyzing ? <><span className="button-spinner" /> {tr("Reading the receipts...", "सबूत पढ़े जा रहे हैं...")}</> : <><WandSparkles size={17} /> {tr("Scan for signals", "संकेतों के लिए स्कैन करें")} <ArrowUpRight size={17} /></>}</button>
          <div className="detector-note"><ShieldAlert size={14} /> <span>{tr("Risk indicators are not proof of fraud.", "जोखिम संकेत धोखाधड़ी का प्रमाण नहीं हैं।")}</span><span className="note-sep" /> <button onClick={() => window.alert(tr("ScamShield looks for patterns, not personal identity.", "ScamShield पैटर्न देखता है, व्यक्तिगत पहचान नहीं।"))}>{tr("How it works", "यह कैसे काम करता है")} <ArrowUpRight size={12} /></button></div>
        </div>
        <div className="floating-chip chip-top"><span className="chip-dot coral" /> {tr("urgency detected", "तात्कालिकता मिली")} <span>+24</span></div>
        <div className="floating-chip chip-bottom"><span className="chip-dot mint" /> {tr("privacy mode", "प्राइवेसी मोड")} <Check size={13} /></div>
      </div>
      <div className="scan-marquee" aria-hidden="true"><span>{tr("NO CAPTCHAS", "कोई कैप्चा नहीं")}</span><i /> <span>{tr("NO DATA BROKERED", "डेटा नहीं बेचा जाता")}</span><i /> <span>{tr("JUST SIGNALS + CONTEXT", "सिर्फ संकेत + संदर्भ")}</span><i /> <span>{tr("NO CAPTCHAS", "कोई कैप्चा नहीं")}</span><i /> <span>{tr("NO DATA BROKERED", "डेटा नहीं बेचा जाता")}</span></div>
    </section>
  );
}

function UploadZone({ filePreview, fileName, onFileChange, onFileDrop, tr }: { filePreview?: string; fileName?: string; onFileChange: (event: ChangeEvent<HTMLInputElement>) => void; onFileDrop: (file: File) => void; tr: Tr }) {
  return <label className={filePreview ? "upload-zone has-file" : "upload-zone"} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const dropped = event.dataTransfer.files[0]; if (dropped) onFileDrop(dropped); }}><input type="file" accept="image/png,image/jpeg,image/webp" onChange={onFileChange} />{filePreview ? <><img src={filePreview} alt={tr("Selected screenshot preview", "चुना गया स्क्रीनशॉट प्रीव्यू")} /><div className="upload-overlay"><CheckCircle2 size={22} /><b>{fileName}</b><span>{tr("click to replace", "बदलने के लिए क्लिक करें")}</span></div></> : <><span className="upload-icon"><UploadCloud size={23} /></span><b>{tr("Drop a screenshot here", "यहाँ स्क्रीनशॉट डालें")}</b><span>{tr("or click to browse · PNG, JPG, WebP · max 5 MB", "या ब्राउज़ करने के लिए क्लिक करें · PNG, JPG, WebP · अधिकतम 5 MB")}</span><small><FileSearch2 size={13} /> {tr("OCR runs in your local FastAPI pipeline; this UI does not retain the image", "OCR आपकी स्थानीय FastAPI पाइपलाइन में चलता है; यह UI इमेज नहीं रखता")}</small></>}</label>;
}

function ResultView({ result, onBack, onNewScan, onToast, lang, tr, user }: { result: ScanResult; onBack: () => void; onNewScan: () => void; onToast: (message: string) => void; lang: Lang; tr: Tr; user: UserProfile }) {
  const [feedback, setFeedback] = useState<boolean | undefined>();
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState<string | undefined>();
  const [animatedScore, setAnimatedScore] = useState(0);
  const [revealStep, setRevealStep] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAnimatedScore(result.score);
      setRevealStep(3);
      return;
    }
    let frame: number;
    const duration = 900;
    const begin = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - begin) / duration);
      setAnimatedScore(Math.floor(t * result.score));
      if (t < 1) frame = requestAnimationFrame(step);
      else setAnimatedScore(result.score);
    };
    frame = requestAnimationFrame(step);
    const revealTimer1 = window.setTimeout(() => setRevealStep(1), 120);
    const revealTimer2 = window.setTimeout(() => setRevealStep(2), 400);
    const revealTimer3 = window.setTimeout(() => setRevealStep(3), 750);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(revealTimer1);
      window.clearTimeout(revealTimer2);
      window.clearTimeout(revealTimer3);
    };
  }, [result]);
  const handleFeedback = async (helpful: boolean) => {
    if (result.mode === "demo") {
      onToast(tr("This is a demo result — feedback is only recorded for real scans.", "यह डेमो परिणाम है — फीडबैक केवल असली स्कैन के लिए दर्ज होता है।"));
      return;
    }
    setFeedback(helpful);
    const delivered = await sendFeedback(result.id, helpful);
    if (!delivered) {
      setFeedback(undefined);
      onToast(tr("Couldn't send that feedback — nothing was recorded.", "फीडबैक नहीं भेजा जा सका — कुछ दर्ज नहीं हुआ।"));
      return;
    }
    onToast(helpful ? tr("Thanks — that helps keep explanations useful.", "धन्यवाद — इससे व्याख्याएँ उपयोगी बनी रहती हैं।") : tr("Got it. We'll use that signal to improve the read.", "समझ गए। हम इस संकेत से सुधार करेंगे।"));
  };
  const copySummary = async () => {
    await navigator.clipboard?.writeText(`${verdictText(result.band, lang)}\n${summaryText(result, lang)}`);
    setCopied(true);
    onToast(tr("Verdict copied to clipboard.", "निर्णय क्लिपबोर्ड पर कॉपी हो गया।"));
    window.setTimeout(() => setCopied(false), 1800);
  };
  const offerReason = result.actionVerdict === "REJECT"
    ? (lang === "hi" ? `${result.negativeSignals.length} चेतावनी संकेत सकारात्मक संकेतों से अधिक हैं — स्कोर ${result.score}/100।` : `Rejected because ${result.negativeSignals.length} warning signal${result.negativeSignals.length === 1 ? "" : "s"} outweigh the positives — score ${result.score}/100.`)
    : result.actionVerdict === "SELECT"
      ? (lang === "hi" ? `चुनने योग्य लगता है: ${result.positiveSignals.length} सहायक संकेत और कोई स्पष्ट रेड फ्लैग नहीं।` : `Looks selectable: ${result.positiveSignals.length} supporting signal${result.positiveSignals.length === 1 ? "" : "s"} and no clear red flags.`)
      : tr("Uncertain — not enough evidence to select or reject. Verify before acting.", "अनिश्चित — चुनने या अस्वीकार करने के लिए पर्याप्त सबूत नहीं। कार्रवाई से पहले पुष्टि करें।");
  return <section className="slide-frame result-layout">
    <div className="result-head"><button className="back-button" onClick={onBack}><ArrowLeft size={16} /> {tr("New scan", "नया स्कैन")}</button><div className="result-meta"><span><span className="live-dot" /> {result.mode === "demo" ? tr("demo result", "डेमो परिणाम") : tr("analysis complete", "विश्लेषण पूरा")}</span><span className="meta-sep" /> {result.createdAt}</div>{result.mode === "demo" && <span className="demo-pill">{tr("DEMO DATA — not a live analysis", "डेमो डेटा — असली विश्लेषण नहीं")}</span>}<button className="copy-button" onClick={copySummary}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? tr("Copied", "कॉपी हुआ") : tr("Copy verdict", "निर्णय कॉपी करें")}</button></div>
    <div className="result-hero">
      <div className="score-stack"><div className="score-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" />      <div className="score-core"><span>{tr("risk score", "जोखिम स्कोर")}</span><strong>{animatedScore}</strong><small>/ 100</small></div><span className="orbit-label orbit-label-a">{tr("signal", "संकेत")}<br />{tr("density", "घनत्व")}</span><span className="orbit-label orbit-label-b">{levelLabel(result.uncertainty, lang)} {tr("confidence", "विश्वास")}</span></div><ScoreBuddy user={user} score={animatedScore} band={result.band} tr={tr} /></div>
      {revealStep >= 1 && <div className="verdict-copy reveal"><div className={`risk-pill ${result.band}`}><span className="pill-pulse" /> {bandLabel(result.band, lang)} {tr("risk", "जोखिम")} <span className="pill-slash">//</span> {categoryLabel(result.category, lang)}</div><h1>{verdictText(result.band, lang)}</h1><p>{summaryText(result, lang)}</p><div className="uncertainty-note"><Info size={15} /><span><b>{levelLabel(result.uncertainty, lang)} {tr("uncertainty.", "अनिश्चितता।")}</b> {tr("The score is bounded to the evidence we can see — not a verdict about the sender.", "स्कोर केवल दिख रहे सबूतों तक सीमित है — भेजने वाले के बारे में अंतिम निर्णय नहीं।")}</span></div>{result.uncertaintyReasons.length > 0 && <ul className="uncertainty-reasons">{result.uncertaintyReasons.map((reason) => <li key={reason}>{uncertaintyText(reason, lang)}</li>)}</ul>}</div>}
    {result.band === "high" && revealStep >= 2 && <div className="fraud-alert reveal"><div className="fraud-alert-head"><span className="fraud-alert-icon"><AlertTriangle size={20} />!</span><div><h3>{tr("Fraud Warning", "धोखाधड़ी चेतावनी")}</h3><p>{tr("This message has been flagged as high-risk fraud. Do not reply, click links, or transfer money.", "यह संदेश उच्च-जोखिम धोखाधड़ी के रूप में फ्लैग हुआ है। जवाब न दें, लिंक पर क्लिक न करें और पैसे न भेजें।")}</p></div></div><ul className="fraud-alert-points"><li><b>🚨 {tr("Immediate action:", "तुरंत कार्रवाई:")}</b> {tr("Call 1930 to report financial fraud", "वित्तीय धोखाधड़ी की रिपोर्ट के लिए 1930 पर कॉल करें")}</li><li><b>📧 {tr("Report online:", "ऑनलाइन रिपोर्ट:")}</b> {tr("Visit cybercrime.gov.in", "cybercrime.gov.in पर जाएं")}</li><li><b>💡 {tr("Stay safe:", "सुरक्षित रहें:")}</b> {tr("Do not engage with the sender or share OTPs", "भेजने वाले से जुड़ें नहीं और OTP साझा न करें")}</li></ul></div>}
    </div>
    {revealStep >= 1 && <SimpleResultPanel result={result} lang={lang} tr={tr} />}
    {revealStep >= 1 && <HelpPanel band={result.band} tr={tr} />}
    {revealStep >= 1 && <section className="panel offer-decision reveal"><div className="panel-head"><div><span className="section-label">{tr("OFFER DECISION", "ऑफर निर्णय")}</span><h2>{tr("Smart offer analysis", "स्मार्ट ऑफर विश्लेषण")}</h2></div></div><div className="key-points"><div className="key-points-label">{tr("KEY POINTS", "मुख्य बिंदु")}</div><p className="key-reason">{offerReason}</p><ul>{[...result.negativeSignals, ...result.positiveSignals].slice(0, 3).map((s) => <li key={`${s.type}-${s.id}`}><span className={`kp-tag ${s.type}`}>{s.type === "negative" ? tr("REJECT", "अस्वीकार") : tr("SELECT", "चुनें")}</span><b>{evidenceText(s, lang)}</b> — {evidenceText(s, lang)}</li>)}</ul></div><div className="offer-verdict"><div className={`offer-badge ${result.actionVerdict.toLowerCase()}`}><span className="badge-label">{result.actionVerdict === "SELECT" ? tr("SELECT", "चुनें") : result.actionVerdict === "REJECT" ? tr("REJECT", "अस्वीकार करें") : tr("VERIFY BEFORE SELECTING", "चुनने से पहले सत्यापित करें")}</span></div><div className="offer-meta"><div className="meta-row"><span>{tr("Confidence", "विश्वास स्तर")}</span><strong>{levelLabel(result.verdictConfidence, lang)}</strong></div><div className="meta-row"><span>{tr("Risk level", "जोखिम स्तर")}</span><strong>{bandLabel(result.band, lang)}</strong></div><div className="meta-row"><span>{tr("Risk score", "जोखिम स्कोर")}</span><strong>{result.score} / 100</strong></div></div></div><div className="offer-signals"><div className="signal-column positive"><div className="signal-head"><span className="signal-title">{tr("Reasons to SELECT", "चुनने के कारण")}</span><span className="signal-count">{result.positiveSignals.length}</span></div>{result.positiveSignals.length === 0 ? <div className="empty-msg">{tr("No clear signals detected.", "कोई स्पष्ट संकेत नहीं मिला।")}</div> : result.positiveSignals.map((s) => <SignalRow key={s.id} signal={s} tr={tr} lang={lang} />)}</div><div className="signal-column negative"><div className="signal-head"><span className="signal-title">{tr("Reasons to REJECT", "अस्वीकार करने के कारण")}</span><span className="signal-count">{result.negativeSignals.length}</span></div>{result.negativeSignals.length === 0 ? <div className="empty-msg">{result.actionVerdict === "SELECT" ? tr("No warning signals detected.", "कोई चेतावनी संकेत नहीं मिला।") : tr("No clear signals detected.", "कोई स्पष्ट संकेत नहीं मिला।")}</div> : result.negativeSignals.map((s) => <SignalRow key={s.id} signal={s} tr={tr} lang={lang} />)}</div></div>{result.actionVerdict === "VERIFY" && <div className="verify-note">{tr("Evidence is insufficient — verify before acting.", "सबूत अपर्याप्त है — कार्रवाई से पहले सत्यापित करें।")}</div>}</section>}
    {revealStep >= 2 && <div className="result-grid reveal">
      <div className="result-main-column">
        <section className="panel evidence-panel"><div className="panel-head"><div><span className="section-label">{tr("01 / THE RECEIPTS", "01 / सबूत")}</span><h2>{tr("Why this got flagged", "यह क्यों फ्लैग हुआ")}</h2></div><span className="evidence-total">{result.evidence.length} {tr("signals", "संकेत")} <span>·</span> {result.evidence.reduce((sum, item) => sum + item.weight, 0)} {tr("pts", "अंक")}</span></div><div className="evidence-list">{result.evidence.map((item) => <EvidenceRow key={item.id} item={item} expanded={expanded === item.id} onExpand={() => setExpanded(expanded === item.id ? undefined : item.id)} lang={lang} />)}</div></section>
        <section className="panel recommendation-panel"><div className="panel-head"><div><span className="section-label">{tr("02 / YOUR NEXT MOVE", "02 / आपका अगला कदम")}</span><h2>{tr("Keep it low-risk", "जोखिम कम रखें")}</h2></div><span className="recommendation-spark"><Sparkles size={15} /> {tr("practical, not panic", "व्यावहारिक, घबराहट नहीं")}</span></div><div className="recommendations">{recommendationsFor(result, lang).map((recommendation, index) => <div className="recommendation" key={recommendation}><span className="recommendation-number">0{index + 1}</span><p>{recommendation}</p><CheckCircle2 size={17} /></div>)}</div></section>
      </div>
      <aside className="result-side-column"><section className="panel module-panel"><div className="panel-head compact"><div><span className="section-label">{tr("SIGNAL MIX", "संकेत मिश्रण")}</span><h2>{tr("Module breakdown", "मॉड्यूल विवरण")}</h2></div><BarChart3 size={18} /></div><div className="module-bars">{result.modules.map((module) => <div className="module-row" key={module.name}><div className="module-label"><span>{moduleText(module.name, lang)}</span><b>{module.score}</b></div><div className="module-track"><span className={`module-fill ${module.color}`} style={{ width: `${module.score}%` }} /></div><small>{moduleText(module.label, lang)}</small></div>)}</div></section><section className="panel entities-panel"><div className="panel-head compact"><div><span className="section-label">{tr("EXTRACTED CONTEXT", "निकाला गया संदर्भ")}</span><h2>{tr("Entities found", "मिली जानकारी")}</h2></div><Network size={17} /></div><div className="entity-cloud">{result.entities.map((entity) => <span key={entity}>{entity}</span>)}</div></section><section className="panel privacy-panel"><div className="privacy-mark"><LockKeyhole size={18} /></div><div><span className="section-label">{tr("PRIVACY CHECK", "प्राइवेसी जाँच")}</span><h3>{tr("Nothing spooky behind the scenes.", "पर्दे के पीछे कुछ डरावना नहीं।")}</h3><p>{lang === "hi" ? "बाहरी जाँच वैकल्पिक हैं और आपका कच्चा कंटेंट स्थानीय रहता है।" : result.intel.detail}</p></div><CheckCircle2 className="privacy-check" size={17} /></section>      </aside>
    </div>}
    {result.ocrText && revealStep >= 2 && <section className="panel ocr-panel reveal"><div className="panel-head compact"><div><span className="section-label">{tr("SCREENSHOT MODE", "स्क्रीनशॉट मोड")}</span><h2>{tr("OCR text preview", "OCR टेक्स्ट प्रीव्यू")}</h2></div><FileSearch2 size={17} /></div><p>{result.ocrText}</p></section>}
    {revealStep >= 3 && <section className="panel fineprint-panel reveal"><div className="panel-head compact"><div><span className="section-label">{tr("READ THE FINE PRINT", "बारीक अक्षर पढ़ें")}</span><h2>{tr("What this score is (and is not)", "यह स्कोर क्या है (और क्या नहीं)")}</h2></div><Info size={17} /></div><p className="fineprint-disclaimer">{lang === "hi" ? disclaimerText(lang) : result.disclaimer}</p><p className="fineprint-note">{lang === "hi" ? scoreNoteText(lang) : result.scoreNote}</p></section>}
    {result.mode !== "demo" && revealStep >= 3 && <section className="panel privacy-panel"><div className="privacy-mark"><Phone size={18} /></div><div><span className="section-label">{tr("GOVERNMENT HELPLINE", "सरकारी हेल्पलाइन")}</span><h3>{tr("India: 1930 - Cyber Crime Reporting", "भारत: 1930 - साइबर क्राइम रिपोर्टिंग")}</h3><p>{tr("Report financial fraud immediately at 1930 or visit cybercrime.gov.in", "वित्तीय धोखाधड़ी की रिपोर्ट तुरंत 1930 पर करें या cybercrime.gov.in पर जाएं")}</p><p>{lang === "hi" ? "इस नंबर को भविष्य के लिए संभाल कर रखें।" : result.intel.detail || "Keep this number handy for future reference."}</p></div><CheckCircle2 className="privacy-check" size={17} /></section>}
    <div className="result-footer"><div className="feedback"><span>{tr("Was this read useful?", "क्या यह जानकारी उपयोगी थी?")}</span><button className={feedback === true ? "feedback-button selected" : "feedback-button"} onClick={() => handleFeedback(true)}><Check size={14} /> {tr("Yep", "हाँ")}</button><button className={feedback === false ? "feedback-button selected negative" : "feedback-button"} onClick={() => handleFeedback(false)}><Flag size={14} /> {tr("Not quite", "नहीं")}</button></div><button className="text-button" onClick={onNewScan}><RotateCcw size={15} /> {tr("Run another scan", "एक और स्कैन करें")}</button></div>
  </section>;
}

function EvidenceRow({ item, expanded, onExpand, lang }: { item: ScanResult["evidence"][number]; expanded: boolean; onExpand: () => void; lang: Lang }) {
  const reason = evidenceText(item, lang);
  return <button className={expanded ? "evidence-row expanded" : "evidence-row"} onClick={onExpand}><span className={`evidence-icon ${item.tone}`}>{item.tone === "danger" ? <AlertTriangle size={16} /> : item.tone === "warning" ? <Zap size={16} /> : <Check size={16} />}</span><span className="evidence-copy"><span className="evidence-title">{reason}<em>{lang === "hi" ? SOURCE_HI[item.source] || item.source : item.source}</em></span>{expanded ? <span className="evidence-detail">{reason}<code>{item.snippet}</code></span> : <span className="evidence-snippet">{item.snippet}</span>}</span><span className={`weight ${item.tone}`}>+{item.weight}</span><ChevronRight className={expanded ? "chevron rotate" : "chevron"} size={16} /></button>;
}

function SignalRow({ signal, tr, lang }: { signal: Signal; tr: Tr; lang: Lang }) {
  return (
    <div className={`signal-row ${signal.type}`}>
      <span className={`signal-sev ${signal.severity}`}>{levelLabel(signal.severity, lang)}</span>
      <div className="signal-body">
        <div className="signal-title">{evidenceText(signal, lang)}</div>
        <div className="signal-reason">{evidenceText(signal, lang)}</div>
        {signal.evidence && <div className="signal-evidence"><span className="evidence-tag">{tr("Evidence", "सबूत")}</span> {signal.evidence}</div>}
      </div>
    </div>
  );
}

function HistoryView({ items, loaded, onOpen, onDelete, onNewScan, tr, lang }: { items: HistoryItem[]; loaded: boolean; onOpen: (item: HistoryItem) => void; onDelete: (id: string) => void; onNewScan: () => void; tr: Tr; lang: Lang }) {
  const [pendingDelete, setPendingDelete] = useState<string | undefined>();
  return <section className="slide-frame history-layout"><div className="history-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {tr("YOUR RECEIPTS", "आपके सबूत")}</div><h1>{tr("Scan history, ", "स्कैन इतिहास, ")}<span className="headline-highlight">{tr("no judgment.", "कोई जजमेंट नहीं।")}</span></h1><p>{tr("Recent checks live here for 30 days. Raw content is never shown in this list.", "हाल की जाँच यहाँ 30 दिनों तक रहती हैं। इस सूची में कच्चा कंटेंट कभी नहीं दिखाया जाता।")}</p></div><button className="scan-button small" onClick={onNewScan}><ScanLine size={16} /> {tr("New scan", "नया स्कैन")} <ArrowUpRight size={16} /></button></div><div className="history-toolbar"><span><span className="live-dot" /> {loaded ? (lang === "hi" ? `${items.length} विश्लेषण` : `${items.length} analyses`) : tr("loading scans...", "स्कैन लोड हो रहे हैं...")}</span><span className="retention"><Clock3 size={14} /> {tr("auto-expires after 30 days", "30 दिनों बाद अपने आप हट जाता है")}</span></div><div className="history-list">{!loaded ? <div className="empty-state"><span className="button-spinner dark" /> {tr("Loading your scans", "आपके स्कैन लोड हो रहे हैं")}</div> : items.length === 0 ? <div className="empty-state"><Inbox size={22} /> {tr("No scans yet. The first one is usually the most useful.", "अभी कोई स्कैन नहीं। पहला स्कैन आमतौर पर सबसे उपयोगी होता है।")}</div> : items.map((item) => <div className="history-row" key={item.id}><div className={`history-score ${item.band}`}><strong>{item.score}</strong><span>/100</span></div><div className="history-info"><div><span className={`history-band ${item.band}`}>{bandLabel(item.band, lang)} {tr("risk", "जोखिम")}</span><span className="history-category">{categoryLabel(item.category, lang)}</span>{item.demo && <span className="demo-pill">DEMO</span>}</div><h3>{historySummary(item, lang)}</h3><p>{item.createdAt} <span>·</span> {item.inputType === "screenshot" ? tr("screenshot", "स्क्रीनशॉट") : item.inputType === "url" ? "URL" : tr("message", "संदेश")}</p></div><button className="history-open" onClick={() => onOpen(item)}>{tr("Open result", "परिणाम खोलें")} <ArrowUpRight size={15} /></button>{pendingDelete === item.id ? <div className="delete-confirm"><span>{tr("Delete this scan?", "यह स्कैन डिलीट करें?")}</span><button onClick={() => { onDelete(item.id); setPendingDelete(undefined); }}>{tr("Yes, remove", "हाँ, हटाएं")}</button><button onClick={() => setPendingDelete(undefined)}>{tr("Keep", "रखें")}</button></div> : <button className="icon-button delete-button" onClick={() => setPendingDelete(item.id)} aria-label={`${tr("Delete scan", "स्कैन डिलीट करें")} ${item.id}`}><Trash2 size={16} /></button>}</div>)}</div><div className="privacy-strip"><LockKeyhole size={14} /> <span>{tr("Raw message content is ", "कच्चा संदेश कंटेंट ")}<b>{tr("never stored", "कभी सेव नहीं होता")}</b>{tr(" in history — only the risk summary, category, and extracted entities.", " इतिहास में — केवल जोखिम सारांश, श्रेणी और निकाली गई जानकारी।")}</span><Trash2 size={14} /></div></section>;
}

function ScanningOverlay({ stage, filePreview, inputKind, tr }: { stage: number; filePreview?: string; inputKind: InputKind; tr: Tr }) {
  const stages = [
    tr("Uploading input...", "इनपुट अपलोड हो रहा है..."),
    tr("Extracting text and signals...", "टेक्स्ट और संकेत निकाले जा रहे हैं..."),
    tr("Checking suspicious patterns...", "संदिग्ध पैटर्न जाँचे जा रहे हैं..."),
    tr("Evaluating risk indicators...", "जोखिम संकेतों का आकलन हो रहा है..."),
    tr("Preparing security report...", "सुरक्षा रिपोर्ट तैयार हो रही है..."),
  ];
  return (
    <div className="scan-overlay">
      <div className="scan-overlay-backdrop" />
      <div className="scan-overlay-body">
        <div className="scan-icon-wrap"><ScanLine size={34} strokeWidth={2} /></div>
        <div className="scan-line" />
        {inputKind === "screenshot" && filePreview && (
          <div className="scan-preview-wrap"><img className="scan-preview" src={filePreview} alt={tr("Scan preview", "स्कैन प्रीव्यू")} /><div className="scan-line-overlay" /></div>
        )}
        <div className="scan-status">{stages[stage]}</div>
        <div className="scan-hint">{tr("Analyzing signals — this takes a few seconds.", "संकेतों का विश्लेषण हो रहा है — कुछ सेकंड लगेंगे।")}</div>
      </div>
    </div>
  );
}

function Footer({ tr }: { tr: Tr }) {
  return <footer className="footer"><span>SCAM<span className="wordmark-slash">//</span>SHIELD <span className="footer-muted">{tr("is a signal scanner, not a crystal ball.", "एक सिग्नल स्कैनर है, कोई क्रिस्टल बॉल नहीं।")}</span></span><span className="footer-right"><span><span className="status-pip" /> {tr("all systems nominal", "सभी सिस्टम सामान्य")}</span><span className="footer-sep" /> {tr("built for the group chat generation", "ग्रुप चैट जनरेशन के लिए बनाया गया")} <MousePointer2 size={14} /></span></footer>;
}

export default App;
