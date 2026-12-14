import { SITE } from "@/lib/constants";

/**
 * Tab-session attribution for SEO, Paid Search & GEO (AI Referrals).
 *
 * Captures the visitor's initial landing parameters (`utm_*`, `gclid`, `gbraid`,
 * `wbraid`, `msclkid`) and external `document.referrer` into `sessionStorage`
 * (tab-scoped, cleared automatically when the tab closes, zero cookies or PII).
 *
 * Why this matters:
 * 1. ChatGPT (`?utm_source=chatgpt.com` / `chatgpt.com`), Perplexity, Gemini,
 *    Claude, and Copilot frequently send visitors to an editorial guide first
 *    (e.g. `/en/b2c/blog/ppf-cost-qatar`), and the visitor then navigates to
 *    `/en/b2c/ppf-installation` or a product page before converting. Without
 *    session persistence, `window.location.search` and `document.referrer` are
 *    both overwritten by the internal navigation before conversion.
 * 2. Attaching `traffic_channel` and `ai_platform` / `search_engine` to GA4 and
 *    Plausible conversion events makes organic search and AI-citation ROI
 *    directly measurable alongside Google Ads.
 */

export type TrafficChannel =
  | "ai_referral"
  | "paid_search"
  | "organic_search"
  | "social"
  | "referral"
  | "direct";

export type SessionAttribution = {
  trafficChannel: TrafficChannel;
  aiPlatform: string;
  searchEngine: string;
  referrerHost: string;
  landingPage: string;
  gclid: string;
  gbraid: string;
  wbraid: string;
  msclkid: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  aiVisitReported?: boolean;
};

const STORAGE_KEY = "abk_session_attr_v1";

// Match exact provider names and domain boundaries. A referring hostname
// containing "chatgpt.com" as a substring need not belong to ChatGPT.
const AI_DOMAINS: Record<string, string[]> = {
  chatgpt: ["chatgpt.com", "chat.openai.com"],
  perplexity: ["perplexity.ai"],
  gemini: ["gemini.google.com", "bard.google.com"],
  claude: ["claude.ai", "anthropic.com"],
  copilot: ["copilot.com", "copilot.microsoft.com", "copilot.cloud.microsoft", "edgeservices.bing.com"],
  grok: ["grok.com", "x.ai"],
  meta_ai: ["meta.ai"],
  deepseek: ["deepseek.com"],
  mistral: ["mistral.ai"],
  you: ["you.com"],
  phind: ["phind.com"],
  kagi: ["kagi.com"],
};

const SEARCH_HOST_PATTERNS: Array<{ engine: string; match: (h: string) => boolean }> = [
  { engine: "google", match: (h) => /(^|\.)google\.[a-z.]+$/.test(h) && !h.includes("gemini.") },
  { engine: "bing", match: (h) => h === "bing.com" || h.endsWith(".bing.com") },
  { engine: "duckduckgo", match: (h) => h === "duckduckgo.com" || h.endsWith(".duckduckgo.com") },
  { engine: "yahoo", match: (h) => h.includes("search.yahoo.") || h.endsWith(".yahoo.com") },
  { engine: "yandex", match: (h) => /(^|\.)yandex\.[a-z.]+$/.test(h) },
  { engine: "brave", match: (h) => h === "search.brave.com" },
  { engine: "ecosia", match: (h) => h === "ecosia.org" || h.endsWith(".ecosia.org") },
  { engine: "qwant", match: (h) => h === "qwant.com" || h.endsWith(".qwant.com") },
];

const SOCIAL_HOSTS = [
  "instagram.com",
  "facebook.com",
  "fb.com",
  "tiktok.com",
  "t.co",
  "x.com",
  "twitter.com",
  "youtube.com",
  "youtu.be",
  "linkedin.com",
  "lnkd.in",
  "snapchat.com",
  "pinterest.com",
];

function detectAiPlatform(token: string): string {
  const clean = token.trim().toLowerCase();
  if (!clean) return "";
  if (clean === "openai") return "chatgpt";
  for (const [platform, domains] of Object.entries(AI_DOMAINS)) {
    if (clean === platform && platform !== "you") return platform;
    if (domains.some((d) => clean === d || clean.endsWith(`.${d}`))) return platform;
  }
  return "";
}

function detectSearchEngine(host: string, organicTag: boolean): string {
  const clean = host.trim().toLowerCase();
  if (!clean) return "";
  for (const entry of SEARCH_HOST_PATTERNS) {
    if (entry.match(clean) || (organicTag && clean === entry.engine)) return entry.engine;
  }
  return "";
}

function isSocialHost(host: string): boolean {
  const clean = host.trim().toLowerCase();
  return SOCIAL_HOSTS.some((s) => clean === s || clean.endsWith(`.${s}`));
}

function parseExternalReferrerHost(referrer: string): string {
  if (!referrer) return "";
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    const own = SITE.domain.toLowerCase();
    if (
      host === own ||
      host === `www.${own}` ||
      host === "localhost" ||
      host === "127.0.0.1"
    ) {
      return "";
    }
    return host;
  } catch {
    return "";
  }
}

function readGclCookie(): string {
  if (typeof document === "undefined") return "";
  try {
    const m = document.cookie.match(/(?:^|;\s*)_gcl_aw=([^;]+)/);
    return m ? decodeURIComponent(m[1]).split(".").slice(2).join(".") : "";
  } catch {
    // Blocked storage or a malformed percent escape must never stop checkout.
    return "";
  }
}

function readStored(): SessionAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SessionAttribution;
  } catch {
    return null;
  }
}

function writeStored(value: SessionAttribution): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // sessionStorage unavailable (strict privacy / sandboxed webview) — degrade gracefully.
  }
}

/**
 * Computes or updates the current tab session's attribution record.
 * First-touch external attribution wins across internal SPA navigations, while
 * explicit fresh ad click IDs or UTM parameters in the current URL update the record.
 */
export function captureSessionAttribution(): SessionAttribution {
  if (typeof window === "undefined") {
    return {
      trafficChannel: "direct",
      aiPlatform: "",
      searchEngine: "",
      referrerHost: "",
      landingPage: "",
      gclid: "",
      gbraid: "",
      wbraid: "",
      msclkid: "",
      utmSource: "",
      utmMedium: "",
      utmCampaign: "",
    };
  }

  const existing = readStored();
  const q = new URLSearchParams(window.location.search);
  const gclid = q.get("gclid") ?? "";
  const gbraid = q.get("gbraid") ?? "";
  const wbraid = q.get("wbraid") ?? "";
  const msclkid = q.get("msclkid") ?? "";
  const utmSource = q.get("utm_source") ?? "";
  const utmMedium = q.get("utm_medium") ?? "";
  const utmCampaign = q.get("utm_campaign") ?? "";

  // Never combine a fresh campaign's tags with another campaign's click
  // IDs. Internal links without attribution keep the original tab entry.
  const hasClickId = Boolean(gclid || gbraid || wbraid || msclkid);
  const tagged = hasClickId || utmSource || utmMedium;
  if (existing && !tagged) return existing;
  const sameEntry =
    existing &&
    existing.gclid === gclid &&
    existing.gbraid === gbraid &&
    existing.wbraid === wbraid &&
    existing.msclkid === msclkid &&
    existing.utmSource === utmSource &&
    existing.utmMedium === utmMedium &&
    existing.utmCampaign === utmCampaign;
  if (sameEntry) return existing;

  const referrerHost = parseExternalReferrerHost(document.referrer);
  const landingPage = window.location.pathname;
  const aiPlatform = detectAiPlatform(utmSource || referrerHost);

  const mediumLower = utmMedium.toLowerCase();
  const isPaid = Boolean(
    hasClickId ||
      mediumLower === "cpc" ||
      mediumLower === "ppc" ||
      mediumLower === "paid" ||
      mediumLower === "paid_search" ||
      mediumLower === "paidsocial",
  );

  const searchEngine = !isPaid && !aiPlatform
    ? detectSearchEngine(utmSource || referrerHost, mediumLower === "organic")
    : "";

  let trafficChannel: TrafficChannel = "direct";
  if (isPaid) {
    trafficChannel = "paid_search";
  } else if (aiPlatform) {
    trafficChannel = "ai_referral";
  } else if (searchEngine || mediumLower === "organic") {
    trafficChannel = "organic_search";
  } else if (isSocialHost(referrerHost) || mediumLower === "social") {
    trafficChannel = "social";
  } else if (referrerHost || utmSource) {
    trafficChannel = "referral";
  }

  const next: SessionAttribution = {
    trafficChannel,
    aiPlatform: trafficChannel === "ai_referral" ? aiPlatform : "",
    searchEngine,
    referrerHost,
    landingPage,
    gclid,
    gbraid,
    wbraid,
    msclkid,
    utmSource,
    utmMedium,
    utmCampaign,
  };

  writeStored(next);
  return next;
}

export function markAiVisitReported(): void {
  const current = captureSessionAttribution();
  if (current.aiVisitReported) return;
  writeStored({ ...current, aiVisitReported: true });
}

/** Flat analytics dimensions to enrich GA4 & Plausible conversion events. */
export function attributionEventParams(): Record<string, string> {
  const a = captureSessionAttribution();
  const out: Record<string, string> = {
    traffic_channel: a.trafficChannel,
  };
  const locale = typeof window !== "undefined" && window.location.pathname.split("/")[1];
  if (locale === "en" || locale === "ar") out.locale = locale;
  if (a.aiPlatform) out.ai_platform = a.aiPlatform;
  if (a.searchEngine) out.search_engine = a.searchEngine;
  if (a.landingPage) out.landing_page = a.landingPage.slice(0, 160);
  return out;
}

/**
 * Click & campaign fields for `/api/ppf-booking`. Preserves landing UTMs and
 * click IDs across internal page transitions, and synthesizes clear source/medium
 * values for untagged AI citations (e.g. `perplexity` / `ai_referral`) and
 * organic search (`google` / `organic`) when no explicit UTM parameters exist.
 */
export function readBookingAttribution() {
  const a = captureSessionAttribution();
  const fallbackSource =
    a.utmSource ||
    (a.trafficChannel === "ai_referral"
      ? a.aiPlatform
      : a.trafficChannel === "organic_search"
        ? a.searchEngine
        : a.referrerHost);
  const fallbackMedium =
    a.utmMedium ||
    (a.trafficChannel === "ai_referral"
      ? "ai_referral"
      : a.trafficChannel === "organic_search"
        ? "organic"
        : a.trafficChannel === "paid_search"
          ? "cpc"
          : a.referrerHost
            ? "referral"
            : "");

  return {
    // Preserve legacy click matching for direct returns. A historical Ads
    // cookie is not evidence that today's search or AI referral was paid.
    gclid: a.gclid || (a.trafficChannel === "direct" ? readGclCookie() : ""),
    gbraid: a.gbraid,
    wbraid: a.wbraid,
    utmSource: fallbackSource,
    utmMedium: fallbackMedium,
    utmCampaign: a.utmCampaign,
  };
}
