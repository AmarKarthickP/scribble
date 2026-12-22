<template>
	<Dialog
		v-model:open="open"
		size="lg"
		bare
		:show-close-button="false"
	>
		<div class="flex flex-col max-h-[65vh] overflow-hidden bg-surface-elevation-1 rounded-7">
			<div class="flex items-center gap-2 px-3 py-2.5 border-b border-outline-gray-1">
				<TextInput
					ref="inputRef"
					v-model="query"
					type="search"
					variant="subtle"
					placeholder="Search shapes, frames, connectors, or actions..."
					class="flex-1"
					@keydown.down.prevent="moveHighlight(1)"
					@keydown.up.prevent="moveHighlight(-1)"
					@keydown.enter.prevent="runHighlighted"
					@keydown.escape.stop="open = false"
				>
					<template #prefix>
						<span class="lucide-search size-4 text-ink-gray-5" />
					</template>
				</TextInput>
				<kbd class="text-[10px] px-1.5 py-0.5 rounded-1 bg-surface-gray-2 text-ink-gray-5">
					Esc
				</kbd>
			</div>
			<div class="flex-1 overflow-y-auto p-1.5">
				<template v-if="filteredEntries.length > 0">
					<button
						v-for="(entry, idx) in filteredEntries"
						:key="entry.id"
						type="button"
						class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-3 text-left text-sm transition-colors"
						:class="
							idx === activeIndex
								? 'bg-surface-gray-3 text-ink-gray-9'
								: 'text-ink-gray-7 hover:bg-surface-gray-2'
						"
						@mouseenter="activeIndex = idx"
						@click="execute(entry)"
					>
						<div class="flex items-center gap-2.5 min-w-0">
							<span :class="entry.icon" class="size-4 text-ink-gray-5 shrink-0" />
							<span class="truncate">{{ entry.label }}</span>
							<span class="text-[11px] text-ink-gray-4 shrink-0">{{ entry.group }}</span>
						</div>
						<kbd
							v-if="entry.shortcut"
							class="text-[10px] px-1.5 py-0.5 rounded-1 bg-surface-gray-2 text-ink-gray-5 shrink-0"
						>
							{{ entry.shortcut }}
						</kbd>
					</button>
				</template>
				<p v-else class="text-xs text-ink-gray-5 text-center py-8">
					No matching commands or shapes
				</p>
			</div>
		</div>
	</Dialog>

	<!-- Confirm Clear Canvas Dialog -->
	<Dialog
		v-model:open="isConfirmClearOpen"
		title="Clear Canvas"
		size="sm"
		:actions="[
			{
				label: 'Cancel',
				variant: 'outline',
				theme: 'gray',
				onClick: () => {
					isConfirmClearOpen = false
				},
			},
			{
				label: 'Clear Canvas',
				variant: 'solid',
				theme: 'red',
				onClick: confirmClearCanvas,
			},
		]"
	>
		<p class="text-sm text-ink-gray-7 py-1">
			Clear all items from this canvas? You can undo this action with Ctrl+Z.
		</p>
	</Dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Dialog, TextInput } from 'frappe-ui'
import { openSettings } from '@/composables/useSettingsDialog'
import { connectors } from '@/connectors/registry'
import { frames } from '@/frames/registry'
import { shapes } from '@/shapes/registry'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore } from '@/stores/settings'
import { textPresets } from '@/text/registry'

interface PaletteEntry {
	id: string
	label: string
	group: string
	icon: string
	shortcut?: string
	keywords?: string[]
	run: () => void
}

const open = defineModel<boolean>({ required: true })

const emit = defineEmits<{
	'toggle-theme': []
	'open-shortcuts': []
	'open-templates': []
	'open-share': []
	'open-publish': []
	'open-history': []
	'open-mermaid': []
	'start-presentation': []
	'open-note': []
	'select-tool': [tool: 'select' | 'hand' | 'connector' | 'text' | 'pen']
}>()

const store = useCanvasStore()
const settingsStore = useSettingsStore()
const query = ref('')
const activeIndex = ref(0)
const isConfirmClearOpen = ref(false)
const inputRef = ref<{ focus?: () => void } | null>(null)

watch(open, (isOpen) => {
	if (isOpen) {
		query.value = ''
		activeIndex.value = 0
		nextTick(() => inputRef.value?.focus?.())
	}
})

const entries = computed<PaletteEntry[]>(() => {
	const actions: PaletteEntry[] = [
		{
			id: 'act-fit',
			label: 'Zoom to Fit All',
			group: 'View',
			icon: 'lucide-scan',
			shortcut: 'Shift+1',
			run: () => store.fitToScreen(),
		},
		{
			id: 'act-100',
			label: 'Reset Zoom to 100%',
			group: 'View',
			icon: 'lucide-zoom-in',
			shortcut: 'Ctrl+0',
			run: () => store.resetZoom(),
		},
		{
			id: 'act-grid',
			label: `Toggle Grid (${store.meta.grid.visible ? 'Hide' : 'Show'})`,
			group: 'View',
			icon: 'lucide-grid-3x3',
			run: () => store.setGrid({ visible: !store.meta.grid.visible }),
		},
		{
			id: 'act-snap',
			label: `Toggle Snap to Grid (${store.meta.grid.snap ? 'Off' : 'On'})`,
			group: 'View',
			icon: 'lucide-magnet',
			run: () => store.setGrid({ snap: !store.meta.grid.snap }),
		},
		{
			id: 'act-theme',
			label: `Switch to ${store.meta.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
			group: 'View',
			icon: store.meta.theme === 'dark' ? 'lucide-sun' : 'lucide-moon',
			run: () => emit('toggle-theme'),
		},
		{
			id: 'act-tool-select',
			label: 'Select Tool',
			group: 'Tool',
			icon: 'lucide-mouse-pointer-2',
			shortcut: 'V',
			run: () => emit('select-tool', 'select'),
		},
		{
			id: 'act-tool-hand',
			label: 'Hand / Pan Tool',
			group: 'Tool',
			icon: 'lucide-hand',
			shortcut: 'H',
			run: () => emit('select-tool', 'hand'),
		},
		{
			id: 'act-tool-conn',
			label: 'Connector Tool',
			group: 'Tool',
			icon: 'lucide-move-right',
			shortcut: 'C',
			run: () => emit('select-tool', 'connector'),
		},
		{
			id: 'act-group',
			label: 'Group Selection',
			group: 'Arrange',
			icon: 'lucide-group',
			shortcut: 'Ctrl+G',
			run: () => store.groupSelected(),
		},
		{
			id: 'act-ungroup',
			label: 'Ungroup Selection',
			group: 'Arrange',
			icon: 'lucide-ungroup',
			shortcut: 'Ctrl+Shift+G',
			run: () => store.ungroupSelected(),
		},
		{
			id: 'act-dup',
			label: 'Duplicate Selection',
			group: 'Edit',
			icon: 'lucide-copy-plus',
			shortcut: 'Ctrl+D',
			run: () => store.duplicateSelected(),
		},
		{
			id: 'act-all',
			label: 'Select All',
			group: 'Edit',
			icon: 'lucide-box-select',
			shortcut: 'Ctrl+A',
			run: () => store.selectAll(),
		},
		{
			id: 'act-shortcuts',
			label: 'Keyboard Shortcuts',
			group: 'Help',
			icon: 'lucide-keyboard',
			shortcut: '?',
			run: () => emit('open-shortcuts'),
		},
		{
			id: 'act-settings',
			label: 'Open Settings',
			group: 'General',
			icon: 'lucide-settings',
			shortcut: 'Ctrl+Shift+,',
			keywords: ['settings', 'preferences', 'profile', 'theme'],
			run: () => openSettings('profile'),
		},
		{
			id: 'act-canvas-settings',
			label: 'Canvas Settings',
			group: 'Canvas',
			icon: 'lucide-sliders-horizontal',
			keywords: ['grid', 'snap', 'canvas', 'settings'],
			run: () => openSettings('canvas'),
		},
		{
			id: 'act-templates',
			label: 'Browse Flowchart Templates',
			group: 'Canvas',
			icon: 'lucide-layout-template',
			keywords: ['template', 'flowchart', 'diagram', 'gallery'],
			run: () => emit('open-templates'),
		},
		{
			id: 'act-share',
			label: 'Share Space',
			group: 'Space',
			icon: 'lucide-share-2',
			keywords: ['share', 'link', 'public', 'cloud'],
			run: () => emit('open-share'),
		},
		{
			id: 'act-publish',
			label: 'Publish & Export',
			group: 'Space',
			icon: 'lucide-upload',
			keywords: ['publish', 'export', 'svg', 'png', 'pdf', 'json', 'import', 'download'],
			run: () => emit('open-publish'),
		},
		{
			id: 'act-history',
			label: 'Version History',
			group: 'Space',
			icon: 'lucide-history',
			keywords: ['version', 'history', 'snapshot', 'restore'],
			run: () => emit('open-history'),
		},
		{
			id: 'act-mermaid',
			label: 'Mermaid Import / Export & Kits',
			group: 'Insert',
			icon: 'lucide-code-2',
			keywords: ['mermaid', 'code', 'dsl', 'import', 'export', 'kit', 'reusable'],
			run: () => emit('open-mermaid'),
		},
		{
			id: 'act-present',
			label: 'Present Flows (Slide Mode)',
			group: 'View',
			icon: 'lucide-play',
			keywords: ['present', 'presentation', 'slides', 'flows', 'walkthrough'],
			run: () => emit('start-presentation'),
		},
		{
			id: 'act-sticky',
			label: 'Add Sticky Note',
			group: 'Insert',
			icon: 'lucide-sticky-note',
			keywords: ['sticky', 'note', 'post-it', 'memo'],
			run: () => {
				store.addStickyNote()
				emit('select-tool', 'select')
			},
		},
		{
			id: 'act-latex',
			label: 'Add LaTeX Equation',
			group: 'Insert',
			icon: 'lucide-sigma',
			keywords: ['latex', 'math', 'equation', 'formula', 'katex'],
			run: () => {
				store.addLatex('E = mc^2')
				emit('select-tool', 'select')
			},
		},
		{
			id: 'act-pen',
			label: 'Freehand Pen Tool',
			group: 'Tool',
			icon: 'lucide-pen-tool',
			keywords: ['pen', 'draw', 'freehand', 'highlighter', 'ink'],
			run: () => emit('select-tool', 'pen'),
		},
		{
			id: 'act-note',
			label: 'Attach / Edit Node Note',
			group: 'Edit',
			icon: 'lucide-file-text',
			keywords: ['note', 'popup', 'markdown', 'sub-diagram', 'code'],
			run: () => emit('open-note'),
		},
		{
			id: 'act-layout-tb',
			label: 'Auto-Layout (Top → Bottom)',
			group: 'Arrange',
			icon: 'lucide-network',
			keywords: ['layout', 'tidy', 'auto', 'arrange', 'vertical'],
			run: () => {
				store.applyAutoLayout('TB')
				store.fitToScreen()
			},
		},
		{
			id: 'act-layout-lr',
			label: 'Auto-Layout (Left → Right)',
			group: 'Arrange',
			icon: 'lucide-git-branch',
			keywords: ['layout', 'tidy', 'auto', 'arrange', 'horizontal'],
			run: () => {
				store.applyAutoLayout('LR')
				store.fitToScreen()
			},
		},
		{
			id: 'act-clear',
			label: 'Clear Canvas',
			group: 'Canvas',
			icon: 'lucide-trash-2',
			run: () => {
				if (settingsStore.settings.confirmBeforeClear && store.itemCount > 0) {
					isConfirmClearOpen.value = true
				} else {
					store.clearCanvas()
				}
			},
		},
	]

	const shapeEntries: PaletteEntry[] = shapes.map((s) => ({
		id: `shape-${s.type}`,
		label: s.label,
		group: `Shape · ${s.category}`,
		icon: s.category === 'flowchart' ? 'lucide-workflow' : 'lucide-shapes',
		keywords: s.keywords,
		run: () => {
			store.addShape(s)
			emit('select-tool', 'select')
		},
	}))

	const frameEntries: PaletteEntry[] = frames.map((f) => ({
		id: `frame-${f.type}`,
		label: f.label,
		group: 'Frame',
		icon: 'lucide-frame',
		keywords: f.keywords,
		run: () => {
			store.addFrame(f)
			emit('select-tool', 'select')
		},
	}))

	const connectorEntries: PaletteEntry[] = connectors.map((c) => ({
		id: `conn-${c.type}`,
		label: c.label,
		group: 'Connector',
		icon: 'lucide-arrow-right',
		keywords: c.keywords,
		run: () => {
			store.addConnector(c)
			emit('select-tool', 'select')
		},
	}))

	const textEntries: PaletteEntry[] = textPresets.map((t) => ({
		id: `text-${t.type}`,
		label: t.label,
		group: 'Text',
		icon: 'lucide-type',
		keywords: t.keywords,
		run: () => {
			store.addText(t)
			emit('select-tool', 'select')
		},
	}))

	return [...actions, ...shapeEntries, ...textEntries, ...frameEntries, ...connectorEntries]
})

const filteredEntries = computed(() => {
	const q = query.value.trim().toLowerCase()
	if (!q) return entries.value.slice(0, 30)
	return entries.value
		.filter((e) =>
			[e.label, e.group, ...(e.keywords ?? [])]
				.join(' ')
				.toLowerCase()
				.includes(q),
		)
		.slice(0, 40)
})

watch(filteredEntries, () => {
	activeIndex.value = 0
})

function moveHighlight(delta: number) {
	const len = filteredEntries.value.length
	if (len === 0) return
	activeIndex.value = (activeIndex.value + delta + len) % len
}

function runHighlighted() {
	const entry = filteredEntries.value[activeIndex.value]
	if (entry) execute(entry)
}

function execute(entry: PaletteEntry) {
	open.value = false
	entry.run()
}

function confirmClearCanvas() {
	isConfirmClearOpen.value = false
	store.clearCanvas()
}
</script>
