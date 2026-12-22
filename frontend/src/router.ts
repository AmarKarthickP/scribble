import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import NotPermitted from '@/pages/NotPermitted.vue'
import { sessionStore } from '@/stores/session'
import { usersStore } from '@/stores/users'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/pages/Home.vue'),
  },
  {
    path: '/space/:name',
    name: 'Space',
    component: () => import('@/pages/Space.vue'),
    props: true,
  },
  {
    path: '/share/:token',
    name: 'Shared Space',
    component: () => import('@/pages/SharedSpace.vue'),
    props: true,
    meta: { public: true },
  },
  {
    path: '/view/:token',
    name: 'Public View',
    component: () => import('@/pages/SharedSpace.vue'),
    props: true,
    meta: { public: true },
  },
  {
    path: '/not-permitted',
    name: 'Not Permitted',
    component: NotPermitted,
    meta: { public: true },
  },
  {
    path: '/:invalidpath(.*)*',
    name: 'Invalid Page',
    component: () => import('@/pages/InvalidPage.vue'),
    meta: { public: true },
  },
]

const router = createRouter({
  history: createWebHistory('/scribble'),
  routes,
})

router.beforeEach(async (to) => {
  if (to.meta.public) return true

  const { isLoggedIn } = sessionStore()
  const { users, hasAccess } = usersStore()

  if (!isLoggedIn) {
    window.location.href = `/login?redirect-to=${encodeURIComponent(to.fullPath === '/' ? '/scribble' : `/scribble${to.fullPath}`)}`
    return false
  }

  if (!users.fetched) {
    try {
      await users.fetch()
    } catch (error) {
      const excType = (error as { exc_type?: string })?.exc_type
      if (excType === 'PermissionError') {
        if (to.name !== 'Not Permitted') {
          return { name: 'Not Permitted' }
        }
        return true
      }
      console.error('Error loading users', error)
      return true
    }
  }

  if (to.name !== 'Not Permitted' && users.data?.length && !hasAccess()) {
    return { name: 'Not Permitted' }
  }

  return true
})

export default router
