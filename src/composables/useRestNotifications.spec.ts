import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const service = vi.hoisted(() => ({
  config: vi.fn(),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
  scheduleRest: vi.fn(),
  cancelRest: vi.fn(),
}))
vi.mock('@/services/push.service', () => ({ pushService: service }))

const ENDPOINT = 'https://web.push.apple.com/abc'
const subscription = {
  endpoint: ENDPOINT,
  toJSON: () => ({ endpoint: ENDPOINT, keys: { p256dh: 'p256', auth: 'auth' } }),
  unsubscribe: vi.fn(async () => true),
}
const shown: { title: string; options: NotificationOptions }[] = []
const closed: string[] = []
const registration = {
  pushManager: {
    getSubscription: vi.fn(async () => subscription as unknown as PushSubscription | null),
    subscribe: vi.fn(async () => subscription),
  },
  showNotification: vi.fn(async (title: string, options: NotificationOptions) => {
    shown.push({ title, options })
  }),
  getNotifications: vi.fn(async ({ tag }: { tag: string }) => [{ close: () => closed.push(tag) }]),
}

function notFound() {
  return new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 404,
    statusText: 'Not Found',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  })
}

async function load() {
  vi.resetModules()
  return import('./useRestNotifications')
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('aviso de fim do descanso', () => {
  beforeEach(() => {
    localStorage.clear()
    shown.length = 0
    closed.length = 0
    Object.values(service).forEach((fn) => fn.mockReset().mockResolvedValue(undefined))
    vi.stubGlobal('Notification', {
      permission: 'granted',
      requestPermission: vi.fn(async () => 'granted'),
    })
    vi.stubGlobal('PushManager', class {})
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { ready: Promise.resolve(registration) },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('desligado, o cronômetro não chama a API', async () => {
    const { restNotifications } = await load()
    restNotifications.restScheduled(Date.now() + 60_000, 'Supino')
    restNotifications.restCleared()
    await flush()

    expect(service.scheduleRest).not.toHaveBeenCalled()
    expect(service.cancelRest).not.toHaveBeenCalled()
    expect(shown).toHaveLength(0)
  })

  it('ao ativar inscreve o aparelho e o descanso agenda o aviso', async () => {
    const { useRestNotifications, restNotifications } = await load()
    await useRestNotifications().enable('BPublicKey')
    expect(service.subscribe).toHaveBeenCalledWith({
      endpoint: ENDPOINT,
      keys: { p256dh: 'p256', auth: 'auth' },
    })
    expect(JSON.parse(localStorage.getItem('gymwork.restPush')!)).toMatchObject({ enabled: true })

    const endsAt = new Date('2026-12-01T14:32:00').getTime()
    restNotifications.restScheduled(endsAt, 'Supino reto')
    await flush()

    expect(service.scheduleRest).toHaveBeenCalledWith(ENDPOINT, new Date(endsAt), 'Supino reto')
    expect(shown).toHaveLength(1)
    expect(shown[0]!.title).toBe('Descanso até 14:32:00')
    expect(shown[0]!.options).toMatchObject({ tag: 'rest', silent: true })

    restNotifications.restCleared()
    await flush()
    expect(service.cancelRest).toHaveBeenCalled()
    expect(closed).toEqual(expect.arrayContaining(['rest', 'rest-end']))
  })

  it('se o servidor esqueceu o aparelho, inscreve de novo e reagenda', async () => {
    localStorage.setItem('gymwork.restPush', JSON.stringify({ enabled: true, lockScreen: false }))
    service.scheduleRest.mockRejectedValueOnce(notFound()).mockResolvedValueOnce(undefined)
    const { restNotifications } = await load()

    restNotifications.restScheduled(Date.now() + 90_000, 'Remada')
    await flush()
    await flush()

    expect(service.subscribe).toHaveBeenCalledTimes(1)
    expect(service.scheduleRest).toHaveBeenCalledTimes(2)
    expect(shown).toHaveLength(0)
  })

  it('permissão negada vira mensagem para liberar nos Ajustes', async () => {
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: vi.fn(async () => 'denied'),
    })
    const { useRestNotifications } = await load()

    await expect(useRestNotifications().enable('BPublicKey')).rejects.toThrow('Ajustes')
    expect(service.subscribe).not.toHaveBeenCalled()
  })
})
