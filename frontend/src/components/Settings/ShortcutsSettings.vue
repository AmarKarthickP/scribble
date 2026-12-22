<template>
	<SettingsHeader>
		<div class="space-y-4">
			<div class="flex flex-col gap-1">
				<h2 class="text-lg font-semibold text-ink-gray-8">
					Keyboard Shortcuts
				</h2>
				<p class="text-base text-ink-gray-6">
					Quick keyboard reference for tools, flowchart editing, and navigation.
				</p>
			</div>
			<TextInput
				v-model="query"
				type="search"
				variant="outline"
				placeholder="Filter shortcuts (e.g. zoom, connector, settings)..."
				aria-label="Filter keyboard shortcuts"
			>
				<template #prefix>
					<span class="lucide-search size-4 text-ink-gray-5" />
				</template>
			</TextInput>
		</div>
	</SettingsHeader>

	<SettingsBody>
		<div class="space-y-6 pt-6">
			<template v-if="filteredGroups.length > 0">
				<div
					v-for="group in filteredGroups"
					:key="group.title"
					class="space-y-2.5"
				>
					<h3 class="text-xs font-semibold uppercase tracking-wide text-ink-gray-5">
						{{ group.title }}
					</h3>
					<div class="rounded-4 border border-outline-gray-1 bg-surface-sidebar divide-y divide-outline-gray-1">
						<div
							v-for="item in group.items"
							:key="item.label"
							class="flex items-center justify-between gap-4 px-3.5 py-2.5 text-sm"
						>
							<span class="text-ink-gray-8">{{ item.label }}</span>
							<kbd class="px-2 py-0.5 rounded-1 bg-surface-gray-2 border border-outline-gray-1 text-xs font-medium text-ink-gray-6 whitespace-nowrap">
								{{ item.keys }}
							</kbd>
						</div>
					</div>
				</div>
			</template>

			<div
				v-else
				class="py-12 text-center text-sm text-ink-gray-5"
			>
				No shortcuts match "{{ query }}"
			</div>
		</div>
	</SettingsBody>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { SettingsBody, SettingsHeader, TextInput } from 'frappe-ui'

interface ShortcutEntry {
	label: string
	keys: string
}

interface ShortcutGroup {
	title: string
	items: ShortcutEntry[]
}

const query = ref('')

const shortcutGroups: ShortcutGroup[] = [
	{
		title: 'General',
		items: [
			{ label: 'Open Settings', keys: 'Ctrl + Shift + ,' },
			{ label: 'Command Palette', keys: 'Ctrl + K' },
			{ label: 'Keyboard Shortcuts Overlay', keys: '?' },
			{ label: 'Exit Zen Mode / Clear Selection', keys: 'Esc' },
		],
	},
	{
		title: 'Tools',
		items: [
			{ label: 'Select tool', keys: 'V' },
			{ label: 'Hand / Pan tool', keys: 'H or Space + Drag' },
			{ label: 'Connector tool', keys: 'C' },
			{ label: 'Text tool', keys: 'T' },
		],
	},
	{
		title: 'Navigation',
		items: [
			{ label: 'Zoom in / out', keys: 'Ctrl + Wheel' },
			{ label: 'Zoom in / out (steps)', keys: 'Ctrl + = / Ctrl + -' },
			{ label: 'Reset zoom (100%)', keys: 'Ctrl + 0' },
			{ label: 'Fit all to screen', keys: 'Shift + 1' },
		],
	},
	{
		title: 'Editing',
		items: [
			{ label: 'Undo / Redo', keys: 'Ctrl + Z / Ctrl + Shift + Z' },
			{ label: 'Copy / Cut / Paste', keys: 'Ctrl + C / X / V' },
			{ label: 'Duplicate selection', keys: 'Ctrl + D or Alt + Drag' },
			{ label: 'Copy / Paste style', keys: 'Alt + C / Alt + V' },
			{ label: 'Select all', keys: 'Ctrl + A' },
			{ label: 'Group / Ungroup', keys: 'Ctrl + G / Ctrl + Shift + G' },
			{ label: 'Quick-add connected step', keys: 'Tab or + Handle' },
			{ label: 'Edit shape / label text', keys: 'Double-click or Enter' },
			{ label: 'Nudge 1px / 10px', keys: 'Arrows / Shift + Arrows' },
			{ label: 'Delete selection', keys: 'Delete / Backspace' },
			{ label: 'Bypass snapping', keys: 'Hold Alt while dragging' },
		],
	},
]

const filteredGroups = computed(() => {
	const q = query.value.trim().toLowerCase()
	if (!q) return shortcutGroups
	return shortcutGroups
		.map((group) => ({
			...group,
			items: group.items.filter(
				(item) =>
					group.title.toLowerCase().includes(q) ||
					item.label.toLowerCase().includes(q) ||
					item.keys.toLowerCase().includes(q),
			),
		}))
		.filter((group) => group.items.length > 0)
})
</script>
