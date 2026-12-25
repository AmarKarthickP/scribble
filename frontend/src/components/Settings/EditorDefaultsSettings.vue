<template>
	<SettingsHeader
		title="Flowchart Defaults"
		description="Set default typography, connector routing, and editing behavior for new items."
	/>

	<SettingsBody>
		<div class="pt-6">
			<SettingsRow
				title="Default font family"
				description="Font applied to newly created shapes and standalone text items."
			>
				<Select
					:model-value="settings.defaultFontFamily"
					:options="fontSelectOptions"
					size="sm"
					variant="outline"
					class="w-28 sm:w-48"
					:style="{ fontFamily: resolveFontFamily(settings.defaultFontFamily) }"
					@update:model-value="
						settingsStore.updateSettings({ defaultFontFamily: String($event) })
					"
				>
					<template #item-label="{ item }">
						<span class="truncate text-sm" :style="{ fontFamily: String(item.family || '') }">
							{{ item.label }}
						</span>
					</template>
				</Select>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Default connector routing"
				description="Routing style used when connecting shapes via quick-add or connector tool."
			>
				<Select
					:model-value="settings.defaultConnectorRouting"
					:options="routingOptions"
					size="sm"
					variant="outline"
					class="w-28 sm:w-40"
					@update:model-value="
						settingsStore.updateSettings({
							defaultConnectorRouting: $event as ConnectorRouting,
						})
					"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Default stroke width"
				description="Stroke thickness in pixels for newly added shapes, frames, and connectors."
			>
				<Select
					:model-value="String(settings.defaultStrokeWidth)"
					:options="strokeWidthOptions"
					size="sm"
					variant="outline"
					class="w-28 sm:w-40"
					@update:model-value="
						settingsStore.updateSettings({ defaultStrokeWidth: Number($event) })
					"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Default corner radius"
				description="Default corner rounding for rounded shapes and orthogonal connector bends."
			>
				<Select
					:model-value="String(settings.defaultCornerRadius)"
					:options="cornerRadiusOptions"
					size="sm"
					variant="outline"
					class="w-28 sm:w-40"
					@update:model-value="
						settingsStore.updateSettings({ defaultCornerRadius: Number($event) })
					"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Show quick-add arrow handles"
				description="Display directional quick-add arrows around selected shapes for rapid branching."
			>
				<Switch
					:model-value="settings.showQuickAddHandles"
					size="sm"
					@update:model-value="
						settingsStore.updateSettings({ showQuickAddHandles: Boolean($event) })
					"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Auto-fit templates on load"
				description="Automatically zoom and center the viewport when loading a flowchart template."
			>
				<Switch
					:model-value="settings.autoFitTemplates"
					size="sm"
					@update:model-value="
						settingsStore.updateSettings({ autoFitTemplates: Boolean($event) })
					"
				/>
			</SettingsRow>

			<Divider />

			<SettingsRow
				title="Auto-save changes"
				description="Automatically save space edits after a short pause."
			>
				<Switch
					:model-value="settings.autoSaveEnabled"
					size="sm"
					@update:model-value="
						settingsStore.updateSettings({ autoSaveEnabled: Boolean($event) })
					"
				/>
			</SettingsRow>
		</div>
	</SettingsBody>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
	Divider,
	Select,
	SettingsBody,
	SettingsHeader,
	SettingsRow,
	Switch,
} from 'frappe-ui'
import type { ConnectorRouting } from '@/connectors/types'
import { useSettingsStore } from '@/stores/settings'
import { fonts, resolveFontFamily } from '@/text/fonts'

const settingsStore = useSettingsStore()
const settings = computed(() => settingsStore.settings)

const fontSelectOptions = fonts.map((f) => ({
	label: f.label,
	value: f.id,
	family: f.family,
}))

const routingOptions: Array<{ label: string; value: ConnectorRouting }> = [
	{ label: 'Elbow', value: 'elbow' },
	{ label: 'Straight', value: 'straight' },
	{ label: 'Curved', value: 'curved' },
]

const strokeWidthOptions = [
	{ label: '1 px (Hairline)', value: '1' },
	{ label: '1.5 px (Default)', value: '1.5' },
	{ label: '2 px (Medium)', value: '2' },
	{ label: '3 px (Bold)', value: '3' },
]

const cornerRadiusOptions = [
	{ label: 'Sharp (0 px)', value: '0' },
	{ label: 'Subtle (8 px)', value: '8' },
	{ label: 'Rounded (12 px)', value: '12' },
]
</script>
