<script setup lang="ts">
import { computed } from 'vue'
import type { MeasurementType } from '@/types/assessment'
import { MEASUREMENT_TYPES } from '@/utils/labels'
import { measurementGuide } from '@/utils/measurementGuide'

/**
 * Silhueta de frente com a faixa da fita na medida escolhida (as outras aparecem apagadas).
 * O lado direito do corpo fica à esquerda de quem olha.
 */
const props = defineProps<{ type: MeasurementType }>()

// Metade esquerda (de quem olha) do contorno; a outra metade é o espelho em x = 120
const HALF =
  'M120,62 L110,62 L110,80 L82,88 L66,95 L58,112 L52,150 L47,190 L43,230 L40,268 L37,284 ' +
  'L35,302 L47,304 L51,286 L55,268 L60,230 L64,192 L70,150 L76,124 L80,150 L84,180 L88,205 ' +
  'L84,230 L80,255 L79,282 L81,320 L85,350 L83,380 L87,420 L84,432 L110,432 L108,420 ' +
  'L111,380 L113,350 L115,300 L120,272 Z'

const others = computed(() => MEASUREMENT_TYPES.filter((t) => t !== props.type))
const band = (type: MeasurementType) => measurementGuide[type].band
</script>

<template>
  <svg
    viewBox="0 0 240 440"
    class="body-figure"
    role="img"
    :aria-label="`Silhueta indicando onde medir`"
  >
    <g class="body">
      <circle cx="120" cy="38" r="23" />
      <path :d="HALF" />
      <path :d="HALF" transform="translate(240 0) scale(-1 1)" />
    </g>
    <circle cx="120" cy="226" r="2.2" class="navel" />

    <ellipse
      v-for="t in others"
      :key="t"
      :cx="(band(t).x1 + band(t).x2) / 2"
      :cy="band(t).y"
      :rx="(band(t).x2 - band(t).x1) / 2"
      ry="3.5"
      class="band band--other"
    />
    <ellipse
      :cx="(band(type).x1 + band(type).x2) / 2"
      :cy="band(type).y"
      :rx="(band(type).x2 - band(type).x1) / 2 + 2"
      ry="5"
      class="band band--active"
    />

    <text x="28" y="436" class="side">direito</text>
    <text x="212" y="436" class="side" text-anchor="end">esquerdo</text>
  </svg>
</template>

<style scoped>
.body-figure {
  display: block;
  width: 100%;
  max-width: 170px;
  height: auto;
  margin: 0 auto;
}
.body {
  fill: var(--app-muted);
  opacity: 0.35;
}
.navel {
  fill: var(--app-on-surface);
  opacity: 0.5;
}
.band {
  fill: none;
}
.band--other {
  stroke: var(--app-on-surface);
  stroke-width: 1;
  stroke-dasharray: 3 3;
  opacity: 0.25;
}
.band--active {
  stroke: var(--q-primary);
  stroke-width: 3.5;
}
.side {
  font-size: 11px;
  fill: var(--app-muted);
}
</style>
