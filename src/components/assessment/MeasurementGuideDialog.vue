<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import BodyMeasureFigure from './BodyMeasureFigure.vue'
import { getErrorMessage } from '@/services/api'
import { assessmentService } from '@/services/assessment.service'
import type { MeasurementReferences, MeasurementType } from '@/types/assessment'
import { MEASUREMENT_TYPES, measurementLabel } from '@/utils/labels'
import { generalMeasurementTips, measurementGuide } from '@/utils/measurementGuide'

/**
 * Guia de uma medida: onde fica na silhueta, como medir e o ponto de referência pessoal
 * ("3 cm acima do umbigo"), que aparece no formulário em toda avaliação.
 */
const props = defineProps<{ references: MeasurementReferences }>()
const emit = defineEmits<{ 'update:references': [value: MeasurementReferences] }>()
const open = defineModel<boolean>({ required: true })
const type = defineModel<MeasurementType>('type', { required: true })

const $q = useQuasar()
const note = ref('')
const saving = ref(false)

const index = computed(() => MEASUREMENT_TYPES.indexOf(type.value))
const guide = computed(() => measurementGuide[type.value])
const saved = computed(() => props.references[type.value] ?? '')
const changed = computed(() => note.value.trim() !== saved.value)

watch([type, open], () => (note.value = saved.value), { immediate: true })

function go(step: number) {
  const next = (index.value + step + MEASUREMENT_TYPES.length) % MEASUREMENT_TYPES.length
  type.value = MEASUREMENT_TYPES[next]!
}

async function saveNote() {
  saving.value = true
  try {
    emit('update:references', await assessmentService.saveReference(type.value, note.value.trim()))
    $q.notify({
      type: 'positive',
      message: note.value.trim() ? 'Referência salva' : 'Referência apagada',
    })
  } catch (e) {
    $q.notify({ type: 'negative', message: getErrorMessage(e) })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <q-dialog v-model="open" position="bottom">
    <q-card class="guide-card">
      <q-card-section class="row items-center no-wrap q-pb-none">
        <q-btn flat round dense icon="chevron_left" aria-label="Medida anterior" @click="go(-1)" />
        <div class="col text-center">
          <div class="text-subtitle1 text-weight-bold">{{ measurementLabel[type] }}</div>
          <div class="text-caption text-muted">
            {{ index + 1 }} de {{ MEASUREMENT_TYPES.length }}
          </div>
        </div>
        <q-btn flat round dense icon="chevron_right" aria-label="Próxima medida" @click="go(1)" />
        <q-btn v-close-popup flat round dense icon="close" aria-label="Fechar" class="q-ml-xs" />
      </q-card-section>

      <q-card-section class="row q-col-gutter-md items-center">
        <div class="col-5">
          <BodyMeasureFigure :type="type" />
        </div>
        <div class="col-7">
          <div class="text-weight-medium q-mb-xs">Onde</div>
          <div class="text-body2">{{ guide.how }}</div>
          <div class="text-weight-medium q-mt-sm q-mb-xs">Como</div>
          <div class="text-body2 text-muted">{{ guide.tip }}</div>
        </div>
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-input
          v-model="note"
          outlined
          dense
          maxlength="200"
          label="Minha referência"
          placeholder="Ex.: 3 cm acima do umbigo"
          hint="Aparece embaixo do campo em toda avaliação, para medir sempre no mesmo ponto."
        >
          <template #append>
            <q-btn
              flat
              dense
              no-caps
              color="primary"
              label="Salvar"
              :disable="!changed"
              :loading="saving"
              @click="saveNote"
            />
          </template>
        </q-input>
      </q-card-section>

      <q-expansion-item
        dense
        icon="tips_and_updates"
        label="Dicas para todas as medidas"
        class="q-mb-sm"
      >
        <ul class="tips q-mt-none text-body2">
          <li v-for="tip in generalMeasurementTips" :key="tip">{{ tip }}</li>
        </ul>
      </q-expansion-item>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.guide-card {
  width: 100%;
  max-width: 560px;
}
.tips {
  padding-left: 32px;
  padding-right: 16px;
}
.tips li + li {
  margin-top: 4px;
}
</style>
