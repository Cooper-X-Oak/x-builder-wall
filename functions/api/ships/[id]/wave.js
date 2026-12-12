import { HANDLE_RE, isBotUserAgent, jsonResponse, makeVisitorHash } from "../../../_lib/utils.js";

export async function onRequestPost({ request, env, params }) {
  const shipId = String(params.id || "").trim();
  if (!shipId) return jsonResponse({ error: "缺少 shipId" }, 400);

  let body = {};
  try {
    const raw = await request.text();
    body = raw ? JSON.parse(raw) : {};
  } catch (_) {
    body = {};
  }

  const fromHandleRaw = String(body.fromHandle || "").trim().replace(/^@/, "");
  const fromHandle = HANDLE_RE.test(fromHandleRaw) ? fromHandleRaw : "";

  const ua = request.headers.get("User-Agent") || "";
  if (isBotUserAgent(ua)) {
    return jsonResponse({ ok: true, counted: false });
  }

  const ship = await env.DB.prepare(
    "SELECT id, handle, wave_count, latest_wavers FROM ships WHERE id = ? AND status = 'active'"
  ).bind(shipId).first();

  if (!ship) return jsonResponse({ error: "未找到该卡片" }, 404);
  if (fromHandle && ship.handle.toLowerCase() === fromHandle.toLowerCase()) {
    return jsonResponse({ error: "不能给自己打招呼" }, 400);
  }

  const visitorHash = await makeVisitorHash(request);
  const now = new Date().toISOString();

  const ins = await env.DB.prepare(
    "INSERT OR IGNORE INTO waves (ship_id, visitor_hash, from_handle, created_at) VALUES (?, ?, ?, ?)"
  ).bind(shipId, visitorHash, fromHandle, now).run();

  const counted = Boolean(ins.meta && ins.meta.changes > 0);
  if (!counted) {
    return jsonResponse({
      ok: true,
      counted: false,
      waveCount: ship.wave_count,
      latestWavers: JSON.parse(ship.latest_wavers || "[]")
    });
  }

  let wavers = [];
  try {
    wavers = JSON.parse(ship.latest_wavers || "[]");
    if (!Array.isArray(wavers)) wavers = [];
  } catch (_) {
    wavers = [];
  }
  if (fromHandle) {
    wavers = [fromHandle, ...wavers.filter((h) => h.toLowerCase() !== fromHandle.toLowerCase())].slice(0, 2);
  }

  const newCount = (ship.wave_count || 0) + 1;
  const stmts = [
    env.DB.prepare(
      "UPDATE ships SET wave_count = ?, latest_wavers = ? WHERE id = ?"
    ).bind(newCount, JSON.stringify(wavers), shipId)
  ];
  if (fromHandle) {
    stmts.push(
      env.DB.prepare("UPDATE members SET helpful_count = helpful_count + 1 WHERE LOWER(handle) = LOWER(?)").bind(fromHandle)
    );
  }
  await env.DB.batch(stmts);

  return jsonResponse({ ok: true, counted: true, waveCount: newCount, latestWavers: wavers }, 201);
}
