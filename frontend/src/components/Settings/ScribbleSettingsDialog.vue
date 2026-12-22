<template>
	<SettingsDialog
		v-model:open="showSettings"
		v-model:tab="activeSettingsTab"
		size="4xl"
		keyboardShortcut="Mod+Shift+,"
	>
		<template #title>Scribble Settings</template>
		<template #description>
			Configure your profile, theme preferences, canvas grid, flowchart defaults, and workspace settings.
		</template>

		<SettingsSidebar>
			<SettingsNavGroup label="User Configuration">
				<SettingsNavItem value="profile">
					<template #prefix>
						<Avatar
							size="xs"
							:image="currentUserAvatar"
							:label="currentUser.full_name"
						/>
					</template>
					Profile
				</SettingsNavItem>
				<SettingsNavItem value="preferences">
					<template #prefix>
						<span class="lucide-sliders-horizontal size-4 text-ink-gray-6" />
					</template>
					Preferences
				</SettingsNavItem>
			</SettingsNavGroup>

			<SettingsNavGroup label="Canvas & Editor">
				<SettingsNavItem value="canvas">
					<template #prefix>
						<span class="lucide-grid-3x3 size-4 text-ink-gray-6" />
					</template>
					Canvas & Grid
				</SettingsNavItem>
				<SettingsNavItem value="editor">
					<template #prefix>
						<span class="lucide-workflow size-4 text-ink-gray-6" />
					</template>
					Flowchart Defaults
				</SettingsNavItem>
			</SettingsNavGroup>

			<SettingsNavGroup label="Workspace">
				<SettingsNavItem value="workspace">
					<template #prefix>
						<span class="lucide-folder-kanban size-4 text-ink-gray-6" />
					</template>
					Workspace
				</SettingsNavItem>
				<SettingsNavItem value="shortcuts">
					<template #prefix>
						<span class="lucide-keyboard size-4 text-ink-gray-6" />
					</template>
					Keyboard Shortcuts
				</SettingsNavItem>
			</SettingsNavGroup>
		</SettingsSidebar>

		<SettingsContent>
			<SettingsPanel value="profile">
				<ProfileSettings />
			</SettingsPanel>
			<SettingsPanel value="preferences">
				<PreferencesSettings />
			</SettingsPanel>
			<SettingsPanel value="canvas">
				<CanvasSettings />
			</SettingsPanel>
			<SettingsPanel value="editor">
				<EditorDefaultsSettings />
			</SettingsPanel>
			<SettingsPanel value="workspace">
				<WorkspaceSettings />
			</SettingsPanel>
			<SettingsPanel value="shortcuts">
				<ShortcutsSettings />
			</SettingsPanel>
		</SettingsContent>
	</SettingsDialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
	Avatar,
	SettingsContent,
	SettingsDialog,
	SettingsNavGroup,
	SettingsNavItem,
	SettingsPanel,
	SettingsSidebar,
} from 'frappe-ui'
import defaultAvatar from '@/assets/people/amar-karthick-p.png'
import { activeSettingsTab, showSettings } from '@/composables/useSettingsDialog'
import { usersStore } from '@/stores/users'
import CanvasSettings from './CanvasSettings.vue'
import EditorDefaultsSettings from './EditorDefaultsSettings.vue'
import PreferencesSettings from './PreferencesSettings.vue'
import ProfileSettings from './ProfileSettings.vue'
import ShortcutsSettings from './ShortcutsSettings.vue'
import WorkspaceSettings from './WorkspaceSettings.vue'

const users = usersStore()
const currentUser = computed(() => users.getUser('sessionUser'))
const currentUserAvatar = computed(() => currentUser.value.user_image || defaultAvatar)
</script>
