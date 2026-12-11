import type { EvidenceItem, RiskBand, ScanResult } from "./api";

export type Lang = "en" | "hi";
export type Tr = (en: string, hi: string) => string;
export type Profile = { name: string; protects: "me" | "parents" };

export function makeTr(lang: Lang): Tr {
  return (en, hi) => (lang === "hi" ? hi : en);
}

const BAND_LABEL: Record<RiskBand, [string, string]> = {
  high: ["high", "उच्च"],
  medium: ["medium", "मध्यम"],
  low: ["low", "कम"],
  uncertain: ["uncertain", "अनिश्चित"],
};

export function bandLabel(band: RiskBand, lang: Lang): string {
  return lang === "hi" ? BAND_LABEL[band][1] : BAND_LABEL[band][0];
}

export function levelLabel(level: string, lang: Lang): string {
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

export function categoryLabel(category: string, lang: Lang): string {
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

export function evidenceText(item: { id: string; reason: string }, lang: Lang): string {
  return lang === "hi" ? EVIDENCE_HI[item.id] || item.reason : item.reason;
}

/** Short, human label for the one-line "what tripped it" rows. */
const SHORT_SIGNAL: Record<string, [string, string]> = {
  CREDENTIAL_REQUEST: ["They asked for an OTP or password", "OTP या पासवर्ड मांगा गया"],
  PAYMENT_SCAM: ["They want a payment or transfer", "भुगतान या ट्रांसफर की मांग"],
  UPFRONT_PAYMENT: ["They want money before the work", "काम से पहले पैसे की मांग"],
  PAYMENT_PRESSURE: ["They pushed a UPI / wallet payment", "UPI / वॉलेट भुगतान का दबाव"],
  URGENCY: ["They rushed you", "जल्दी करने का दबाव"],
  URGENCY_LANGUAGE: ["They rushed you", "जल्दी करने का दबाव"],
  FAKE_JOB: ["It matches a fake job offer", "यह फर्जी जॉब ऑफर जैसा है"],
  FAKE_INTERNSHIP: ["It matches a fee-charging internship", "यह फीस लेने वाली इंटर्नशिप जैसा है"],
  UNREALISTIC_SALARY: ["The pay is too good to be true", "सैलरी असली लगती ही नहीं"],
  GUARANTEED_SELECTION: ["It guarantees selection", "चयन की गारंटी दी गई"],
  PERSONAL_INFO_REQUEST: ["They asked for personal details", "व्यक्तिगत जानकारी मांगी गई"],
  BRAND_IMPERSONATION: ["It pretends to be a known brand", "यह जानी-मानी कंपनी बनकर बात कर रहा है"],
  FREEMAIL_SENDER: ["The sender uses a free email", "भेजने वाला फ्री ईमेल इस्तेमाल करता है"],
  URL_SHORTENER: ["The link is shortened to hide itself", "लिंक छिपाने के लिए शॉर्ट किया गया है"],
  URL_BRAND_LOOKALIKE: ["The link copies a real brand", "लिंक असली ब्रांड की नकल है"],
  URL_SUSPICIOUS_TOKENS: ["The link has bait words in it", "लिंक में फँसाने वाले शब्द हैं"],
  URL_SUSPICIOUS_TLD: ["The link uses a scam-heavy domain", "लिंक का डोमेन स्कैम के लिए जाना जाता है"],
  URL_IP_HOST: ["The link hides behind a raw IP", "लिंक के पीछे सीधा IP पता है"],
  OFF_PLATFORM_CONTACT: ["They moved the chat off-platform", "बातचीत प्लेटफॉर्म से बाहर ले जाई गई"],
  REWARD_PROMISE: ["They promised a reward or prize", "इनाम या उपहार का वादा किया गया"],
  OFFICIAL_DOMAIN: ["The link is an official domain", "लिंक आधिकारिक डोमेन है"],
  VERIFIABLE_CONTACT: ["There is a contact you can verify", "सत्यापन योग्य संपर्क मौजूद है"],
};

export function shortSignal(item: { id: string; reason: string }, lang: Lang): string {
  const pair = SHORT_SIGNAL[item.id];
  if (pair) return lang === "hi" ? pair[1] : pair[0];
  return evidenceText(item, lang);
}

export const SOURCE_HI: Record<string, string> = {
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

export function moduleText(text: string, lang: Lang): string {
  return lang === "hi" ? MODULE_HI[text] || text : text;
}

const UNCERTAINTY_HI: Record<string, string> = {
  "Very short input text": "बहुत छोटा इनपुट टेक्स्ट",
  "No text could be extracted from the image; analysis is limited": "इमेज से कोई टेक्स्ट नहीं निकला; विश्लेषण सीमित है",
  "Very little text was extracted from the image; analysis is limited": "इमेज से बहुत कम टेक्स्ट निकला; विश्लेषण सीमित है",
  "Conflicting signals from different analysis modules": "अलग-अलग मॉड्यूल से विरोधाभासी संकेत मिले",
  "No risk indicators detected": "कोई जोखिम संकेत नहीं मिला",
};

export function uncertaintyText(reason: string, lang: Lang): string {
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

export function keywordLabel(keyword: string, lang: Lang): string {
  return lang === "hi" ? KEYWORD_HI[keyword] || categoryLabel(keyword, lang) : keyword;
}

/* ---------------------------------------------------------------------------
 * The new result contract: three words first.
 * ------------------------------------------------------------------------- */

export type VerdictWords = {
  /** Small label above the verdict. */
  kicker: [string, string];
  /** The three-word verdict. */
  words: [string, string];
  /** One calm sentence that explains it without alarmism. */
  line: [string, string];
  /** The single primary action. */
  action: [string, string];
};

export const VERDICT: Record<RiskBand, VerdictWords> = {
  high: {
    kicker: ["high risk", "उच्च जोखिम"],
    words: ["Don't reply.", "जवाब न दें।"],
    line: [
      "Strong scam signals in this message. Do not click, pay, or share a code.",
      "इस संदेश में स्कैम के मजबूत संकेत हैं। क्लिक न करें, पैसे न भेजें, कोड साझा न करें।",
    ],
    action: ["Show me the safety steps", "सुरक्षा के कदम दिखाएँ"],
  },
  medium: {
    kicker: ["check twice", "दो बार जाँचें"],
    words: ["Verify first.", "पहले जाँचें।"],
    line: [
      "Some warning signs are here, but not enough to call it a scam.",
      "कुछ चेतावनी संकेत हैं, पर इसे स्कैम कहने के लिए पर्याप्त नहीं।",
    ],
    action: ["How to verify this safely", "इसे सुरक्षित तरीके से कैसे जाँचें"],
  },
  low: {
    kicker: ["no strong signals", "कोई मजबूत संकेत नहीं"],
    words: ["Looks safe.", "सुरक्षित लगता है।"],
    line: [
      "Nothing clearly malicious turned up. That is not a guarantee — stay careful anyway.",
      "कुछ भी साफ़ तौर पर खतरनाक नहीं मिला। यह गारंटी नहीं है — फिर भी सतर्क रहें।",
    ],
    action: ["Stay safe anyway", "फिर भी सुरक्षित रहें"],
  },
  uncertain: {
    kicker: ["not enough signal", "कम जानकारी"],
    words: ["Can't tell yet.", "अभी पक्का नहीं।"],
    line: [
      "There was too little to read with confidence. Verify with the official app before acting.",
      "भरोसे से पढ़ने के लिए बहुत कम जानकारी थी। कुछ करने से पहले आधिकारिक ऐप से पुष्टि करें।",
    ],
    action: ["How to verify this safely", "इसे सुरक्षित तरीके से कैसे जाँचें"],
  },
};

export function verdictText(band: RiskBand, lang: Lang): string {
  return lang === "hi" ? VERDICT[band].words[1] : VERDICT[band].words[0];
}

export function summaryText(result: ScanResult, lang: Lang): string {
  if (lang === "en") return result.summary;
  return result.evidence.length > 0
    ? `${result.evidence.length} संकेत मिले — कुल जोखिम स्कोर ${result.score}/100 (${categoryLabel(result.category, "hi")})।`
    : "आपके इनपुट में कोई जोखिम संकेत नहीं मिला।";
}

const RECOMMENDATIONS_HI: Record<RiskBand, string[]> = {
  low: [
    "व्यक्तिगत जानकारी या भुगतान की मांग पर सतर्क रहें।",
    "संदेह हो तो आधिकारिक चैनल से भेजने वाले की पुष्टि करें।",
  ],
  medium: [
    "सावधानी बरतें। व्यक्तिगत या वित्तीय जानकारी साझा न करें।",
    "कंपनी की आधिकारिक वेबसाइट या संपर्क से अवसर की पुष्टि करें।",
    "अपने कॉलेज प्लेसमेंट सेल या करियर सलाहकार से सलाह लें।",
  ],
  high: [
    "उच्च जोखिम। कोई भुगतान न करें और क्रेडेंशियल साझा न करें।",
    "संदेश के लिंक से नहीं, संस्था की आधिकारिक वेबसाइट से स्वतंत्र पुष्टि करें।",
    "कॉलेज प्लेसमेंट सेल और साइबर क्राइम पोर्टल पर रिपोर्ट करें।",
  ],
  uncertain: [
    "जोखिम स्तर भरोसेमंद तरीके से तय नहीं हो सका।",
    "कोई कार्रवाई करने से पहले स्वतंत्र पुष्टि करें।",
    "अगर यह नौकरी/इंटर्नशिप ऑफर है तो कंपनी के आधिकारिक करियर पेज से पुष्टि करें।",
  ],
};

export function recommendationsFor(result: ScanResult, lang: Lang): string[] {
  return lang === "hi" ? RECOMMENDATIONS_HI[result.band] : result.recommendations;
}

export function historySummary(item: { summary: string }, lang: Lang): string {
  return item.summary;
}

export function disclaimerText(lang: Lang): string {
  return lang === "hi"
    ? "जोखिम संकेत धोखाधड़ी का प्रमाण नहीं हैं। वैध संदेश भी फ्लैग हो सकते हैं; नए स्कैम छूट सकते हैं। हमेशा स्वतंत्र पुष्टि करें।"
    : "";
}

export function scoreNoteText(lang: Lang): string {
  return lang === "hi" ? "यह स्कोर अनुमानित है, संभावना नहीं; सीमाएँ अस्थायी हैं।" : "";
}

/** The three steps shown under "what to do now", per band. */
export function planSteps(band: RiskBand, lang: Lang): Array<{ title: string; body: string }> {
  if (lang === "hi") {
    return [
      { title: "पहले रुकें", body: "लिंक पर क्लिक न करें, OTP या पासवर्ड साझा न करें, पैसे न भेजें।" },
      { title: "आधिकारिक तरीके से पुष्टि करें", body: "कंपनी की असली वेबसाइट या ऐप खोलकर खुद जाँचें — संदेश के लिंक से नहीं।" },
      {
        title: band === "high" ? "रिपोर्ट करें और ब्लॉक करें" : "किसी भरोसेमंद को बताएँ",
        body: "पैसे गए हों तो तुरंत 1930 पर कॉल करें या cybercrime.gov.in पर रिपोर्ट करें।",
      },
    ];
  }
  return [
    { title: "Stop before you act", body: "No links, no OTP or password, no money — even if the message sounds official." },
    { title: "Verify from the official app", body: "Open the company's real site or app yourself, instead of using the sender's link." },
    {
      title: band === "high" ? "Report and block" : "Tell someone you trust",
      body: "If money already moved, call 1930 right away or report at cybercrime.gov.in.",
    },
  ];
}

/** Top three evidence rows by weight, for the simple view and the share card. */
export function topSignals(result: ScanResult, count = 3): EvidenceItem[] {
  const negatives = result.evidence.filter((item) => item.tone !== "positive");
  const pool = negatives.length > 0 ? negatives : result.evidence;
  return [...pool].sort((a, b) => b.weight - a.weight).slice(0, count);
}

export function studentKeywords(result: ScanResult): string[] {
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
