/* global self, clients */
/**
 * Notificações do Gym Work, importado pelo service worker gerado (vite.config.ts, workbox.importScripts).
 * Recebe o aviso de fim do descanso enviado pela API, que chega mesmo com o celular bloqueado.
 */

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'Gym Work'
  const tag = data.tag || 'gymwork'

  event.waitUntil(
    (async () => {
      // tira a "Descanso até 14:32" da tela de bloqueio: a de agora toca e vibra
      if (data.type === 'rest-end') {
        const open = await self.registration.getNotifications({ tag: 'rest' })
        open.forEach((notification) => notification.close())
      }
      await self.registration.showNotification(title, {
        body: data.body || '',
        tag,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        // Android vibra com este padrão; no iPhone vale a vibração padrão das notificações
        vibrate: [300, 150, 300],
        requireInteraction: false,
        data: { url: data.url || '/' },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    (async () => {
      const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = windows.find((client) => 'focus' in client)
      if (existing) {
        await existing.focus()
        return
      }
      await clients.openWindow(url)
    })(),
  )
})
