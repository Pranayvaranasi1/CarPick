/**
 * Find cars on the hosted site, as a Cloudflare Pages Function: the same search as Vite's
 * /api/find-cars, answered by Cardog. The key is a secret in Cloudflare (CARDOG_API_KEY), so it
 * never reaches the browser. Only a build with VITE_DEALER_PROVIDER=cardog asks this route.
 */

import { findCarsOnCardog, parseCardogQuery } from "../../server/cardog.ts";

interface Env {
  CARDOG_API_KEY?: string;
}

function send(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const apiKey = context.env.CARDOG_API_KEY ?? "";
  if (apiKey === "")
    return send(500, {
      error: "Find cars isn't set up on this site yet (no Cardog key).",
    });
  const query = parseCardogQuery(new URL(context.request.url).searchParams);
  if ("error" in query) return send(400, query);
  const result = await findCarsOnCardog(query, apiKey);
  if ("error" in result) return send(result.status, { error: result.error });
  return send(200, result);
}
