import { handleDirectRedirect } from "../../_lib/direct_go.js";

export async function onRequestGet({ request, env, params, waitUntil }) {
  return handleDirectRedirect({
    request,
    env,
    handle: params.handle,
    rawTag: params.tag,
    waitUntil
  });
}

export async function onRequestHead({ request, env, params, waitUntil }) {
  return handleDirectRedirect({
    request,
    env,
    handle: params.handle,
    rawTag: params.tag,
    waitUntil
  });
}
