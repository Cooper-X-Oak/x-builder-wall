export const TWEET_URL_RE = /^https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/i;
export const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;
const BOT_UA_RE = /(bot|crawler|spider|preview|facebookexternalhit|slackbot|whatsapp|telegrambot|curl|wget|python-requests|headless)/i;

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
  if (!handle || !tweetId) return { ok: false };
  try {
    const api = `https://api.fxtwitter.com/${encodeURIComponent(handle)}/status/${encodeURIComponent(tweetId)}`;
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
    return {
      ok: true,
      authorName: String(a.name || handle).trim().slice(0, 40),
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
