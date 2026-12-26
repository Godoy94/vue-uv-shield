<script setup lang="ts">
import { computed } from "vue";
import { classifyUv, formatUv } from "../utils/uv";

const props = defineProps<{ uv: number; caption?: string }>();

const category = computed(() => classifyUv(props.uv));
const RADIUS = 80;
const CIRC = Math.PI * RADIUS; // semicírculo
const progress = computed(() => Math.min(1, Math.max(0, props.uv / 12)));
const dash = computed(() => `${(progress.value * CIRC).toFixed(1)} ${CIRC.toFixed(1)}`);
</script>

<template>
  <div class="gauge" role="img" :aria-label="`Índice UV ${formatUv(uv)}, nível ${category.label}`">
    <svg viewBox="0 0 200 118">
      <path d="M20 104 A80 80 0 0 1 180 104" class="gauge-track" />
      <path d="M20 104 A80 80 0 0 1 180 104" class="gauge-value" :stroke="category.color" :stroke-dasharray="dash" />
    </svg>
    <div class="gauge-text">
      <strong :style="{ color: category.color }">{{ formatUv(uv) }}</strong>
      <span class="gauge-level" :style="{ background: category.color }">{{ category.label }}</span>
      <small v-if="caption" class="muted">{{ caption }}</small>
    </div>
  </div>
</template>
