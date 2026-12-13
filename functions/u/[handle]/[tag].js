import { renderSharePage } from "../../_lib/share_page.js";

export async function onRequestGet({ request, env, params, waitUntil }) {
  return renderSharePage({
    request,
    env,
    handle: params.handle,
    rawTag: params.tag,
    waitUntil
  });
}
