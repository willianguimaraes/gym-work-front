import { api } from './api'

export interface PushConfig {
  enabled: boolean
  publicKey: string | null
}

/** Mesmo formato de PushSubscription.toJSON() do navegador. */
export interface PushSubscriptionPayload {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

/** Notificações do aparelho (Web Push): aviso de fim do descanso com o celular bloqueado. */
export const pushService = {
  async config(): Promise<PushConfig> {
    const { data } = await api.get<PushConfig>('/api/push/config')
    return data
  },

  async subscribe(subscription: PushSubscriptionPayload): Promise<void> {
    await api.put('/api/push/subscription', subscription)
  },

  async unsubscribe(endpoint: string): Promise<void> {
    await api.delete('/api/push/subscription', { data: { endpoint } })
  },

  async scheduleRest(endpoint: string, endsAt: Date, label: string): Promise<void> {
    await api.put('/api/push/rest-alarm', {
      endpoint,
      endsAt: endsAt.toISOString(),
      label: label.slice(0, 120),
    })
  },

  async cancelRest(): Promise<void> {
    await api.delete('/api/push/rest-alarm')
  },
}
