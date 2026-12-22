<template>
  <FrappeUIProvider>
    <NotPermitted v-if="route.name === 'Not Permitted'" />
    <router-view v-else :key="routeKey" />
    <SpaceTransitionOverlay />
    <ScribbleSettingsDialog v-if="canShowSettingsDialog" />
  </FrappeUIProvider>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import { useRoute } from 'vue-router'
import { FrappeUIProvider, setConfig, useColorScheme } from 'frappe-ui'
import ScribbleSettingsDialog from '@/components/Settings/ScribbleSettingsDialog.vue'
import SpaceTransitionOverlay from '@/components/SpaceTransitionOverlay.vue'
import NotPermitted from '@/pages/NotPermitted.vue'
import { sessionStore } from '@/stores/session'
import { SETTINGS_STORAGE_KEY, useSettingsStore } from '@/stores/settings'

const route = useRoute()
const session = sessionStore()
const settingsStore = useSettingsStore()
provide('session', session)

const { setColorScheme } = useColorScheme()
if (localStorage.getItem(SETTINGS_STORAGE_KEY)) {
  setColorScheme(settingsStore.settings.colorScheme)
} else if (!localStorage.getItem('theme')) {
  setColorScheme('light')
}

const canShowSettingsDialog = computed(
  () =>
    session.isLoggedIn &&
    route.name !== 'Not Permitted' &&
    route.name !== 'Invalid Page',
)

const routeKey = computed(() => route.fullPath.split('#')[0])

setConfig('systemTimezone', window.timezone?.system || undefined)
setConfig('localTimezone', window.timezone?.user || undefined)
</script>
