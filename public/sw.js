const SW_VERSION = 'v1.0.2'

self.addEventListener('install', (event) => {
  console.log('[SW] Installing, version:', SW_VERSION)
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  console.log('[SW] Activated, version:', SW_VERSION)
  event.waitUntil(self.clients.claim())
})

self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked')
  console.log('[SW] Notification data:', event.notification.data)
  
  event.notification.close()
  
  const taskId = event.notification.data?.taskId
  const shortId = taskId ? taskId.slice(0, 8) : null
  
  console.log('[SW] Task ID:', taskId, 'Short ID:', shortId)
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      console.log('[SW] Found clients:', clientList.length)
      
      for (const client of clientList) {
        console.log('[SW] Client URL:', client.url)
        if (client.url.includes('localhost') || client.url.includes('127.0.0.1')) {
          console.log('[SW] Focusing existing client')
          client.focus()
          if (shortId) {
            console.log('[SW] Posting navigate message for task:', shortId)
            client.postMessage({
              type: 'NAVIGATE_TO_TASK',
              taskId: taskId,
              shortId: shortId
            })
          }
          return
        }
      }
      
      if (self.clients.openWindow) {
        const url = shortId ? `/#/task/${shortId}` : '/'
        console.log('[SW] Opening new window:', url)
        return self.clients.openWindow(url)
      }
    })
  )
})

self.addEventListener('message', (event) => {
  console.log('[SW] Received message:', event.data)
})

self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json()
    const options = {
      body: data.body,
      icon: '/favicon.ico',
      tag: data.tag,
      requireInteraction: true,
      data: data.data
    }
    
    event.waitUntil(
      self.registration.showNotification(data.title, options)
    )
  }
})