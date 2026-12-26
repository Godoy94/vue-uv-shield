import type { ForecastResponse, GeocodingResponse, Place } from "../types/uv";

export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function buildForecastUrl(place: Pick<Place, "latitude" | "longitude">): string {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "uv_index,is_day,temperature_2m",
    daily: "uv_index_max,sunrise,sunset,precipitation_sum",
    hourly: "uv_index",
    timezone: "auto",
    forecast_days: "7",
  });
  return `${FORECAST_URL}?${params.toString()}`;
}

export function buildGeocodingUrl(name: string, count = 6): string {
  const params = new URLSearchParams({ name: name.trim(), count: String(count), language: "pt", format: "json" });
  return `${GEOCODING_URL}?${params.toString()}`;
}

async function getJson<T>(url: string, source: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(`Sem conexão com ${source}. Verifique sua internet e tente novamente.`);
  }
  if (!response.ok) throw new ApiError(`Erro ${response.status} ao consultar ${source}.`, response.status);
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(`A resposta de ${source} não é um JSON válido.`);
  }
}

export async function fetchForecast(place: Pick<Place, "latitude" | "longitude">, signal?: AbortSignal): Promise<ForecastResponse> {
  const data = await getJson<ForecastResponse>(buildForecastUrl(place), "a Open-Meteo", signal);
  if (!data?.hourly?.time || !data?.daily?.time) throw new ApiError("Formato inesperado na resposta da Open-Meteo.");
  return data;
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<Place[]> {
  if (name.trim().length < 2) return [];
  const data = await getJson<GeocodingResponse>(buildGeocodingUrl(name), "o serviço de geocodificação", signal);
  return Array.isArray(data?.results) ? data.results : [];
}
