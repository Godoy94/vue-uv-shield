export interface Place {
  id: number | string;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
}

export interface GeocodingResponse {
  results?: Place[];
}

export interface ForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: { time: string; uv_index: number; is_day?: number; temperature_2m?: number };
  hourly: { time: string[]; uv_index: (number | null)[] };
  daily: {
    time: string[];
    uv_index_max: (number | null)[];
    sunrise: string[];
    sunset: string[];
    precipitation_sum: (number | null)[];
  };
}

export type UvLevel = "low" | "moderate" | "high" | "very-high" | "extreme";

export interface UvCategory {
  level: UvLevel;
  label: string;
  color: string;
  range: string;
  spf: string;
  exposure: string;
  tips: string[];
}

export interface HourPoint {
  time: string;
  hour: number;
  uv: number;
}

export interface DayForecast {
  date: string;
  uvMax: number;
  sunrise: string;
  sunset: string;
  precipitation: number;
}
