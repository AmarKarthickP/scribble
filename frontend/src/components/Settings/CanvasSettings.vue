<template>
	<SettingsHeader
		title="Canvas & Grid"
		description="Configure default grid visibility, style, spacing, and alignment snapping."
	>
		<template #actions>
			<Badge
				v-if="isOnSpaceRoute"
				variant="subtle"
				theme="blue"
				size="sm"
				label="Live on active canvas"
			/>
		</template>
	</SettingsHeader>

	<SettingsBody>
		<div class="pt-6">
			<SettingsRow
				title="Show grid"
				description="Display the background grid on new spaces and the active canvas."
			>
				<Switch
					:model-value="settings.defaultGridVisible"
					size="sm"
					@update:model-value="updateGridVisible(Boolean($event))"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Grid style"
				description="Choose dots, lines, or no grid pattern on the canvas background."
			>
				<Select
					:model-value="settings.defaultGridStyle"
					:options="gridStyleOptions"
					size="sm"
					variant="outline"
					class="w-28 sm:w-36"
					@update:model-value="updateGridStyle($event as GridStyle)"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Grid spacing"
				description="Distance in pixels between grid dots or lines."
			>
				<Select
					:model-value="String(settings.defaultGridSize)"
					:options="gridSizeOptions"
					size="sm"
					variant="outline"
					class="w-28 sm:w-36"
					@update:model-value="updateGridSize(Number($event) as GridSize)"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Snap to grid"
				description="Snap moved or resized items to the grid spacing (hold Alt to bypass)."
			>
				<Switch
					:model-value="settings.defaultSnapToGrid"
					size="sm"
					@update:model-value="updateSnapToGrid(Boolean($event))"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Smart alignment guides"
				description="Show alignment and spacing guides relative to nearby flowchart shapes."
			>
				<Switch
					:model-value="settings.defaultSnapToObjects"
					size="sm"
					@update:model-value="updateSnapToObjects(Boolean($event))"
				/>
			</SettingsRow>
		</div>
	</SettingsBody>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
	Badge,
	Divider,
	Select,
	SettingsBody,
	SettingsHeader,
	SettingsRow,
	Switch,
} from 'frappe-ui'
import type { GridStyle } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore, type GridSize } from '@/stores/settings'

const route = useRoute()
const canvas = useCanvasStore()
const settingsStore = useSettingsStore()

const settings = computed(() => settingsStore.settings)
const isOnSpaceRoute = computed(() => route.name === 'Space')

const gridStyleOptions: Array<{ label: string; value: GridStyle }> = [
	{ label: 'Dots', value: 'dots' },
	{ label: 'Lines', value: 'lines' },
	{ label: 'None', value: 'none' },
]

const gridSizeOptions = [
	{ label: '10 px', value: '10' },
	{ label: '16 px', value: '16' },
	{ label: '20 px', value: '20' },
	{ label: '40 px', value: '40' },
]

function updateGridVisible(visible: boolean) {
	settingsStore.updateSettings({ defaultGridVisible: visible })
	if (isOnSpaceRoute.value) {
		canvas.setGrid({ visible })
	}
}

function updateGridStyle(style: GridStyle) {
	if (!style) return
	const visible = style !== 'none'
	settingsStore.updateSettings({
		defaultGridStyle: style,
		defaultGridVisible: visible,
	})
	if (isOnSpaceRoute.value) {
		canvas.setGrid({ style, visible })
	}
}

function updateGridSize(size: GridSize) {
	if (size !== 10 && size !== 16 && size !== 20 && size !== 40) return
	settingsStore.updateSettings({ defaultGridSize: size })
	if (isOnSpaceRoute.value) {
		canvas.setGrid({ size })
	}
}

function updateSnapToGrid(snap: boolean) {
	settingsStore.updateSettings({ defaultSnapToGrid: snap })
	if (isOnSpaceRoute.value) {
		canvas.setGrid({ snap })
	}
}

function updateSnapToObjects(snapToObjects: boolean) {
	settingsStore.updateSettings({ defaultSnapToObjects: snapToObjects })
	if (isOnSpaceRoute.value) {
		canvas.setSnapToObjects(snapToObjects)
	}
}
</script>
