import { defineStore } from 'pinia'
import { createResource } from 'frappe-ui'
import { computed, reactive } from 'vue'
import { sessionStore } from './session'
import type { ThinkUser } from '@/types'

function normalizeUser(user: Partial<ThinkUser>): ThinkUser {
  const name = user.name || user.email || ''
  const email = user.email || name
  const fallbackName = name || email
  return {
    name,
    email,
    enabled: user.enabled ?? 1,
    user_image: user.user_image ?? null,
    first_name: user.first_name ?? null,
    last_name: user.last_name ?? null,
    full_name: user.full_name?.trim() || fallbackName,
    user_type: user.user_type || 'System User',
    language: user.language ?? null,
    session_user: user.session_user,
    roles: user.roles || [],
    role: user.role || '',
  }
}

export const usersStore = defineStore('think-users', () => {
  const session = sessionStore()
  const usersByName = reactive<Record<string, ThinkUser>>({})

  const users = createResource<ThinkUser[]>({
    url: 'think.api.session.get_users',
    cache: 'think-users',
    initialData: [],
    auto: false,
    transform(data: ThinkUser[]) {
      const normalized = (data || []).filter(Boolean).map(normalizeUser)
      for (const user of normalized) {
        usersByName[user.name] = user
        if (user.name === 'Administrator' && user.email) {
          usersByName[user.email] = user
        }
      }
      return normalized
    },
    onError(error: { exc_type?: string }) {
      if (error?.exc_type === 'AuthenticationError') {
        window.location.href = '/login?redirect-to=/think'
      }
    },
  })

  function getUser(email?: string | null): ThinkUser {
    const key =
      !email || email === 'sessionUser' ? session.user || 'Guest' : email
    if (!usersByName[key]) {
      const shortName = key.split('@')[0] || key
      usersByName[key] = normalizeUser({
        name: key,
        email: key,
        full_name: shortName,
        first_name: shortName,
      })
    }
    return usersByName[key]
  }

  function isAdmin(email?: string | null): boolean {
    return getUser(email).role === 'System Manager'
  }

  function hasAccess(email?: string | null): boolean {
    const target = email || session.user
    if (!target) return false
    return Boolean(users.data?.some((u) => u.name === target))
  }

  return {
    users,
    allUsers: computed(() => users.data || []),
    getUser,
    isAdmin,
    hasAccess,
  }
})
