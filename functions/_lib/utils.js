export const TWEET_URL_RE = /(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x\.com|twitter\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com|fixvx\.com)\/(?:i\/web\/)?([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d{5,25})/i;
export const I_STATUS_URL_RE = /(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x\.com|twitter\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com|fixvx\.com)\/i\/(?:web\/)?status(?:es)?\/(\d{5,25})/i;
export const ARTICLE_URL_RE = /(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/article\/(\d{5,25})/i;
export const PROFILE_URL_RE = /(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x\.com|twitter\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com|fixvx\.com)\/([A-Za-z0-9_]{1,15})(?=$|[/?#\s，。！？,;:)\]）】》>])/i;
export const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;
export const RESERVED_HANDLES = new Set([
  "home", "explore", "notifications", "messages", "i", "web", "search",
  "settings", "compose", "intent", "share", "hashtag", "status", "statuses",
  "article", "tos", "privacy", "login", "signup", "logout", "account", "about"
]);

export function isValidHandle(raw) {
  const h = String(raw || "").trim().replace(/^@/, "");
  return HANDLE_RE.test(h) && !RESERVED_HANDLES.has(h.toLowerCase());
}
const BOT_UA_RE = /(bot|crawler|spider|preview|facebookexternalhit|slackbot|whatsapp|telegrambot|curl|wget|python-requests|headless)/i;

function normalizeInputText(raw) {
  return String(raw || "")
    .replace(/[\u200B-\u200D\uFEFF\u2060]/g, "")
    .replace(/\u3000/g, " ")
    .replace(/＠/g, "@")
    .trim();
}

export function extractXFromText(raw) {
  const text = normalizeInputText(raw);
  if (!text) return null;

  const mIStatus = I_STATUS_URL_RE.exec(text);
  if (mIStatus) {
    return { kind: "tweet_unknown_author", handle: "", tweetId: mIStatus[1], matchedText: mIStatus[0] };
  }

  const mTweet = TWEET_URL_RE.exec(text);
  if (mTweet) {
    const h = mTweet[1];
    const id = mTweet[2];
    if (h.toLowerCase() === "i" || h.toLowerCase() === "web") {
      return { kind: "tweet_unknown_author", handle: "", tweetId: id, matchedText: mTweet[0] };
    }
    if (!RESERVED_HANDLES.has(h.toLowerCase())) {
      return { kind: "tweet", handle: h, tweetId: id, matchedText: mTweet[0] };
    }
  }

  const mArticle = ARTICLE_URL_RE.exec(text);
  if (mArticle) {
    const h = mArticle[1];
    if (h.toLowerCase() === "i") {
      return { kind: "article_shortlink", handle: "", tweetId: "", matchedText: mArticle[0] };
    }
    if (!RESERVED_HANDLES.has(h.toLowerCase())) {
      return { kind: "profile", handle: h, tweetId: "", matchedText: mArticle[0] };
    }
  }

  const mProfile = PROFILE_URL_RE.exec(text);
  if (mProfile) {
    const h = mProfile[1];
    if (!RESERVED_HANDLES.has(h.toLowerCase())) {
      return { kind: "profile", handle: h, tweetId: "", matchedText: mProfile[0] };
    }
  }

  const bare = text.replace(/^@/, "");
  if (HANDLE_RE.test(bare) && !RESERVED_HANDLES.has(bare.toLowerCase())) {
    return { kind: "profile", handle: bare, tweetId: "", matchedText: text };
  }

  const mMention = /(?:^|[\s，。！？,;:(\[（【])@([A-Za-z0-9_]{2,15})(?=$|[\s，。！？,;:)\]）】])/.exec(text);
  if (mMention && !RESERVED_HANDLES.has(mMention[1].toLowerCase())) {
    return { kind: "profile", handle: mMention[1], tweetId: "", matchedText: `@${mMention[1]}` };
  }

  return null;
}

export function parseXSubmission(rawUrlInput, rawSummaryInput = "") {
  const cleanUrl = normalizeInputText(rawUrlInput);
  const cleanSummary = normalizeInputText(rawSummaryInput);

  const pPrimary = extractXFromText(cleanUrl);
  const pSecondary = extractXFromText(cleanSummary);

  const isTweetKind = (p) => p && (p.kind === "tweet" || p.kind === "tweet_unknown_author");
  const isValidKind = (p) => p && (p.kind === "tweet" || p.kind === "tweet_unknown_author" || p.kind === "profile");

  let picked = null;
  let summary = cleanSummary;

  if (isTweetKind(pPrimary)) {
    picked = pPrimary;
  } else if (isTweetKind(pSecondary)) {
    // User pasted tweet URL into the secondary box and put text in the primary box
    picked = pSecondary;
    summary = cleanUrl;
  } else if (isValidKind(pPrimary)) {
    picked = pPrimary;
  } else if (isValidKind(pSecondary)) {
    picked = pSecondary;
    summary = cleanUrl;
  } else if (pPrimary?.kind === "article_shortlink" || pSecondary?.kind === "article_shortlink") {
    return {
      ok: false,
      reason: "article_shortlink",
      error: "这是 X 文章短链，请粘贴对应推文链接（含 /status/）或你的 @handle"
    };
  } else {
    return {
      ok: false,
      reason: "invalid",
      error: "请输入有效的 X 推文链接或 @handle"
    };
  }

  // Strip the matched URL out of summary if summary itself was just that URL
  if (summary && picked.matchedText && summary.includes(picked.matchedText)) {
    const stripped = summary.replace(picked.matchedText, "").replace(/\s+/g, " ").trim();
    summary = stripped;
  }

  return {
    ok: true,
    kind: picked.kind,
    handle: picked.handle,
    tweetId: picked.tweetId,
    summary: summary.slice(0, 140)
  };
}

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export function sanitizeTag(raw) {
  const s = String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20);
  return s;
}

export function inferTrafficTag(request, rawTag) {
  const clean = sanitizeTag(rawTag);
  if (clean) return clean;
  const ua = request.headers.get("User-Agent") || "";
  if (/MicroMessenger/i.test(ua)) return "wechat";
  const ref = (request.headers.get("Referer") || "").toLowerCase();
  if (ref.includes("t.co/") || ref.includes("x.com/") || ref.includes("twitter.com/")) return "x";
  if (ref.includes("x-builder-wall.pages.dev")) return "wall";
  return "direct";
}

export function postMetricId(handle, tweetId) {
  return `${String(handle || "").toLowerCase()}:${tweetId ? String(tweetId) : "profile"}`;
}

export function getIsoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function checkInviteCode(request, env) {
  const expected = (env.INVITE_CODE || "").trim();
  if (!expected) return true;
  const provided = (request.headers.get("X-Invite-Code") || "").trim();
  return provided === expected;
}

export function isBotUserAgent(ua) {
  if (!ua) return true;
  return BOT_UA_RE.test(ua);
}

export async function sha256Hex(str) {
  const raw = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest("SHA-256", raw);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateEditToken() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export async function makeVisitorHash(request) {
  const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "127.0.0.1";
  const ua = request.headers.get("User-Agent") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const hex = await sha256Hex(`${ip}|${ua}|${day}`);
  return hex.slice(0, 24);
}

export async function makeRateLimitKey(request) {
  const rawIp = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "127.0.0.1";
  const ip = rawIp.split(",")[0].trim() || "127.0.0.1";
  const hex = await sha256Hex(`rl|${ip}`);
  return hex.slice(0, 24);
}

export function isSameOriginRequest(request) {
  const origin = (request.headers.get("Origin") || "").trim();
  if (!origin) return true;
  try {
    const reqHost = new URL(request.url).host.toLowerCase();
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === reqHost;
  } catch (_) {
    return false;
  }
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&nbsp;/g, " ");
}

export function extractTweetTextFromOembedHtml(html) {
  if (!html) return "";
  const m = /<p[^>]*>([\s\S]*?)<\/p>/i.exec(html);
  const raw = m ? m[1] : html;
  const text = decodeHtmlEntities(
    raw
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<a[^>]*>https?:\/\/t\.co\/[^<]*<\/a>/gi, "")
      .replace(/<[^>]+>/g, "")
  ).replace(/\s+/g, " ").trim();
  return text.slice(0, 140);
}

export async function fetchFxTwitter(handle, tweetId) {
  if (!tweetId) return { ok: false };
  const routeHandle = handle ? String(handle).trim() : "i";
  try {
    const api = `https://api.fxtwitter.com/${encodeURIComponent(routeHandle)}/status/${encodeURIComponent(tweetId)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(api, {
      headers: { "User-Agent": "x-builder-wall/4.0" },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    const t = data && data.tweet;
    if (!t) return { ok: false };
    const a = t.author || {};
    const authorHandle = String(a.screen_name || "").trim().replace(/^@/, "");
    return {
      ok: true,
      authorHandle: HANDLE_RE.test(authorHandle) ? authorHandle : "",
      authorName: String(a.name || authorHandle || handle || "").trim().slice(0, 40),
      bio: String(a.description || "").replace(/\s+/g, " ").trim().slice(0, 180),
      avatarUrl: String(a.avatar_url || "").trim(),
      followers: Number(a.followers || 0),
      tweetText: String(t.text || "").replace(/\s+/g, " ").trim().slice(0, 240),
      likes: Number(t.likes || 0),
      replies: Number(t.replies || 0),
      views: Number(t.views || 0)
    };
  } catch (_) {
    return { ok: false };
  }
}

export async function fetchXProfileMeta(handle) {
  if (!handle) return { ok: false };
  const sources = [
    { url: `https://x.com/${encodeURIComponent(handle)}`, ua: "Twitterbot/1.0" },
    { url: `https://vxtwitter.com/${encodeURIComponent(handle)}`, ua: "TelegramBot (like TwitterBot)" }
  ];
  for (const src of sources) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(src.url, {
        headers: { "User-Agent": src.ua },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const body = await res.text();
      const mImg = /https:\/\/pbs\.twimg\.com\/profile_images\/[^"'<>\s]+/i.exec(body);
      if (!mImg) continue;
      const avatarUrl = decodeHtmlEntities(mImg[0]).replace(
        /_(normal|bigger|mini|400x400)\.(jpg|jpeg|png|webp)$/i,
        "_200x200.$2"
      );
      let authorName = handle;
      const mTitle = /property="og:title"\s+content="([^"]+)"/i.exec(body);
      if (mTitle) {
        const rawT = decodeHtmlEntities(mTitle[1]).trim();
        const mN = /^(.*?)\s*\(@[^)]+\)\s+on\s+X$/i.exec(rawT);
        if (mN && mN[1].trim()) authorName = mN[1].trim().slice(0, 40);
      }
      let bio = "";
      const mDesc = /property="og:description"\s+content="([^"]*)"/i.exec(body);
      if (mDesc) {
        const rawD = decodeHtmlEntities(mDesc[1]).replace(/\s+/g, " ").trim();
        if (
          rawD &&
          !/^see the latest posts/i.test(rawD) &&
          !/see the latest conversations with @/i.test(rawD) &&
          !/^\d[\d,]*\s+followers?\s+·\s+\d[\d,]*\s+following/i.test(rawD)
        ) {
          bio = rawD.slice(0, 180);
        }
      }
      return { ok: true, authorName, bio, avatarUrl };
    } catch (_) {
      continue;
    }
  }
  return { ok: false };
}

export async function fetchOembedMeta(tweetUrl) {
  try {
    const api = `https://publish.twitter.com/oembed?omit_script=true&url=${encodeURIComponent(tweetUrl)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(api, {
      headers: { "User-Agent": "x-builder-wall/3.0" },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (res.status === 200) {
      const data = await res.json();
      return {
        ok: true,
        verified: true,
        authorName: String(data.author_name || "").trim(),
        summary: extractTweetTextFromOembedHtml(data.html || "")
      };
    }
    if (res.status === 404 || res.status === 403) {
      return { ok: false, reason: "该推文不存在或已被设为私密，请检查推文链接。" };
    }
    return { ok: true, verified: false, authorName: "", summary: "" };
  } catch (_) {
    return { ok: true, verified: false, authorName: "", summary: "" };
  }
}
