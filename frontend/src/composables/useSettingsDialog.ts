import { ref } from 'vue'

export type SettingsTabId =
	| 'profile'
	| 'preferences'
	| 'canvas'
	| 'editor'
	| 'workspace'
	| 'shortcuts'

export const showSettings = ref(false)
export const activeSettingsTab = ref<SettingsTabId>('profile')

export function openSettings(tab?: SettingsTabId) {
	if (tab) {
		activeSettingsTab.value = tab
	}
	showSettings.value = true
}

export function closeSettings() {
	showSettings.value = false
}

export function useSettingsDialog() {
	return {
		showSettings,
		activeSettingsTab,
		openSettings,
		closeSettings,
	}
}
