import { isBotUserAgent, jsonResponse, makeVisitorHash } from "../_lib/utils.js";

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    const raw = await request.text();
    body = raw ? JSON.parse(raw) : {};
  } catch (_) {
    return jsonResponse({ ok: false }, 400);
  }

  const shipId = String(body.shipId || "").trim();
  const target = String(body.target || "tweet").trim().slice(0, 20);
  if (!shipId) {
    return jsonResponse({ ok: false }, 400);
  }

  const ua = request.headers.get("User-Agent") || "";
  if (isBotUserAgent(ua)) {
    return jsonResponse({ ok: true, counted: false });
  }

  try {
    const visitorHash = await makeVisitorHash(request);
    const now = new Date().toISOString();
    const ins = await env.DB.prepare(
      "INSERT OR IGNORE INTO click_logs (ship_id, visitor_hash, target, created_at) VALUES (?, ?, ?, ?)"
    ).bind(shipId, visitorHash, target, now).run();

    const counted = Boolean(ins.meta && ins.meta.changes > 0);
    if (counted) {
      await env.DB.prepare(
        "UPDATE ships SET click_count = click_count + 1 WHERE id = ? AND status = 'active'"
      ).bind(shipId).run();
    }
    return jsonResponse({ ok: true, counted });
  } catch (_) {
    return jsonResponse({ ok: false }, 500);
  }
}
