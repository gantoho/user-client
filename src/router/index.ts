import { createRouter, createWebHistory } from 'vue-router'
import TaskList from '../views/TaskList.vue'
import TaskDetail from '../views/TaskDetail.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'task-list',
      component: TaskList
    },
    {
      path: '/task/:id',
      name: 'task-detail',
      component: TaskDetail,
      props: true
    }
  ]
})

export default router