<template>
	<Dialog
		v-model:open="open"
		title="Publish & Export"
		size="md"
	>
		<div class="flex flex-col gap-5 py-1">
			<!-- Publishing section -->
			<section class="rounded-5 border border-outline-gray-1 bg-surface-gray-1/60 p-3.5 flex flex-col gap-3">
				<div class="flex items-start justify-between gap-3">
					<div>
						<div class="flex items-center gap-2">
							<h3 class="text-sm font-medium text-ink-gray-9">Publication status</h3>
							<span
								class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
								:class="
									status === 'Published'
										? 'bg-surface-green-2 text-ink-green-3'
										: 'bg-surface-gray-2 text-ink-gray-6'
								"
							>
								<span
									class="size-1.5 rounded-full"
									:class="status === 'Published' ? 'bg-ink-green-3' : 'bg-ink-gray-5'"
								/>
								{{ status }}
							</span>
						</div>
						<p class="text-xs text-ink-gray-5 mt-1">
							{{
								status === 'Published'
									? 'Published with an automatic version snapshot.'
									: 'Publish creates a version snapshot and marks this space as final.'
							}}
						</p>
					</div>
					<Button
						v-if="status === 'Draft'"
						variant="solid"
						theme="gray"
						size="sm"
						label="Publish"
						icon-left="lucide-upload"
						:loading="isPublishing"
						@click="setStatus('Published')"
					/>
					<Button
						v-else
						variant="outline"
						theme="gray"
						size="sm"
						label="Unpublish"
						:loading="isPublishing"
						@click="setStatus('Draft')"
					/>
				</div>

				<div
					v-if="status === 'Draft'"
					class="flex items-center justify-between border-t border-outline-gray-1 pt-2.5"
				>
					<span class="text-xs text-ink-gray-6">Enable public read-only link on publish</span>
					<Switch v-model="makePublicOnPublish" />
				</div>
				<div
					v-else-if="isPublic && shareUrl"
					class="flex items-center justify-between gap-2 border-t border-outline-gray-1 pt-2.5"
				>
					<span class="text-xs text-ink-gray-6 truncate font-mono">{{ shareUrl }}</span>
					<Button
						variant="subtle"
						theme="gray"
						size="sm"
						icon="lucide-copy"
						tooltip="Copy link"
						aria-label="Copy link"
						@click="copyShareUrl"
					/>
				</div>
			</section>

			<!-- Export & Import section -->
			<section class="flex flex-col gap-3">
				<div class="flex items-center justify-between">
					<h3 class="text-sm font-medium text-ink-gray-9">Export canvas</h3>
					<button
						type="button"
						class="inline-flex items-center gap-1 text-xs font-medium text-ink-gray-6 hover:text-ink-gray-9 transition-colors"
						@click="triggerImportJson"
					>
						<span class="lucide-folder-input size-3.5" />
						Import JSON
					</button>
					<input
						ref="fileInputRef"
						type="file"
						accept=".json,application/json"
						class="hidden"
						@change="handleImportFile"
					/>
				</div>

				<!-- Format selector -->
				<TabButtons
					v-model="selectedFormat"
					:options="formatTabOptions"
					variant="subtle"
					size="sm"
				/>

				<!-- Options -->
				<div
					v-if="selectedFormat !== 'json'"
					class="flex flex-col gap-3 rounded-4 border border-outline-gray-1 p-3"
				>
					<div class="flex items-center justify-between">
						<span class="text-xs text-ink-gray-7">Include background</span>
						<Switch v-model="includeBackground" />
					</div>

					<div class="flex items-center justify-between">
						<span class="text-xs text-ink-gray-7">Export theme</span>
						<TabButtons
							v-model="exportTheme"
							:options="themeTabOptions"
							variant="subtle"
							size="sm"
						/>
					</div>

					<div v-if="selectedFormat === 'png'" class="flex items-center justify-between">
						<span class="text-xs text-ink-gray-7">Resolution scale</span>
						<TabButtons
							v-model="pngScale"
							:options="scaleTabOptions"
							variant="subtle"
							size="sm"
						/>
					</div>

					<div v-if="selectedFormat === 'pdf'" class="flex items-center justify-between">
						<span class="text-xs text-ink-gray-7">Page layout</span>
						<TabButtons
							v-model="pdfMode"
							:options="pdfLayoutOptions"
							variant="subtle"
							size="sm"
						/>
					</div>
				</div>

				<!-- Export Actions -->
				<div class="flex items-center justify-end gap-2 pt-1">
					<Button
						v-if="selectedFormat === 'svg'"
						variant="outline"
						theme="gray"
						size="sm"
						label="Copy SVG"
						icon-left="lucide-copy"
						:disabled="isEmpty"
						@click="handleCopySvg"
					/>
					<Button
						v-if="selectedFormat === 'png'"
						variant="outline"
						theme="gray"
						size="sm"
						label="Copy PNG"
						icon-left="lucide-copy"
						:disabled="isEmpty || isExporting"
						@click="handleCopyPng"
					/>
					<Button
						variant="solid"
						theme="gray"
						size="sm"
						:label="selectedFormat === 'pdf' ? 'Print / Save PDF' : `Download ${selectedFormat.toUpperCase()}`"
						:icon-left="selectedFormat === 'pdf' ? 'lucide-printer' : 'lucide-download'"
						:disabled="isEmpty || isExporting"
						:loading="isExporting"
						@click="handleDownload"
					/>
				</div>
			</section>
		</div>
	</Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button, Dialog, Switch, TabButtons, toast } from 'frappe-ui'
import {
	copyPngToClipboard,
	downloadJson,
	downloadPng,
	downloadSvg,
	exportSceneToPdf,
	exportSceneToSvg,
	importSceneFromJson,
	type ExportFormat,
} from '@/canvas/export'
import type { SceneDocument, ThemeMode } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'
import { useSpacesStore } from '@/stores/spaces'

const props = defineProps<{
	spaceName: string
	status: 'Draft' | 'Published'
	isPublic: boolean
	shareToken: string | null
}>()

const emit = defineEmits<{
	updated: [
		payload: {
			status: 'Draft' | 'Published'
			is_public: 0 | 1
			share_token: string
		},
	]
}>()

const open = defineModel<boolean>({ required: true })

const canvas = useCanvasStore()
const spacesStore = useSpacesStore()

const isPublishing = ref(false)
const isExporting = ref(false)
const makePublicOnPublish = ref(true)
const selectedFormat = ref<ExportFormat>('svg')
const includeBackground = ref(true)
const exportTheme = ref<ThemeMode>('light')
const pngScale = ref<1 | 2 | 3>(2)
const pdfMode = ref<'fit' | 'frames'>('fit')
const fileInputRef = ref<HTMLInputElement | null>(null)

const formatTabOptions = [
	{ label: 'SVG', value: 'svg', icon: 'lucide-file-code-2' },
	{ label: 'PNG', value: 'png', icon: 'lucide-image' },
	{ label: 'PDF', value: 'pdf', icon: 'lucide-file-text' },
	{ label: 'JSON', value: 'json', icon: 'lucide-braces' },
]

const themeTabOptions = [
	{ label: 'Light', value: 'light', icon: 'lucide-sun' },
	{ label: 'Dark', value: 'dark', icon: 'lucide-moon' },
]

const scaleTabOptions = [
	{ label: '1×', value: 1 },
	{ label: '2×', value: 2 },
	{ label: '3×', value: 3 },
]

const pdfLayoutOptions = [
	{ label: 'Fit all', value: 'fit' },
	{ label: 'Per frame', value: 'frames' },
]

watch(open, (isOpen) => {
	if (isOpen) {
		exportTheme.value = canvas.meta.theme
		makePublicOnPublish.value = props.isPublic || true
	}
})

const isEmpty = computed(() => canvas.itemCount === 0)

const shareUrl = computed(() => {
	if (!props.shareToken) return ''
	return `${window.location.origin}/scribble/view/${encodeURIComponent(props.shareToken)}`
})

function buildSceneSnapshot(): SceneDocument {
	return canvas.serializeScene()
}

async function setStatus(nextStatus: 'Draft' | 'Published') {
	if (!props.spaceName || isPublishing.value) return
	isPublishing.value = true
	try {
		const res = await spacesStore.publishSpace(
			props.spaceName,
			nextStatus,
			nextStatus === 'Published' && makePublicOnPublish.value ? true : undefined,
		)
		emit('updated', {
			status: res.status,
			is_public: res.is_public,
			share_token: res.share_token,
		})
		toast.success(nextStatus === 'Published' ? 'Space published' : 'Space moved back to Draft')
	} catch (err) {
		console.error(err)
		toast.error('Could not update publish status')
	} finally {
		isPublishing.value = false
	}
}

async function copyShareUrl() {
	if (!shareUrl.value) return
	try {
		await navigator.clipboard.writeText(shareUrl.value)
		toast.success('Share link copied')
	} catch {
		toast.error('Could not copy link')
	}
}

async function handleCopySvg() {
	if (isEmpty.value) return
	try {
		const svg = exportSceneToSvg(buildSceneSnapshot(), {
			background: includeBackground.value,
			theme: exportTheme.value,
		})
		await navigator.clipboard.writeText(svg)
		toast.success('SVG copied to clipboard')
	} catch {
		toast.error('Could not copy SVG')
	}
}

async function handleCopyPng() {
	if (isEmpty.value || isExporting.value) return
	isExporting.value = true
	try {
		await copyPngToClipboard(buildSceneSnapshot(), {
			background: includeBackground.value,
			theme: exportTheme.value,
			scale: pngScale.value,
		})
		toast.success('PNG copied to clipboard')
	} catch {
		toast.error('Could not copy PNG to clipboard')
	} finally {
		isExporting.value = false
	}
}

async function handleDownload() {
	if (isEmpty.value || isExporting.value) return
	isExporting.value = true
	try {
		const scene = buildSceneSnapshot()
		if (selectedFormat.value === 'svg') {
			downloadSvg(scene, {
				background: includeBackground.value,
				theme: exportTheme.value,
			})
			toast.success('SVG downloaded')
		} else if (selectedFormat.value === 'png') {
			await downloadPng(scene, {
				background: includeBackground.value,
				theme: exportTheme.value,
				scale: pngScale.value,
			})
			toast.success('PNG downloaded')
		} else if (selectedFormat.value === 'pdf') {
			const opened = exportSceneToPdf(scene, {
				background: includeBackground.value,
				theme: exportTheme.value,
				mode: pdfMode.value,
			})
			if (!opened) {
				toast.error('Popup blocked. Allow popups to save as PDF.')
			}
		} else {
			downloadJson(scene)
			toast.success('JSON downloaded')
		}
	} catch (err) {
		console.error(err)
		toast.error(`Failed to export ${selectedFormat.value.toUpperCase()}`)
	} finally {
		isExporting.value = false
	}
}

function triggerImportJson() {
	fileInputRef.value?.click()
}

async function handleImportFile(event: Event) {
	const input = event.target as HTMLInputElement
	const file = input.files?.[0]
	input.value = ''
	if (!file) return
	try {
		const raw = await file.text()
		const scene = importSceneFromJson(raw)
		canvas.loadScene({
			...scene,
			meta: { ...scene.meta, title: canvas.meta.title || scene.meta.title },
		})
		toast.success(`Imported ${Object.keys(scene.items).length} items`)
		open.value = false
	} catch (err) {
		toast.error(err instanceof Error ? err.message : 'Invalid JSON file')
	}
}
</script>
