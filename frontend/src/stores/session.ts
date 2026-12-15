import { defineStore } from 'pinia'
import { createResource } from 'frappe-ui'
import { computed, ref } from 'vue'
import router from '@/router'
import { translate } from '@/translation'

function readSessionUser(): string | null {
  const cookies = new URLSearchParams(document.cookie.split('; ').join('&'))
  const _sessionUser = cookies.get('user_id')
  if (!_sessionUser || _sessionUser === 'Guest') {
    return null
  }
  return _sessionUser
}

export const sessionStore = defineStore('scribble-session', () => {
  const user = ref<string | null>(readSessionUser())
  const isLoggedIn = computed(() => Boolean(user.value))

  const login = createResource({
    url: 'login',
    onError() {
      throw new Error(translate('Invalid Email or Password'))
    },
    onSuccess() {
      user.value = readSessionUser()
      login.reset()
      router.replace({ path: '/' })
    },
  })

  const logout = createResource({
    url: 'logout',
    onSuccess() {
      user.value = null
      window.location.href = '/login?redirect-to=/scribble'
    },
  })

  return {
    user,
    isLoggedIn,
    login,
    logout,
  }
})
