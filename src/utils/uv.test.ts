import { describe, expect, it } from "vitest";
import { forecastFixture } from "../test/fixtures";
import {
  buildChart,
  burnTimeMinutes,
  classifyUv,
  daylightDuration,
  formatDayLabel,
  formatHour,
  formatUv,
  hourlyForDay,
  peakHour,
  placeLabel,
  protectionWindow,
  toDaily,
} from "./uv";

describe("utils/uv", () => {
  it("classifica o índice UV pela escala da OMS", () => {
    expect(classifyUv(0).label).toBe("Baixo");
    expect(classifyUv(2.9).label).toBe("Baixo");
    expect(classifyUv(3).label).toBe("Moderado");
    expect(classifyUv(6).label).toBe("Alto");
    expect(classifyUv(8).label).toBe("Muito alto");
    expect(classifyUv(11).label).toBe("Extremo");
    expect(classifyUv(6).spf).toContain("FPS");
  });

  it("formata valores de UV e horas", () => {
    expect(formatUv(6.55)).toBe("6,6");
    expect(formatUv(null)).toBe("—");
    expect(formatHour("2026-12-26T05:19")).toBe("05:19");
  });

  it("rotula os dias da previsão", () => {
    expect(formatDayLabel("2026-12-26", 0)).toBe("Hoje");
    expect(formatDayLabel("2026-12-27", 1)).toBe("Amanhã");
    expect(formatDayLabel("2026-12-28", 2)).toBe("Seg");
  });

  it("monta o rótulo do local sem repetir o estado", () => {
    expect(placeLabel({ id: 1, name: "São Paulo", latitude: 0, longitude: 0, admin1: "São Paulo", country: "Brasil" })).toBe("São Paulo, Brasil");
    expect(placeLabel({ id: 2, name: "Curitiba", latitude: 0, longitude: 0, admin1: "Paraná", country: "Brasil" })).toBe("Curitiba, Paraná, Brasil");
  });

  it("converte a previsão diária", () => {
    const daily = toDaily(forecastFixture);
    expect(daily).toHaveLength(7);
    expect(daily[1]).toMatchObject({ date: "2026-12-27", precipitation: 4.8 });
  });

  it("extrai as 24 horas de um dia", () => {
    const hours = hourlyForDay(forecastFixture, "2026-12-26");
    expect(hours).toHaveLength(24);
    expect(hours[12]).toMatchObject({ hour: 12, uv: 9.9 });
  });

  it("calcula a janela de proteção e o horário de pico", () => {
    const hours = hourlyForDay(forecastFixture, "2026-12-26");
    expect(protectionWindow(hours)).toEqual({ start: "08h", end: "17h" });
    expect(peakHour(hours)?.hour).toBe(12);
    expect(protectionWindow(hours.map((h) => ({ ...h, uv: 0 })))).toBeNull();
  });

  it("estima o tempo até queimar", () => {
    expect(burnTimeMinutes(10)).toBe(20);
    expect(burnTimeMinutes(0.5)).toBeNull();
  });

  it("gera a geometria do gráfico SVG", () => {
    const chart = buildChart(hourlyForDay(forecastFixture, "2026-12-26"));
    expect(chart.points).toHaveLength(24);
    expect(chart.line.startsWith("M")).toBe(true);
    expect(chart.area.endsWith("Z")).toBe(true);
    expect(chart.yTicks.map((t) => t.value)).toEqual([0, 3, 6, 8, 11]);
  });

  it("calcula a duração da luz do dia", () => {
    expect(daylightDuration("2026-12-26T05:19", "2026-12-26T18:54")).toBe("13h35");
    expect(daylightDuration("", "")).toBe("—");
  });
});
