import type { ChangeEvent } from "react";
import { ArrowUpRight, Check, ChevronRight, Clock3, FileImage, FileSearch2, Fingerprint, Link2, LockKeyhole, MessageCircleWarning, ShieldAlert, UploadCloud, WandSparkles } from "lucide-react";
import type { InputKind } from "../lib/api";
import type { Lang, Profile, Tr } from "../lib/i18n";
import Buddy from "./Buddy";

const SAMPLES: Array<{ label: [string, string]; text: [string, string] }> = [
  {
    label: ["OTP + fee", "OTP + फीस"],
    text: [
      "URGENT: Your HDFC internship slot closes tonight. Send the 6-digit OTP and a refundable Rs 2,500 training deposit to confirm.",
      "जरूरी: आपकी HDFC इंटर्नशिप स्लॉट आज रात बंद हो रही है। 6 अंकों का OTP और 2,500 रुपये की रिफंडेबल ट्रेनिंग फीस भेजें।",
    ],
  },
  {
    label: ["KYC link", "KYC लिंक"],
    text: [
      "Dear customer, your KYC expires today. Verify at http://hdfc-kyc-verify.top/login to avoid your account being blocked.",
      "प्रिय ग्राहक, आपका KYC आज खत्म हो रहा है। अकाउंट ब्लॉक होने से बचाने के लिए http://hdfc-kyc-verify.top/login पर सत्यापित करें।",
    ],
  },
  {
    label: ["A normal message", "एक सामान्य संदेश"],
    text: [
      "Hi, this is Prof. Sharma. Tomorrow's class moves to 11am in room B-204. Bring the printed assignment.",
      "नमस्ते, मैं प्रो. शर्मा हूँ। कल की क्लास 11 बजे कमरा B-204 में होगी। प्रिंट किया हुआ असाइनमेंट लाएँ।",
    ],
  },
];

const TABS: Array<{ id: InputKind; icon: typeof MessageCircleWarning }> = [
  { id: "paste", icon: MessageCircleWarning },
  { id: "url", icon: Link2 },
  { id: "screenshot", icon: FileImage },
];

export default function ScanView({
  profile,
  inputKind,
  content,
  fileName,
  filePreview,
  isAnalyzing,
  onTab,
  onContent,
  onFileChange,
  onDrop,
  onAnalyze,
  onHistory,
  tr,
  lang,
  theme,
}: {
  profile: Profile;
  inputKind: InputKind;
  content: string;
  fileName?: string;
  filePreview?: string;
  isAnalyzing: boolean;
  onTab: (kind: InputKind) => void;
  onContent: (value: string) => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (file: File) => void;
  onAnalyze: () => void;
  onHistory: () => void;
  tr: Tr;
  lang: Lang;
  theme: "dark" | "light";
}) {
  const tabLabel: Record<InputKind, [string, string]> = {
    paste: ["Paste text", "टेक्स्ट पेस्ट करें"],
    url: ["Check a link", "लिंक जाँचें"],
    screenshot: ["Screenshot", "स्क्रीनशॉट"],
  };

  return (
    <section className="scan-view">
      <div className="scan-hero">
        <div className="eyebrow">
          <span className="eyebrow-dash" /> {tr("SCAN THE VIBE", "माहौल स्कैन करें")}
          <span className="eyebrow-tag">v2.0</span>
        </div>
        <h1 className="display">
          {tr("Trust your ", "अपनी ")}
          <span className="accent">{tr("gut.", "भावना।")}</span>
          <br />
          {tr("Then check the ", "फिर ")}
          <span className="outline">{tr("signals.", "संकेतों")}</span>
          {tr("", " की जाँच करें।")}
        </h1>
        <p className="lede">
          {tr(
            "One paste, one verdict, and every point explained. Nothing is sent anywhere your API policy doesn't allow.",
            "एक पेस्ट, एक निर्णय, और हर अंक की व्याख्या। आपकी API नीति जहाँ अनुमति न दे, कुछ वहाँ नहीं जाता।",
          )}
        </p>

        <div className="scan-buddy">
          <Buddy band="low" score={0} tr={tr} theme={theme} mood="idle" showScore={false} showLine={false} />
          <p className="scan-buddy-line">
            <span className="buddy-line-mark" aria-hidden="true" />
            {tr("Paste anything that felt off. I'll read it before you reply.", "जो भी संदिग्ध लगा हो पेस्ट करें। जवाब देने से पहले मैं पढ़ लूँगा।")}
          </p>
        </div>
      </div>

      <div className="scan-facts">
        <div className="intro-facts">
          <div className="fact">
            <span className="fact-icon mint"><LockKeyhole size={15} /></span>
            <span><b>{tr("privacy-aware by default", "डिफ़ॉल्ट रूप से प्राइवेसी-सुरक्षित")}</b><small>{tr("content follows your API policy", "कंटेंट आपकी API नीति के अनुसार")}</small></span>
          </div>
          <div className="fact">
            <span className="fact-icon violet"><Fingerprint size={15} /></span>
            <span><b>{tr("50+ explainable signals", "50+ समझाए गए संकेत")}</b><small>{tr("every point has a receipt", "हर अंक का सबूत है")}</small></span>
          </div>
        </div>

        <button className="history-tease" onClick={onHistory}>
          <Clock3 size={15} />
          {tr("See your recent scans", "अपने हाल के स्कैन देखें")}
          <ChevronRight size={15} />
        </button>
      </div>

      <div className="scan-workspace">
        <div className="detector">
          <div className="detector-top">
            <span className="live-label">
              <span className="live-dot" /> {tr("ready to check", "जाँच के लिए तैयार")}
            </span>
            <span className="card-id">#SS-014</span>
          </div>

          <div className="input-tabs" role="tablist" aria-label={tr("Scan input type", "स्कैन इनपुट प्रकार")}>
            {TABS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={inputKind === id}
                className={inputKind === id ? "input-tab active" : "input-tab"}
                onClick={() => onTab(id)}
              >
                <Icon size={15} />
                {tr(tabLabel[id][0], tabLabel[id][1])}
              </button>
            ))}
          </div>

          {inputKind === "screenshot" ? (
            <label
              className={filePreview ? "upload has-file" : "upload"}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const dropped = event.dataTransfer.files[0];
                if (dropped) onDrop(dropped);
              }}
            >
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onFileChange} />
              {filePreview ? (
                <>
                  <img src={filePreview} alt={tr("Selected screenshot preview", "चुना गया स्क्रीनशॉट प्रीव्यू")} />
                  <div className="upload-overlay">
                    <Check size={20} />
                    <b>{fileName}</b>
                    <span>{tr("click to replace", "बदलने के लिए क्लिक करें")}</span>
                  </div>
                </>
              ) : (
                <>
                  <span className="upload-icon"><UploadCloud size={22} /></span>
                  <b>{tr("Drop a screenshot here", "यहाँ स्क्रीनशॉट डालें")}</b>
                  <span>{tr("or click to browse · PNG, JPG, WebP · max 5 MB", "या ब्राउज़ करें · PNG, JPG, WebP · अधिकतम 5 MB")}</span>
                  <small><FileSearch2 size={12} /> {tr("OCR runs in your FastAPI pipeline", "OCR आपकी FastAPI पाइपलाइन में चलता है")}</small>
                </>
              )}
            </label>
          ) : (
            <div className="input-shell">
              <textarea
                value={content}
                onChange={(event) => onContent(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                    event.preventDefault();
                    onAnalyze();
                  }
                }}
                placeholder={
                  inputKind === "url"
                    ? tr("Paste a link you're not sure about...", "जिस लिंक पर भरोसा न हो उसे पेस्ट करें...")
                    : tr("Paste the message, DM, email, or offer that feels off...", "जो संदेश, DM, ईमेल या ऑफर संदिग्ध लगे उसे पेस्ट करें...")
                }
                aria-label={inputKind === "url" ? tr("URL to scan", "जाँचने के लिए URL") : tr("Text to scan", "जाँचने के लिए टेक्स्ट")}
              />
              <div className="input-footer">
                <span>
                  {content.length > 0
                    ? lang === "hi"
                      ? `${content.length} अक्षर`
                      : `${content.length} characters`
                    : tr("no content is stored by default", "डिफ़ॉल्ट रूप से कुछ सेव नहीं होता")}
                </span>
                <span className="shortcut"><kbd>⌘</kbd><kbd>↵</kbd> {tr("scan", "स्कैन")}</span>
              </div>
            </div>
          )}

          {inputKind !== "screenshot" && (
            <div className="examples">
              <span>{tr("Try one:", "एक आज़माएँ:")}</span>
              {SAMPLES.map((sample) => (
                <button key={sample.label[0]} type="button" onClick={() => onContent(tr(sample.text[0], sample.text[1]))}>
                  {tr(sample.label[0], sample.label[1])}
                </button>
              ))}
            </div>
          )}

          <button className="btn btn-primary scan-button" onClick={onAnalyze} disabled={isAnalyzing}>
            {isAnalyzing ? (
              <>
                <span className="spinner" /> {tr("Reading the receipts...", "सबूत पढ़े जा रहे हैं...")}
              </>
            ) : (
              <>
                <WandSparkles size={17} /> {tr("Scan for signals", "संकेतों के लिए स्कैन करें")} <ArrowUpRight size={17} />
              </>
            )}
          </button>

          <div className="detector-note">
            <ShieldAlert size={13} />
            <span>{tr("Risk indicators are not proof of fraud.", "जोखिम संकेत धोखाधड़ी के प्रमाण नहीं हैं।")}</span>
            <span className="dot-sep" />
            <button
              type="button"
              onClick={() =>
                window.alert(
                  tr(
                    "Scam Shield reads patterns — pressure language, payment asks, link structure — and shows the receipts. It never sees your identity.",
                    "Scam Shield पैटर्न पढ़ता है — दबाव भरी भाषा, भुगतान की मांग, लिंक की बनावट — और सबूत दिखाता है। यह आपकी पहचान नहीं देखता।",
                  ),
                )
              }
            >
              {tr("How it works", "यह कैसे काम करता है")} <ArrowUpRight size={11} />
            </button>
          </div>
        </div>

      </div>

      <div className="marquee" aria-hidden="true">
        <span>{tr("NO CAPTCHAS", "कोई कैप्चा नहीं")}</span><i />
        <span>{tr("NO DATA BROKERED", "डेटा नहीं बेचा जाता")}</span><i />
        <span>{tr("JUST SIGNALS + CONTEXT", "सिर्फ संकेत + संदर्भ")}</span><i />
        <span>{tr("NO CAPTCHAS", "कोई कैप्चा नहीं")}</span><i />
        <span>{tr("NO DATA BROKERED", "डेटा नहीं बेचा जाता")}</span><i />
      </div>
    </section>
  );
}
