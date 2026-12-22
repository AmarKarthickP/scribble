<template>
	<Dialog
		v-model:open="open"
		title="Diagrams as Code & Kits"
		size="lg"
	>
		<div class="flex flex-col gap-4 py-1">
			<TabButtons
				v-model="activeTab"
				:options="tabOptions"
				variant="subtle"
				size="sm"
			/>

			<!-- Import Mermaid -->
			<div v-if="activeTab === 'import'" class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-2">
					<p class="text-xs text-ink-gray-6">
						Paste Mermaid flowchart syntax to generate editable Scribble shapes and connectors.
					</p>
					<Badge
						:label="`${parsedPreview.nodes.length} nodes · ${parsedPreview.edges.length} edges`"
						theme="gray"
						variant="subtle"
						size="sm"
					/>
				</div>

				<textarea
					v-model="importSource"
					rows="9"
					spellcheck="false"
					class="w-full rounded-4 border border-outline-gray-2 bg-surface-gray-1/60 p-3 text-xs font-mono text-ink-gray-9 outline-none focus:border-primary resize-y"
					placeholder="flowchart TD&#10;A([Start]) --> B[Process]&#10;B --> C{Valid?}&#10;C -->|Yes| D([Done])"
				/>

				<div class="flex items-center justify-between pt-1">
					<Button
						variant="ghost"
						theme="gray"
						size="sm"
						label="Load example"
						@click="importSource = DEFAULT_MERMAID"
					/>
					<div class="flex items-center gap-2">
						<Button
							variant="outline"
							theme="gray"
							size="sm"
							label="Insert onto canvas"
							:disabled="parsedPreview.nodes.length === 0"
							@click="handleImport(false)"
						/>
						<Button
							variant="solid"
							theme="gray"
							size="sm"
							label="Replace canvas"
							:disabled="parsedPreview.nodes.length === 0"
							@click="handleImport(true)"
						/>
					</div>
				</div>
			</div>

			<!-- Export Mermaid -->
			<div v-else-if="activeTab === 'export'" class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-2">
					<p class="text-xs text-ink-gray-6">
						Live Mermaid syntax generated from your current canvas.
					</p>
					<TabButtons
						v-model="exportDirection"
						:options="[
							{ label: 'TD', value: 'TD' },
							{ label: 'LR', value: 'LR' },
						]"
						variant="subtle"
						size="sm"
					/>
				</div>

				<textarea
					:value="exportedCode"
					readonly
					rows="9"
					spellcheck="false"
					class="w-full rounded-4 border border-outline-gray-2 bg-surface-gray-1/60 p-3 text-xs font-mono text-ink-gray-9 outline-none resize-y"
				/>

				<div class="flex items-center justify-end gap-2 pt-1">
					<Button
						variant="solid"
						theme="gray"
						size="sm"
						label="Copy Mermaid"
						icon-left="lucide-copy"
						@click="copyMermaid"
					/>
				</div>
			</div>

			<!-- Custom Kits -->
			<div v-else class="flex flex-col gap-3">
				<div class="flex items-center gap-2">
					<TextInput
						v-model="newKitName"
						size="sm"
						placeholder="Name for selected items kit…"
						class="flex-1"
						@keydown.enter="handleSaveKit"
					/>
					<Button
						variant="solid"
						theme="gray"
						size="sm"
						label="Save selection"
						icon-left="lucide-bookmark-plus"
						:disabled="canvas.selectedIds.length === 0 || !newKitName.trim()"
						@click="handleSaveKit"
					/>
				</div>

				<p v-if="canvas.selectedIds.length === 0" class="text-[11px] text-ink-gray-5">
					Select one or more items on the canvas to save them as a reusable Kit.
				</p>

				<div
					v-if="kits.length === 0"
					class="rounded-4 border border-dashed border-outline-gray-2 py-8 text-center text-xs text-ink-gray-5"
				>
					No custom Kits saved yet.
				</div>

				<div v-else class="flex flex-col gap-2 max-h-64 overflow-y-auto">
					<div
						v-for="kit in kits"
						:key="kit.id"
						class="flex items-center justify-between gap-2 rounded-4 border border-outline-gray-1 bg-surface-base px-3 py-2.5"
					>
						<div class="min-w-0">
							<div class="text-sm font-medium text-ink-gray-9 truncate">{{ kit.name }}</div>
							<div class="text-[11px] text-ink-gray-5">{{ kit.itemCount }} items</div>
						</div>
						<div class="flex items-center gap-1.5 shrink-0">
							<Button
								variant="subtle"
								theme="gray"
								size="sm"
								label="Insert"
								icon-left="lucide-plus"
								@click="handleInsertKit(kit)"
							/>
							<Button
								variant="ghost"
								theme="red"
								size="sm"
								icon="lucide-trash-2"
								aria-label="Delete kit"
								@click="deleteKit(kit.id)"
							/>
						</div>
					</div>
				</div>
			</div>
		</div>
	</Dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Badge, Button, Dialog, TabButtons, TextInput, toast } from 'frappe-ui'
import {
	exportSceneToMermaid,
	parseMermaidFlowchart,
	type MermaidDirection,
} from '@/canvas/mermaid'
import { useCustomKits, type CustomKit } from '@/composables/useCustomKits'
import { useCanvasStore } from '@/stores/canvas'

const DEFAULT_MERMAID = `flowchart TD
    Start([User Request]) --> Auth{Authenticated?}
    Auth -->|No| Login[Redirect to Login]
    Auth -->|Yes| Fetch[Load Space JSON]
    Fetch --> Render[Render Interactive Canvas]
    Render --> DB[(Frappe Database)]`

const open = defineModel<boolean>({ required: true })

const canvas = useCanvasStore()
const { kits, saveSelectionAsKit, deleteKit } = useCustomKits()

const activeTab = ref<'import' | 'export' | 'kits'>('import')
const tabOptions = [
	{ label: 'Import Mermaid', value: 'import', icon: 'lucide-download' },
	{ label: 'Export Mermaid', value: 'export', icon: 'lucide-upload' },
	{ label: 'Custom Kits', value: 'kits', icon: 'lucide-boxes' },
]

const importSource = ref(DEFAULT_MERMAID)
const exportDirection = ref<MermaidDirection>('TD')
const newKitName = ref('')

const parsedPreview = computed(() => parseMermaidFlowchart(importSource.value))

const exportedCode = computed(() =>
	exportSceneToMermaid(canvas.serializeScene(), exportDirection.value),
)

function handleImport(replace: boolean) {
	const result = parsedPreview.value
	if (result.nodes.length === 0) {
		toast.error('No valid Mermaid nodes found')
		return
	}
	if (replace) {
		canvas.replaceSceneItems({
			...result.scene,
			meta: { ...result.scene.meta, title: canvas.meta.title },
		})
	} else {
		canvas.insertSceneItems(result.scene)
	}
	canvas.fitToScreen()
	toast.success(
		`Imported ${result.nodes.length} nodes and ${result.edges.length} connectors`,
	)
	open.value = false
}

async function copyMermaid() {
	try {
		await navigator.clipboard.writeText(exportedCode.value)
		toast.success('Mermaid syntax copied')
	} catch {
		toast.error('Could not copy to clipboard')
	}
}

function handleSaveKit() {
	const kit = saveSelectionAsKit(
		newKitName.value,
		canvas.items,
		canvas.order,
		canvas.selectedIds,
	)
	if (!kit) {
		toast.error('Select canvas items and enter a kit name')
		return
	}
	newKitName.value = ''
	toast.success(`Saved kit “${kit.name}”`)
}

function handleInsertKit(kit: CustomKit) {
	canvas.insertSceneItems(kit.scene)
	toast.success(`Inserted kit “${kit.name}”`)
	open.value = false
}
</script>
