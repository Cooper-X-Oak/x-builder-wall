import { jsonResponse } from "../../_lib/utils.js";

export async function onRequestPost({ request, env }) {
  const expected = (env.ADMIN_TOKEN || "").trim();
  const provided = (request.headers.get("X-Admin-Token") || "").trim();
  if (!expected || provided !== expected) {
    return jsonResponse({ error: "管理员 Token 无效。" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "请求体必须是合法 JSON。" }, 400);
  }

  const action = String(body.action || "").trim();
  const shipId = String(body.shipId || "").trim();
  if (!shipId) {
    return jsonResponse({ error: "缺少 shipId。" }, 400);
  }

  if (action === "pin") {
    await env.DB.prepare("UPDATE ships SET pinned = 1 WHERE id = ?").bind(shipId).run();
  } else if (action === "unpin") {
    await env.DB.prepare("UPDATE ships SET pinned = 0 WHERE id = ?").bind(shipId).run();
  } else if (action === "hide") {
    await env.DB.prepare("UPDATE ships SET status = 'hidden' WHERE id = ?").bind(shipId).run();
  } else if (action === "restore") {
    await env.DB.prepare("UPDATE ships SET status = 'active' WHERE id = ?").bind(shipId).run();
  } else {
    return jsonResponse({ error: "不支持的操作类型（pin/unpin/hide/restore）。" }, 400);
  }

  return jsonResponse({ ok: true, action, shipId });
}
