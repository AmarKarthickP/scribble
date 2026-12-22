<template>
	<SettingsHeader
		title="Workspace"
		description="Manage default space naming, safety confirmations, and workspace diagnostics."
	/>

	<SettingsBody>
		<div class="space-y-6 pt-6">
			<div>
				<SettingsRow
					title="Default new space title"
					description="Fallback title used when creating a new blank space without entering a name."
				>
					<TextInput
						v-model="draftTitle"
						variant="outline"
						placeholder="Untitled"
						class="w-28 sm:w-48"
						@blur="commitTitle"
						@keydown.enter.prevent="commitTitle"
					/>
				</SettingsRow>

				<Divider />

				<SettingsRow
					title="Confirm before clearing canvas"
					description="Ask for confirmation before clearing all items via the Command Palette."
				>
					<Switch
						:model-value="settings.confirmBeforeClear"
						size="sm"
						@update:model-value="
							settingsStore.updateSettings({ confirmBeforeClear: Boolean($event) })
						"
					/>
				</SettingsRow>

				<Divider />

				<SettingsRow
					title="Reset all Scribble preferences"
					description="Restore all appearance, canvas, editor, and workspace defaults."
				>
					<div class="flex items-center gap-2">
						<Button
							v-if="!confirmingReset"
							variant="subtle"
							theme="red"
							size="sm"
							label="Reset Defaults"
							@click="confirmingReset = true"
						/>
						<template v-else>
							<Button
								variant="outline"
								theme="gray"
								size="sm"
								label="Cancel"
								@click="confirmingReset = false"
							/>
							<Button
								variant="solid"
								theme="red"
								size="sm"
								label="Confirm Reset"
								@click="handleResetDefaults"
							/>
						</template>
					</div>
				</SettingsRow>
			</div>

			<!-- Workspace Diagnostics -->
			<div class="rounded-4 border border-outline-gray-1 bg-surface-sidebar p-4 space-y-3">
				<div class="flex items-center justify-between gap-2">
					<h3 class="text-sm font-semibold text-ink-gray-9">
						Workspace Diagnostics
					</h3>
					<Badge
						v-if="isAdmin"
						label="Admin View"
						variant="subtle"
						theme="blue"
						size="sm"
					/>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
					<div class="flex items-center justify-between rounded-3 bg-surface-base px-3 py-2 border border-outline-gray-1">
						<span class="text-ink-gray-5">Scene Schema</span>
						<span class="font-medium text-ink-gray-8 tabular-nums">v2</span>
					</div>
					<div class="flex items-center justify-between rounded-3 bg-surface-base px-3 py-2 border border-outline-gray-1">
						<span class="text-ink-gray-5">Total Spaces</span>
						<span class="font-medium text-ink-gray-8 tabular-nums">
							{{ spacesStore.hasLoaded ? spacesStore.spaces.length : '—' }}
						</span>
					</div>
					<div class="flex items-center justify-between rounded-3 bg-surface-base px-3 py-2 border border-outline-gray-1">
						<span class="text-ink-gray-5">Site</span>
						<span class="font-medium text-ink-gray-8 truncate max-w-[160px]">
							{{ siteName }}
						</span>
					</div>
					<div class="flex items-center justify-between rounded-3 bg-surface-base px-3 py-2 border border-outline-gray-1">
						<span class="text-ink-gray-5">Frappe Version</span>
						<span class="font-medium text-ink-gray-8 tabular-nums">
							{{ frappeVersion }}
						</span>
					</div>
					<template v-if="isAdmin">
						<div class="flex items-center justify-between rounded-3 bg-surface-base px-3 py-2 border border-outline-gray-1">
							<span class="text-ink-gray-5">User Role</span>
							<span class="font-medium text-ink-gray-8 truncate">
								{{ currentUser.role || 'System Manager' }}
							</span>
						</div>
						<div class="flex items-center justify-between rounded-3 bg-surface-base px-3 py-2 border border-outline-gray-1">
							<span class="text-ink-gray-5">Active Space</span>
							<span class="font-medium text-ink-gray-8 truncate max-w-[160px]">
								{{ canvas.activeSpaceName || 'Home' }}
							</span>
						</div>
					</template>
				</div>
			</div>
		</div>
	</SettingsBody>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
	Badge,
	Button,
	Divider,
	SettingsBody,
	SettingsHeader,
	SettingsRow,
	Switch,
	TextInput,
	toast,
	useColorScheme,
} from 'frappe-ui'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore } from '@/stores/settings'
import { useSpacesStore } from '@/stores/spaces'
import { usersStore } from '@/stores/users'

const route = useRoute()
const canvas = useCanvasStore()
const settingsStore = useSettingsStore()
const spacesStore = useSpacesStore()
const users = usersStore()
const { resolvedColorScheme, setColorScheme } = useColorScheme()

const settings = computed(() => settingsStore.settings)
const currentUser = computed(() => users.getUser('sessionUser'))
const isAdmin = computed(() => users.isAdmin('sessionUser'))

const draftTitle = ref(settings.value.defaultSpaceTitle)
const confirmingReset = ref(false)

const siteName = computed(() => window.site_name || window.location.hostname || 'localhost')
const frappeVersion = computed(() => window.frappe_version || 'v16')

watch(
	() => settings.value.defaultSpaceTitle,
	(next) => {
		draftTitle.value = next
	},
)

function commitTitle() {
	const cleaned = draftTitle.value.trim() || 'Untitled'
	draftTitle.value = cleaned
	settingsStore.updateSettings({ defaultSpaceTitle: cleaned })
}

function handleResetDefaults() {
	settingsStore.resetDefaults()
	confirmingReset.value = false
	setColorScheme(settingsStore.settings.colorScheme)
	if (route.name === 'Space') {
		canvas.setGrid({
			visible: settingsStore.settings.defaultGridVisible,
			style: settingsStore.settings.defaultGridStyle,
			size: settingsStore.settings.defaultGridSize,
			snap: settingsStore.settings.defaultSnapToGrid,
		})
		canvas.setSnapToObjects(settingsStore.settings.defaultSnapToObjects)
		canvas.setTheme(resolvedColorScheme.value)
	}
	toast.success('Scribble preferences reset to defaults')
}

onMounted(() => {
	if (!spacesStore.hasLoaded && !spacesStore.isLoading) {
		void spacesStore.fetchSpaces().catch(() => undefined)
	}
})
</script>
