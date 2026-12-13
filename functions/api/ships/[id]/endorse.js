import { HANDLE_RE, isBotUserAgent, isSameOriginRequest, jsonResponse } from "../../../_lib/utils.js";

export async function onRequestPost({ request, env, params }) {
  const ua = request.headers.get("User-Agent") || "";
  if (isBotUserAgent(ua) || !isSameOriginRequest(request)) {
    return jsonResponse({ error: "请使用浏览器提交" }, 403);
  }

  const shipId = String(params.id || "").trim();
  if (!shipId) {
    return jsonResponse({ error: "缺少 shipId。" }, 400);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "请求体必须是合法 JSON。" }, 400);
  }

  const fromHandle = String(body.fromHandle || "").trim().replace(/^@/, "");
  const note = String(body.note || "").trim().slice(0, 200);

  if (!HANDLE_RE.test(fromHandle)) {
    return jsonResponse({ error: "请填写你自己的 X Handle（不含 @）。" }, 400);
  }
  if (note.length < 10) {
    return jsonResponse({ error: "真实反馈/推荐至少 10 个字。" }, 400);
  }

  const ship = await env.DB.prepare(
    "SELECT id, handle FROM ships WHERE id = ? AND status = 'active'"
  ).bind(shipId).first();

  if (!ship) {
    return jsonResponse({ error: "未找到该 Ship 记录。" }, 404);
  }
  if (ship.handle.toLowerCase() === fromHandle.toLowerCase()) {
    return jsonResponse({ error: "不能给自己发布的 Ship 写互评反馈。" }, 400);
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM endorsements WHERE ship_id = ? AND LOWER(from_handle) = LOWER(?)"
  ).bind(shipId, fromHandle).first();

  if (existing) {
    return jsonResponse({ error: "你已经给这条 Ship 留过反馈了，感谢支持！" }, 409);
  }

  const now = new Date().toISOString();
  const endorseId = `end-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO members (handle, display_name, stage, tag, blue_v, x_url, short_url, ship_count, helpful_count, created_at)
      VALUES (?, ?, '群友', '出海增长', 0, ?, '', 0, 1, ?)
      ON CONFLICT(handle) DO UPDATE SET
        helpful_count = members.helpful_count + 1
    `).bind(fromHandle, fromHandle, `https://x.com/${fromHandle}`, now),
    env.DB.prepare(`
      INSERT INTO endorsements (id, ship_id, from_handle, note, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(endorseId, shipId, fromHandle, note, now),
    env.DB.prepare(`
      UPDATE ships SET reply_count = reply_count + 1 WHERE id = ?
    `).bind(shipId)
  ]);

  return jsonResponse({ ok: true, id: endorseId }, 201);
}
