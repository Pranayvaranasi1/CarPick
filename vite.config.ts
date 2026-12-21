import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv, type Plugin } from "vite";
import {
  findCarPhoto,
  findCars,
  findListingFacts,
  findMarketScores,
  findPriceMiles,
  isVin,
  parseFindQuery,
  parseMarketQuery,
  parsePhotoQuery,
} from "./server/autodev.ts";
import { findCarsOnCardog, parseCardogQuery } from "./server/cardog.ts";
import { dealerProvider } from "./src/dealerData.ts";

/**
 * CarPick's backend: /api/find-cars and /api/car-photo on CarPick's own server. It reads the auto.dev key from
 * .env (which git ignores) and calls auto.dev itself, so the key never reaches the browser.
 * Runs with `npm run dev` and `npm run preview`. The hosted site (Cloudflare Pages) has no
 * server yet, so it's built with VITE_DEALER_DATA=off and says dealer listings are coming soon.
 */
/** Dealer listings, a photo for a car added by hand, each car's scores against similar listings, and its price vs miles chart. */
const API_PATHS = [
  "/api/find-cars",
  "/api/car-photo",
  "/api/market-scores",
  "/api/listing-facts",
  "/api/price-miles",
];

function findCarsApi(): Plugin {
  let apiKey = "";
  /** With VITE_DEALER_PROVIDER=cardog, Find cars asks Cardog instead (the rest stays auto.dev's). */
  let cardogKey: string | undefined;
  const handle = async (
    req: IncomingMessage & { originalUrl?: string },
    res: ServerResponse,
  ): Promise<void> => {
    const send = (status: number, body: unknown) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify(body));
    };
    if (req.method !== "GET") return send(405, { error: "Use GET." });
    const url = new URL(req.originalUrl ?? req.url ?? "", "http://x");
    if (cardogKey !== undefined && url.pathname.endsWith("/find-cars")) {
      if (cardogKey === "")
        return send(500, {
          error:
            "Find cars needs a Cardog API key. Add CARDOG_API_KEY=… to .env and restart CarPick.",
        });
      const query = parseCardogQuery(url.searchParams);
      if ("error" in query) return send(400, query);
      const result = await findCarsOnCardog(query, cardogKey);
      if ("error" in result)
        return send(result.status, { error: result.error });
      return send(200, result);
    }
    if (apiKey === "")
      return send(500, {
        error:
          "Find cars needs an auto.dev API key. Add AUTODEV_API_KEY=… to .env and restart CarPick.",
      });
    if (url.pathname.endsWith("/car-photo")) {
      const query = parsePhotoQuery(url.searchParams);
      if ("error" in query) return send(400, query);
      const result = await findCarPhoto(query, apiKey);
      if ("error" in result)
        return send(result.status, { error: result.error });
      return send(200, result);
    }
    if (url.pathname.endsWith("/listing-facts")) {
      const vin = url.searchParams.get("vin") ?? "";
      if (!isVin(vin))
        return send(400, { error: "That VIN doesn't look right." });
      const result = await findListingFacts(vin, apiKey);
      if ("error" in result)
        return send(result.status, { error: result.error });
      return send(200, result);
    }
    if (url.pathname.endsWith("/price-miles")) {
      const query = parseMarketQuery(url.searchParams);
      if ("error" in query) return send(400, query);
      const vin = url.searchParams.get("vin") ?? "";
      const result = await findPriceMiles(
        query,
        apiKey,
        fetch,
        isVin(vin) ? vin : undefined,
      );
      if ("error" in result)
        return send(result.status, { error: result.error });
      return send(200, result);
    }
    if (url.pathname.endsWith("/market-scores")) {
      const query = parseMarketQuery(url.searchParams);
      if ("error" in query) return send(400, query);
      const result = await findMarketScores(query, apiKey);
      if ("error" in result)
        return send(result.status, { error: result.error });
      return send(200, result);
    }
    const query = parseFindQuery(url.searchParams);
    if ("error" in query) return send(400, query);
    const result = await findCars(query, apiKey);
    if ("error" in result) return send(result.status, { error: result.error });
    send(200, result);
  };
  return {
    name: "carpick-find-cars-api",
    configResolved(config) {
      const env = loadEnv(config.mode, config.root, [
        "AUTODEV_",
        "CARDOG_",
        "VITE_",
      ]);
      apiKey = env.AUTODEV_API_KEY ?? "";
      cardogKey =
        dealerProvider(env) === "cardog"
          ? (env.CARDOG_API_KEY ?? "")
          : undefined;
    },
    configureServer(server) {
      for (const path of API_PATHS)
        server.middlewares.use(path, (req, res) => void handle(req, res));
    },
    configurePreviewServer(server) {
      for (const path of API_PATHS)
        server.middlewares.use(path, (req, res) => void handle(req, res));
    },
  };
}

export default defineConfig({
  // Relative paths, so the built site works from any folder it's served from.
  base: "./",
  plugins: [findCarsApi()],
});
