/**
 * The hosted site's /api routes (Cloudflare Pages Function), answered from Visor with the
 * VISOR_API_KEY secret, so the key never reaches the browser. Only CarPick's own pages may
 * call it, a visitor can't make more than a few dozen requests in ten minutes, and nothing it
 * sends is cached or indexed.
 */
import {
  answerFromVisor,
  fromCarPick,
  jsonResponse,
  VisitorLimit,
} from "../../server/visorApi.ts";

interface Env {
  VISOR_API_KEY?: string;
}

const visitors = new VisitorLimit();

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { request, env } = context;
  if (!fromCarPick(request))
    return jsonResponse(403, {
      error: "CarPick's dealer listings are only for CarPick's own pages.",
    });
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!visitors.allow(visitor))
    return jsonResponse(429, {
      error: "That's a lot of dealer searches. Try again in a few minutes.",
    });
  const answer = await answerFromVisor(
    new URL(request.url),
    env.VISOR_API_KEY?.trim() ?? "",
  );
  return jsonResponse(answer.status, answer.body);
}

/** Anything but GET is refused. */
export function onRequest(): Response {
  return jsonResponse(405, { error: "Use GET." });
}
