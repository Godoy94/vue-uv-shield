<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import StatePanel from "./components/StatePanel.vue";
import UvChart from "./components/UvChart.vue";
import UvGauge from "./components/UvGauge.vue";
import { useLocalStorage } from "./composables/useLocalStorage";
import { fetchForecast, searchPlaces } from "./services/uvApi";
import {
  burnTimeMinutes,
  classifyUv,
  daylightDuration,
  formatDayDate,
  formatDayLabel,
  formatHour,
  formatUv,
  hourlyForDay,
  peakHour,
  placeLabel,
  protectionWindow,
  toDaily,
  UV_CATEGORIES,
  UV_LEVEL_ORDER,
} from "./utils/uv";
import type { ForecastResponse, Place } from "./types/uv";

const DEFAULT_PLACE: Place = {
  id: 3448439,
  name: "São Paulo",
  latitude: -23.5475,
  longitude: -46.63611,
  country: "Brasil",
  country_code: "BR",
  admin1: "São Paulo",
};

const QUICK_PLACES: Place[] = [
  DEFAULT_PLACE,
  { id: 3451190, name: "Rio de Janeiro", latitude: -22.90642, longitude: -43.18223, country: "Brasil", admin1: "Rio de Janeiro" },
  { id: 3390760, name: "Recife", latitude: -8.05389, longitude: -34.88111, country: "Brasil", admin1: "Pernambuco" },
  { id: 6320645, name: "Salvador", latitude: -12.97563, longitude: -38.49096, country: "Brasil", admin1: "Bahia" },
  { id: 3413829, name: "Fortaleza", latitude: -3.71722, longitude: -38.54306, country: "Brasil", admin1: "Ceará" },
  { id: 2267057, name: "Lisboa", latitude: 38.71667, longitude: -9.13333, country: "Portugal", admin1: "Lisboa" },
  { id: 4164138, name: "Miami", latitude: 25.77427, longitude: -80.19366, country: "Estados Unidos", admin1: "Flórida" },
  { id: 2147714, name: "Sydney", latitude: -33.86785, longitude: 151.20732, country: "Austrália", admin1: "Nova Gales do Sul" },
];

const place = useLocalStorage<Place>("uv-shield:place", DEFAULT_PLACE);
const favorites = useLocalStorage<Place[]>("uv-shield:favorites", []);
const forecast = ref<ForecastResponse | null>(null);
const loading = ref(false);
const error = ref("");
const selectedDay = ref(0);

const query = ref("");
const results = ref<Place[]>([]);
const searching = ref(false);
const searchError = ref("");
const searched = ref(false);

const daily = computed(() => (forecast.value ? toDaily(forecast.value) : []));
const day = computed(() => daily.value[selectedDay.value] ?? null);
const hours = computed(() => (forecast.value && day.value ? hourlyForDay(forecast.value, day.value.date) : []));
const currentUv = computed(() => forecast.value?.current?.uv_index ?? 0);
const isToday = computed(() => selectedDay.value === 0);
const displayUv = computed(() => (isToday.value ? currentUv.value : (day.value?.uvMax ?? 0)));
const displayCategory = computed(() => classifyUv(displayUv.value));
const window_ = computed(() => protectionWindow(hours.value));
const peak = computed(() => peakHour(hours.value));
const burn = computed(() => burnTimeMinutes(displayUv.value));
const currentHour = computed(() => {
  if (!isToday.value || !forecast.value?.current?.time) return null;
  return Number(forecast.value.current.time.slice(11, 13));
});
const isFavorite = computed(() => favorites.value.some((f) => String(f.id) === String(place.value.id)));

let requestId = 0;

async function load(target: Place = place.value) {
  const id = ++requestId;
  loading.value = true;
  error.value = "";
  try {
    const data = await fetchForecast(target);
    if (id !== requestId) return;
    forecast.value = data;
    selectedDay.value = 0;
  } catch (err) {
    if (id !== requestId) return;
    forecast.value = null;
    error.value = err instanceof Error ? err.message : "Erro inesperado ao consultar a previsão.";
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function selectPlace(target: Place) {
  place.value = target;
  results.value = [];
  searched.value = false;
  query.value = "";
  void load(target);
}

async function search() {
  const q = query.value.trim();
  if (q.length < 2) {
    searchError.value = "Digite pelo menos 2 letras para buscar uma cidade.";
    return;
  }
  searching.value = true;
  searchError.value = "";
  searched.value = true;
  try {
    results.value = await searchPlaces(q);
  } catch (err) {
    results.value = [];
    searchError.value = err instanceof Error ? err.message : "Erro ao buscar cidades.";
  } finally {
    searching.value = false;
  }
}

function toggleFavorite() {
  const p = place.value;
  favorites.value = isFavorite.value ? favorites.value.filter((f) => String(f.id) !== String(p.id)) : [p, ...favorites.value].slice(0, 8);
}

onMounted(() => load());
</script>

<template>
  <div class="app-shell">
    <header class="hero">
      <div class="container hero-inner">
        <div class="brand">
          <span class="brand-icon" aria-hidden="true">🧴</span>
          <div>
            <p class="eyebrow">Proteção solar · escala OMS</p>
            <h1>UV Shield</h1>
            <p class="subtitle">Monitore o índice ultravioleta e saiba como se proteger do sol em cidades do Brasil e do mundo.</p>
          </div>
        </div>
        <form class="search-form" role="search" @submit.prevent="search">
          <label class="sr-only" for="city-search">Buscar cidade</label>
          <input id="city-search" v-model="query" type="search" placeholder="Buscar cidade (ex.: Curitiba, Madri, Tóquio)" autocomplete="off" />
          <button type="submit" class="btn btn-primary" :disabled="searching">{{ searching ? "Buscando…" : "Buscar" }}</button>
        </form>
      </div>
      <div class="container">
        <p v-if="searchError" class="search-error" role="alert">{{ searchError }}</p>
        <ul v-if="results.length" class="results" aria-label="Resultados da busca">
          <li v-for="r in results" :key="r.id">
            <button type="button" @click="selectPlace(r)">📍 {{ placeLabel(r) }}</button>
          </li>
        </ul>
        <p v-else-if="searched && !searching && !searchError" class="muted small">Nenhuma cidade encontrada para “{{ query }}”.</p>
        <div class="quick">
          <span class="muted small">Cidades:</span>
          <button
            v-for="p in QUICK_PLACES"
            :key="p.id"
            type="button"
            class="chip-btn"
            :class="{ active: String(p.id) === String(place.id) }"
            @click="selectPlace(p)"
          >
            {{ p.name }}
          </button>
          <template v-if="favorites.length">
            <span class="muted small">Favoritas:</span>
            <button v-for="f in favorites" :key="`f-${f.id}`" type="button" class="chip-btn chip-fav" @click="selectPlace(f)">★ {{ f.name }}</button>
          </template>
        </div>
      </div>
    </header>

    <main class="container">
      <StatePanel v-if="loading" kind="loading" message="Carregando previsão de índice UV…" />
      <StatePanel v-else-if="error" kind="error" :message="error" @retry="load()" />
      <StatePanel v-else-if="!forecast || !daily.length" kind="empty" message="Nenhuma previsão disponível para esta localidade." />
      <template v-else>
        <section class="place-head">
          <div>
            <h2>{{ placeLabel(place) }}</h2>
            <p class="muted small">
              Fuso {{ forecast.timezone }}
              <template v-if="forecast.current"> · atualizado às {{ formatHour(forecast.current.time) }}</template>
              <template v-if="forecast.current?.temperature_2m !== undefined"> · {{ Math.round(forecast.current.temperature_2m) }} °C</template>
            </p>
          </div>
          <button type="button" class="btn" :aria-pressed="isFavorite" @click="toggleFavorite">
            {{ isFavorite ? "★ Remover dos favoritos" : "☆ Salvar nos favoritos" }}
          </button>
        </section>

        <div class="days" role="tablist" aria-label="Dias da previsão">
          <button
            v-for="(d, i) in daily"
            :key="d.date"
            type="button"
            role="tab"
            class="day-card"
            :class="{ active: selectedDay === i }"
            :aria-selected="selectedDay === i"
            @click="selectedDay = i"
          >
            <span class="day-name">{{ formatDayLabel(d.date, i) }}</span>
            <small class="muted">{{ formatDayDate(d.date) }}</small>
            <strong :style="{ color: classifyUv(d.uvMax).color }">{{ formatUv(d.uvMax) }}</strong>
            <span class="day-level" :style="{ background: classifyUv(d.uvMax).color }">{{ classifyUv(d.uvMax).label }}</span>
          </button>
        </div>

        <div class="layout">
          <section class="panel current">
            <h2>{{ isToday ? "Índice UV agora" : `UV máximo · ${formatDayLabel(day!.date, selectedDay)}` }}</h2>
            <UvGauge :uv="displayUv" :caption="isToday ? `Máxima de hoje: ${formatUv(day?.uvMax)}` : formatDayDate(day!.date)" />
            <dl class="facts">
              <div><dt>🌅 Nascer do sol</dt><dd>{{ formatHour(day?.sunrise ?? "") }}</dd></div>
              <div><dt>🌇 Pôr do sol</dt><dd>{{ formatHour(day?.sunset ?? "") }}</dd></div>
              <div><dt>☀️ Luz do dia</dt><dd>{{ daylightDuration(day?.sunrise ?? "", day?.sunset ?? "") }}</dd></div>
              <div><dt>🌧️ Chuva</dt><dd>{{ (day?.precipitation ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) }} mm</dd></div>
              <div><dt>⏱️ Pico de UV</dt><dd>{{ peak ? `${String(peak.hour).padStart(2, "0")}h (${formatUv(peak.uv)})` : "—" }}</dd></div>
              <div><dt>🛡️ Proteção</dt><dd>{{ window_ ? `${window_.start} às ${window_.end}` : "Não necessária" }}</dd></div>
            </dl>
          </section>

          <section class="panel advice" :style="{ borderColor: displayCategory.color }">
            <div class="panel-head">
              <h2>Recomendações de proteção</h2>
              <span class="level-pill" :style="{ background: displayCategory.color }">{{ displayCategory.label }} · UV {{ displayCategory.range }}</span>
            </div>
            <p class="advice-main">{{ displayCategory.exposure }}</p>
            <div class="advice-grid">
              <div class="advice-box"><span class="muted small">Protetor indicado</span><strong>{{ displayCategory.spf }}</strong></div>
              <div class="advice-box">
                <span class="muted small">Tempo até queimar (pele clara)*</span>
                <strong>{{ burn ? `~${burn} min` : "Baixo risco" }}</strong>
              </div>
            </div>
            <ul class="tips">
              <li v-for="tip in displayCategory.tips" :key="tip">{{ tip }}</li>
            </ul>
            <p class="muted tiny">*Estimativa didática; varia com o tipo de pele, altitude e reflexo (areia, neve, água).</p>
          </section>
        </div>

        <UvChart :points="hours" :current-hour="currentHour" />

        <section class="panel scale" aria-labelledby="scale-title">
          <h2 id="scale-title">Escala global de índice UV (OMS)</h2>
          <div class="scale-grid">
            <div v-for="lvl in UV_LEVEL_ORDER" :key="lvl" class="scale-item" :style="{ borderTopColor: UV_CATEGORIES[lvl].color }">
              <strong :style="{ color: UV_CATEGORIES[lvl].color }">{{ UV_CATEGORIES[lvl].range }}</strong>
              <span>{{ UV_CATEGORIES[lvl].label }}</span>
              <small class="muted">{{ UV_CATEGORIES[lvl].spf }}</small>
            </div>
          </div>
        </section>
      </template>
    </main>

    <footer class="footer">
      <div class="container">
        Dados: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · classificação conforme a OMS. Projeto de portfólio em Vue 3 + TypeScript.
      </div>
    </footer>
  </div>
</template>
