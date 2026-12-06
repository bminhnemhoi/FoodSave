import "server-only";

import { serverEnv } from "@/server/env";

import { ProviderError } from "../types";
import { createFakeMapsProvider } from "./fake";
import { createGoongProvider } from "./goong";
import { createOsmProvider } from "./osm";
import type { MapsProvider } from "./types";

let instance: MapsProvider | undefined;

/** Provider bản đồ theo MAPS_PROVIDER (ADR-003, ADR-006). Tự dùng stack OSM miễn phí khi chưa có GOONG_API_KEY. */
export function getMapsProvider(): MapsProvider {
  if (instance) return instance;
  const osm = () =>
    createOsmProvider({
      nominatimBaseUrl: serverEnv.NOMINATIM_BASE_URL,
      userAgent: serverEnv.NOMINATIM_USER_AGENT,
    });

  switch (serverEnv.MAPS_PROVIDER) {
    case "osm":
      instance = osm();
      break;
    case "goong":
      instance = serverEnv.GOONG_API_KEY ? createGoongProvider(serverEnv.GOONG_API_KEY) : osm();
      break;
    case "fake":
      instance = createFakeMapsProvider();
      break;
    default:
      throw new ProviderError(
        serverEnv.MAPS_PROVIDER,
        "unavailable",
        "Provider bản đồ chưa được hiện thực",
        false,
      );
  }
  return instance;
}

export type { MapsProvider } from "./types";
