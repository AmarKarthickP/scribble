<template>
	<div
		class="fixed top-[4.5rem] right-4 bottom-4 w-60 z-20 rounded-4 bg-surface-sidebar px-4 py-2 space-y-1 shadow-sm overflow-y-auto transition-all duration-500 ease-in-out"
		:class="hidden ? 'translate-x-[calc(100%+2rem)] opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'"
	>
		<!-- Header -->
		<div class="flex justify-between items-center">
			<h1 class="text-ink-gray-5 text-md font-medium">Format</h1>
			<div class="flex gap-1">
				<Button
					variant="ghost"
					theme="gray"
					size="sm"
					:icon="isAllLocked ? 'lucide-lock' : 'lucide-lock-keyhole-open'"
					:tooltip="isAllLocked ? 'Unlock' : 'Lock'"
					:disabled="selectionCount === 0"
					class="!text-ink-gray-6"
					@click="store.toggleLockSelected()"
				/>
				<Button
					variant="ghost"
					theme="gray"
					size="sm"
					icon="lucide-panel-right-close"
					tooltip="Hide"
					class="!text-ink-gray-6"
					@click="$emit('close')"
				/>
			</div>
		</div>

		<!-- Tabs -->
		<div class="flex items-center justify-center">
			<TabButtons
				v-model="activeTab"
				:options="tabOptions"
				variant="underline"
			/>
		</div>

		<!-- Body -->
		<div class="space-y-4 pt-3 pb-4">
			<!-- Empty Selection: Canvas Settings -->
			<template v-if="selectionCount === 0">
				<div v-if="activeTab === 'style'" class="space-y-4">
					<div class="space-y-2">
						<label class="text-xs font-medium text-ink-gray-6">
							Canvas Background
						</label>
						<div class="grid grid-cols-3 gap-1">
							<Button
								v-for="opt in gridStyleOptions"
								:key="opt.value"
								:variant="store.meta.grid.style === opt.value ? 'solid' : 'outline'"
								theme="gray"
								size="sm"
								:label="opt.label"
								@click="store.setGrid({ style: opt.value, visible: opt.value !== 'none' })"
							/>
						</div>
					</div>

					<div class="space-y-2">
						<div class="flex items-center justify-between">
							<span class="text-xs font-medium text-ink-gray-6">Grid Size</span>
							<span class="text-xs text-ink-gray-5 tabular-nums">{{ store.meta.grid.size }}px</span>
						</div>
						<div class="grid grid-cols-4 gap-1">
							<Button
								v-for="size in [10, 16, 20, 40]"
								:key="size"
								:variant="store.meta.grid.size === size ? 'solid' : 'outline'"
								theme="gray"
								size="sm"
								:label="String(size)"
								@click="store.setGrid({ size })"
							/>
						</div>
					</div>

					<Divider />

					<div class="space-y-2">
						<Checkbox
							:model-value="store.meta.grid.snap"
							label="Snap to Grid"
							size="sm"
							@update:model-value="store.setGrid({ snap: Boolean($event) })"
						/>
						<Checkbox
							:model-value="store.meta.snapToObjects"
							label="Smart Alignment Guides"
							size="sm"
							@update:model-value="store.setSnapToObjects(Boolean($event))"
						/>
					</div>

					<Divider />

					<div class="space-y-2">
						<label class="text-xs font-medium text-ink-gray-6">
							Theme
						</label>
						<div class="grid grid-cols-2 gap-1.5">
							<Button
								:variant="store.meta.theme === 'light' ? 'solid' : 'outline'"
								theme="gray"
								size="sm"
								label="Light"
								icon-left="lucide-sun"
								@click="$emit('set-theme', 'light')"
							/>
							<Button
								:variant="store.meta.theme === 'dark' ? 'solid' : 'outline'"
								theme="gray"
								size="sm"
								label="Dark"
								icon-left="lucide-moon"
								@click="$emit('set-theme', 'dark')"
							/>
						</div>
					</div>
				</div>
				<p v-else class="text-xs text-ink-gray-5 leading-relaxed py-2">
					Select a shape, frame, text, or connector to edit {{ activeTab }} properties.
				</p>
			</template>

			<!-- STYLE TAB -->
			<template v-else-if="activeTab === 'style'">
				<!-- Shape / Frame Fill -->
				<div v-if="hasFillTarget" class="space-y-2">
					<div class="flex items-center justify-between">
						<label class="text-xs font-medium text-ink-gray-6">Fill</label>
						<Button
							variant="ghost"
							theme="gray"
							size="sm"
							label="None"
							@click="applyFill('transparent')"
						/>
					</div>
					<div class="grid grid-cols-7 gap-1">
						<button
							v-for="color in fillSwatches"
							:key="color"
							type="button"
							class="w-6 h-6 rounded-1 border border-outline-gray-2 transition-transform hover:scale-110"
							:class="currentFill === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''"
							:style="{ backgroundColor: color }"
							:title="color"
							@click="applyFill(color)"
						/>
						<label
							class="w-6 h-6 rounded-1 border border-outline-gray-2 cursor-pointer flex items-center justify-center bg-surface-gray-2 hover:bg-surface-gray-3"
							title="Custom fill color"
						>
							<span class="lucide-pipette size-3 text-ink-gray-6" />
							<input
								type="color"
								class="sr-only"
								:value="toHexInput(currentFill, '#ffffff')"
								@input="applyFill(($event.target as HTMLInputElement).value)"
							/>
						</label>
					</div>
				</div>

				<!-- Stroke Color -->
				<div v-if="hasStrokeTarget" class="space-y-2">
					<label class="text-xs font-medium text-ink-gray-6">Stroke</label>
					<div class="grid grid-cols-7 gap-1">
						<button
							v-for="color in strokeSwatches"
							:key="color"
							type="button"
							class="w-6 h-6 rounded-1 border border-outline-gray-2 transition-transform hover:scale-110"
							:class="currentStroke === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''"
							:style="{ backgroundColor: color }"
							:title="color"
							@click="applyStroke(color)"
						/>
						<label
							class="w-6 h-6 rounded-1 border border-outline-gray-2 cursor-pointer flex items-center justify-center bg-surface-gray-2 hover:bg-surface-gray-3"
							title="Custom stroke color"
						>
							<span class="lucide-pipette size-3 text-ink-gray-6" />
							<input
								type="color"
								class="sr-only"
								:value="toHexInput(currentStroke, '#1f2937')"
								@input="applyStroke(($event.target as HTMLInputElement).value)"
							/>
						</label>
					</div>

					<!-- Stroke Width & Dash -->
					<div class="flex items-center justify-between pt-1">
						<span class="text-xs font-medium text-ink-gray-6">Width</span>
						<span class="text-xs text-ink-gray-5 tabular-nums">{{ currentStrokeWidth }}px</span>
					</div>
					<div class="grid grid-cols-5 gap-1">
						<Button
							v-for="w in [1, 1.5, 2, 3, 4]"
							:key="w"
							:variant="currentStrokeWidth === w ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							:label="String(w)"
							@click="applyStrokeWidth(w)"
						/>
					</div>

					<div class="grid grid-cols-3 gap-1 pt-1">
						<Button
							v-for="d in dashOptions"
							:key="d.value"
							:variant="currentDash === d.value ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							:label="d.label"
							@click="applyDash(d.value)"
						/>
					</div>
				</div>

				<!-- Corner Radius -->
				<div v-if="hasCornerRadiusTarget" class="space-y-2">
					<div class="flex items-center justify-between">
						<span class="text-xs font-medium text-ink-gray-6">Corner Radius</span>
						<span class="text-xs text-ink-gray-5 tabular-nums">{{ currentCornerRadius }}px</span>
					</div>
					<Slider
						:min="0"
						:max="32"
						:step="1"
						size="sm"
						:model-value="[currentCornerRadius]"
						@update:model-value="onCornerRadiusSlider"
					/>
				</div>

				<!-- Connector-Specific Controls -->
				<template v-if="primaryConnector">
					<Divider />
					<div class="space-y-2">
						<label class="text-xs font-medium text-ink-gray-6">Routing</label>
						<div class="grid grid-cols-3 gap-1">
							<Button
								v-for="r in routingOptions"
								:key="r.value"
								:variant="primaryConnector.routing === r.value ? 'solid' : 'outline'"
								theme="gray"
								size="sm"
								:label="r.label"
								@click="store.updateSelectedConnectorProperties({}, r.value)"
							/>
						</div>

						<div class="grid grid-cols-2 gap-2 pt-1">
							<div class="space-y-1">
								<label class="text-xs text-ink-gray-5">Start</label>
								<Select
									:model-value="primaryConnector.properties.startMarker"
									:options="markerOptions"
									size="sm"
									variant="outline"
									@update:model-value="
										store.updateSelectedConnectorProperties({
											startMarker: $event as ConnectorMarker,
										})
									"
								/>
							</div>
							<div class="space-y-1">
								<label class="text-xs text-ink-gray-5">End</label>
								<Select
									:model-value="primaryConnector.properties.endMarker"
									:options="markerOptions"
									size="sm"
									variant="outline"
									@update:model-value="
										store.updateSelectedConnectorProperties({
											endMarker: $event as ConnectorMarker,
										})
									"
								/>
							</div>
						</div>

						<Checkbox
							v-if="primaryConnector.routing === 'elbow'"
							:model-value="Boolean(primaryConnector.properties.jumpOver)"
							label="Line Jump-Overs"
							size="sm"
							@update:model-value="
								store.updateSelectedConnectorProperties({
									jumpOver: Boolean($event),
								})
							"
						/>

						<Button
							v-if="primaryConnector.waypoints.length > 0"
							variant="subtle"
							theme="gray"
							size="sm"
							label="Reset Bends"
							class="w-full"
							@click="store.resetConnectorWaypoints(primaryConnector.id)"
						/>
					</div>
				</template>

				<Divider />

				<!-- Opacity & Shadow -->
				<div class="space-y-2.5">
					<div class="flex items-center justify-between">
						<span class="text-xs font-medium text-ink-gray-6">Opacity</span>
						<span class="text-xs text-ink-gray-5 tabular-nums">{{ Math.round(currentOpacity * 100) }}%</span>
					</div>
					<Slider
						:min="10"
						:max="100"
						:step="5"
						size="sm"
						:model-value="[Math.round(currentOpacity * 100)]"
						@update:model-value="onOpacitySlider"
					/>

					<Checkbox
						v-if="primaryShape"
						:model-value="Boolean(primaryShape.properties.shadow)"
						label="Drop Shadow"
						size="sm"
						@update:model-value="
							store.updateSelectedShapeProperties({
								shadow: Boolean($event),
							})
						"
					/>
				</div>

				<Divider />

				<!-- Style Clipboard -->
				<div class="grid grid-cols-2 gap-1.5">
					<Button
						variant="outline"
						theme="gray"
						size="sm"
						label="Copy Style"
						:disabled="selectionCount !== 1"
						@click="store.copyStyle()"
					/>
					<Button
						variant="outline"
						theme="gray"
						size="sm"
						label="Paste Style"
						:disabled="!store.styleClipboard"
						@click="store.pasteStyle()"
					/>
				</div>
			</template>

			<!-- TEXT TAB -->
			<template v-else-if="activeTab === 'text'">
				<template v-if="hasTextTarget">
					<div class="space-y-1.5">
						<label class="text-xs font-medium text-ink-gray-6">Font Family</label>
						<Select
							:model-value="currentTextProps.fontFamily"
							:options="fontSelectOptions"
							size="sm"
							variant="outline"
							class="w-full"
							:style="{ fontFamily: resolveFontFamily(currentTextProps.fontFamily) }"
							@update:model-value="
								store.updateSelectedTextProperties({ fontFamily: String($event) })
							"
						>
							<template #item-label="{ item }">
								<span class="truncate text-sm" :style="{ fontFamily: item.family }">
									{{ item.label }}
								</span>
							</template>
						</Select>
					</div>

					<div class="grid grid-cols-2 gap-2">
						<div class="space-y-1">
							<label class="text-xs font-medium text-ink-gray-6">Size</label>
							<TextInput
								type="number"
								size="sm"
								variant="outline"
								:model-value="String(currentTextProps.fontSize)"
								@update:model-value="
									store.updateSelectedTextProperties({
										fontSize: Math.max(8, Number($event) || 14),
									})
								"
							/>
						</div>
						<div class="space-y-1">
							<label class="text-xs font-medium text-ink-gray-6">Line Height</label>
							<TextInput
								type="number"
								size="sm"
								variant="outline"
								step="0.1"
								:model-value="String(currentTextProps.lineHeight)"
								@update:model-value="
									store.updateSelectedTextProperties({
										lineHeight: Math.max(0.8, Number($event) || 1.4),
									})
								"
							/>
						</div>
					</div>

					<!-- Weight / Style / Decoration -->
					<div class="grid grid-cols-4 gap-1">
						<Button
							:variant="currentTextProps.fontWeight >= 600 ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							icon="lucide-bold"
							tooltip="Bold"
							@click="
								store.updateSelectedTextProperties({
									fontWeight: currentTextProps.fontWeight >= 600 ? 400 : 700,
								})
							"
						/>
						<Button
							:variant="currentTextProps.fontStyle === 'italic' ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							icon="lucide-italic"
							tooltip="Italic"
							@click="
								store.updateSelectedTextProperties({
									fontStyle: currentTextProps.fontStyle === 'italic' ? 'normal' : 'italic',
								})
							"
						/>
						<Button
							:variant="currentTextProps.textDecoration === 'underline' ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							icon="lucide-underline"
							tooltip="Underline"
							@click="
								store.updateSelectedTextProperties({
									textDecoration:
										currentTextProps.textDecoration === 'underline' ? 'none' : 'underline',
								})
							"
						/>
						<Button
							:variant="currentTextProps.textDecoration === 'line-through' ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							icon="lucide-strikethrough"
							tooltip="Strikethrough"
							@click="
								store.updateSelectedTextProperties({
									textDecoration:
										currentTextProps.textDecoration === 'line-through' ? 'none' : 'line-through',
								})
							"
						/>
					</div>

					<!-- Horizontal Alignment -->
					<div class="grid grid-cols-3 gap-1">
						<Button
							v-for="a in alignHOptions"
							:key="a.value"
							:variant="currentTextProps.textAlign === a.value ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							:icon="a.icon"
							:tooltip="a.label"
							@click="store.updateSelectedTextProperties({ textAlign: a.value })"
						/>
					</div>

					<!-- Vertical Alignment (Shapes) -->
					<div v-if="primaryShape" class="grid grid-cols-3 gap-1">
						<Button
							v-for="v in alignVOptions"
							:key="v.value"
							:variant="(primaryShape.text?.verticalAlign ?? 'center') === v.value ? 'solid' : 'outline'"
							theme="gray"
							size="sm"
							:label="v.label"
							@click="store.updateSelectedTextProperties({ verticalAlign: v.value })"
						/>
					</div>

					<!-- Text Color -->
					<div class="space-y-1.5">
						<label class="text-xs font-medium text-ink-gray-6">Color</label>
						<div class="grid grid-cols-7 gap-1">
							<button
								v-for="color in strokeSwatches"
								:key="color"
								type="button"
								class="w-6 h-6 rounded-1 border border-outline-gray-2 transition-transform hover:scale-110"
								:class="currentTextProps.color === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''"
								:style="{ backgroundColor: color }"
								@click="store.updateSelectedTextProperties({ color })"
							/>
							<label
								class="w-6 h-6 rounded-1 border border-outline-gray-2 cursor-pointer flex items-center justify-center bg-surface-gray-2 hover:bg-surface-gray-3"
								title="Custom text color"
							>
								<span class="lucide-pipette size-3 text-ink-gray-6" />
								<input
									type="color"
									class="sr-only"
									:value="toHexInput(currentTextProps.color, '#171717')"
									@input="
										store.updateSelectedTextProperties({
											color: ($event.target as HTMLInputElement).value,
										})
									"
								/>
							</label>
						</div>
					</div>
				</template>
				<p v-else class="text-xs text-ink-gray-5 py-2">
					Double-click any shape or add a text item to format text.
				</p>
			</template>

			<!-- ARRANGE TAB -->
			<template v-else-if="activeTab === 'arrange'">
				<!-- Exact Geometry (Vexlio precision) -->
				<div v-if="primaryBox" class="space-y-2">
					<label class="text-xs font-medium text-ink-gray-6">Position & Size</label>
					<div class="grid grid-cols-2 gap-1.5">
						<TextInput
							type="number"
							size="sm"
							variant="outline"
							:model-value="String(Math.round(primaryBox.x))"
							@change="store.setItemRect(primaryBox.id, { x: Number(($event.target as HTMLInputElement).value) })"
						>
							<template #prefix>
								<span class="text-[10px] font-medium text-ink-gray-5">X</span>
							</template>
						</TextInput>
						<TextInput
							type="number"
							size="sm"
							variant="outline"
							:model-value="String(Math.round(primaryBox.y))"
							@change="store.setItemRect(primaryBox.id, { y: Number(($event.target as HTMLInputElement).value) })"
						>
							<template #prefix>
								<span class="text-[10px] font-medium text-ink-gray-5">Y</span>
							</template>
						</TextInput>
						<TextInput
							type="number"
							size="sm"
							variant="outline"
							:model-value="String(Math.round(primaryBox.width))"
							@change="store.setItemRect(primaryBox.id, { width: Number(($event.target as HTMLInputElement).value) })"
						>
							<template #prefix>
								<span class="text-[10px] font-medium text-ink-gray-5">W</span>
							</template>
						</TextInput>
						<TextInput
							type="number"
							size="sm"
							variant="outline"
							:model-value="String(Math.round(primaryBox.height))"
							@change="store.setItemRect(primaryBox.id, { height: Number(($event.target as HTMLInputElement).value) })"
						>
							<template #prefix>
								<span class="text-[10px] font-medium text-ink-gray-5">H</span>
							</template>
						</TextInput>
					</div>
					<TextInput
						type="number"
						size="sm"
						variant="outline"
						:model-value="String(Math.round(primaryBox.rotation))"
						@change="store.setSelectedRotation(Number(($event.target as HTMLInputElement).value))"
					>
						<template #prefix>
							<span class="lucide-rotate-cw size-3 text-ink-gray-5" />
						</template>
						<template #suffix>
							<span class="text-[10px] text-ink-gray-5">deg</span>
						</template>
					</TextInput>
				</div>

				<Divider v-if="primaryBox" />

				<!-- Align & Distribute -->
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-ink-gray-6">Align</label>
					<div class="grid grid-cols-6 gap-1">
						<Button
							v-for="btn in alignButtons"
							:key="btn.edge"
							variant="outline"
							theme="gray"
							size="sm"
							:icon="btn.icon"
							:tooltip="btn.label"
							:disabled="selectionCount < 2"
							@click="store.alignSelected(btn.edge)"
						/>
					</div>
					<div class="grid grid-cols-2 gap-1.5 pt-1">
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Distribute H"
							:disabled="selectionCount < 3"
							@click="store.distributeSelected('horizontal')"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Distribute V"
							:disabled="selectionCount < 3"
							@click="store.distributeSelected('vertical')"
						/>
					</div>
				</div>

				<Divider />

				<!-- Layer Order -->
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-ink-gray-6">Order</label>
					<div class="grid grid-cols-2 gap-1.5">
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="To Front"
							@click="store.reorderSelected('front')"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Forward"
							@click="store.reorderSelected('forward')"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Backward"
							@click="store.reorderSelected('backward')"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="To Back"
							@click="store.reorderSelected('back')"
						/>
					</div>
				</div>

				<Divider />

				<!-- Group & Flip -->
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-ink-gray-6">Transform</label>
					<div class="grid grid-cols-2 gap-1.5">
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Flip H"
							icon-left="lucide-flip-horizontal-2"
							@click="store.flipSelected('h')"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Flip V"
							icon-left="lucide-flip-vertical-2"
							@click="store.flipSelected('v')"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Group"
							:disabled="selectionCount < 2"
							@click="store.groupSelected()"
						/>
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Ungroup"
							:disabled="!hasGroupSelected"
							@click="store.ungroupSelected()"
						/>
					</div>
				</div>
			</template>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
	Button,
	Checkbox,
	Divider,
	Select,
	Slider,
	TabButtons,
	TextInput,
} from 'frappe-ui'
import {
	isBoxItem,
	type BoxCanvasItem,
	type ConnectorCanvasItem,
	type FrameCanvasItem,
	type GridStyle,
	type ShapeCanvasItem,
	type ThemeMode,
} from '@/canvas/types'
import type { ConnectorDash, ConnectorMarker } from '@/connectors/types'
import { useCanvasStore } from '@/stores/canvas'
import { DEFAULT_FONT_ID, fonts, resolveFontFamily } from '@/text/fonts'
import type { TextAlign, TextProperties } from '@/text/types'

const props = defineProps<{
	requestedTab?: 'style' | 'text' | 'arrange'
	hidden?: boolean
}>()

defineEmits<{
	close: []
	'set-theme': [theme: ThemeMode]
}>()

const store = useCanvasStore()

const activeTab = ref<'style' | 'text' | 'arrange'>(props.requestedTab ?? 'style')
const tabOptions = [
	{ label: 'Style', value: 'style' },
	{ label: 'Text', value: 'text' },
	{ label: 'Arrange', value: 'arrange' },
]

watch(
	() => props.requestedTab,
	(tab) => {
		if (tab) activeTab.value = tab
	},
)

watch(
	() => store.selectedItem,
	(item) => {
		if (item?.kind === 'text') {
			activeTab.value = 'text'
		}
	},
)

const selectionCount = computed(() => store.selectedItems.length)
const primary = computed(() => store.primarySelectedItem)
const primaryBox = computed<BoxCanvasItem | null>(() =>
	primary.value && isBoxItem(primary.value) ? primary.value : null,
)
const primaryShape = computed<ShapeCanvasItem | null>(() =>
	primary.value?.kind === 'shape' ? primary.value : null,
)
const primaryFrame = computed<FrameCanvasItem | null>(() =>
	primary.value?.kind === 'frame' ? primary.value : null,
)
const primaryConnector = computed<ConnectorCanvasItem | null>(() =>
	primary.value?.kind === 'connector' ? primary.value : null,
)
const hasGroupSelected = computed(() =>
	store.selectedItems.some((i) => i.kind === 'group'),
)
const isAllLocked = computed(
	() => store.selectedItems.length > 0 && store.selectedItems.every((i) => i.locked),
)

const hasFillTarget = computed(
	() => Boolean(primaryShape.value || primaryFrame.value),
)
const hasStrokeTarget = computed(
	() => Boolean(primaryShape.value || primaryFrame.value || primaryConnector.value),
)
const hasCornerRadiusTarget = computed(
	() =>
		Boolean(
			primaryShape.value?.shapeType === 'rounded-rectangle' ||
				primaryShape.value?.shapeType === 'rectangle' ||
				primaryShape.value?.shapeType === 'flowchart-process' ||
				primaryShape.value?.shapeType === 'flowchart-alternate-process' ||
				primaryFrame.value ||
				primaryConnector.value?.routing === 'elbow',
		),
)
const hasTextTarget = computed(
	() =>
		Boolean(
			primary.value?.kind === 'text' ||
				primary.value?.kind === 'shape' ||
				(primary.value?.kind === 'connector' && primary.value.label),
		),
)

const fillSwatches = [
	'#ffffff',
	'#f3f4f6',
	'#dbeafe',
	'#dcfce7',
	'#fef9c3',
	'#fee2e2',
	'#f3e8ff',
	'#ffedd5',
	'#cffafe',
	'#1f1f23',
	'#2563eb',
	'#16a34a',
	'#dc2626',
]

const strokeSwatches = [
	'#171717',
	'#4b5563',
	'#9ca3af',
	'#e5e7eb',
	'#2563eb',
	'#0891b2',
	'#16a34a',
	'#ca8a04',
	'#ea580c',
	'#dc2626',
	'#9333ea',
	'#db2777',
	'#ffffff',
]

const gridStyleOptions: Array<{ label: string; value: GridStyle }> = [
	{ label: 'Dots', value: 'dots' },
	{ label: 'Lines', value: 'lines' },
	{ label: 'None', value: 'none' },
]

const dashOptions: Array<{ label: string; value: ConnectorDash }> = [
	{ label: 'Solid', value: 'solid' },
	{ label: 'Dash', value: 'dashed' },
	{ label: 'Dot', value: 'dotted' },
]

const routingOptions: Array<{ label: string; value: 'straight' | 'elbow' | 'curved' }> = [
	{ label: 'Straight', value: 'straight' },
	{ label: 'Elbow', value: 'elbow' },
	{ label: 'Curved', value: 'curved' },
]

const markerOptions: Array<{ label: string; value: ConnectorMarker }> = [
	{ label: 'None', value: 'none' },
	{ label: 'Arrow', value: 'arrow' },
	{ label: 'Filled', value: 'filled-arrow' },
	{ label: 'Circle', value: 'circle' },
	{ label: 'Diamond', value: 'diamond' },
]

const alignHOptions: Array<{ label: string; value: TextAlign; icon: string }> = [
	{ label: 'Align Left', value: 'left', icon: 'lucide-align-left' },
	{ label: 'Align Center', value: 'center', icon: 'lucide-align-center' },
	{ label: 'Align Right', value: 'right', icon: 'lucide-align-right' },
]

const alignVOptions: Array<{ label: string; value: 'top' | 'center' | 'bottom' }> = [
	{ label: 'Top', value: 'top' },
	{ label: 'Middle', value: 'center' },
	{ label: 'Bottom', value: 'bottom' },
]

const alignButtons = [
	{ edge: 'left' as const, label: 'Align Left', icon: 'lucide-align-start-vertical' },
	{ edge: 'center' as const, label: 'Align Center H', icon: 'lucide-align-center-vertical' },
	{ edge: 'right' as const, label: 'Align Right', icon: 'lucide-align-end-vertical' },
	{ edge: 'top' as const, label: 'Align Top', icon: 'lucide-align-start-horizontal' },
	{ edge: 'middle' as const, label: 'Align Middle V', icon: 'lucide-align-center-horizontal' },
	{ edge: 'bottom' as const, label: 'Align Bottom', icon: 'lucide-align-end-horizontal' },
]

const fontSelectOptions = fonts.map((font) => ({
	label: font.label,
	value: font.id,
	family: font.family,
}))

const currentFill = computed(() => {
	if (primaryShape.value) return primaryShape.value.properties.fill
	if (primaryFrame.value) return primaryFrame.value.properties.fill
	return '#ffffff'
})

const currentStroke = computed(() => {
	if (primaryShape.value) return primaryShape.value.properties.stroke
	if (primaryFrame.value) return primaryFrame.value.properties.stroke
	if (primaryConnector.value) return primaryConnector.value.properties.stroke
	return '#171717'
})

const currentStrokeWidth = computed(() => {
	if (primaryShape.value) return primaryShape.value.properties.strokeWidth
	if (primaryFrame.value) return primaryFrame.value.properties.strokeWidth
	if (primaryConnector.value) return primaryConnector.value.properties.strokeWidth
	return 1.5
})

const currentDash = computed<ConnectorDash>(() => {
	if (primaryShape.value) return primaryShape.value.properties.dash ?? 'solid'
	if (primaryFrame.value) return primaryFrame.value.properties.dashed ? 'dashed' : 'solid'
	if (primaryConnector.value) return primaryConnector.value.properties.dash
	return 'solid'
})

const currentCornerRadius = computed(() => {
	if (primaryShape.value) return primaryShape.value.properties.cornerRadius ?? 0
	if (primaryFrame.value) return primaryFrame.value.properties.cornerRadius ?? 8
	if (primaryConnector.value) return primaryConnector.value.properties.cornerRadius ?? 8
	return 0
})

const currentOpacity = computed(() => primary.value?.opacity ?? 1)

const currentTextProps = computed<TextProperties>(() => {
	const item = primary.value
	if (item?.kind === 'text') return item.properties
	if (item?.kind === 'shape' && item.text) return item.text.properties
	if (item?.kind === 'connector' && item.label?.style) {
		return {
			fontFamily: DEFAULT_FONT_ID,
			fontSize: 12,
			fontWeight: 500,
			color: '#171717',
			textAlign: 'center',
			lineHeight: 1.3,
			...item.label.style,
		}
	}
	return {
		fontFamily: DEFAULT_FONT_ID,
		fontSize: 14,
		fontWeight: 500,
		color: '#171717',
		textAlign: 'center',
		lineHeight: 1.35,
	}
})

function onCornerRadiusSlider(val: number[] | undefined) {
	const next = val?.[0]
	if (typeof next === 'number' && Number.isFinite(next)) {
		applyCornerRadius(next)
	}
}

function onOpacitySlider(val: number[] | undefined) {
	const next = val?.[0]
	if (typeof next === 'number' && Number.isFinite(next)) {
		store.setSelectedOpacity(next / 100)
	}
}

function toHexInput(val: string, fallback: string): string {
	return /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback
}

function applyFill(color: string) {
	if (store.selectedItems.some((i) => i.kind === 'shape')) {
		store.updateSelectedShapeProperties({ fill: color })
	}
	if (store.selectedItems.some((i) => i.kind === 'frame')) {
		store.updateSelectedFrameProperties({ fill: color })
	}
}

function applyStroke(color: string) {
	if (store.selectedItems.some((i) => i.kind === 'shape')) {
		store.updateSelectedShapeProperties({ stroke: color })
	}
	if (store.selectedItems.some((i) => i.kind === 'frame')) {
		store.updateSelectedFrameProperties({ stroke: color })
	}
	if (store.selectedItems.some((i) => i.kind === 'connector')) {
		store.updateSelectedConnectorProperties({ stroke: color })
	}
}

function applyStrokeWidth(strokeWidth: number) {
	if (store.selectedItems.some((i) => i.kind === 'shape')) {
		store.updateSelectedShapeProperties({ strokeWidth })
	}
	if (store.selectedItems.some((i) => i.kind === 'frame')) {
		store.updateSelectedFrameProperties({ strokeWidth })
	}
	if (store.selectedItems.some((i) => i.kind === 'connector')) {
		store.updateSelectedConnectorProperties({ strokeWidth })
	}
}

function applyDash(dash: ConnectorDash) {
	if (store.selectedItems.some((i) => i.kind === 'shape')) {
		store.updateSelectedShapeProperties({ dash })
	}
	if (store.selectedItems.some((i) => i.kind === 'frame')) {
		store.updateSelectedFrameProperties({ dashed: dash !== 'solid' })
	}
	if (store.selectedItems.some((i) => i.kind === 'connector')) {
		store.updateSelectedConnectorProperties({ dash })
	}
}

function applyCornerRadius(cornerRadius: number) {
	if (store.selectedItems.some((i) => i.kind === 'shape')) {
		store.updateSelectedShapeProperties({ cornerRadius })
	}
	if (store.selectedItems.some((i) => i.kind === 'frame')) {
		store.updateSelectedFrameProperties({ cornerRadius })
	}
	if (store.selectedItems.some((i) => i.kind === 'connector')) {
		store.updateSelectedConnectorProperties({ cornerRadius })
	}
}
</script>
