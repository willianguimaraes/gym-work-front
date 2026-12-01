import { ref } from 'vue'
import axios from 'axios'
import { pushService, type PushSubscriptionPayload } from '@/services/push.service'

/**
 * Aviso de fim do descanso por notificação (Web Push): vibra e toca mesmo com o celular bloqueado,
 * onde o cronômetro do app fica parado. A preferência é do aparelho (fica no localStorage), não da
 * conta: cada celular ativa a sua.
 *
 * No iPhone só funciona no app instalado na tela inicial (iOS 16.4+), não numa aba do Safari.
 */
const STORAGE_KEY = 'gymwork.restPush'
const REST_TAG = 'rest'
const REST_END_TAG = 'rest-end'

interface Prefs {
  enabled: boolean
  /** Notificação silenciosa "Descanso até 14:32" ao começar o descanso, visível na tela de bloqueio. */
  lockScreen: boolean
}

const prefs = ref<Prefs>(loadPrefs())

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw
      ? { enabled: false, lockScreen: true, ...(JSON.parse(raw) as Partial<Prefs>) }
      : defaults()
  } catch {
    return defaults()
  }
}

function defaults(): Prefs {
  return { enabled: false, lockScreen: true }
}

function savePrefs(next: Prefs) {
  prefs.value = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // armazenamento indisponível: vale só até fechar o app
  }
}

export type PushSupport = 'supported' | 'install-app' | 'unsupported'

export function pushSupport(): PushSupport {
  const hasApis =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  if (hasApis) return 'supported'
  // iPhone/iPad numa aba do Safari: só o app instalado na tela inicial recebe notificações
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
  return ios ? 'install-app' : 'unsupported'
}

function permission(): NotificationPermission {
  return 'Notification' in window ? Notification.permission : 'denied'
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  // sem service worker (modo dev) o ready nunca resolve: não espera para sempre
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000))
  return Promise.race([navigator.serviceWorker.ready, timeout])
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await registration()
  return reg ? reg.pushManager.getSubscription() : null
}

function toPayload(subscription: PushSubscription): PushSubscriptionPayload {
  const json = subscription.toJSON()
  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
  }
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function closeNotifications(...tags: string[]) {
  const reg = await registration()
  if (!reg) return
  for (const tag of tags) {
    const open = await reg.getNotifications({ tag })
    open.forEach((notification) => notification.close())
  }
}

function clockTime(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

/**
 * Ativa neste aparelho. Chamar direto do toque no botão: o iPhone só mostra o pedido de
 * permissão em resposta a um gesto do usuário.
 */
async function enable(publicKey: string): Promise<void> {
  const result = await Notification.requestPermission()
  if (result !== 'granted') {
    throw new Error(
      result === 'denied'
        ? 'Permissão negada. Libere em Ajustes > Notificações > Gym Work.'
        : 'Permissão não concedida.',
    )
  }
  const reg = await registration()
  if (!reg) throw new Error('Notificações só funcionam no app instalado.')
  let subscription: PushSubscription
  try {
    subscription =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(publicKey),
      }))
  } catch {
    throw new Error('O aparelho não permitiu ativar as notificações. Tente de novo.')
  }
  await pushService.subscribe(toPayload(subscription))
  savePrefs({ ...prefs.value, enabled: true })
}

async function disable(): Promise<void> {
  savePrefs({ ...prefs.value, enabled: false })
  const subscription = await currentSubscription()
  if (!subscription) return
  await pushService.unsubscribe(subscription.endpoint).catch(() => undefined)
  await subscription.unsubscribe().catch(() => false)
}

function setLockScreen(lockScreen: boolean) {
  savePrefs({ ...prefs.value, lockScreen })
}

/** Agenda o aviso no servidor; se ele não conhece mais o aparelho, inscreve de novo e repete. */
async function scheduleOnServer(endsAt: Date, label: string) {
  const subscription = await currentSubscription()
  if (!subscription) return
  try {
    await pushService.scheduleRest(subscription.endpoint, endsAt, label)
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error
    await pushService.subscribe(toPayload(subscription))
    await pushService.scheduleRest(subscription.endpoint, endsAt, label)
  }
}

/** Descanso começou ou mudou (+15 s): agenda o aviso e mostra a hora de volta. */
function restScheduled(endsAt: number, label: string) {
  if (!prefs.value.enabled || permission() !== 'granted') return
  const end = new Date(endsAt)
  void scheduleOnServer(end, label).catch(() => undefined)
  if (!prefs.value.lockScreen) return
  void (async () => {
    const reg = await registration()
    await closeNotifications(REST_END_TAG)
    await reg?.showNotification(`Descanso até ${clockTime(end)}`, {
      body: label ? `Próxima série: ${label}` : 'Toque para voltar ao treino',
      tag: REST_TAG,
      silent: true,
      icon: '/icons/icon-192.png',
      data: { url: location.pathname },
    })
  })().catch(() => undefined)
}

/** Descanso pulado, encerrado ou confirmado: cancela o aviso e limpa a tela de bloqueio. */
function restCleared() {
  if (!prefs.value.enabled) return
  void pushService.cancelRest().catch(() => undefined)
  void closeNotifications(REST_TAG, REST_END_TAG).catch(() => undefined)
}

/** Aviso de teste em alguns segundos, para conferir com o celular bloqueado. */
async function test(seconds: number): Promise<void> {
  await scheduleOnServer(new Date(Date.now() + seconds * 1000), 'Teste do aviso')
}

export function useRestNotifications() {
  return {
    prefs,
    support: pushSupport,
    permission,
    enable,
    disable,
    setLockScreen,
    test,
  }
}

export const restNotifications = { restScheduled, restCleared }
