import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.vue";
import UvChart from "./components/UvChart.vue";
import UvGauge from "./components/UvGauge.vue";
import { jsonResponse, mockUvFetch } from "./test/fixtures";

async function mountApp() {
  const wrapper = mount(App);
  await flushPromises();
  return wrapper;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", mockUvFetch());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App — UV Shield", () => {
  it("carrega a previsão de São Paulo ao abrir", async () => {
    const wrapper = await mountApp();
    expect(wrapper.find("h1").text()).toBe("UV Shield");
    expect(wrapper.find(".place-head h2").text()).toContain("São Paulo");
    expect(wrapper.findAll(".day-card")).toHaveLength(7);
    expect(wrapper.findComponent(UvGauge).text()).toContain("6,6");
  });

  it("mostra o estado de carregamento", async () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));
    const wrapper = mount(App);
    await wrapper.vm.$nextTick();
    expect(wrapper.find(".state-loading").exists()).toBe(true);
  });

  it("desenha a curva horária com 24 pontos", async () => {
    const wrapper = await mountApp();
    const chart = wrapper.findComponent(UvChart);
    expect(chart.find("path.uv-line").exists()).toBe(true);
    expect(chart.findAll("circle").length).toBeGreaterThan(10);
    expect(chart.find(".now-line").exists()).toBe(true);
  });

  it("mostra recomendações de FPS para o nível atual", async () => {
    const wrapper = await mountApp();
    expect(wrapper.find(".advice").text()).toContain("FPS");
    expect(wrapper.find(".advice").text()).toContain("Alto");
  });

  it("troca o dia selecionado e mostra o UV máximo do dia", async () => {
    const wrapper = await mountApp();
    const days = wrapper.findAll(".day-card");
    await days[4].trigger("click");
    expect(wrapper.find(".current h2").text()).toContain("UV máximo");
    expect(wrapper.findComponent(UvGauge).text()).toContain("2,1");
    expect(wrapper.findComponent(UvGauge).text()).toContain("Baixo");
    expect(wrapper.findComponent(UvChart).find(".now-line").exists()).toBe(false);
  });

  it("troca de cidade pelos atalhos rápidos", async () => {
    const fetchMock = mockUvFetch();
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = await mountApp();
    await wrapper.findAll(".chip-btn").find((b) => b.text() === "Recife")!.trigger("click");
    await flushPromises();
    expect(wrapper.find(".place-head h2").text()).toContain("Recife");
    expect(fetchMock.mock.calls.some((c) => String(c[0]).includes("latitude=-8.05389"))).toBe(true);
    expect(JSON.parse(localStorage.getItem("uv-shield:place")!).name).toBe("Recife");
  });

  it("busca cidades e seleciona um resultado", async () => {
    const wrapper = await mountApp();
    await wrapper.find("#city-search").setValue("Curitiba");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    const results = wrapper.findAll(".results button");
    expect(results).toHaveLength(2);
    expect(results[0].text()).toContain("Curitiba, Paraná, Brasil");
    await results[0].trigger("click");
    await flushPromises();
    expect(wrapper.find(".place-head h2").text()).toContain("Curitiba, Paraná");
  });

  it("avisa quando a busca é curta demais", async () => {
    const wrapper = await mountApp();
    await wrapper.find("#city-search").setValue("a");
    await wrapper.find("form").trigger("submit");
    expect(wrapper.find(".search-error").text()).toContain("pelo menos 2 letras");
  });

  it("informa quando nenhuma cidade é encontrada", async () => {
    vi.stubGlobal("fetch", mockUvFetch({ places: [] }));
    const wrapper = await mountApp();
    await wrapper.find("#city-search").setValue("xyzxyz");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("Nenhuma cidade encontrada");
  });

  it("salva e remove a cidade dos favoritos", async () => {
    const wrapper = await mountApp();
    const favBtn = wrapper.find(".place-head .btn");
    await favBtn.trigger("click");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem("uv-shield:favorites")!)).toHaveLength(1);
    expect(wrapper.find(".chip-fav").text()).toContain("São Paulo");
    await favBtn.trigger("click");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem("uv-shield:favorites")!)).toHaveLength(0);
  });

  it("mostra erro e permite tentar novamente", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    const wrapper = await mountApp();
    expect(wrapper.find(".state-error").text()).toContain("Sem conexão");
    vi.stubGlobal("fetch", mockUvFetch());
    await wrapper.find(".state-error button").trigger("click");
    await flushPromises();
    expect(wrapper.findAll(".day-card")).toHaveLength(7);
  });

  it("mostra estado vazio quando a previsão não tem dias", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ timezone: "UTC", hourly: { time: [], uv_index: [] }, daily: { time: [], uv_index_max: [], sunrise: [], sunset: [], precipitation_sum: [] } })));
    const wrapper = await mountApp();
    expect(wrapper.find(".state-empty").text()).toContain("Nenhuma previsão disponível");
  });

  it("exibe a escala da OMS com cinco níveis", async () => {
    const wrapper = await mountApp();
    expect(wrapper.findAll(".scale-item")).toHaveLength(5);
  });
});
