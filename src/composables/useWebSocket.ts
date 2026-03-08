import { ref, readonly } from 'vue'
import type { Ref } from 'vue'

export interface Task {
  id: string
  title: string
  description: string
  notify_time: string
  created_at: string
  notified: boolean
}

const ws: Ref<WebSocket | null> = ref(null)
const connected: Ref<boolean> = ref(false)
const tasks: Ref<Task[]> = ref([])
const statusMessage: Ref<string> = ref('')
const currentTask: Ref<Task | null> = ref(null)

export function useWebSocket() {
  const checkNotificationSupport = (): boolean => {
    if (!('Notification' in window)) {
      console.warn('[WS] This browser does not support notifications')
      return false
    }
    return true
  }

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (!checkNotificationSupport()) {
      return false
    }
    
    console.log('[WS] Current permission:', Notification.permission)
    
    if (Notification.permission === 'granted') {
      return true
    }
    
    if (Notification.permission === 'denied') {
      console.warn('[WS] Notification permission denied')
      return false
    }
    
    const permission = await Notification.requestPermission()
    console.log('[WS] Permission request result:', permission)
    return permission === 'granted'
  }

  const showSystemNotification = (title: string, body: string, taskId: string) => {
    console.log('[WS] showSystemNotification called')
    console.log('[WS] Title:', title)
    console.log('[WS] Body:', body)
    console.log('[WS] TaskId:', taskId)
    console.log('[WS] Permission:', Notification.permission)
    
    if (!checkNotificationSupport()) {
      return
    }
    
    if (Notification.permission !== 'granted') {
      console.warn('[WS] No permission to show notification')
      return
    }

    const options: NotificationOptions = {
      body: body,
      icon: '/favicon.ico',
      tag: taskId,
      requireInteraction: true
    }
    
    try {
      const notification = new Notification(title, options)
      
      notification.onshow = () => {
        console.log('[WS] Notification displayed successfully')
      }
      
      notification.onerror = (e) => {
        console.error('[WS] Notification error:', e)
      }
      
      notification.onclick = () => {
        console.log('[WS] Notification clicked')
        window.focus()
        const shortId = taskId.slice(0, 8)
        window.location.hash = `/task/${shortId}`
        notification.close()
      }
      
      playNotificationSound()
      
    } catch (error) {
      console.error('[WS] Failed to create notification:', error)
    }
  }

  const connectWebSocket = async () => {

    ws.value = new WebSocket('ws://rustsocket.ganto.cn')

    ws.value.onopen = () => {
      console.log('WebSocket connected')
      connected.value = true
      statusMessage.value = '已连接到服务器'
      
      const registerMsg = {
        Register: {
          client_type: 'User'
        }
      }
      ws.value?.send(JSON.stringify(registerMsg))
      
      setTimeout(() => {
        getTasks()
      }, 500)
    }

    ws.value.onmessage = (event) => {
      const message = JSON.parse(event.data)
      console.log('Received:', message)

      if (message.TaskList) {
        tasks.value = message.TaskList.tasks
      } else if (message.TaskDetail) {
        currentTask.value = message.TaskDetail.task
      } else if (message.TaskNotification) {
        showSystemNotification(
          `🔔 ${message.TaskNotification.title}`,
          message.TaskNotification.description || '任务时间已到',
          message.TaskNotification.id
        )
        
        window.dispatchEvent(new CustomEvent('task-notification', {
          detail: {
            id: message.TaskNotification.id,
            title: message.TaskNotification.title,
            description: message.TaskNotification.description
          }
        }))
        
        getTasks()
      } else if (message.TaskReminder) {
        showSystemNotification(
          `🔔 管理员提醒: ${message.TaskReminder.title}`,
          message.TaskReminder.description || '请尽快处理该任务',
          message.TaskReminder.id
        )
        
        window.dispatchEvent(new CustomEvent('task-notification', {
          detail: {
            id: message.TaskReminder.id,
            title: `管理员提醒: ${message.TaskReminder.title}`,
            description: message.TaskReminder.description || '请尽快处理该任务'
          }
        }))
        
        getTasks()
      } else if (message.Acknowledge) {
        statusMessage.value = '已连接到服务器'
      } else if (message.Error) {
        statusMessage.value = `错误: ${message.Error.message}`
      }
    }

    ws.value.onclose = () => {
      console.log('WebSocket disconnected')
      connected.value = false
      statusMessage.value = '连接已断开，正在尝试重连...'
      
      setTimeout(() => {
        connectWebSocket()
      }, 3000)
    }

    ws.value.onerror = (error) => {
      console.error('WebSocket error:', error)
      statusMessage.value = '连接错误'
    }
  }

  const getTasks = () => {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
      statusMessage.value = '未连接到服务器'
      return
    }

    const getTasksMsg = { GetTasks: null }
    ws.value.send(JSON.stringify(getTasksMsg))
  }

  const getTaskDetail = (shortId: string) => {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
      statusMessage.value = '未连接到服务器'
      return
    }

    const fullTask = tasks.value.find(t => t.id.startsWith(shortId))
    const taskId = fullTask ? fullTask.id : shortId

    const getDetailMsg = {
      GetTaskDetail: {
        task_id: taskId
      }
    }
    ws.value.send(JSON.stringify(getDetailMsg))
  }

  const playNotificationSound = () => {
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZURE')
      audio.play().catch(() => {})
    } catch (e) {}
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN')
  }

  const isUpcoming = (notifyTime: string) => {
    const now = new Date()
    const notify = new Date(notifyTime)
    const diff = notify.getTime() - now.getTime()
    return diff > 0 && diff <= 30 * 60 * 1000
  }

  const disconnectWebSocket = () => {
    if (ws.value) {
      ws.value.close()
    }
  }

  return {
    ws: readonly(ws),
    connected: readonly(connected),
    tasks: readonly(tasks),
    statusMessage: readonly(statusMessage),
    currentTask: readonly(currentTask),
    connectWebSocket,
    disconnectWebSocket,
    getTasks,
    getTaskDetail,
    formatDate,
    isUpcoming,
    requestNotificationPermission
  }
}
