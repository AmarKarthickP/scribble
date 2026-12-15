<template>
  <FrappeUIProvider>
    <NotPermitted v-if="route.name === 'Not Permitted'" />
    <DesktopLayout v-else-if="session.isLoggedIn && route.name">
      <router-view :key="routeKey" />
    </DesktopLayout>
  </FrappeUIProvider>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import { useRoute } from 'vue-router'
import { FrappeUIProvider, setConfig, useColorScheme } from 'frappe-ui'
import DesktopLayout from '@/components/Layouts/DesktopLayout.vue'
import NotPermitted from '@/pages/NotPermitted.vue'
import { sessionStore } from '@/stores/session'

const route = useRoute()
const session = sessionStore()
provide('session', session)

const { setColorScheme } = useColorScheme()
if (!localStorage.getItem('theme')) {
  setColorScheme('light')
}

const routeKey = computed(() => route.fullPath.split('#')[0])

setConfig('systemTimezone', window.timezone?.system || undefined)
setConfig('localTimezone', window.timezone?.user || undefined)
</script>
