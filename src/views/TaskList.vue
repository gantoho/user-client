<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWebSocket } from '../composables/useWebSocket'

const router = useRouter()
const { 
  connected, 
  tasks, 
  statusMessage,
  getTasks, 
  formatDate, 
  isUpcoming,
  requestNotificationPermission
} = useWebSocket()

const showNotificationPopup = ref(false)
const notificationTask = ref<{
  id: string
  title: string
  description: string
} | null>(null)

const getShortId = (taskId: string) => {
  return taskId.slice(0, 8)
}

const openTaskDetail = (taskId: string) => {
  router.push({ name: 'task-detail', params: { id: getShortId(taskId) } })
}

const handleTaskNotification = (event: CustomEvent) => {
  const { id, title, description } = event.detail
  notificationTask.value = { id, title, description }
  showNotificationPopup.value = true
}

const closeNotificationPopup = () => {
  showNotificationPopup.value = false
  notificationTask.value = null
}

const goToTask = () => {
  if (notificationTask.value) {
    router.push({ name: 'task-detail', params: { id: getShortId(notificationTask.value.id) } })
  }
  closeNotificationPopup()
}

const testNotification = async () => {
  console.log('[Test] Testing notification...')
  console.log('[Test] Notification.permission:', Notification.permission)
  
  if (Notification.permission !== 'granted') {
    const permission = await Notification.requestPermission()
    console.log('[Test] Permission request result:', permission)
    if (permission !== 'granted') {
      alert('请允许通知权限')
      return
    }
  }
  
  const notification = new Notification('🔔 测试通知', {
    body: '这是一条测试通知消息，如果您看到此弹窗，说明通知功能正常！',
    icon: '/favicon.ico',
    tag: 'test-notification',
    requireInteraction: true
  })
  
  notification.onshow = () => {
    console.log('[Test] Notification shown!')
  }
  
  notification.onerror = (e) => {
    console.error('[Test] Notification error:', e)
  }
  
  notification.onclick = () => {
    console.log('[Test] Notification clicked!')
    window.focus()
    notification.close()
  }
}

onMounted(() => {
  window.addEventListener('task-notification', handleTaskNotification as EventListener)
})

onUnmounted(() => {
  window.removeEventListener('task-notification', handleTaskNotification as EventListener)
})
</script>

<template>
  <div class="user-panel">
    <header>
      <h1>📱 任务接收端</h1>
      <div class="status" :class="{ connected: connected }">
        {{ connected ? '🟢 已连接' : '🔴 未连接' }}
      </div>
    </header>

    <main>
      <section class="tasks-section">
        <div class="section-header">
          <h2>我的任务</h2>
          <div class="header-buttons">
            <button @click="testNotification" class="btn-test">
              测试通知
            </button>
            <button @click="getTasks" :disabled="!connected" class="btn-refresh">
              刷新
            </button>
          </div>
        </div>
        
        <div v-if="statusMessage && !connected" class="status-message">
          {{ statusMessage }}
        </div>
        
        <div class="tasks-list">
          <div v-if="tasks.length === 0" class="no-tasks">
            <div class="empty-icon">📭</div>
            <p>暂无任务</p>
          </div>
          
          <div 
            v-for="task in tasks" 
            :key="task.id" 
            class="task-card"
            :class="{ 
              notified: task.notified,
              upcoming: isUpcoming(task.notify_time) && !task.notified
            }"
            @click="openTaskDetail(task.id)"
          >
            <div class="task-header">
              <h3>{{ task.title }}</h3>
              <span class="task-status" :class="{ notified: task.notified }">
                {{ task.notified ? '✓ 已完成' : '⏳ 待处理' }}
              </span>
            </div>
            
            <p class="task-description">{{ task.description }}</p>
            
            <div class="task-footer">
              <div class="notify-info">
                <span class="notify-label">通知时间:</span>
                <span class="notify-time" :class="{ upcoming: isUpcoming(task.notify_time) && !task.notified }">
                  {{ formatDate(task.notify_time) }}
                </span>
              </div>
              
              <div v-if="isUpcoming(task.notify_time) && !task.notified" class="upcoming-badge">
                ⏰ 即将到期
              </div>
            </div>
            <div class="click-hint">点击查看详情 →</div>
          </div>
        </div>
      </section>

      <section class="stats-section">
        <h2>任务统计</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-number">{{ tasks.length }}</div>
            <div class="stat-label">总任务</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">{{ tasks.filter(t => !t.notified).length }}</div>
            <div class="stat-label">待处理</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">{{ tasks.filter(t => t.notified).length }}</div>
            <div class="stat-label">已完成</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">{{ tasks.filter(t => isUpcoming(t.notify_time) && !t.notified).length }}</div>
            <div class="stat-label">即将到期</div>
          </div>
        </div>
      </section>
    </main>

    <Teleport to="body">
      <Transition name="popup">
        <div v-if="showNotificationPopup" class="notification-popup-overlay" @click="closeNotificationPopup">
          <div class="notification-popup" @click.stop>
            <div class="popup-icon">🔔</div>
            <h2 class="popup-title">任务提醒</h2>
            <div v-if="notificationTask" class="popup-content">
              <h3>{{ notificationTask.title }}</h3>
              <p>{{ notificationTask.description || '任务时间已到' }}</p>
            </div>
            <div class="popup-actions">
              <button class="btn-close" @click="closeNotificationPopup">关闭</button>
              <button class="btn-view" @click="goToTask">查看详情</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.user-panel {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #0d1117;
  min-height: 100vh;
  color: #c9d1d9;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 2px solid #30363d;
}

h1 {
  margin: 0;
  color: #f0f6fc;
}

.status {
  padding: 8px 16px;
  border-radius: 20px;
  background: #da3633;
  color: #fff;
  font-weight: 500;
}

.status.connected {
  background: #238636;
  color: #fff;
}

main {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 30px;
}

@media (max-width: 768px) {
  main {
    grid-template-columns: 1fr;
  }
}

section {
  background: #161b22;
  padding: 24px;
  border-radius: 12px;
  border: 1px solid #30363d;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

h2 {
  margin: 0;
  color: #f0f6fc;
}

.header-buttons {
  display: flex;
  gap: 10px;
}

.btn-test {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: #f0883e;
  color: #0d1117;
  cursor: pointer;
  font-weight: 600;
  transition: background 0.2s;
}

.btn-test:hover {
  background: #d4731a;
}

.btn-refresh {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: #1f6feb;
  color: white;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-refresh:hover:not(:disabled) {
  background: #388bfd;
}

.btn-refresh:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.status-message {
  padding: 12px;
  background: #341a00;
  border-radius: 8px;
  color: #ffab70;
  margin-bottom: 16px;
  border: 1px solid #30363d;
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.no-tasks {
  text-align: center;
  padding: 60px 20px;
  color: #8b949e;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.task-card {
  background: #0d1117;
  padding: 20px;
  border-radius: 12px;
  border-left: 4px solid #238636;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  transition: transform 0.2s, box-shadow 0.2s;
  cursor: pointer;
}

.task-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.4);
}

.task-card.notified {
  border-left-color: #6e7681;
  opacity: 0.7;
}

.task-card.upcoming {
  border-left-color: #f0883e;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 2px 8px rgba(240, 136, 62, 0.3);
  }
  50% {
    box-shadow: 0 2px 20px rgba(240, 136, 62, 0.5);
  }
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.task-header h3 {
  margin: 0;
  color: #f0f6fc;
  font-size: 18px;
}

.task-status {
  padding: 4px 12px;
  border-radius: 12px;
  background: #341a00;
  color: #ffab70;
  font-size: 12px;
  font-weight: 500;
}

.task-status.notified {
  background: #0d2815;
  color: #3fb950;
}

.task-description {
  color: #8b949e;
  margin: 0 0 16px 0;
  line-height: 1.6;
}

.task-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.notify-info {
  display: flex;
  gap: 8px;
  align-items: center;
}

.notify-label {
  color: #6e7681;
  font-size: 14px;
}

.notify-time {
  color: #8b949e;
  font-size: 14px;
}

.notify-time.upcoming {
  color: #f0883e;
  font-weight: 600;
}

.upcoming-badge {
  padding: 4px 12px;
  border-radius: 12px;
  background: #f0883e;
  color: #0d1117;
  font-size: 12px;
  font-weight: 600;
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

.click-hint {
  text-align: right;
  color: #58a6ff;
  font-size: 12px;
  margin-top: 8px;
  opacity: 0.7;
}

.task-card:hover .click-hint {
  opacity: 1;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.stat-card {
  background: #0d1117;
  padding: 20px;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  border: 1px solid #30363d;
}

.stat-number {
  font-size: 32px;
  font-weight: 700;
  color: #f0f6fc;
  margin-bottom: 4px;
}

.stat-label {
  color: #8b949e;
  font-size: 14px;
}

.notification-popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.notification-popup {
  background: linear-gradient(135deg, #1a1f2e 0%, #161b22 100%);
  border-radius: 20px;
  padding: 40px;
  max-width: 420px;
  width: 90%;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  border: 2px solid #f0883e;
  animation: popup-bounce 0.5s ease;
}

@keyframes popup-bounce {
  0% {
    transform: scale(0.5);
    opacity: 0;
  }
  50% {
    transform: scale(1.05);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.popup-icon {
  font-size: 64px;
  margin-bottom: 20px;
  animation: ring 0.5s ease infinite alternate;
}

@keyframes ring {
  0% {
    transform: rotate(-10deg);
  }
  100% {
    transform: rotate(10deg);
  }
}

.popup-title {
  color: #f0883e;
  margin: 0 0 24px 0;
  font-size: 28px;
}

.popup-content {
  margin-bottom: 30px;
}

.popup-content h3 {
  color: #f0f6fc;
  margin: 0 0 12px 0;
  font-size: 22px;
}

.popup-content p {
  color: #8b949e;
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
}

.popup-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.btn-close {
  padding: 12px 32px;
  border: 2px solid #30363d;
  border-radius: 10px;
  background: transparent;
  color: #8b949e;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-close:hover {
  background: #30363d;
  color: #f0f6fc;
}

.btn-view {
  padding: 12px 32px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #f0883e 0%, #d4731a 100%);
  color: #0d1117;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-view:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(240, 136, 62, 0.4);
}

.popup-enter-active,
.popup-leave-active {
  transition: opacity 0.3s ease;
}

.popup-enter-from,
.popup-leave-to {
  opacity: 0;
}
</style>