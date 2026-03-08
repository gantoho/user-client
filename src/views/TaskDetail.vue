<script setup lang="ts">
import { onMounted, watch, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useWebSocket } from '../composables/useWebSocket'

const router = useRouter()
const route = useRoute()
const { 
  connected, 
  tasks, 
  currentTask,
  statusMessage,
  connectWebSocket, 
  disconnectWebSocket, 
  getTaskDetail, 
  formatDate, 
  isUpcoming 
} = useWebSocket()

const props = defineProps<{
  id: string
}>()

const task = computed(() => {
  if (currentTask.value && currentTask.value.id.startsWith(props.id)) {
    return currentTask.value
  }
  return tasks.value.find(t => t.id.startsWith(props.id)) || null
})

const goBack = () => {
  router.push({ name: 'task-list' })
}

onMounted(() => {
  if (!task.value) {
    getTaskDetail(props.id)
  }
})

watch(() => props.id, (newId) => {
  if (newId && !task.value) {
    getTaskDetail(newId)
  }
})
</script>

<template>
  <div class="task-detail-page">
    <header>
      <button @click="goBack" class="btn-back">
        ← 返回列表
      </button>
      <div class="status" :class="{ connected: connected }">
        {{ connected ? '🟢 已连接' : '🔴 未连接' }}
      </div>
    </header>

    <main v-if="task">
      <div class="task-detail-card">
        <div class="task-header">
          <h1>{{ task.title }}</h1>
          <span class="task-status" :class="{ notified: task.notified }">
            {{ task.notified ? '✓ 已通知' : '⏳ 待通知' }}
          </span>
        </div>

        <div class="task-meta">
          <div class="meta-item">
            <span class="meta-label">任务ID</span>
            <span class="meta-value">#{{ task.id.slice(0, 8) }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">创建时间</span>
            <span class="meta-value">{{ formatDate(task.created_at) }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">通知时间</span>
            <span class="meta-value" :class="{ upcoming: isUpcoming(task.notify_time) && !task.notified }">
              {{ formatDate(task.notify_time) }}
            </span>
          </div>
        </div>

        <div v-if="isUpcoming(task.notify_time) && !task.notified" class="upcoming-alert">
          ⏰ 此任务即将到期！
        </div>

        <div class="task-description-section">
          <h2>任务描述</h2>
          <div class="description-content">
            {{ task.description || '暂无描述' }}
          </div>
        </div>

        <div class="task-timeline">
          <h2>时间线</h2>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-dot created"></div>
              <div class="timeline-content">
                <div class="timeline-title">任务创建</div>
                <div class="timeline-time">{{ formatDate(task.created_at) }}</div>
              </div>
            </div>
            <div class="timeline-item">
              <div class="timeline-dot" :class="{ active: task.notified }"></div>
              <div class="timeline-content">
                <div class="timeline-title">{{ task.notified ? '已通知' : '待通知' }}</div>
                <div class="timeline-time">{{ formatDate(task.notify_time) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <main v-else class="loading">
      <div class="spinner"></div>
      <p>加载中...</p>
    </main>
  </div>
</template>

<style scoped>
.task-detail-page {
  max-width: 900px;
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

.btn-back {
  padding: 10px 20px;
  border: 1px solid #30363d;
  border-radius: 8px;
  background: transparent;
  color: #c9d1d9;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-back:hover {
  background: #21262d;
  border-color: #58a6ff;
  color: #58a6ff;
}

.status {
  padding: 8px 16px;
  border-radius: 20px;
  background: #da3633;
  color: #fff;
  font-weight: 500;
  font-size: 14px;
}

.status.connected {
  background: #238636;
  color: #fff;
}

.task-detail-card {
  background: #161b22;
  border-radius: 12px;
  border: 1px solid #30363d;
  overflow: hidden;
}

.task-header {
  padding: 24px;
  border-bottom: 1px solid #30363d;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.task-header h1 {
  margin: 0;
  color: #f0f6fc;
  font-size: 24px;
}

.task-status {
  padding: 6px 16px;
  border-radius: 20px;
  background: #341a00;
  color: #ffab70;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

.task-status.notified {
  background: #0d2815;
  color: #3fb950;
}

.task-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  padding: 20px 24px;
  background: #0d1117;
  border-bottom: 1px solid #30363d;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.meta-label {
  font-size: 12px;
  color: #6e7681;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.meta-value {
  font-size: 14px;
  color: #c9d1d9;
}

.meta-value.upcoming {
  color: #f0883e;
  font-weight: 600;
}

.upcoming-alert {
  padding: 16px 24px;
  background: #341a00;
  color: #ffab70;
  font-weight: 500;
  border-bottom: 1px solid #30363d;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    background: #341a00;
  }
  50% {
    background: #482600;
  }
}

.task-description-section {
  padding: 24px;
  border-bottom: 1px solid #30363d;
}

.task-description-section h2 {
  margin: 0 0 16px 0;
  color: #f0f6fc;
  font-size: 18px;
}

.description-content {
  color: #c9d1d9;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

.task-timeline {
  padding: 24px;
}

.task-timeline h2 {
  margin: 0 0 20px 0;
  color: #f0f6fc;
  font-size: 18px;
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.timeline-item {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.timeline-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #30363d;
  margin-top: 4px;
  flex-shrink: 0;
}

.timeline-dot.created {
  background: #238636;
}

.timeline-dot.active {
  background: #238636;
  box-shadow: 0 0 0 4px rgba(35, 134, 54, 0.2);
}

.timeline-content {
  flex: 1;
}

.timeline-title {
  color: #f0f6fc;
  font-size: 16px;
  margin-bottom: 4px;
}

.timeline-time {
  color: #8b949e;
  font-size: 14px;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  gap: 16px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #30363d;
  border-top-color: #58a6ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading p {
  color: #8b949e;
  margin: 0;
}
</style>