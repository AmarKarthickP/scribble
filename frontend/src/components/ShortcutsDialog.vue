<template>
	<Dialog v-model="open" :options="{ title: 'Keyboard Shortcuts', size: 'lg' }">
		<template #body-content>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-6 py-2">
				<div v-for="section in sections" :key="section.title" class="space-y-2">
					<h3 class="text-xs font-semibold uppercase tracking-wide text-ink-gray-5">
						{{ section.title }}
					</h3>
					<div class="space-y-1.5">
						<div
							v-for="item in section.items"
							:key="item.label"
							class="flex items-center justify-between gap-2 text-xs text-ink-gray-7"
						>
							<span>{{ item.label }}</span>
							<kbd class="px-1.5 py-0.5 rounded-1 bg-surface-gray-2 border border-outline-gray-1 text-[10px] font-medium text-ink-gray-6 whitespace-nowrap">
								{{ item.keys }}
							</kbd>
						</div>
					</div>
				</div>
			</div>
		</template>
	</Dialog>
</template>

<script setup lang="ts">
import { Dialog } from 'frappe-ui'

const open = defineModel<boolean>({ required: true })

const sections = [
	{
		title: 'Tools & Navigation',
		items: [
			{ label: 'Select tool', keys: 'V' },
			{ label: 'Hand / Pan tool', keys: 'H or Space + Drag' },
			{ label: 'Connector tool', keys: 'C' },
			{ label: 'Text tool', keys: 'T' },
			{ label: 'Zoom in / out', keys: 'Ctrl + Wheel' },
			{ label: 'Reset zoom (100%)', keys: 'Ctrl + 0' },
			{ label: 'Fit all to screen', keys: 'Shift + 1' },
			{ label: 'Command palette', keys: 'Ctrl + K' },
		],
	},
	{
		title: 'Editing & Flowcharts',
		items: [
			{ label: 'Undo / Redo', keys: 'Ctrl + Z / Ctrl + Shift + Z' },
			{ label: 'Copy / Cut / Paste', keys: 'Ctrl + C / X / V' },
			{ label: 'Duplicate', keys: 'Ctrl + D or Alt + Drag' },
			{ label: 'Copy / Paste style', keys: 'Alt + C / Alt + V' },
			{ label: 'Select all', keys: 'Ctrl + A' },
			{ label: 'Group / Ungroup', keys: 'Ctrl + G / Ctrl + Shift + G' },
			{ label: 'Quick-add connected step', keys: 'Tab or + Handle' },
			{ label: 'Edit shape / label text', keys: 'Double-click' },
			{ label: 'Nudge 1px / 10px', keys: 'Arrows / Shift + Arrows' },
			{ label: 'Delete selection', keys: 'Delete / Backspace' },
			{ label: 'Bypass snapping', keys: 'Hold Alt while dragging' },
		],
	},
]
</script>
