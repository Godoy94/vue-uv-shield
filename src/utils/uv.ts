import type { DayForecast, ForecastResponse, HourPoint, Place, UvCategory, UvLevel } from "../types/uv";

export const UV_CATEGORIES: Record<UvLevel, UvCategory> = {
  low: {
    level: "low",
    label: "Baixo",
    color: "#22c55e",
    range: "0–2",
    spf: "FPS 15 (opcional)",
    exposure: "Sem proteção necessária para a maioria das pessoas.",
    tips: ["Use óculos de sol em dias de céu claro.", "Pessoas muito sensíveis podem usar protetor."],
  },
  moderate: {
    level: "moderate",
    label: "Moderado",
    color: "#eab308",
    range: "3–5",
    spf: "FPS 30",
    exposure: "Proteção necessária: sombra nas horas de pico.",
    tips: ["Use protetor solar FPS 30.", "Prefira sombra entre 10h e 16h.", "Use chapéu e óculos de sol."],
  },
  high: {
    level: "high",
    label: "Alto",
    color: "#f97316",
    range: "6–7",
    spf: "FPS 30–50",
    exposure: "Proteção indispensável: reduza a exposição ao meio-dia.",
    tips: ["Aplique protetor FPS 30 ou mais a cada 2 horas.", "Use roupas que cubram a pele, chapéu e óculos.", "Busque sombra entre 10h e 16h."],
  },
  "very-high": {
    level: "very-high",
    label: "Muito alto",
    color: "#ef4444",
    range: "8–10",
    spf: "FPS 50+",
    exposure: "Proteção extra: evite o sol entre 10h e 16h.",
    tips: ["Use protetor FPS 50+ e reaplique com frequência.", "Evite exposição entre 10h e 16h.", "Camiseta, chapéu de aba larga e óculos com proteção UV."],
  },
  extreme: {
    level: "extreme",
    label: "Extremo",
    color: "#a855f7",
    range: "11+",
    spf: "FPS 50+",
    exposure: "Evite sair ao sol no meio do dia; tome todas as precauções.",
    tips: ["Fique em ambientes internos ou à sombra no meio do dia.", "Protetor FPS 50+ é obrigatório se precisar sair.", "Cubra toda a pele exposta e hidrate-se bem."],
  },
};

export const UV_LEVEL_ORDER: UvLevel[] = ["low", "moderate", "high", "very-high", "extreme"];

/** Classificação do índice UV segundo a escala da OMS. */
export function classifyUv(uv: number): UvCategory {
  const v = Math.max(0, uv);
  if (v < 3) return UV_CATEGORIES.low;
  if (v < 6) return UV_CATEGORIES.moderate;
  if (v < 8) return UV_CATEGORIES.high;
  if (v < 11) return UV_CATEGORIES["very-high"];
  return UV_CATEGORIES.extreme;
}

export function formatUv(uv: number | null | undefined): string {
  if (uv === null || uv === undefined || Number.isNaN(uv)) return "—";
  return uv.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatHour(iso: string): string {
  const t = iso.split("T")[1] ?? iso;
  return t.slice(0, 5);
}

export function formatDayLabel(date: string, index: number): string {
  if (index === 0) return "Hoje";
  if (index === 1) return "Amanhã";
  const d = new Date(`${date}T12:00:00`);
  const label = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatDayDate(date: string): string {
  const [, m, d] = date.split("-");
  return `${d}/${m}`;
}

export function placeLabel(place: Place): string {
  return [place.name, place.admin1 && place.admin1 !== place.name ? place.admin1 : "", place.country ?? ""].filter(Boolean).join(", ");
}

export function toDaily(data: ForecastResponse): DayForecast[] {
  return data.daily.time.map((date, i) => ({
    date,
    uvMax: data.daily.uv_index_max[i] ?? 0,
    sunrise: data.daily.sunrise[i] ?? "",
    sunset: data.daily.sunset[i] ?? "",
    precipitation: data.daily.precipitation_sum[i] ?? 0,
  }));
}

export function hourlyForDay(data: ForecastResponse, date: string): HourPoint[] {
  const points: HourPoint[] = [];
  data.hourly.time.forEach((time, i) => {
    if (time.startsWith(date)) {
      points.push({ time, hour: Number(time.slice(11, 13)), uv: data.hourly.uv_index[i] ?? 0 });
    }
  });
  return points;
}

/** Janela de proteção: horas em que o UV é 3 ou mais (moderado ou acima). */
export function protectionWindow(points: HourPoint[]): { start: string; end: string } | null {
  const risky = points.filter((p) => p.uv >= 3);
  if (!risky.length) return null;
  const last = risky[risky.length - 1];
  const endHour = Math.min(23, last.hour + 1);
  return { start: `${String(risky[0].hour).padStart(2, "0")}h`, end: `${String(endHour).padStart(2, "0")}h` };
}

export function peakHour(points: HourPoint[]): HourPoint | null {
  if (!points.length) return null;
  return points.reduce((best, p) => (p.uv > best.uv ? p : best), points[0]);
}

/** Tempo aproximado para queimar sem proteção (minutos), estimativa didática para pele clara. */
export function burnTimeMinutes(uv: number): number | null {
  if (uv < 1) return null;
  return Math.round(200 / uv);
}

export interface ChartGeometry {
  width: number;
  height: number;
  line: string;
  area: string;
  points: { x: number; y: number; hour: number; uv: number }[];
  yTicks: { y: number; value: number }[];
  maxUv: number;
}

export function buildChart(points: HourPoint[], width = 720, height = 260): ChartGeometry {
  const padL = 34;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const maxUv = Math.max(12, Math.ceil(Math.max(0, ...points.map((p) => p.uv)) + 1));
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const n = Math.max(1, points.length - 1);
  const mapped = points.map((p, i) => ({
    x: padL + (i / n) * innerW,
    y: padT + innerH - (Math.max(0, p.uv) / maxUv) * innerH,
    hour: p.hour,
    uv: p.uv,
  }));
  const line = mapped.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const baseY = padT + innerH;
  const area = mapped.length ? `${line} L${mapped[mapped.length - 1].x.toFixed(1)},${baseY} L${mapped[0].x.toFixed(1)},${baseY} Z` : "";
  const yTicks = [0, 3, 6, 8, 11].filter((v) => v <= maxUv).map((value) => ({ value, y: padT + innerH - (value / maxUv) * innerH }));
  return { width, height, line, area, points: mapped, yTicks, maxUv };
}

export function daylightDuration(sunrise: string, sunset: string): string {
  const a = new Date(sunrise).getTime();
  const b = new Date(sunset).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return "—";
  const minutes = Math.round((b - a) / 60000);
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
}
