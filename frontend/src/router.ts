import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import NotPermitted from '@/pages/NotPermitted.vue'
import { sessionStore } from '@/stores/session'
import { usersStore } from '@/stores/users'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Space',
    component: () => import('@/pages/Space.vue'),
  },
  {
    path: '/not-permitted',
    name: 'Not Permitted',
    component: NotPermitted,
  },
  {
    path: '/:invalidpath(.*)*',
    name: 'Invalid Page',
    component: () => import('@/pages/InvalidPage.vue'),
  },
]

const router = createRouter({
  history: createWebHistory('/scribble'),
  routes,
})

// router.beforeEach(async (to) => {
//   const { isLoggedIn } = sessionStore()
//   const { users, hasAccess } = usersStore()

//   if (!isLoggedIn) {
//     window.location.href = '/login?redirect-to=/scribble'
//     return false
//   }

//   if (!users.fetched) {
//     try {
//       await users.fetch()
//     } catch (error) {
//       const excType = (error as { exc_type?: string })?.exc_type
//       if (excType === 'PermissionError') {
//         if (to.name !== 'Not Permitted') {
//           return { name: 'Not Permitted' }
//         }
//         return true
//       }
//       console.error('Error loading users', error)
//       return false
//     }
//   }

//   if (to.name !== 'Not Permitted' && !hasAccess()) {
//     return { name: 'Not Permitted' }
//   }

//   if (to.name === 'Not Permitted' && hasAccess()) {
//     return { name: 'Home' }
//   }

//   return true
// })

export default router
