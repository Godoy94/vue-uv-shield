import type { ForecastResponse, Place } from "../types/uv";

const days = ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"];
const uvMax = [9.95, 9.5, 7.2, 5.4, 2.1, 11.3, 4.25];
const profile = [0, 0, 0, 0, 0, 0.2, 0.8, 2.1, 3.9, 5.8, 7.6, 9.1, 9.9, 9.4, 7.9, 5.6, 3.2, 1.3, 0.2, 0, 0, 0, 0, 0];

export const forecastFixture: ForecastResponse = {
  latitude: -23.55,
  longitude: -46.63,
  timezone: "America/Sao_Paulo",
  current: { time: "2026-12-26T15:15", uv_index: 6.55, is_day: 1, temperature_2m: 31.2 },
  hourly: {
    time: days.flatMap((d) => Array.from({ length: 24 }, (_, h) => `${d}T${String(h).padStart(2, "0")}:00`)),
    uv_index: days.flatMap((_, i) => profile.map((v) => Math.round(v * (uvMax[i] / 9.95) * 100) / 100)),
  },
  daily: {
    time: days,
    uv_index_max: uvMax,
    sunrise: days.map((d) => `${d}T05:19`),
    sunset: days.map((d) => `${d}T18:54`),
    precipitation_sum: [0, 4.8, 1.6, 0.4, 0, 0, 0],
  },
};

export const placesFixture: Place[] = [
  { id: 3464975, name: "Curitiba", latitude: -25.42778, longitude: -49.27306, country: "Brasil", admin1: "Paraná" },
  { id: 1, name: "Curitiba", latitude: 10, longitude: 10, country: "Outro" },
];

export function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

export function mockUvFetch(options: { forecastStatus?: number; places?: Place[] } = {}) {
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes("geocoding-api")) return jsonResponse({ results: options.places ?? placesFixture });
    if (options.forecastStatus && options.forecastStatus !== 200) return jsonResponse({}, options.forecastStatus);
    return jsonResponse(forecastFixture);
  });
}
