import { describe, expect, it, vi } from "vitest";

import { createOsmProvider } from "./osm";

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("createOsmProvider (free OpenFreeMap + Photon + Nominatim + OSRM)", () => {
  it("autocompletes via Photon and resolves suggestion without extra HTTP call", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      mockJsonResponse({
        features: [
          {
            geometry: { coordinates: [106.7009, 10.7769] },
            properties: {
              name: "Chợ Bến Thành",
              street: "Lê Lợi",
              suburb: "Bến Thành",
              city: "Thành phố Hồ Chí Minh",
            },
          },
        ],
      }),
    );

    const provider = createOsmProvider({}, fetchMock);
    const items = await provider.autocomplete("Chợ Bến Thành", { sessionToken: "s1" });
    expect(items).toHaveLength(1);
    expect(items[0]?.mainText).toBe("Chợ Bến Thành");
    expect(items[0]?.id.startsWith("osm:")).toBe(true);

    const resolved = await provider.resolveSuggestion(items[0]!.id, { sessionToken: "s1" });
    expect(resolved.location).toEqual({ lat: 10.7769, lng: 106.7009 });
    expect(resolved.ward).toBe("Phường Bến Thành");
    expect(resolved.provider).toBe("osm");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reverse geocodes via Nominatim and normalizes ward name", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      mockJsonResponse({
        lat: "10.762622",
        lon: "106.660172",
        display_name: "268 Lý Thường Kiệt, Phường 14, Thành phố Hồ Chí Minh",
        place_id: 999,
        address: {
          house_number: "268",
          road: "Lý Thường Kiệt",
          suburb: "Phường 14",
          city: "Thành phố Hồ Chí Minh",
        },
      }),
    );

    const provider = createOsmProvider({}, fetchMock);
    const res = await provider.reverseGeocode({ lat: 10.762622, lng: 106.660172 });
    expect(res?.ward).toBe("Phường 14");
    expect(res?.precision).toBe("rooftop");
    expect(res?.provider).toBe("osm");
  });

  it("falls back to Haversine route if OSRM returns error", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(mockJsonResponse({ code: "Error" }, 503));
    const provider = createOsmProvider({}, fetchMock);
    const route = await provider.route({
      points: [
        { lat: 10.7769, lng: 106.7009 },
        { lat: 10.7869, lng: 106.7109 },
      ],
      mode: "motorbike",
    });
    expect(route.distanceM).toBeGreaterThan(1000);
    expect(route.durationS).toBeGreaterThan(60);
    expect(route.geometry.coordinates).toHaveLength(2);
    expect(route.provider).toBe("osm");
  });
});
