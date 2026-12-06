import "server-only";

import { normalizeWardName } from "@/core/geo/ward";

import { fetchJson, ProviderError, type LatLng, type ProviderCallOptions, type TravelMode } from "../types";
import { HCMC_CENTER } from "./goong";
import type { AutocompleteSuggestion, GeocodeResult, MapsProvider, RouteResult } from "./types";

const PHOTON_BASE = "https://photon.komoot.io";
const OSRM_BASE = "https://router.project-osrm.org";
/** Khung bao lãnh thổ Việt Nam (lon_min, lat_min, lon_max, lat_max) cho tìm kiếm Photon. */
const VIETNAM_BBOX = "102.1,8.1,109.5,23.4";

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    locality?: string;
    suburb?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
};

type NominatimItem = {
  lat: string;
  lon: string;
  display_name: string;
  place_id?: number;
  address?: {
    house_number?: string;
    road?: string;
    suburb?: string;
    quarter?: string;
    neighbourhood?: string;
    village?: string;
    town?: string;
    city_district?: string;
    city?: string;
    state?: string;
    province?: string;
  };
};

type EncodedSuggestion = {
  label: string;
  lat: number;
  lng: number;
  ward?: string;
  city?: string;
};

function haversineM(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function estimateSpeedMps(mode: TravelMode): number {
  switch (mode) {
    case "walk":
      return 1.3;
    case "bicycle":
      return 3.8;
    case "car":
      return 6.5;
    case "motorbike":
    default:
      return 7.5;
  }
}

function encodeSuggestion(payload: EncodedSuggestion): string {
  return `osm:${Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")}`;
}

function decodeSuggestion(id: string): EncodedSuggestion | null {
  if (!id.startsWith("osm:")) return null;
  try {
    const raw = JSON.parse(
      Buffer.from(id.slice(4), "base64url").toString("utf8"),
    ) as Partial<EncodedSuggestion>;
    if (typeof raw.label !== "string" || typeof raw.lat !== "number" || typeof raw.lng !== "number") {
      return null;
    }
    return {
      label: raw.label,
      lat: raw.lat,
      lng: raw.lng,
      ward: typeof raw.ward === "string" ? raw.ward : undefined,
      city: typeof raw.city === "string" ? raw.city : undefined,
    };
  } catch {
    return null;
  }
}

function formatPhotonParts(p: NonNullable<PhotonFeature["properties"]>): {
  mainText: string;
  secondaryText?: string;
  label: string;
  ward?: string;
  city?: string;
} {
  const streetPart = [p.housenumber, p.street].filter(Boolean).join(" ").trim();
  const mainText = (p.name || streetPart || p.district || p.city || "Địa điểm").trim();
  const rawWard = p.suburb || p.locality || p.district;
  const ward = normalizeWardName(rawWard) ?? undefined;
  const city = p.city || p.state || p.county;
  const secondaryParts = [streetPart && streetPart !== mainText ? streetPart : undefined, ward, city].filter(
    (x): x is string => Boolean(x),
  );
  const secondaryText = secondaryParts.length ? secondaryParts.join(", ") : undefined;
  const label = [mainText, secondaryText].filter(Boolean).join(", ");
  return { mainText, secondaryText, label, ward, city };
}

function nominatimToGeocode(item: NominatimItem): GeocodeResult {
  const a = item.address;
  const rawWard = a?.suburb || a?.quarter || a?.village || a?.town || a?.neighbourhood;
  const ward = normalizeWardName(rawWard) ?? undefined;
  const city = a?.city || a?.state || a?.province;
  return {
    label: item.display_name,
    location: { lat: Number(item.lat), lng: Number(item.lon) },
    ward,
    city,
    precision: a?.house_number ? "rooftop" : a?.road ? "street" : ward ? "ward" : "approximate",
    provider: "osm",
    providerPlaceId: item.place_id ? String(item.place_id) : undefined,
  };
}

/**
 * Provider bản đồ miễn phí 100% (không cần API key):
 * - Autocomplete: Photon (Komoot/OSM) có ưu tiên khung Việt Nam, dự phòng Nominatim.
 * - Geocode & Reverse Geocode: Nominatim (OpenStreetMap, tiếng Việt).
 * - Chỉ đường & Ma trận khoảng cách: OSRM public server, tự hạ về đường chim bay (Haversine) nếu quá tải.
 */
export function createOsmProvider(
  config: { nominatimBaseUrl?: string; userAgent?: string } = {},
  fetchImpl?: typeof fetch,
): MapsProvider {
  const nominatimBase = (config.nominatimBaseUrl || "https://nominatim.openstreetmap.org").replace(/\/$/, "");
  const headers = {
    "User-Agent": config.userAgent || "FoodSave/1.0 (foodsavevietnam@gmail.com)",
    "Accept-Language": "vi,en;q=0.7",
  };
  const rawFetch = fetchImpl ?? fetch;
  const osmFetch: typeof fetch = (input, init) =>
    rawFetch(input, {
      ...init,
      headers: {
        ...headers,
        ...(init?.headers ?? {}),
      },
    });

  async function nominatimSearch(query: string, opts?: ProviderCallOptions): Promise<GeocodeResult[]> {
    const url = `${nominatimBase}/search?${new URLSearchParams({
      q: query,
      format: "jsonv2",
      countrycodes: "vn",
      addressdetails: "1",
      limit: "6",
      "accept-language": "vi",
    })}`;
    const items = await fetchJson<NominatimItem[]>("osm", url, {
      ...opts,
      fetchImpl: osmFetch,
    });
    return (items ?? []).map(nominatimToGeocode);
  }

  function haversineRoute(points: LatLng[], mode: TravelMode): RouteResult {
    const speed = estimateSpeedMps(mode);
    const legs: { distanceM: number; durationS: number }[] = [];
    let distanceM = 0;
    let durationS = 0;
    for (let i = 0; i < points.length - 1; i++) {
      // Hệ số đường thực tế ~1.25× đường chim bay trong đô thị
      const d = Math.round(haversineM(points[i]!, points[i + 1]!) * 1.25);
      const t = Math.max(30, Math.round(d / speed));
      legs.push({ distanceM: d, durationS: t });
      distanceM += d;
      durationS += t;
    }
    return {
      distanceM,
      durationS,
      geometry: {
        type: "LineString",
        coordinates: points.map((p) => [p.lng, p.lat]),
      },
      legs,
      provider: "osm",
    };
  }

  return {
    id: "osm",
    capabilities: { autocomplete: true, motorbikeProfile: false, maxMatrixElements: 100 },

    async geocode(query, opts) {
      return nominatimSearch(query, opts);
    },

    async reverseGeocode(point, opts) {
      const url = `${nominatimBase}/reverse?${new URLSearchParams({
        lat: String(point.lat),
        lon: String(point.lng),
        format: "jsonv2",
        addressdetails: "1",
        "accept-language": "vi",
      })}`;
      const item = await fetchJson<NominatimItem & { error?: string }>("osm", url, {
        ...opts,
        fetchImpl: osmFetch,
      });
      if (!item || item.error || !item.lat || !item.lon) return null;
      return nominatimToGeocode(item);
    },

    async autocomplete(input, opts) {
      const bias = opts.bias ?? HCMC_CENTER;
      try {
        const url = `${PHOTON_BASE}/api?${new URLSearchParams({
          q: input,
          lat: String(bias.lat),
          lon: String(bias.lng),
          limit: "6",
          bbox: VIETNAM_BBOX,
        })}`;
        const data = await fetchJson<{ features?: PhotonFeature[] }>("osm", url, {
          ...opts,
          fetchImpl: osmFetch,
        });
        const features = (data.features ?? []).filter((f) => Array.isArray(f.geometry?.coordinates));
        if (features.length > 0) {
          return features.map<AutocompleteSuggestion>((f) => {
            const [lng, lat] = f.geometry!.coordinates!;
            const info = formatPhotonParts(f.properties ?? {});
            return {
              id: encodeSuggestion({
                label: info.label,
                lat,
                lng,
                ward: info.ward,
                city: info.city,
              }),
              mainText: info.mainText,
              secondaryText: info.secondaryText,
              distanceM: Math.round(haversineM(bias, { lat, lng })),
            };
          });
        }
      } catch {
        // Photon quá tải hoặc lỗi tạm thời -> tự chuyển sang Nominatim
      }

      const fallbackResults = await nominatimSearch(input, opts);
      return fallbackResults.map<AutocompleteSuggestion>((r) => {
        const [first, ...rest] = r.label.split(",").map((s) => s.trim());
        return {
          id: encodeSuggestion({
            label: r.label,
            lat: r.location.lat,
            lng: r.location.lng,
            ward: r.ward,
            city: r.city,
          }),
          mainText: first || r.label,
          secondaryText: rest.length ? rest.join(", ") : undefined,
          distanceM: Math.round(haversineM(bias, r.location)),
        };
      });
    },

    async resolveSuggestion(id) {
      const decoded = decodeSuggestion(id);
      if (!decoded) {
        throw new ProviderError("osm", "invalid_response", "Không đọc được tọa độ địa điểm đã chọn.", false);
      }
      return {
        label: decoded.label,
        location: { lat: decoded.lat, lng: decoded.lng },
        ward: decoded.ward,
        city: decoded.city,
        precision: "street",
        provider: "osm",
        providerPlaceId: id,
      };
    },

    async route(req, opts) {
      if (req.points.length < 2) {
        return {
          distanceM: 0,
          durationS: 0,
          geometry: { type: "LineString", coordinates: req.points.map((p) => [p.lng, p.lat]) },
          legs: [],
          provider: "osm",
        };
      }
      try {
        const coords = req.points.map((p) => `${p.lng},${p.lat}`).join(";");
        const url = `${OSRM_BASE}/route/v1/driving/${coords}?overview=full&geometries=geojson`;
        const data = await fetchJson<{
          code?: string;
          routes?: {
            distance: number;
            duration: number;
            geometry: { type: "LineString"; coordinates: [number, number][] };
            legs: { distance: number; duration: number }[];
          }[];
        }>("osm", url, { ...opts, fetchImpl: osmFetch });
        const best = data.routes?.[0];
        if (data.code === "Ok" && best?.geometry?.coordinates?.length) {
          // Điều chỉnh nhẹ tốc độ đô thị cho xe máy / đi bộ
          const factor = req.mode === "walk" ? 3.5 : req.mode === "bicycle" ? 1.6 : 1;
          return {
            distanceM: Math.round(best.distance),
            durationS: Math.round(best.duration * factor),
            geometry: best.geometry,
            legs: best.legs.map((l) => ({
              distanceM: Math.round(l.distance),
              durationS: Math.round(l.duration * factor),
            })),
            provider: "osm",
          };
        }
      } catch {
        // OSRM public server bận -> hạ về ước tính đường chim bay an toàn
      }
      return haversineRoute(req.points, req.mode);
    },

    async matrix(origins, destinations, mode, opts) {
      if (!origins.length || !destinations.length) {
        return { distancesM: [], durationsS: [], provider: "osm" };
      }
      try {
        const all = [...origins, ...destinations];
        const coords = all.map((p) => `${p.lng},${p.lat}`).join(";");
        const srcIdx = origins.map((_, i) => i).join(";");
        const dstIdx = destinations.map((_, i) => origins.length + i).join(";");
        const url = `${OSRM_BASE}/table/v1/driving/${coords}?sources=${srcIdx}&destinations=${dstIdx}&annotations=distance,duration`;
        const data = await fetchJson<{
          code?: string;
          distances?: (number | null)[][];
          durations?: (number | null)[][];
        }>("osm", url, { ...opts, fetchImpl: osmFetch });
        if (data.code === "Ok" && data.distances && data.durations) {
          return {
            distancesM: data.distances.map((row) => row.map((v) => (v == null ? null : Math.round(v)))),
            durationsS: data.durations.map((row) => row.map((v) => (v == null ? null : Math.round(v)))),
            provider: "osm",
          };
        }
      } catch {
        // Fallback Haversine
      }
      const speed = estimateSpeedMps(mode);
      const distancesM = origins.map((o) => destinations.map((d) => Math.round(haversineM(o, d) * 1.25)));
      const durationsS = distancesM.map((row) => row.map((d) => Math.max(30, Math.round(d / speed))));
      return { distancesM, durationsS, provider: "osm" };
    },
  };
}
