<script setup lang="ts">
import { computed } from "vue";
import type { HourPoint } from "../types/uv";
import { buildChart, classifyUv, formatUv } from "../utils/uv";

const props = defineProps<{ points: HourPoint[]; currentHour?: number | null }>();

const chart = computed(() => buildChart(props.points));
const bands = computed(() => {
  const c = chart.value;
  const yFor = (v: number) => c.yTicks.find((t) => t.value === v)?.y;
  const top = 14;
  const bottom = c.height - 28;
  const defs = [
    { from: 0, to: 3, color: "#22c55e" },
    { from: 3, to: 6, color: "#eab308" },
    { from: 6, to: 8, color: "#f97316" },
    { from: 8, to: 11, color: "#ef4444" },
    { from: 11, to: c.maxUv, color: "#a855f7" },
  ];
  return defs.map((b) => {
    const yTop = b.to >= c.maxUv ? top : (yFor(b.to) ?? top);
    const yBottom = b.from === 0 ? bottom : (yFor(b.from) ?? bottom);
    return { ...b, y: yTop, h: Math.max(0, yBottom - yTop) };
  });
});
const nowPoint = computed(() => (props.currentHour === null || props.currentHour === undefined ? null : chart.value.points.find((p) => p.hour === props.currentHour) ?? null));
</script>

<template>
  <section class="panel" aria-labelledby="uv-chart-title">
    <div class="panel-head">
      <h2 id="uv-chart-title">Curva horária do índice UV</h2>
      <span class="muted small">Escala OMS</span>
    </div>
    <p v-if="!points.length" class="muted">Sem dados horários para este dia.</p>
    <svg v-else class="uv-chart" :viewBox="`0 0 ${chart.width} ${chart.height}`" role="img" aria-label="Curva horária do índice UV ao longo do dia">
      <defs>
        <linearGradient id="uvArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f97316" stop-opacity="0.55" />
          <stop offset="100%" stop-color="#facc15" stop-opacity="0.05" />
        </linearGradient>
      </defs>
      <rect v-for="b in bands" :key="b.from" x="34" :y="b.y" :width="chart.width - 46" :height="b.h" :fill="b.color" opacity="0.08" />
      <g v-for="t in chart.yTicks" :key="t.value">
        <line x1="34" :x2="chart.width - 12" :y1="t.y" :y2="t.y" class="grid-line" />
        <text x="28" :y="t.y + 4" text-anchor="end" class="axis-label">{{ t.value }}</text>
      </g>
      <path :d="chart.area" fill="url(#uvArea)" />
      <path :d="chart.line" class="uv-line" />
      <g v-for="p in chart.points" :key="p.hour">
        <circle v-if="p.uv > 0" :cx="p.x" :cy="p.y" r="3" :fill="classifyUv(p.uv).color">
          <title>{{ String(p.hour).padStart(2, "0") }}h — UV {{ formatUv(p.uv) }} ({{ classifyUv(p.uv).label }})</title>
        </circle>
        <text v-if="p.hour % 3 === 0" :x="p.x" :y="chart.height - 8" text-anchor="middle" class="axis-label">{{ String(p.hour).padStart(2, "0") }}h</text>
      </g>
      <g v-if="nowPoint">
        <line :x1="nowPoint.x" :x2="nowPoint.x" y1="14" :y2="chart.height - 28" class="now-line" />
        <text :x="nowPoint.x" y="11" text-anchor="middle" class="now-label">agora</text>
      </g>
    </svg>
  </section>
</template>
