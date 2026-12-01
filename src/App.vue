<template>
  <router-view v-if="ready" />
  <div v-else class="boot column flex-center q-pa-lg text-center">
    <q-icon name="fitness_center" color="primary" size="56px" />
    <div class="text-h6 text-weight-bold q-mt-sm">Gym Work</div>
    <q-spinner-dots color="primary" size="40px" class="q-mt-lg" />
    <template v-if="slow">
      <div class="text-body2 q-mt-md boot-text">
        Conectando ao servidor. Na primeira abertura do dia ele pode levar até 2 minutos para
        acordar.
      </div>
      <q-btn
        v-if="canStartOffline"
        flat
        no-caps
        color="primary"
        icon="cloud_off"
        label="Abrir sem esperar"
        class="q-mt-md"
        @click="startOffline"
      />
      <div v-if="canStartOffline" class="text-caption text-grey q-mt-xs boot-text">
        Você vê o treino salvo no aparelho e registra séries; tudo é enviado quando a conexão voltar.
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

/** Depois disso a tela inicial explica a espera e oferece abrir sem conexão. */
const SLOW_START_MS = 4000

const router = useRouter()
const auth = useAuthStore()

// A primeira navegação espera a sessão ser restaurada; até lá a tela não fica vazia
const ready = ref(false)
const slow = ref(false)
const canStartOffline = ref(false)

const slowTimer = setTimeout(() => {
  slow.value = true
  canStartOffline.value = auth.hasSavedUser()
}, SLOW_START_MS)

void router.isReady().finally(() => {
  ready.value = true
  clearTimeout(slowTimer)
})

onBeforeUnmount(() => clearTimeout(slowTimer))

function startOffline() {
  if (!auth.startOffline()) canStartOffline.value = false
}
</script>

<style scoped>
.boot {
  min-height: 100vh;
  min-height: 100dvh;
}
.boot-text {
  max-width: 320px;
}
</style>
