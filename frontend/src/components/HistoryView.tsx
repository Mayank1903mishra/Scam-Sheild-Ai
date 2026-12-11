import { useState } from "react";
import { ArrowUpRight, Clock3, Inbox, LockKeyhole, ScanLine, Trash2 } from "lucide-react";
import type { HistoryItem } from "../lib/api";
import { bandLabel, categoryLabel, historySummary, type Lang, type Tr } from "../lib/i18n";

export default function HistoryView({
  items,
  loaded,
  lang,
  tr,
  onOpen,
  onDelete,
  onNewScan,
}: {
  items: HistoryItem[];
  loaded: boolean;
  lang: Lang;
  tr: Tr;
  onOpen: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onNewScan: () => void;
}) {
  const [pending, setPending] = useState<string | undefined>();

  return (
    <section className="history-view">
      <div className="history-head">
        <div>
          <div className="eyebrow"><span className="eyebrow-dash" /> {tr("YOUR RECEIPTS", "आपके सबूत")}</div>
          <h1 className="display">
            {tr("Scan history, ", "स्कैन इतिहास, ")}
            <span className="accent">{tr("no judgment.", "कोई जजमेंट नहीं।")}</span>
          </h1>
          <p className="lede">
            {tr(
              "Recent checks stay here for 30 days. The message itself is never stored — only the risk summary and what was extracted.",
              "हाल की जाँच 30 दिनों तक यहाँ रहती हैं। संदेश खुद कभी सेव नहीं होता — केवल जोखिम सारांश और निकाली गई जानकारी।",
            )}
          </p>
        </div>
        <button className="btn btn-primary" onClick={onNewScan}>
          <ScanLine size={16} /> {tr("New scan", "नया स्कैन")} <ArrowUpRight size={16} />
        </button>
      </div>

      <div className="history-toolbar">
        <span className="live-label">
          <span className="live-dot" />
          {loaded ? (lang === "hi" ? `${items.length} विश्लेषण` : `${items.length} analyses`) : tr("loading scans...", "स्कैन लोड हो रहे हैं...")}
        </span>
        <span className="retention"><Clock3 size={14} /> {tr("auto-expires after 30 days", "30 दिनों बाद अपने आप हट जाता है")}</span>
      </div>

      <div className="history-list">
        {!loaded && (
          <div className="empty-state">
            <span className="spinner" /> {tr("Loading your scans", "आपके स्कैन लोड हो रहे हैं")}
          </div>
        )}
        {loaded && items.length === 0 && (
          <div className="empty-state">
            <Inbox size={22} />
            <b>{tr("No scans yet.", "अभी कोई स्कैन नहीं।")}</b>
            <span>{tr("The first check is usually the one that matters.", "पहली जाँच अक्सर सबसे ज़रूरी होती है।")}</span>
            <button className="btn btn-ghost btn-sm" onClick={onNewScan}>{tr("Check something now", "अभी कुछ जाँचें")}</button>
          </div>
        )}
        {loaded && items.map((item) => (
          <div className={`history-row band-${item.band}`} key={item.id}>
            <div className={`score-orb ${item.band}`}>
              <svg viewBox="0 0 44 44" aria-hidden="true">
                <circle cx="22" cy="22" r="19" />
                <circle className="fill" cx="22" cy="22" r="19" style={{ strokeDasharray: `${(item.score / 100) * 119} 119` }} />
              </svg>
              <span><b>{item.score}</b><small>/100</small></span>
            </div>
            <div className="history-info">
              <div className="history-tags">
                <span className={`band-tag ${item.band}`}>{bandLabel(item.band, lang)} {tr("risk", "जोखिम")}</span>
                <span className="category-tag">{categoryLabel(item.category, lang)}</span>
                {item.demo && <span className="demo-pill">DEMO</span>}
              </div>
              <h3>{historySummary(item, lang)}</h3>
              <p>
                {item.createdAt} <span>·</span>{" "}
                {item.inputType === "screenshot" ? tr("screenshot", "स्क्रीनशॉट") : item.inputType === "url" ? "URL" : tr("message", "संदेश")}
              </p>
            </div>
            {pending === item.id ? (
              <div className="delete-confirm">
                <span>{tr("Delete this scan?", "यह स्कैन डिलीट करें?")}</span>
                <button onClick={() => { onDelete(item.id); setPending(undefined); }}>{tr("Yes, remove", "हाँ, हटाएं")}</button>
                <button onClick={() => setPending(undefined)}>{tr("Keep", "रखें")}</button>
              </div>
            ) : (
              <div className="history-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => onOpen(item)}>
                  {tr("Open result", "परिणाम खोलें")} <ArrowUpRight size={14} />
                </button>
                <button className="icon-button" onClick={() => setPending(item.id)} aria-label={`${tr("Delete scan", "स्कैन डिलीट करें")} ${item.id}`}>
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="privacy-strip">
        <LockKeyhole size={14} />
        <span>
          {tr("Raw message content is ", "कच्चा संदेश कंटेंट ")}
          <b>{tr("never stored", "कभी सेव नहीं होता")}</b>
          {tr(" — only the risk summary, category and extracted entities.", " — केवल जोखिम सारांश, श्रेणी और निकाली गई जानकारी।")}
        </span>
      </div>
    </section>
  );
}
