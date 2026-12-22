<template>
	<div class="fixed inset-0 w-screen h-screen overflow-hidden bg-surface-base bg-dot-grid">
		<!-- Canvas -->
		<SpaceCanvas :tool="activeCavasToolBarTab" />

		<!-- Navbar -->
		<div class="fixed top-0 inset-x-0 z-20 p-4 flex items-center justify-between pointer-events-none">
			<div class="flex items-center gap-5 pointer-events-auto">
				<img src="../../../scribble/public/images/arrow+text-horizontal.png" alt="" class="h-10" />
				<div>
					<Breadcrumbs :items="[
						{ label: 'Space' },
						{ label: 'Untitled' },
					]" />
				</div>
			</div>
			<div class="flex gap-3 items-center pointer-events-auto">
				<Button v-if="!isSaved" variant="outline" theme="gray" size="sm" icon="lucide-save"
					@click="toggleSave" />
				<Button v-else variant="outline" theme="gray" size="sm" icon="lucide-save-check" @click="toggleSave" />
				<Button variant="outline" theme="gray" size="sm" icon="lucide-undo-2"
					:disabled="!canvas.canUndo" @click="canvas.undo()" />
				<Button variant="outline" theme="gray" size="sm" icon="lucide-redo-2"
					:disabled="!canvas.canRedo" @click="canvas.redo()" />
				<Button variant="subtle" theme="gray" size="sm" label="Share" icon-left="lucide-share-2" />
				<Button variant="solid" theme="gray" size="sm" label="Publish" icon-left="lucide-upload" />
			</div>
		</div>

		<!-- Primary Sidebar -->
		<div class="fixed left-4 top-[4.5rem] bottom-4 z-20 flex flex-col justify-between items-start pointer-events-none">
			<div ref="sidebarRef" class="flex flex-col gap-3 items-center pt-10 pointer-events-auto">
					<Button variant="subtle" theme="gray" size="md" icon="lucide-layout-template" tooltip="Templates" />
					<Popover v-model:open="isFramesPopoverOpen" trigger="manual" side="right" align="start"
						:offset="12" :collision-padding="16" :reference="sidebarRef ?? undefined">
						<template #trigger>
							<div @mouseenter="openFramesPopover" @mouseleave="scheduleCloseFramesPopover">
								<Button variant="subtle" theme="gray" size="md" icon="lucide-frame"
									aria-label="Frames" />
							</div>
						</template>
						<template #default="{ close }">
							<div class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
								@mouseenter="cancelCloseFramesPopover" @mouseleave="scheduleCloseFramesPopover">
								<div class="flex justify-between items-center shrink-0">
									<h1 class="text-ink-gray-5 text-md font-medium">Frames</h1>
									<div class="flex gap-1">
										<Button variant="ghost" theme="gray" size="sm" icon="lucide-x"
											class="!text-ink-gray-6" @click="close" />
									</div>
								</div>
								<TextInput v-model="framesSearchQuery" variant="outline" type="search"
									placeholder="Search frames" aria-label="Search frames" class="w-full shrink-0">
									<template #prefix>
										<span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true" />
									</template>
								</TextInput>
								<!-- Categorized Frames -->
								<div v-if="groupedFrames.length"
									class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
									<div v-for="group in groupedFrames" :key="group.id" class="space-y-2">
										<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
										<div class="grid grid-cols-2 gap-2">
											<button v-for="frame in group.frames" :key="frame.type" type="button"
												:aria-label="frame.label"
												class="flex flex-col items-center gap-1 p-2 rounded-4 hover:bg-surface-gray-2 transition-colors cursor-pointer"
												@click="handleAddFrame(frame, close)">
												<div class="w-16 h-11 flex items-center justify-center text-ink-gray-5">
													<FrameRenderer :frame="frame" />
												</div>
												<span class="text-xs font-medium text-ink-gray-7 truncate w-full text-center">
													{{ frame.label }}
												</span>
												<span class="text-[10px] text-ink-gray-5 leading-none">
													{{ frame.subtitle }}
												</span>
											</button>
										</div>
									</div>
								</div>
								<p v-else class="text-xs text-ink-gray-5 text-center py-4 shrink-0">
									No frames found
								</p>
							</div>
						</template>
					</Popover>
					<Popover v-model:open="isShapesPopoverOpen" trigger="manual" side="right" align="start"
						:offset="12" :collision-padding="16" :reference="sidebarRef ?? undefined">
						<template #trigger>
							<div @mouseenter="openShapesPopover" @mouseleave="scheduleCloseShapesPopover">
								<Button variant="subtle" theme="gray" size="md" icon="lucide-shapes"
									aria-label="Shapes" />
							</div>
						</template>
						<template #default="{ close }">
							<div class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
								@mouseenter="cancelCloseShapesPopover" @mouseleave="scheduleCloseShapesPopover">
								<div class="flex justify-between items-center shrink-0">
									<h1 class="text-ink-gray-5 text-md font-medium">Shapes</h1>
									<div class="flex gap-1">
										<Button variant="ghost" theme="gray" size="sm" icon="lucide-x"
											class="!text-ink-gray-6" @click="close" />
									</div>
								</div>
								<TextInput v-model="shapesSearchQuery" variant="outline" type="search"
									placeholder="Search shapes" aria-label="Search shapes" class="w-full shrink-0">
									<template #prefix>
										<span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true" />
									</template>
								</TextInput>
								<!-- Categorized Shapes -->
								<div v-if="groupedShapes.length" class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
									<div v-for="group in groupedShapes" :key="group.id" class="space-y-2">
										<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
										<div class="grid grid-cols-4 gap-2">
											<Tooltip v-for="shape in group.shapes" :key="shape.type" :text="shape.label" side="bottom"
												:hover-delay="200">
												<button type="button" :aria-label="shape.label"
													class="flex flex-col items-center gap-1 p-1 hover:scale-110 transition-all duration-200 ease-in-out cursor-pointer"
													@click="handleAddShape(shape, close)">
													<!-- Shape Preview -->
													<div class="w-10 h-9 flex items-center justify-center text-ink-gray-5">
														<ShapeRenderer :shape="shape" />
													</div>
												</button>
											</Tooltip>
										</div>
									</div>
								</div>
								<p v-else class="text-xs text-ink-gray-5 text-center py-4 shrink-0">
									No shapes found
								</p>
							</div>

						</template>
					</Popover>
					<Popover v-model:open="isTextPopoverOpen" trigger="manual" side="right" align="start"
						:offset="12" :collision-padding="16" :reference="sidebarRef ?? undefined">
						<template #trigger>
							<div @mouseenter="openTextPopover" @mouseleave="scheduleCloseTextPopover">
								<Button variant="subtle" theme="gray" size="md" icon="lucide-a-large-small"
									aria-label="Text" />
							</div>
						</template>
						<template #default="{ close }">
							<div class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
								@mouseenter="cancelCloseTextPopover" @mouseleave="scheduleCloseTextPopover">
								<div class="flex justify-between items-center shrink-0">
									<h1 class="text-ink-gray-5 text-md font-medium">Text</h1>
									<div class="flex gap-1">
										<Button variant="ghost" theme="gray" size="sm" icon="lucide-x"
											class="!text-ink-gray-6" @click="close" />
									</div>
								</div>
								<TextInput v-model="textSearchQuery" variant="outline" type="search"
									placeholder="Search text styles" aria-label="Search text styles"
									class="w-full shrink-0">
									<template #prefix>
										<span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true" />
									</template>
								</TextInput>
								<!-- Categorized Text Presets -->
								<div v-if="groupedTextPresets.length"
									class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
									<div v-for="group in groupedTextPresets" :key="group.id" class="space-y-1.5">
										<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
										<div class="flex flex-col gap-1">
											<button v-for="preset in group.presets" :key="preset.type" type="button"
												:aria-label="preset.label"
												class="w-full text-left px-2 py-1.5 rounded-4 text-ink-gray-7 hover:bg-surface-gray-2 transition-colors cursor-pointer"
												@click="handleAddText(preset, close)">
												<TextRenderer :preset="preset" />
											</button>
										</div>
									</div>
								</div>
								<p v-else class="text-xs text-ink-gray-5 text-center py-4 shrink-0">
									No text styles found
								</p>
							</div>
						</template>
					</Popover>
					<Popover v-model:open="isConnectorsPopoverOpen" trigger="manual" side="right" align="start"
						:offset="12" :collision-padding="16" :reference="sidebarRef ?? undefined">
						<template #trigger>
							<div @mouseenter="openConnectorsPopover" @mouseleave="scheduleCloseConnectorsPopover">
								<Button variant="subtle" theme="gray" size="md" icon="lucide-arrow-right"
									aria-label="Connectors" />
							</div>
						</template>
						<template #default="{ close }">
							<div class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
								@mouseenter="cancelCloseConnectorsPopover" @mouseleave="scheduleCloseConnectorsPopover">
								<div class="flex justify-between items-center shrink-0">
									<h1 class="text-ink-gray-5 text-md font-medium">Connectors</h1>
									<div class="flex gap-1">
										<Button variant="ghost" theme="gray" size="sm" icon="lucide-x"
											class="!text-ink-gray-6" @click="close" />
									</div>
								</div>
								<TextInput v-model="connectorsSearchQuery" variant="outline" type="search"
									placeholder="Search connectors" aria-label="Search connectors"
									class="w-full shrink-0">
									<template #prefix>
										<span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true" />
									</template>
								</TextInput>
								<!-- Categorized Connectors -->
								<div v-if="groupedConnectors.length"
									class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
									<div v-for="group in groupedConnectors" :key="group.id" class="space-y-2">
										<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
										<div class="grid grid-cols-4 gap-2">
											<Tooltip v-for="connector in group.connectors" :key="connector.type"
												:text="connector.label" side="bottom" :hover-delay="200">
												<button type="button" :aria-label="connector.label"
													class="flex flex-col items-center gap-1 p-1 hover:scale-110 transition-all duration-200 ease-in-out cursor-pointer"
													@click="handleAddConnector(connector, close)">
													<!-- Connector Preview -->
													<div class="w-10 h-8 flex items-center justify-center text-ink-gray-5">
														<ConnectorRenderer :connector="connector" />
													</div>
												</button>
											</Tooltip>
										</div>
									</div>
								</div>
								<p v-else class="text-xs text-ink-gray-5 text-center py-4 shrink-0">
									No connectors found
								</p>
							</div>
						</template>
					</Popover>
					<Button disabled variant="subtle" theme="gray" size="md" icon="lucide-cloud-upload" tooltip="In Progress" />
					<Button disabled variant="subtle" theme="gray" size="md" icon="lucide-code-xml" tooltip="In Progress" />
				</div>
				<div class="flex flex-col gap-3 items-center pointer-events-auto">
					<Button variant="subtle" theme="gray" size="md" icon="lucide-settings" />
					<Avatar src="../assets/people/amar-karthick-p.png" label="Amar Karthick P" size="xl" theme="blue" />
				</div>
		</div>

		<!-- Bottom Canvas Toolbar -->
		<div class="fixed bottom-4 left-16 right-[17rem] z-20 flex justify-between items-center pointer-events-none">
			<div class="flex gap-3 items-center pointer-events-auto">
				<Button variant="subtle" theme="gray" size="md" icon="lucide-maximize" tooltip="Full Screen" />
				<div class="w-32 bg-surface-gray-3 rounded-4 p-2">
					<Slider :min="0" :max="100" value=80 tooltip="Zoom" />
				</div>
				<Button variant="subtle" theme="gray" size="md" icon="lucide-map" tooltip="Mini Map" />
			</div>
			<div class="pointer-events-auto">
				<TabButtons v-model="activeCavasToolBarTab" :options="cavasToolBarTab" variant="subtle" size="md" />
			</div>
			<div class="flex gap-3 pointer-events-auto">
				<Button variant="subtle" theme="gray" size="md" icon="lucide-layers" tooltip="Layers" />
				<Button variant="subtle" theme="gray" size="md" icon="lucide-focus" tooltip="Zen Mode" />
			</div>
		</div>

		<!-- Format -->
		<div class="fixed top-[4.5rem] right-4 bottom-4 w-60 z-20 rounded-4 bg-surface-sidebar px-4 py-2 space-y-1 shadow-sm overflow-y-auto">
			<div class="flex justify-between items-center">
				<h1 class="text-ink-gray-5 text-md font-medium">Format</h1>
				<div class="flex gap-1">
					<Button variant="ghost" theme="gray" size="sm" icon="lucide-lock-keyhole-open" tooltip="Lock"
						class="!text-ink-gray-6" />
					<Button variant="ghost" theme="gray" size="sm" icon="lucide-panel-right-close" tooltip="Hide"
						class="!text-ink-gray-6" />
				</div>
			</div>
			<div class="flex items-center justify-center">
				<TabButtons v-model="activePropertyTab" :options="propertyTabOptions" variant="underline" />
			</div>
			<div v-if="activePropertyTab === 'text'" class="pt-3 space-y-3">
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-ink-gray-6">Font Family</label>
					<Select v-model="selectedFontFamily" :options="fontSelectOptions" size="sm" variant="outline"
						class="w-full" :style="{ fontFamily: resolveFontFamily(selectedFontFamily) }">
						<template #item-label="{ item }">
							<span class="truncate text-sm" :style="{ fontFamily: item.family }">
								{{ item.label }}
							</span>
						</template>
					</Select>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { Button, Avatar, Breadcrumbs, TabButtons, toast, Slider, Popover, TextInput, Tooltip, Select } from 'frappe-ui';
import SpaceCanvas from '@/canvas/SpaceCanvas.vue';
import { useCanvasStore } from '@/stores/canvas';
import { ShapeRenderer, shapeCategories, shapes, type ShapeDefinition } from '@/shapes/registry';
import { ConnectorRenderer, connectorCategories, connectors, type ConnectorDefinition } from '@/connectors/registry';
import { DEFAULT_FONT_ID, TextRenderer, fonts, resolveFontFamily, textCategories, textPresets, type TextDefinition } from '@/text/registry';
import { FrameRenderer, frameCategories, frames, type FrameDefinition } from '@/frames/registry';

const canvas = useCanvasStore()

// Property Tabs
const activePropertyTab = ref('style')
const propertyTabOptions = [
	{ label: 'Style', value: 'style' },
	{ label: 'Text', value: 'text' },
	{ label: 'Arrange', value: 'arrange' },
]

// Text Formatting
const selectedFontFamily = ref(DEFAULT_FONT_ID)
const fontSelectOptions = fonts.map((font) => ({
	label: font.label,
	value: font.id,
	family: font.family,
}))

watch(
	() => canvas.selectedItem,
	(item) => {
		if (item?.kind === 'text') {
			selectedFontFamily.value = item.properties.fontFamily
			activePropertyTab.value = 'text'
		}
	},
)

watch(selectedFontFamily, (fontId) => {
	if (
		canvas.selectedItem?.kind === 'text' &&
		canvas.selectedItem.properties.fontFamily !== fontId
	) {
		canvas.updateSelectedTextProperties({ fontFamily: fontId })
	}
})

function handleAddFrame(frame: FrameDefinition, close: () => void) {
	canvas.addFrame(frame)
	activeCavasToolBarTab.value = 'select'
	close()
}

function handleAddShape(shape: ShapeDefinition, close: () => void) {
	canvas.addShape(shape)
	activeCavasToolBarTab.value = 'select'
	close()
}

function handleAddText(preset: TextDefinition, close: () => void) {
	canvas.addText(preset, { fontFamily: selectedFontFamily.value })
	activeCavasToolBarTab.value = 'select'
	activePropertyTab.value = 'text'
	close()
}

function handleAddConnector(connector: ConnectorDefinition, close: () => void) {
	canvas.addConnector(connector)
	activeCavasToolBarTab.value = 'select'
	close()
}

// Canvas Tool Tabs
const activeCavasToolBarTab = ref('select')
const cavasToolBarTab = [
	{ label: 'Select', value: 'select', icon: 'lucide-mouse-pointer-2' },
	{ label: 'Hand', value: 'hand', icon: 'lucide-hand' },
	{ label: 'Pen', value: 'pen', icon: 'lucide-pen-tool' },
]

// Auto Save
const isSaved = ref(false)
function toggleSave() {
	isSaved.value = !isSaved.value

	if (isSaved.value) {
		toast.success('Changes saved successfully')
	} else {
		toast.info('Changes marked as unsaved')
	}
}

// Frames
const isFramesPopoverOpen = ref(false)
let closeFramesTimer: ReturnType<typeof setTimeout> | null = null

function cancelCloseFramesPopover() {
	if (closeFramesTimer) {
		clearTimeout(closeFramesTimer)
		closeFramesTimer = null
	}
}

function openFramesPopover() {
	cancelCloseFramesPopover()
	cancelCloseShapesPopover()
	cancelCloseTextPopover()
	cancelCloseConnectorsPopover()
	isShapesPopoverOpen.value = false
	isTextPopoverOpen.value = false
	isConnectorsPopoverOpen.value = false
	isFramesPopoverOpen.value = true
}

function scheduleCloseFramesPopover() {
	cancelCloseFramesPopover()
	closeFramesTimer = setTimeout(() => {
		isFramesPopoverOpen.value = false
	}, 150)
}

const framesSearchQuery = ref('')
const filteredFrames = computed(() => {
	const query = framesSearchQuery.value.trim().toLowerCase()
	if (!query) return frames
	return frames.filter((frame) => {
		const haystack = [frame.label, frame.subtitle, frame.type, frame.category, ...(frame.keywords ?? [])]
			.join(' ')
			.toLowerCase()
		return haystack.includes(query)
	})
})
const groupedFrames = computed(() =>
	frameCategories
		.map((cat) => ({
			...cat,
			frames: filteredFrames.value.filter((frame) => frame.category === cat.id),
		}))
		.filter((group) => group.frames.length > 0),
)

// Shapes
const sidebarRef = ref<HTMLElement | null>(null)
const isShapesPopoverOpen = ref(false)
let closeShapesTimer: ReturnType<typeof setTimeout> | null = null

function cancelCloseShapesPopover() {
	if (closeShapesTimer) {
		clearTimeout(closeShapesTimer)
		closeShapesTimer = null
	}
}

function openShapesPopover() {
	cancelCloseShapesPopover()
	cancelCloseFramesPopover()
	cancelCloseTextPopover()
	cancelCloseConnectorsPopover()
	isFramesPopoverOpen.value = false
	isTextPopoverOpen.value = false
	isConnectorsPopoverOpen.value = false
	isShapesPopoverOpen.value = true
}

function scheduleCloseShapesPopover() {
	cancelCloseShapesPopover()
	closeShapesTimer = setTimeout(() => {
		isShapesPopoverOpen.value = false
	}, 150)
}

// Connectors
const isConnectorsPopoverOpen = ref(false)
let closeConnectorsTimer: ReturnType<typeof setTimeout> | null = null

function cancelCloseConnectorsPopover() {
	if (closeConnectorsTimer) {
		clearTimeout(closeConnectorsTimer)
		closeConnectorsTimer = null
	}
}

function openConnectorsPopover() {
	cancelCloseConnectorsPopover()
	cancelCloseFramesPopover()
	cancelCloseShapesPopover()
	cancelCloseTextPopover()
	isFramesPopoverOpen.value = false
	isShapesPopoverOpen.value = false
	isTextPopoverOpen.value = false
	isConnectorsPopoverOpen.value = true
}

// Text
const isTextPopoverOpen = ref(false)
let closeTextTimer: ReturnType<typeof setTimeout> | null = null

function cancelCloseTextPopover() {
	if (closeTextTimer) {
		clearTimeout(closeTextTimer)
		closeTextTimer = null
	}
}

function openTextPopover() {
	cancelCloseTextPopover()
	cancelCloseFramesPopover()
	cancelCloseShapesPopover()
	cancelCloseConnectorsPopover()
	isFramesPopoverOpen.value = false
	isShapesPopoverOpen.value = false
	isConnectorsPopoverOpen.value = false
	isTextPopoverOpen.value = true
}

function scheduleCloseTextPopover() {
	cancelCloseTextPopover()
	closeTextTimer = setTimeout(() => {
		isTextPopoverOpen.value = false
	}, 150)
}

const textSearchQuery = ref('')
const filteredTextPresets = computed(() => {
	const query = textSearchQuery.value.trim().toLowerCase()
	if (!query) return textPresets
	return textPresets.filter((preset) => {
		const haystack = [preset.label, preset.type, preset.category, ...(preset.keywords ?? [])]
			.join(' ')
			.toLowerCase()
		return haystack.includes(query)
	})
})
const groupedTextPresets = computed(() =>
	textCategories
		.map((cat) => ({
			...cat,
			presets: filteredTextPresets.value.filter((preset) => preset.category === cat.id),
		}))
		.filter((group) => group.presets.length > 0),
)

function scheduleCloseConnectorsPopover() {
	cancelCloseConnectorsPopover()
	closeConnectorsTimer = setTimeout(() => {
		isConnectorsPopoverOpen.value = false
	}, 150)
}

const connectorsSearchQuery = ref('')
const filteredConnectors = computed(() => {
	const query = connectorsSearchQuery.value.trim().toLowerCase()
	if (!query) return connectors
	return connectors.filter((connector) => {
		const haystack = [connector.label, connector.type, connector.category, ...(connector.keywords ?? [])]
			.join(' ')
			.toLowerCase()
		return haystack.includes(query)
	})
})
const groupedConnectors = computed(() =>
	connectorCategories
		.map((cat) => ({
			...cat,
			connectors: filteredConnectors.value.filter((connector) => connector.category === cat.id),
		}))
		.filter((group) => group.connectors.length > 0),
)

onBeforeUnmount(() => {
	cancelCloseFramesPopover()
	cancelCloseShapesPopover()
	cancelCloseTextPopover()
	cancelCloseConnectorsPopover()
})

const shapesSearchQuery = ref('');
const filteredShapes = computed(() => {
	const query = shapesSearchQuery.value.trim().toLowerCase()
	if (!query) return shapes
	return shapes.filter((shape) => {
		const haystack = [shape.label, shape.type, shape.category, ...(shape.keywords ?? [])]
			.join(' ')
			.toLowerCase()
		return haystack.includes(query)
	})
})
const groupedShapes = computed(() =>
	shapeCategories
		.map((cat) => ({
			...cat,
			shapes: filteredShapes.value.filter((shape) => shape.category === cat.id),
		}))
		.filter((group) => group.shapes.length > 0),
)

</script>