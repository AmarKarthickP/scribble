<template>
	<SettingsHeader
		title="Preferences"
		description="Choose how Scribble looks and behaves across your workspace."
	/>

	<SettingsBody>
		<div class="space-y-6 pt-6">
			<!-- Appearance -->
			<div class="space-y-4">
				<div class="space-y-1">
					<h3 class="text-base font-semibold text-ink-gray-9">Appearance</h3>
					<p class="text-sm text-ink-gray-6">
						Switch between light, dark, or system theme. New spaces inherit this appearance.
					</p>
				</div>
				<ThemePreviewCards />
			</div>

			<Divider />

			<!-- Accessibility & Motion -->
			<div>
				<h3 class="text-base font-semibold text-ink-gray-9 mb-1">Accessibility</h3>
				<SettingsRow
					title="Reduced motion"
					description="Minimize space transition and panel entrance animations."
				>
					<Switch
						:model-value="settingsStore.settings.reducedMotion"
						size="sm"
						@update:model-value="
							settingsStore.updateSettings({ reducedMotion: Boolean($event) })
						"
					/>
				</SettingsRow>
			</div>

			<Divider />

			<!-- Language & Region -->
			<div>
				<h3 class="text-base font-semibold text-ink-gray-9 mb-1">Language & Region</h3>
				<SettingsRow
					title="Language"
					description="Interface language from your Frappe User settings."
				>
					<Badge
						:label="currentUser.language || 'en'"
						variant="subtle"
						theme="gray"
						size="sm"
					/>
				</SettingsRow>
				<Divider />
				<SettingsRow
					title="Timezone"
					description="Timezone used for formatting timestamps."
				>
					<span class="text-sm text-ink-gray-7">{{ activeTimezone }}</span>
				</SettingsRow>
			</div>
		</div>
	</SettingsBody>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
	Badge,
	Divider,
	SettingsBody,
	SettingsHeader,
	SettingsRow,
	Switch,
} from 'frappe-ui'
import { useSettingsStore } from '@/stores/settings'
import { usersStore } from '@/stores/users'
import ThemePreviewCards from './ThemePreviewCards.vue'

const settingsStore = useSettingsStore()
const users = usersStore()

const currentUser = computed(() => users.getUser('sessionUser'))
const activeTimezone = computed(
	() =>
		window.timezone?.user ||
		window.timezone?.system ||
		Intl.DateTimeFormat().resolvedOptions().timeZone ||
		'UTC',
)
</script>
