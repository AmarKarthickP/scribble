<template>
	<div
		class="fixed inset-0 w-screen h-screen overflow-hidden bg-surface-base"
		:class="{ dark: canvas.meta.theme === 'dark' }"
	>
		<!-- Canvas -->
		<SpaceCanvas
			v-model:tool="activeCanvasTool"
			@open-command-palette="isCommandPaletteOpen = true"
			@open-shortcuts="isShortcutsOpen = true"
			@exit-zen="isZenMode = false"
			@open-note="openNoteForItem"
			@open-format="openFormatPanel"
		/>

		<!-- Navbar (slides in from top on open / slides up in Zen Mode) -->
		<div
			class="fixed top-0 inset-x-0 z-20 p-4 flex items-center justify-between pointer-events-none transition-all duration-500 ease-in-out"
			:class="isChromeHidden ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'"
		>
			<div
				class="flex items-center gap-5"
				:class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'"
			>
				<img
					:src="logoUrl"
					alt=""
					class="h-10"
				/>
				<div class="flex items-center">
					<router-link
						:to="{ name: 'Home' }"
						class="flex items-center rounded-4 px-0.5 py-1 text-lg-medium leading-tighter text-ink-gray-5 hover:text-ink-gray-7 transition-colors"
					>
						Space
					</router-link>
					<span
						class="mx-1 text-base text-ink-gray-4 select-none"
						aria-hidden="true"
					>/</span>
					<TextInput
						v-if="isEditingTitle"
						ref="titleInputRef"
						v-model="draftTitle"
						size="lg"
						variant="ghost"
						class="w-48 -translate-x-1"
						aria-label="Space name"
						@blur="saveTitle"
						@keydown.enter.prevent="saveTitle"
						@keydown.escape.prevent="cancelEditTitle"
					/>
					<button
						v-else
						type="button"
						class="flex items-center rounded-4 px-2 py-1 text-lg-medium leading-tighter text-ink-gray-9 hover:bg-surface-gray-2 transition-colors cursor-text truncate max-w-[260px]"
						title="Click to rename space"
						@click="startEditTitle"
					>
						{{ canvas.meta.title }}
					</button>
				</div>
			</div>
			<div
				class="flex gap-3 items-center"
				:class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'"
			>
				<Button
					v-if="canvas.isDirty"
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-save"
					@click="handleSave"
				/>
				<Button
					v-else
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-save-check"
					@click="handleSave"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-code-2"
					tooltip="Mermaid & Kits"
					aria-label="Mermaid & Kits"
					@click="isMermaidOpen = true"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-play"
					tooltip="Present Flows"
					aria-label="Present Flows"
					@click="isPresenting = true"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-history"
					tooltip="Version History"
					aria-label="Version History"
					@click="isVersionDrawerOpen = true"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-undo-2"
					:disabled="!canvas.canUndo"
					@click="canvas.undo()"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-redo-2"
					:disabled="!canvas.canRedo"
					@click="canvas.redo()"
				/>
				<Button
					variant="subtle"
					theme="gray"
					size="sm"
					label="Share"
					:icon-left="spaceShare.isPublic ? 'lucide-globe' : 'lucide-share-2'"
					@click="isShareOpen = true"
				/>
				<Button
					variant="solid"
					theme="gray"
					size="sm"
					:label="spaceShare.status === 'Published' ? 'Published' : 'Publish'"
					:icon-left="spaceShare.status === 'Published' ? 'lucide-check' : 'lucide-upload'"
					@click="isPublishOpen = true"
				/>
			</div>
		</div>

		<!-- Primary Sidebar (slides in from left on open / slides left in Zen Mode) -->
		<div
			class="fixed left-4 top-[4.5rem] bottom-4 z-20 flex flex-col justify-between items-start pointer-events-none transition-all duration-500 ease-in-out"
			:class="isChromeHidden ? '-translate-x-[calc(100%+2rem)] opacity-0' : 'translate-x-0 opacity-100'"
		>
			<div
				ref="sidebarRef"
				class="flex flex-col gap-3 items-center pt-10"
				:class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'"
			>
				<Button
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-layout-template"
					tooltip="Templates"
					aria-label="Templates"
					@click="isTemplatesOpen = true"
				/>
				<Popover
					v-model:open="openPopover.frames"
					trigger="manual"
					side="right"
					align="start"
					:offset="12"
					:collision-padding="16"
					:reference="sidebarRef ?? undefined"
				>
					<template #trigger>
						<div
							@mouseenter="showPopover('frames')"
							@mouseleave="scheduleClosePopover('frames')"
						>
							<Button
								variant="subtle"
								theme="gray"
								size="md"
								icon="lucide-frame"
								aria-label="Frames"
							/>
						</div>
					</template>
					<template #default="{ close }">
						<div
							class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
							@mouseenter="cancelClosePopover('frames')"
							@mouseleave="scheduleClosePopover('frames')"
						>
							<div class="flex justify-between items-center shrink-0">
								<h1 class="text-ink-gray-5 text-md font-medium">Frames</h1>
								<div class="flex gap-1">
									<Button
										variant="ghost"
										theme="gray"
										size="sm"
										icon="lucide-x"
										class="!text-ink-gray-6"
										@click="close"
									/>
								</div>
							</div>
							<TextInput
								v-model="framesSearchQuery"
								variant="outline"
								type="search"
								placeholder="Search frames"
								aria-label="Search frames"
								class="w-full shrink-0"
							>
								<template #prefix>
									<span
										class="lucide-search size-4 text-ink-gray-5"
										aria-hidden="true"
									/>
								</template>
							</TextInput>
							<!-- Categorized Frames -->
							<div
								v-if="groupedFrames.length"
								class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4"
							>
								<div
									v-for="group in groupedFrames"
									:key="group.id"
									class="space-y-2"
								>
									<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
									<div class="grid grid-cols-2 gap-2">
										<button
											v-for="frame in group.frames"
											:key="frame.type"
											type="button"
											:aria-label="frame.label"
											class="flex flex-col items-center gap-1 p-2 rounded-4 hover:bg-surface-gray-2 transition-colors cursor-pointer"
											@click="handleAddFrame(frame, close)"
										>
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
							<p
								v-else
								class="text-xs text-ink-gray-5 text-center py-4 shrink-0"
							>
								No frames found
							</p>
						</div>
					</template>
				</Popover>
				<Popover
					v-model:open="openPopover.shapes"
					trigger="manual"
					side="right"
					align="start"
					:offset="12"
					:collision-padding="16"
					:reference="sidebarRef ?? undefined"
				>
					<template #trigger>
						<div
							@mouseenter="showPopover('shapes')"
							@mouseleave="scheduleClosePopover('shapes')"
						>
							<Button
								variant="subtle"
								theme="gray"
								size="md"
								icon="lucide-shapes"
								aria-label="Shapes"
							/>
						</div>
					</template>
					<template #default="{ close }">
						<div
							class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
							@mouseenter="cancelClosePopover('shapes')"
							@mouseleave="scheduleClosePopover('shapes')"
						>
							<div class="flex justify-between items-center shrink-0">
								<h1 class="text-ink-gray-5 text-md font-medium">Shapes</h1>
								<div class="flex gap-1">
									<Button
										variant="ghost"
										theme="gray"
										size="sm"
										icon="lucide-x"
										class="!text-ink-gray-6"
										@click="close"
									/>
								</div>
							</div>
							<TextInput
								v-model="shapesSearchQuery"
								variant="outline"
								type="search"
								placeholder="Search shapes"
								aria-label="Search shapes"
								class="w-full shrink-0"
							>
								<template #prefix>
									<span
										class="lucide-search size-4 text-ink-gray-5"
										aria-hidden="true"
									/>
								</template>
							</TextInput>
							<!-- Categorized Shapes -->
							<div
								v-if="groupedShapes.length"
								class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4"
							>
								<div
									v-for="group in groupedShapes"
									:key="group.id"
									class="space-y-2"
								>
									<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
									<div class="grid grid-cols-4 gap-2">
										<Tooltip
											v-for="shape in group.shapes"
											:key="shape.type"
											:text="shape.label"
											side="bottom"
											:hover-delay="200"
										>
											<button
												type="button"
												:aria-label="shape.label"
												class="flex flex-col items-center gap-1 p-1 hover:scale-110 transition-all duration-200 ease-in-out cursor-pointer"
												@click="handleAddShape(shape, close)"
											>
												<!-- Shape Preview -->
												<div class="w-10 h-9 flex items-center justify-center text-ink-gray-5">
													<ShapeRenderer :shape="shape" />
												</div>
											</button>
										</Tooltip>
									</div>
								</div>
							</div>
							<p
								v-else
								class="text-xs text-ink-gray-5 text-center py-4 shrink-0"
							>
								No shapes found
							</p>
						</div>
					</template>
				</Popover>
				<Popover
					v-model:open="openPopover.text"
					trigger="manual"
					side="right"
					align="start"
					:offset="12"
					:collision-padding="16"
					:reference="sidebarRef ?? undefined"
				>
					<template #trigger>
						<div
							@mouseenter="showPopover('text')"
							@mouseleave="scheduleClosePopover('text')"
						>
							<Button
								variant="subtle"
								theme="gray"
								size="md"
								icon="lucide-a-large-small"
								aria-label="Text"
							/>
						</div>
					</template>
					<template #default="{ close }">
						<div
							class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
							@mouseenter="cancelClosePopover('text')"
							@mouseleave="scheduleClosePopover('text')"
						>
							<div class="flex justify-between items-center shrink-0">
								<h1 class="text-ink-gray-5 text-md font-medium">Text</h1>
								<div class="flex gap-1">
									<Button
										variant="ghost"
										theme="gray"
										size="sm"
										icon="lucide-x"
										class="!text-ink-gray-6"
										@click="close"
									/>
								</div>
							</div>
							<TextInput
								v-model="textSearchQuery"
								variant="outline"
								type="search"
								placeholder="Search text styles"
								aria-label="Search text styles"
								class="w-full shrink-0"
							>
								<template #prefix>
									<span
										class="lucide-search size-4 text-ink-gray-5"
										aria-hidden="true"
									/>
								</template>
							</TextInput>
							<!-- Categorized Text Presets -->
							<div
								v-if="groupedTextPresets.length"
								class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4"
							>
								<div
									v-for="group in groupedTextPresets"
									:key="group.id"
									class="space-y-1.5"
								>
									<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
									<div class="flex flex-col gap-1">
										<button
											v-for="preset in group.presets"
											:key="preset.type"
											type="button"
											:aria-label="preset.label"
											class="w-full text-left px-2 py-1.5 rounded-4 text-ink-gray-7 hover:bg-surface-gray-2 transition-colors cursor-pointer"
											@click="handleAddText(preset, close)"
										>
											<TextRenderer :preset="preset" />
										</button>
									</div>
								</div>
							</div>
							<p
								v-else
								class="text-xs text-ink-gray-5 text-center py-4 shrink-0"
							>
								No text styles found
							</p>
						</div>
					</template>
				</Popover>
				<Popover
					v-model:open="openPopover.connectors"
					trigger="manual"
					side="right"
					align="start"
					:offset="12"
					:collision-padding="16"
					:reference="sidebarRef ?? undefined"
				>
					<template #trigger>
						<div
							@mouseenter="showPopover('connectors')"
							@mouseleave="scheduleClosePopover('connectors')"
						>
							<Button
								variant="subtle"
								theme="gray"
								size="md"
								icon="lucide-arrow-right"
								aria-label="Connectors"
							/>
						</div>
					</template>
					<template #default="{ close }">
						<div
							class="px-3 py-2 flex flex-col gap-2 w-60 max-w-60 max-h-[calc(90vh-4.5rem)]"
							@mouseenter="cancelClosePopover('connectors')"
							@mouseleave="scheduleClosePopover('connectors')"
						>
							<div class="flex justify-between items-center shrink-0">
								<h1 class="text-ink-gray-5 text-md font-medium">Connectors</h1>
								<div class="flex gap-1">
									<Button
										variant="ghost"
										theme="gray"
										size="sm"
										icon="lucide-x"
										class="!text-ink-gray-6"
										@click="close"
									/>
								</div>
							</div>
							<TextInput
								v-model="connectorsSearchQuery"
								variant="outline"
								type="search"
								placeholder="Search connectors"
								aria-label="Search connectors"
								class="w-full shrink-0"
							>
								<template #prefix>
									<span
										class="lucide-search size-4 text-ink-gray-5"
										aria-hidden="true"
									/>
								</template>
							</TextInput>
							<!-- Categorized Connectors -->
							<div
								v-if="groupedConnectors.length"
								class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4"
							>
								<div
									v-for="group in groupedConnectors"
									:key="group.id"
									class="space-y-2"
								>
									<h2 class="text-ink-gray-6 text-sm font-medium">{{ group.label }}</h2>
									<div class="grid grid-cols-4 gap-2">
										<Tooltip
											v-for="connector in group.connectors"
											:key="connector.type"
											:text="connector.label"
											side="bottom"
											:hover-delay="200"
										>
											<button
												type="button"
												:aria-label="connector.label"
												class="flex flex-col items-center gap-1 p-1 hover:scale-110 transition-all duration-200 ease-in-out cursor-pointer"
												@click="handleAddConnector(connector, close)"
											>
												<!-- Connector Preview -->
												<div class="w-10 h-8 flex items-center justify-center text-ink-gray-5">
													<ConnectorRenderer :connector="connector" />
												</div>
											</button>
										</Tooltip>
									</div>
								</div>
							</div>
							<p
								v-else
								class="text-xs text-ink-gray-5 text-center py-4 shrink-0"
							>
								No connectors found
							</p>
						</div>
					</template>
				</Popover>
				<Button
					disabled
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-cloud-upload"
					tooltip="In Progress"
				/>
				<Button
					disabled
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-code-xml"
					tooltip="In Progress"
				/>
			</div>
			<div
				class="flex flex-col gap-3 items-center"
				:class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'"
			>
				<Button
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-settings"
					tooltip="Settings (Ctrl+Shift+,)"
					aria-label="Settings"
					@click="openSettings('canvas')"
				/>
				<Avatar
					:image="currentUserAvatar"
					:label="currentUser.full_name"
					size="xl"
					theme="blue"
				/>
			</div>
		</div>

		<!-- Bottom Canvas Toolbar (slides in from bottom on open / slides down in Zen Mode) -->
		<div
			class="fixed bottom-4 left-16 z-20 flex justify-between items-center pointer-events-none transition-all duration-500 ease-in-out"
			:class="[
				isFormatPanelOpen ? 'right-[17rem]' : 'right-4',
				isChromeHidden ? 'translate-y-[calc(100%+2rem)] opacity-0' : 'translate-y-0 opacity-100',
			]"
		>
			<div
				class="flex gap-3 items-center"
				:class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'"
			>
				<Button
					variant="subtle"
					theme="gray"
					size="md"
					:icon="isFullscreen ? 'lucide-minimize' : 'lucide-maximize'"
					tooltip="Full Screen"
					@click="toggleFullscreen"
				/>
				<div class="w-32 bg-surface-gray-3 rounded-4 p-2">
					<Slider
						:min="10"
						:max="400"
						:step="5"
						:model-value="[zoomPercent]"
						:tooltip="`Zoom ${zoomPercent}%`"
						@update:model-value="onZoomSlider"
					/>
				</div>
				<Button
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-map"
					tooltip="Mini Map"
					@click="isMinimapOpen = !isMinimapOpen"
				/>
			</div>
			<div :class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'">
				<TabButtons
					v-model="activeCanvasTool"
					:options="canvasToolTabs"
					variant="subtle"
					size="md"
				/>
			</div>
			<div
				class="flex gap-3"
				:class="isChromeHidden ? 'pointer-events-none' : 'pointer-events-auto'"
			>
				<Button
					v-if="!isFormatPanelOpen"
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-panel-right-open"
					tooltip="Show Format"
					@click="isFormatPanelOpen = true"
				/>
				<Button
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-layers"
					tooltip="Layers"
					@click="isLayersOpen = !isLayersOpen"
				/>
				<Button
					variant="subtle"
					theme="gray"
					size="md"
					icon="lucide-focus"
					tooltip="Zen Mode"
					@click="isZenMode = true"
				/>
			</div>
		</div>

		<!-- Zen Mode Exit Pill -->
		<Transition
			enter-active-class="transition-all duration-500 ease-out"
			enter-from-class="translate-y-4 opacity-0"
			enter-to-class="translate-y-0 opacity-100"
			leave-active-class="transition-all duration-300 ease-in"
			leave-from-class="translate-y-0 opacity-100"
			leave-to-class="translate-y-4 opacity-0"
		>
			<div
				v-if="isZenMode"
				class="fixed bottom-4 right-4 z-20 pointer-events-auto"
			>
				<Button
					variant="subtle"
					theme="gray"
					size="sm"
					icon="lucide-minimize-2"
					tooltip="Exit Zen Mode (Esc)"
					@click="isZenMode = false"
				/>
			</div>
		</Transition>

		<!-- Format (slides in from right on open / slides right when hidden or in Zen Mode) -->
		<FormatPanel
			:requested-tab="requestedFormatTab"
			:hidden="!isFormatPanelOpen || isChromeHidden"
			@close="isFormatPanelOpen = false"
			@set-theme="setTheme"
		/>

		<!-- Command Palette (Ctrl+K) -->
		<CommandPalette
			v-model="isCommandPaletteOpen"
			@toggle-theme="toggleTheme"
			@open-shortcuts="isShortcutsOpen = true"
			@open-templates="isTemplatesOpen = true"
			@open-share="isShareOpen = true"
			@open-publish="isPublishOpen = true"
			@open-history="isVersionDrawerOpen = true"
			@open-mermaid="isMermaidOpen = true"
			@start-presentation="isPresenting = true"
			@open-note="() => { if (canvas.selectedId) openNoteForItem(canvas.selectedId) }"
			@select-tool="(t) => (activeCanvasTool = t)"
		/>

		<!-- Keyboard Shortcuts Dialog (?) -->
		<ShortcutsDialog v-model="isShortcutsOpen" />

		<!-- Flowchart Templates Gallery -->
		<TemplatesDialog
			v-model:open="isTemplatesOpen"
			mode="canvas"
		/>

		<!-- Share Dialog -->
		<ShareDialog
			v-model="isShareOpen"
			:space-name="spaceName"
			:title="canvas.meta.title"
			:status="spaceShare.status"
			:is-public="spaceShare.isPublic"
			:share-token="spaceShare.shareToken"
			@updated="onShareUpdated"
		/>

		<!-- Publish & Export Dialog -->
		<PublishDialog
			v-model="isPublishOpen"
			:space-name="spaceName"
			:status="spaceShare.status"
			:is-public="spaceShare.isPublic"
			:share-token="spaceShare.shareToken"
			@updated="onPublishUpdated"
		/>

		<!-- Version History Drawer -->
		<VersionDrawer
			v-model="isVersionDrawerOpen"
			:space-name="spaceName"
		/>

		<!-- Interactive Minimap -->
		<Minimap
			v-if="isMinimapOpen && !isChromeHidden"
			@close="isMinimapOpen = false"
		/>

		<!-- Layers Panel -->
		<LayersPanel v-model="isLayersOpen" />

		<!-- Vexlio-style Popup Note Dialog -->
		<NotePopover
			v-model="isNoteOpen"
			:item-id="noteTargetId"
		/>

		<!-- Diagrams-as-Code (Mermaid) & Custom Kits Dialog -->
		<MermaidDrawer v-model="isMermaidOpen" />

		<!-- Presentation / Flows Mode -->
		<PresentationMode v-model="isPresenting" />
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
	Avatar,
	Button,
	Popover,
	Slider,
	TabButtons,
	TextInput,
	Tooltip,
	toast,
	useColorScheme,
} from 'frappe-ui'
import defaultAvatar from '@/assets/people/amar-karthick-p.png'
import SpaceCanvas from '@/canvas/SpaceCanvas.vue'
import Minimap from '@/canvas/Minimap.vue'
import type { SceneDocument, ThemeMode, ToolId } from '@/canvas/types'
import CommandPalette from '@/components/CommandPalette.vue'
import FormatPanel from '@/components/FormatPanel.vue'
import LayersPanel from '@/components/LayersPanel.vue'
import MermaidDrawer from '@/components/MermaidDrawer.vue'
import NotePopover from '@/components/NotePopover.vue'
import PresentationMode from '@/components/PresentationMode.vue'
import PublishDialog from '@/components/PublishDialog.vue'
import ShareDialog from '@/components/ShareDialog.vue'
import ShortcutsDialog from '@/components/ShortcutsDialog.vue'
import TemplatesDialog from '@/components/TemplatesDialog.vue'
import VersionDrawer from '@/components/VersionDrawer.vue'
import { openSettings } from '@/composables/useSettingsDialog'
import { FADE_DURATION_MS, prefersReducedMotion, useSpaceTransition } from '@/composables/useSpaceTransition'
import {
	ConnectorRenderer,
	connectorCategories,
	connectors,
	type ConnectorDefinition,
} from '@/connectors/registry'
import {
	FrameRenderer,
	frameCategories,
	frames,
	type FrameDefinition,
} from '@/frames/registry'
import {
	ShapeRenderer,
	shapeCategories,
	shapes,
	type ShapeDefinition,
} from '@/shapes/registry'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore } from '@/stores/settings'
import { useSpacesStore } from '@/stores/spaces'
import { usersStore } from '@/stores/users'
import {
	TextRenderer,
	textCategories,
	textPresets,
	type TextDefinition,
} from '@/text/registry'

const props = defineProps<{
	name?: string
}>()

const route = useRoute()
const router = useRouter()
const canvas = useCanvasStore()
const settingsStore = useSettingsStore()
const spacesStore = useSpacesStore()
const users = usersStore()
const spaceTransition = useSpaceTransition()
const { setColorScheme } = useColorScheme()

const spaceName = computed(() => props.name || String(route.params.name || ''))

const logoUrl = '/assets/scribble/images/arrow+text-horizontal.png'

const currentUser = computed(() => users.getUser('sessionUser'))
const currentUserAvatar = computed(
	() => currentUser.value.user_image || defaultAvatar,
)

// Canvas Tool Tabs (matches original 3-tab UI)
const activeCanvasTool = ref<ToolId>('select')
const canvasToolTabs = [
	{ label: 'Select', value: 'select', icon: 'lucide-mouse-pointer-2' },
	{ label: 'Hand', value: 'hand', icon: 'lucide-hand' },
	{ label: 'Pen', value: 'pen', icon: 'lucide-pen-tool' },
]

const isMinimapOpen = ref(false)
const isLayersOpen = ref(false)
const isNoteOpen = ref(false)
const isMermaidOpen = ref(false)
const isPresenting = ref(false)
const noteTargetId = ref<string | null>(null)

function openNoteForItem(itemId: string) {
	noteTargetId.value = itemId
	isNoteOpen.value = true
}

function openFormatPanel(tab: 'style' | 'text' | 'arrange' = 'style') {
	requestedFormatTab.value = tab
	isFormatPanelOpen.value = true
}

const isFormatPanelOpen = ref(true)
const requestedFormatTab = ref<'style' | 'text' | 'arrange' | undefined>(undefined)
const isCommandPaletteOpen = ref(false)
const isShortcutsOpen = ref(false)
const isTemplatesOpen = ref(false)
const isFullscreen = ref(false)
const isZenMode = ref(false)
const isChromeEntered = ref(prefersReducedMotion())
const isChromeHidden = computed(() => isZenMode.value || isPresenting.value || !isChromeEntered.value)

watch(
	[isFormatPanelOpen, isZenMode],
	([formatOpen, zen]) => {
		if (zen) {
			canvas.setViewportInsets({ top: 36, right: 36, bottom: 36, left: 36 })
		} else {
			canvas.setViewportInsets({
				top: 76,
				right: formatOpen ? 296 : 48,
				bottom: 68,
				left: 84,
			})
		}
	},
	{ immediate: true },
)

let entranceRaf1: number | null = null
let entranceRaf2: number | null = null
let entranceTimer: ReturnType<typeof setTimeout> | null = null

function triggerChromeEntrance(delayMs = 0) {
	if (prefersReducedMotion()) {
		isChromeEntered.value = true
		return
	}
	const start = () => {
		entranceRaf1 = requestAnimationFrame(() => {
			entranceRaf2 = requestAnimationFrame(() => {
				isChromeEntered.value = true
			})
		})
	}
	if (delayMs > 0) {
		entranceTimer = setTimeout(start, delayMs)
	} else {
		start()
	}
}

// Inline Space Name Editing
const isEditingTitle = ref(false)
const draftTitle = ref('')
const titleInputRef = ref<{ focus?: () => void } | null>(null)

function startEditTitle() {
	draftTitle.value = canvas.meta.title
	isEditingTitle.value = true
	nextTick(() => {
		titleInputRef.value?.focus?.()
	})
}

function cancelEditTitle() {
	isEditingTitle.value = false
	draftTitle.value = canvas.meta.title
}

async function saveTitle() {
	if (!isEditingTitle.value) return
	isEditingTitle.value = false
	const clean = draftTitle.value.trim()
	if (!clean || clean === canvas.meta.title) return
	const previous = canvas.meta.title
	canvas.setTitle(clean)
	if (spaceName.value) {
		try {
			await spacesStore.renameSpace(spaceName.value, clean)
		} catch (err) {
			console.error(err)
			canvas.setTitle(previous)
			toast.error('Could not rename space')
		}
	}
}

watch(isZenMode, (zen) => {
	if (zen) {
		;(Object.keys(openPopover) as PopoverKey[]).forEach((k) => {
			cancelClosePopover(k)
			openPopover[k] = false
		})
	}
})

const zoomPercent = computed(() => Math.round(canvas.camera.zoom * 100))

function onZoomSlider(val: number[] | undefined) {
	const next = val?.[0]
	if (typeof next === 'number' && Number.isFinite(next)) {
		canvas.setZoom(next / 100)
	}
}

function applyTransientDocumentTheme(theme: ThemeMode) {
	if (typeof document !== 'undefined') {
		document.documentElement.setAttribute('data-theme', theme)
	}
}

function setTheme(theme: ThemeMode) {
	canvas.setTheme(theme)
	applyTransientDocumentTheme(theme)
}

function toggleTheme() {
	setTheme(canvas.meta.theme === 'dark' ? 'light' : 'dark')
}

async function handleSave() {
	const ok = await canvas.saveNow(false)
	if (ok) toast.success('Changes saved successfully')
	else toast.error('Could not save changes')
}

async function toggleFullscreen() {
	try {
		if (!document.fullscreenElement) {
			await document.documentElement.requestFullscreen()
		} else {
			await document.exitFullscreen()
		}
	} catch {
		toast.info('Fullscreen is not supported in this context')
	}
}

function onFullscreenChange() {
	isFullscreen.value = Boolean(document.fullscreenElement)
}

// Sidebar Popovers
type PopoverKey = 'frames' | 'shapes' | 'text' | 'connectors'
const sidebarRef = ref<HTMLElement | null>(null)
const openPopover = reactive<Record<PopoverKey, boolean>>({
	frames: false,
	shapes: false,
	text: false,
	connectors: false,
})
const closeTimers: Partial<Record<PopoverKey, ReturnType<typeof setTimeout>>> = {}

function cancelClosePopover(key: PopoverKey) {
	const timer = closeTimers[key]
	if (timer) {
		clearTimeout(timer)
		delete closeTimers[key]
	}
}

function showPopover(target: PopoverKey) {
	;(Object.keys(openPopover) as PopoverKey[]).forEach((k) => {
		cancelClosePopover(k)
		openPopover[k] = k === target
	})
}

function scheduleClosePopover(key: PopoverKey) {
	cancelClosePopover(key)
	closeTimers[key] = setTimeout(() => {
		openPopover[key] = false
	}, 150)
}

function handleAddFrame(frame: FrameDefinition, close: () => void) {
	canvas.addFrame(frame)
	activeCanvasTool.value = 'select'
	close()
}

function handleAddShape(shape: ShapeDefinition, close: () => void) {
	canvas.addShape(shape)
	activeCanvasTool.value = 'select'
	close()
}

function handleAddText(preset: TextDefinition, close: () => void) {
	canvas.addText(preset)
	activeCanvasTool.value = 'select'
	requestedFormatTab.value = 'text'
	isFormatPanelOpen.value = true
	close()
}

function handleAddConnector(connector: ConnectorDefinition, close: () => void) {
	canvas.addConnector(connector)
	activeCanvasTool.value = 'select'
	close()
}

// Searchable Categories
const framesSearchQuery = ref('')
const groupedFrames = computed(() => {
	const query = framesSearchQuery.value.trim().toLowerCase()
	const list = query
		? frames.filter((frame) =>
				[frame.label, frame.subtitle, frame.type, frame.category, ...(frame.keywords ?? [])]
					.join(' ')
					.toLowerCase()
					.includes(query),
			)
		: frames
	return frameCategories
		.map((cat) => ({ ...cat, frames: list.filter((f) => f.category === cat.id) }))
		.filter((group) => group.frames.length > 0)
})

const shapesSearchQuery = ref('')
const groupedShapes = computed(() => {
	const query = shapesSearchQuery.value.trim().toLowerCase()
	const list = query
		? shapes.filter((shape) =>
				[shape.label, shape.type, shape.category, ...(shape.keywords ?? [])]
					.join(' ')
					.toLowerCase()
					.includes(query),
			)
		: shapes
	return shapeCategories
		.map((cat) => ({ ...cat, shapes: list.filter((s) => s.category === cat.id) }))
		.filter((group) => group.shapes.length > 0)
})

const textSearchQuery = ref('')
const groupedTextPresets = computed(() => {
	const query = textSearchQuery.value.trim().toLowerCase()
	const list = query
		? textPresets.filter((preset) =>
				[preset.label, preset.type, preset.category, ...(preset.keywords ?? [])]
					.join(' ')
					.toLowerCase()
					.includes(query),
			)
		: textPresets
	return textCategories
		.map((cat) => ({ ...cat, presets: list.filter((p) => p.category === cat.id) }))
		.filter((group) => group.presets.length > 0)
})

const connectorsSearchQuery = ref('')
const groupedConnectors = computed(() => {
	const query = connectorsSearchQuery.value.trim().toLowerCase()
	const list = query
		? connectors.filter((connector) =>
				[connector.label, connector.type, connector.category, ...(connector.keywords ?? [])]
					.join(' ')
					.toLowerCase()
					.includes(query),
			)
		: connectors
	return connectorCategories
		.map((cat) => ({
			...cat,
			connectors: list.filter((c) => c.category === cat.id),
		}))
		.filter((group) => group.connectors.length > 0)
})

const isShareOpen = ref(false)
const isPublishOpen = ref(false)
const isVersionDrawerOpen = ref(false)
const spaceShare = reactive<{
	status: 'Draft' | 'Published'
	isPublic: boolean
	shareToken: string | null
}>({
	status: 'Draft',
	isPublic: false,
	shareToken: null,
})

function onShareUpdated(payload: {
	is_public: 0 | 1
	share_token: string
	status?: 'Draft' | 'Published'
}) {
	spaceShare.isPublic = Boolean(payload.is_public)
	spaceShare.shareToken = payload.share_token
	if (payload.status) spaceShare.status = payload.status
}

function onPublishUpdated(payload: {
	status: 'Draft' | 'Published'
	is_public: 0 | 1
	share_token: string
}) {
	spaceShare.status = payload.status
	spaceShare.isPublic = Boolean(payload.is_public)
	spaceShare.shareToken = payload.share_token
}

async function loadCurrentSpace(id: string) {
	if (!id) {
		router.replace({ name: 'Home' })
		return
	}
	try {
		const doc = await spacesStore.getSpace(id)
		spaceShare.status = doc.status
		spaceShare.isPublic = Boolean(doc.is_public)
		spaceShare.shareToken = doc.share_token ?? null
		let parsed: SceneDocument | null = null
		if (doc.scene_json) {
			try {
				const candidate = JSON.parse(doc.scene_json) as SceneDocument
				if (candidate?.schemaVersion === 2 && candidate.items && Array.isArray(candidate.order)) {
					parsed = candidate
				}
			} catch {
				parsed = null
			}
		}
		if (parsed) {
			canvas.loadScene({
				...parsed,
				meta: { ...parsed.meta, title: doc.title },
			})
			if (
				settingsStore.settings.autoFitTemplates &&
				parsed.order.length > 0 &&
				(parsed.camera?.panX ?? 0) === 0 &&
				(parsed.camera?.panY ?? 0) === 0 &&
				(parsed.camera?.zoom ?? 1) === 1
			) {
				nextTick(() => {
					canvas.fitToScreen()
				})
			}
		} else {
			canvas.resetToBlank(doc.title)
		}
		canvas.setRemoteSaveHandler(
			(scene) => spacesStore.saveSpace(id, scene, canvas.meta.title),
			id,
		)
		applyTransientDocumentTheme(canvas.meta.theme)
	} catch (err) {
		console.error(err)
		toast.error('Could not load space')
		router.replace({ name: 'Home' })
	}
}

onMounted(() => {
	void loadCurrentSpace(spaceName.value)
	document.addEventListener('fullscreenchange', onFullscreenChange)

	const cameFromCard = spaceTransition.state.phase === 'expanding'
	if (cameFromCard) {
		spaceTransition.finishReveal()
	}
	triggerChromeEntrance(cameFromCard ? FADE_DURATION_MS : 0)
})

onBeforeUnmount(() => {
	if (entranceRaf1 !== null) cancelAnimationFrame(entranceRaf1)
	if (entranceRaf2 !== null) cancelAnimationFrame(entranceRaf2)
	if (entranceTimer) clearTimeout(entranceTimer)
	spaceTransition.reset()
	setColorScheme(settingsStore.settings.colorScheme)
	canvas.setViewportInsets({ top: 76, right: 48, bottom: 68, left: 84 })
	canvas.setRemoteSaveHandler(null, null)
	;(Object.keys(openPopover) as PopoverKey[]).forEach(cancelClosePopover)
	document.removeEventListener('fullscreenchange', onFullscreenChange)
})
</script>
