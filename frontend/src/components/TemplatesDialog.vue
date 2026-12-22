<template>
	<Dialog
		v-model:open="open"
		title="Flowchart Templates"
		size="5xl"
	>
		<div class="flex flex-col gap-4">
			<!-- Search & Category Filter Bar -->
			<div class="flex flex-col gap-3">
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
					<div class="w-full sm:w-80">
						<TextInput
							ref="searchInputRef"
							v-model="searchQuery"
							type="search"
							variant="outline"
							placeholder="Search templates by name, topic, or keyword..."
							aria-label="Search flowchart templates"
						>
							<template #prefix>
								<span class="lucide-search size-4 text-ink-gray-5" />
							</template>
						</TextInput>
					</div>
					<span class="text-xs text-ink-gray-5 shrink-0">
						{{ filteredTemplates.length }} of {{ FLOWCHART_TEMPLATES.length }} templates
					</span>
				</div>

				<!-- Category Filter Chips -->
				<div class="flex flex-wrap items-center gap-1.5">
					<button
						type="button"
						class="px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer border"
						:class="
							selectedCategory === 'All'
								? 'bg-surface-gray-7 text-ink-white border-transparent'
								: 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-1 hover:bg-surface-gray-2'
						"
						@click="selectedCategory = 'All'"
					>
						All
					</button>
					<button
						v-for="cat in flowchartTemplateCategories"
						:key="cat"
						type="button"
						class="px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer border"
						:class="
							selectedCategory === cat
								? 'bg-surface-gray-7 text-ink-white border-transparent'
								: 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-1 hover:bg-surface-gray-2'
						"
						@click="selectedCategory = cat"
					>
						{{ cat }}
					</button>
				</div>
			</div>

			<!-- Gallery Grid -->
			<div class="max-h-[54vh] overflow-y-auto pr-1">
				<div
					v-if="filteredTemplates.length > 0"
					class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
				>
					<button
						v-for="tpl in filteredTemplates"
						:key="tpl.id"
						type="button"
						:data-template-id="tpl.id"
						class="group text-left rounded-4 border bg-surface-sidebar overflow-hidden flex flex-col transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						:class="
							selectedTemplateId === tpl.id
								? 'border-primary ring-2 ring-primary/25 shadow-sm'
								: 'border-outline-gray-1 hover:border-outline-gray-3 hover:shadow-sm'
						"
						@click="handleCardClick(tpl)"
						@dblclick="handleCardDoubleClick(tpl)"
					>
						<!-- Miniature Preview -->
						<div
							class="h-36 w-full border-b border-outline-gray-1 p-2.5 flex items-center justify-center overflow-hidden transition-colors"
							:class="previewTheme === 'dark' ? 'bg-zinc-950' : 'bg-surface-base'"
						>
							<TemplatePreview
								:scene="getPreviewScene(tpl)"
								class="transition-transform duration-200 group-hover:scale-[1.02]"
							/>
						</div>

						<!-- Metadata & Palette Swatches -->
						<div class="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
							<div class="space-y-1.5">
								<div class="flex items-center justify-between gap-2">
									<Badge
										:label="tpl.category"
										size="sm"
										variant="subtle"
										theme="gray"
									/>
									<div
										class="flex items-center gap-1"
										:title="`Palette: ${tpl.palette.name}`"
									>
										<span
											v-for="(swatch, idx) in tpl.palette.swatches"
											:key="idx"
											class="size-2.5 rounded-full border border-black/10 dark:border-white/20"
											:style="{ backgroundColor: swatch }"
										/>
									</div>
								</div>
								<div class="text-sm font-semibold text-ink-gray-9 leading-snug">
									{{ tpl.title }}
								</div>
								<p class="text-xs text-ink-gray-6 line-clamp-2 leading-relaxed">
									{{ tpl.description }}
								</p>
							</div>
							<div class="flex items-center justify-between text-[11px] text-ink-gray-5 pt-1 border-t border-outline-gray-1/70">
								<span>{{ tpl.palette.name }}</span>
								<span class="tabular-nums">
									{{ tpl.nodeCount }} shapes · {{ tpl.connectorCount }} connectors
								</span>
							</div>
						</div>
					</button>
				</div>

				<div
					v-else
					class="py-12 text-center space-y-2"
				>
					<p class="text-sm text-ink-gray-6">
						No templates match "{{ searchQuery }}"
					</p>
					<Button
						variant="subtle"
						theme="gray"
						size="sm"
						label="Reset filters"
						@click="resetFilters"
					/>
				</div>
			</div>

			<!-- Action Bar: Canvas mode (non-empty) or Create mode -->
			<div
				v-if="showActionBar"
				class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-outline-gray-1"
			>
				<template v-if="mode === 'create'">
					<div class="flex-1 max-w-sm">
						<TextInput
							v-model="spaceTitle"
							variant="outline"
							placeholder="Space name"
							aria-label="New space name"
							@keydown.enter.prevent="confirmCreateFromTemplate"
						/>
					</div>
					<div class="flex items-center justify-end gap-2">
						<span
							v-if="selectedTemplate"
							class="text-xs text-ink-gray-5 hidden md:inline"
						>
							Template: {{ selectedTemplate.title }}
						</span>
						<Button
							variant="solid"
							theme="gray"
							size="md"
							label="Create Space"
							icon-left="lucide-plus"
							:disabled="!selectedTemplate"
							:loading="isCreating"
							@click="confirmCreateFromTemplate"
						/>
					</div>
				</template>

				<template v-else-if="selectedTemplate && canvas.itemCount > 0">
					<div class="min-w-0">
						<div class="text-sm font-medium text-ink-gray-9 truncate">
							{{ selectedTemplate.title }}
						</div>
						<p class="text-xs text-ink-gray-5">
							Your canvas already has items. Choose how to apply this template (undoable with Ctrl+Z).
						</p>
					</div>
					<div class="flex items-center gap-2 shrink-0">
						<Button
							variant="outline"
							theme="gray"
							size="md"
							label="Insert Below Existing"
							icon-left="lucide-arrow-down-to-line"
							@click="applyTemplateToCanvas(selectedTemplate, 'insert')"
						/>
						<Button
							variant="solid"
							theme="gray"
							size="md"
							label="Replace Canvas"
							icon-left="lucide-replace"
							@click="applyTemplateToCanvas(selectedTemplate, 'replace')"
						/>
					</div>
				</template>
			</div>
		</div>
	</Dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Badge, Button, Dialog, TextInput, toast, useColorScheme } from 'frappe-ui'
import type { SceneDocument } from '@/canvas/types'
import { useSpaceTransition } from '@/composables/useSpaceTransition'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore } from '@/stores/settings'
import { useSpacesStore } from '@/stores/spaces'
import { adaptTemplateItemsForTheme } from '@/templates/helpers'
import {
	FLOWCHART_TEMPLATES,
	buildTemplateScene,
	flowchartTemplateCategories,
	getFlowchartTemplateById,
} from '@/templates/registry'
import type { FlowchartTemplateCategory, FlowchartTemplateDefinition } from '@/templates/types'
import TemplatePreview from './TemplatePreview.vue'

const props = withDefaults(
	defineProps<{
		mode?: 'create' | 'canvas'
	}>(),
	{
		mode: 'canvas',
	},
)

const open = defineModel<boolean>('open', { required: true })

const router = useRouter()
const canvas = useCanvasStore()
const settingsStore = useSettingsStore()
const spacesStore = useSpacesStore()
const spaceTransition = useSpaceTransition()
const { resolvedColorScheme } = useColorScheme()

const searchQuery = ref('')
const selectedCategory = ref<'All' | FlowchartTemplateCategory>('All')
const selectedTemplateId = ref<string | null>(null)
const spaceTitle = ref('')
const isCreating = ref(false)
const searchInputRef = ref<{ focus?: () => void } | null>(null)

const previewTheme = computed(() =>
	props.mode === 'canvas' ? canvas.meta.theme : resolvedColorScheme.value,
)

const baseScenes = new Map<string, SceneDocument>()
for (const tpl of FLOWCHART_TEMPLATES) {
	baseScenes.set(tpl.id, tpl.buildScene(tpl.title))
}

function getPreviewScene(tpl: FlowchartTemplateDefinition): SceneDocument {
	const base = baseScenes.get(tpl.id) ?? tpl.buildScene(tpl.title)
	if (previewTheme.value !== 'dark') return base
	return {
		...base,
		meta: { ...base.meta, theme: 'dark' },
		items: adaptTemplateItemsForTheme(base.items, 'dark'),
	}
}

const filteredTemplates = computed(() => {
	const q = searchQuery.value.trim().toLowerCase()
	return FLOWCHART_TEMPLATES.filter((tpl) => {
		if (selectedCategory.value !== 'All' && tpl.category !== selectedCategory.value) {
			return false
		}
		if (!q) return true
		return [tpl.title, tpl.category, tpl.description, tpl.palette.name, ...tpl.keywords]
			.join(' ')
			.toLowerCase()
			.includes(q)
	})
})

const selectedTemplate = computed(() =>
	selectedTemplateId.value ? getFlowchartTemplateById(selectedTemplateId.value) ?? null : null,
)

const showActionBar = computed(() => {
	if (props.mode === 'create') return true
	return Boolean(selectedTemplate.value && canvas.itemCount > 0)
})

watch(open, (isOpen) => {
	if (isOpen) {
		searchQuery.value = ''
		selectedCategory.value = 'All'
		if (props.mode === 'create') {
			const first = FLOWCHART_TEMPLATES[0]
			selectedTemplateId.value = first?.id ?? null
			spaceTitle.value = first?.title ?? ''
		} else {
			selectedTemplateId.value = null
			spaceTitle.value = ''
		}
		nextTick(() => {
			searchInputRef.value?.focus?.()
		})
	}
})

function resetFilters() {
	searchQuery.value = ''
	selectedCategory.value = 'All'
}

function handleCardClick(tpl: FlowchartTemplateDefinition) {
	if (props.mode === 'canvas' && canvas.itemCount === 0) {
		applyTemplateToCanvas(tpl, 'replace')
		return
	}
	selectedTemplateId.value = tpl.id
	if (props.mode === 'create') {
		spaceTitle.value = tpl.title
	}
}

function handleCardDoubleClick(tpl: FlowchartTemplateDefinition) {
	if (props.mode === 'create') {
		selectedTemplateId.value = tpl.id
		spaceTitle.value = tpl.title
		void confirmCreateFromTemplate()
	}
}

function applyTemplateToCanvas(
	tpl: FlowchartTemplateDefinition,
	action: 'replace' | 'insert',
) {
	const scene = buildTemplateScene(tpl.id, canvas.meta.title)
	if (!scene) return
	if (action === 'replace') {
		canvas.replaceSceneItems(scene)
		toast.success(`Loaded "${tpl.title}"`)
	} else {
		canvas.insertSceneItems(scene)
		toast.success(`Inserted "${tpl.title}" below existing items`)
	}
	open.value = false
	if (settingsStore.settings.autoFitTemplates) {
		nextTick(() => {
			canvas.fitToScreen()
		})
	}
}

async function confirmCreateFromTemplate() {
	const tpl = selectedTemplate.value
	if (!tpl || isCreating.value || spaceTransition.state.phase !== 'idle') return
	isCreating.value = true
	try {
		const title = spaceTitle.value.trim() || tpl.title
		const rawScene = buildTemplateScene(tpl.id, title)
		if (!rawScene) return
		const theme = resolvedColorScheme.value
		const s = settingsStore.settings
		const scene: SceneDocument = {
			...rawScene,
			meta: {
				...rawScene.meta,
				title,
				theme,
				grid: {
					visible: s.defaultGridVisible,
					snap: s.defaultSnapToGrid,
					size: s.defaultGridSize,
					style: s.defaultGridStyle,
				},
				snapToObjects: s.defaultSnapToObjects,
			},
			items: adaptTemplateItemsForTheme(rawScene.items, theme),
		}
		const created = await spacesStore.createSpace(title, scene)
		open.value = false
		spaceTransition.startExpandFromCenter(
			created.name,
			created.title,
			() => {
				router.push({ name: 'Space', params: { name: created.name } })
			},
			created.canvas_meta ?? null,
		)
	} catch (err) {
		console.error(err)
		toast.error('Could not create space from template')
	} finally {
		isCreating.value = false
	}
}
</script>
