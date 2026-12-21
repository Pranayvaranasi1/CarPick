/**
 * CarPick's /api routes answered from Visor, shared by the local dev server (vite.config.ts)
 * and the hosted preview's Cloudflare Pages Function (functions/api/[[route]].ts).
 */
import {
  isVin,
  parseFindQuery,
  parseMarketQuery,
  parsePhotoQuery,
} from "./autodev.ts";
import {
  findCarsOnVisor,
  findVisorListingFacts,
  findVisorMarketScores,
  findVisorPhoto,
  findVisorPriceMiles,
  isFailure,
} from "./visor.ts";

export interface ApiAnswer {
  status: number;
  body: unknown;
}

export const MISSING_VISOR_KEY =
  "Find cars needs a Visor API key. Add VISOR_API_KEY=… to .env (or the preview's secrets) and restart CarPick.";

/** Answers one /api request (its path and query) from Visor. */
export async function answerFromVisor(
  url: URL,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<ApiAnswer> {
  if (apiKey === "") return { status: 500, body: { error: MISSING_VISOR_KEY } };
  const route = url.pathname.replace(/\/+$/, "").split("/").pop();
  const params = url.searchParams;
  const reply = (result: object): ApiAnswer =>
    isFailure(result)
      ? { status: result.status, body: { error: result.error } }
      : { status: 200, body: result };
  switch (route) {
    case "find-cars": {
      const query = parseFindQuery(params);
      if ("error" in query) return { status: 400, body: query };
      return reply(await findCarsOnVisor(query, apiKey, fetchFn));
    }
    case "car-photo": {
      const query = parsePhotoQuery(params);
      if ("error" in query) return { status: 400, body: query };
      return reply(await findVisorPhoto(query, apiKey, fetchFn));
    }
    case "market-scores": {
      const query = parseMarketQuery(params);
      if ("error" in query) return { status: 400, body: query };
      return reply(await findVisorMarketScores(query, apiKey, fetchFn));
    }
    case "price-miles": {
      const query = parseMarketQuery(params);
      if ("error" in query) return { status: 400, body: query };
      const vin = params.get("vin") ?? "";
      return reply(
        await findVisorPriceMiles(
          query,
          apiKey,
          fetchFn,
          isVin(vin) ? vin : undefined,
        ),
      );
    }
    case "listing-facts": {
      const vin = params.get("vin") ?? "";
      if (!isVin(vin))
        return { status: 400, body: { error: "That VIN doesn't look right." } };
      return reply(await findVisorListingFacts(vin, apiKey, fetchFn));
    }
    default:
      return { status: 404, body: { error: "No such CarPick API." } };
  }
}

/**
 * True when the request came from CarPick's own pages: browsers say so in Sec-Fetch-Site, and
 * older ones send CarPick's address as the Referer. Scripts calling the API directly send
 * neither, which keeps casual scraping (and spending CarPick's credit) off it.
 */
export function fromCarPick(request: Request): boolean {
  const site = request.headers.get("Sec-Fetch-Site");
  if (site !== null) return site === "same-origin";
  const referer = request.headers.get("Referer");
  if (referer === null) return false;
  try {
    return new URL(referer).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** Requests one visitor may make in a window, well above what a person browsing needs. */
export const VISITOR_LIMIT = 40;
export const VISITOR_WINDOW_MS = 10 * 60_000;

/**
 * Counts each visitor's requests and says when one has made too many in the window. Best
 * effort: Cloudflare runs several copies, each with its own count.
 */
export class VisitorLimit {
  private readonly seen = new Map<string, number[]>();

  constructor(
    private readonly limit = VISITOR_LIMIT,
    private readonly windowMs = VISITOR_WINDOW_MS,
  ) {}

  /** Records a request, and returns false when this visitor is over the limit. */
  allow(visitor: string, now = Date.now()): boolean {
    const recent = (this.seen.get(visitor) ?? []).filter(
      (at) => now - at < this.windowMs,
    );
    if (recent.length >= this.limit) {
      this.seen.set(visitor, recent);
      return false;
    }
    recent.push(now);
    this.seen.set(visitor, recent);
    // Forget visitors who have gone quiet, so the map stays small.
    if (this.seen.size > 5000)
      for (const [key, times] of this.seen)
        if (times.every((at) => now - at >= this.windowMs))
          this.seen.delete(key);
    return true;
  }
}

/** JSON that's never cached and never indexed by search engines (Visor's terms ask for noindex). */
export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
