import { afterEach, describe, expect, it, vi } from "vitest";
import { mockUvFetch, placesFixture } from "../test/fixtures";
import { buildForecastUrl, buildGeocodingUrl, fetchForecast, searchPlaces } from "./uvApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("services/uvApi", () => {
  it("monta a URL da previsão com UV diário e horário", () => {
    const url = buildForecastUrl({ latitude: -23.5, longitude: -46.6 });
    expect(url).toContain("daily=uv_index_max%2Csunrise%2Csunset%2Cprecipitation_sum");
    expect(url).toContain("hourly=uv_index");
    expect(url).toContain("forecast_days=7");
  });

  it("monta a URL de geocodificação em português", () => {
    const url = buildGeocodingUrl(" São Paulo ");
    expect(url).toContain("name=S%C3%A3o+Paulo");
    expect(url).toContain("language=pt");
  });

  it("carrega a previsão", async () => {
    vi.stubGlobal("fetch", mockUvFetch());
    const data = await fetchForecast({ latitude: -23.5, longitude: -46.6 });
    expect(data.daily.time).toHaveLength(7);
  });

  it("busca cidades", async () => {
    vi.stubGlobal("fetch", mockUvFetch());
    expect(await searchPlaces("Curitiba")).toEqual(placesFixture);
  });

  it("não consulta a geocodificação com menos de 2 letras", async () => {
    const fetchMock = mockUvFetch();
    vi.stubGlobal("fetch", fetchMock);
    expect(await searchPlaces("a")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retorna lista vazia quando não há resultados de cidade", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) } as Response));
    expect(await searchPlaces("xyzxyz")).toEqual([]);
  });

  it("informa erro HTTP", async () => {
    vi.stubGlobal("fetch", mockUvFetch({ forecastStatus: 500 }));
    await expect(fetchForecast({ latitude: 0, longitude: 0 })).rejects.toMatchObject({ status: 500 });
  });

  it("informa falha de conexão", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(fetchForecast({ latitude: 0, longitude: 0 })).rejects.toThrow(/Sem conexão/);
  });
});
