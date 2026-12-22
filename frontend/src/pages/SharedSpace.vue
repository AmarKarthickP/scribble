<template>
	<div
		class="fixed inset-0 w-screen h-screen overflow-hidden flex flex-col"
		:class="sceneTheme === 'dark' ? 'dark bg-[#121212] text-ink-gray-9' : 'bg-[#f8f8f8] text-ink-gray-9'"
	>
		<!-- Top bar -->
		<header class="z-20 flex items-center justify-between px-4 py-3 bg-surface-base/90 backdrop-blur border-b border-outline-gray-1 shrink-0">
			<div class="flex items-center gap-3 min-w-0">
				<img :src="logoUrl" alt="Scribble" class="h-8 shrink-0" />
				<div class="flex items-center gap-2 min-w-0">
					<h1 class="text-base font-medium text-ink-gray-9 truncate">
						{{ title || 'Shared Space' }}
					</h1>
					<span
						v-if="!errorMessage && !isLoading"
						class="inline-flex items-center gap-1 rounded-full bg-surface-gray-2 px-2 py-0.5 text-[11px] font-medium text-ink-gray-6 shrink-0"
					>
						<span class="lucide-eye size-3" />
						Read-only
					</span>
				</div>
			</div>

			<div v-if="!errorMessage && !isLoading && scene" class="flex items-center gap-2 shrink-0">
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-download"
					label="SVG"
					@click="handleDownloadSvg"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-image"
					label="PNG"
					:loading="isExportingPng"
					@click="handleDownloadPng"
				/>
				<Button
					v-if="isLoggedIn"
					variant="solid"
					theme="gray"
					size="sm"
					label="Open Scribble"
					icon-left="lucide-arrow-right"
					@click="router.push({ name: 'Home' })"
				/>
				<Button
					v-else
					variant="solid"
					theme="gray"
					size="sm"
					label="Sign in"
					@click="goToLogin"
				/>
			</div>
		</header>

		<!-- Main Viewport -->
		<main class="relative flex-1 overflow-hidden">
			<!-- Loading -->
			<div v-if="isLoading" class="h-full w-full flex flex-col items-center justify-center gap-3">
				<span class="lucide-loader-2 size-6 animate-spin text-ink-gray-5" />
				<p class="text-sm text-ink-gray-5">Loading shared space…</p>
			</div>

			<!-- Error / Unavailable -->
			<div v-else-if="errorMessage" class="h-full w-full flex flex-col items-center justify-center gap-4 px-6 text-center">
				<div class="flex size-12 items-center justify-center rounded-full bg-surface-gray-2 text-ink-gray-6">
					<span class="lucide-lock size-5" />
				</div>
				<div class="space-y-1 max-w-sm">
					<h2 class="text-base font-medium text-ink-gray-9">Space unavailable</h2>
					<p class="text-sm text-ink-gray-5">{{ errorMessage }}</p>
				</div>
				<Button
					variant="solid"
					theme="gray"
					size="sm"
					:label="isLoggedIn ? 'Go to Scribble' : 'Sign in'"
					@click="isLoggedIn ? router.push({ name: 'Home' }) : goToLogin()"
				/>
			</div>

			<!-- Pan/Zoom SVG Stage -->
			<div
				v-else-if="svgMarkup"
				ref="viewportRef"
				class="w-full h-full overflow-hidden select-none flex items-center justify-center"
				:class="isPanning ? 'cursor-grabbing' : 'cursor-grab'"
				@pointerdown="onPointerDown"
				@pointermove="onPointerMove"
				@pointerup="onPointerUp"
				@pointercancel="onPointerUp"
				@wheel.prevent="onWheel"
			>
				<div
					class="origin-center will-change-transform"
					:style="{
						transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
					}"
				>
					<!-- eslint-disable-next-line vue/no-v-html -->
					<div v-html="sanitizedSvg" />
				</div>

				<!-- Floating Zoom Controls -->
				<div class="fixed bottom-4 right-4 z-20 flex items-center gap-1 rounded-4 border border-outline-gray-1 bg-surface-base/95 backdrop-blur px-1.5 py-1 shadow-sm">
					<Button
						variant="ghost"
						theme="gray"
						size="sm"
						icon="lucide-minus"
						aria-label="Zoom out"
						@click="adjustZoom(zoom / 1.2)"
					/>
					<button
						type="button"
						class="min-w-[46px] text-center text-xs font-medium text-ink-gray-7 hover:text-ink-gray-9"
						title="Reset zoom"
						@click="resetView"
					>
						{{ Math.round(zoom * 100) }}%
					</button>
					<Button
						variant="ghost"
						theme="gray"
						size="sm"
						icon="lucide-plus"
						aria-label="Zoom in"
						@click="adjustZoom(zoom * 1.2)"
					/>
					<Button
						variant="ghost"
						theme="gray"
						size="sm"
						icon="lucide-scan"
						tooltip="Fit to screen"
						aria-label="Fit to screen"
						@click="fitToViewport"
					/>
				</div>
			</div>
		</main>
	</div>
</template>

<script setup lang="ts">
import DOMPurify from 'dompurify'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Button, toast } from 'frappe-ui'
import { downloadPng, downloadSvg, exportSceneToSvg } from '@/canvas/export'
import type { SceneDocument, ThemeMode } from '@/canvas/types'
import { sessionStore } from '@/stores/session'
import { useSpacesStore } from '@/stores/spaces'

const props = defineProps<{
	token: string
}>()

const logoUrl = '/assets/scribble/images/logo.png'
const router = useRouter()
const spacesStore = useSpacesStore()
const { isLoggedIn } = sessionStore()

const isLoading = ref(true)
const errorMessage = ref('')
const title = ref('')
const scene = ref<SceneDocument | null>(null)
const isExportingPng = ref(false)

const viewportRef = ref<HTMLElement | null>(null)
const panX = ref(0)
const panY = ref(0)
const zoom = ref(1)
const isPanning = ref(false)
let panStartX = 0
let panStartY = 0
let panOriginX = 0
let panOriginY = 0

const sceneTheme = computed<ThemeMode>(() => scene.value?.meta?.theme ?? 'light')

const svgMarkup = computed(() => {
	if (!scene.value) return ''
	return exportSceneToSvg(scene.value, {
		background: false,
		theme: sceneTheme.value,
		padding: 48,
	})
})

const sanitizedSvg = computed(() => {
	if (!svgMarkup.value) return ''
	return DOMPurify.sanitize(svgMarkup.value, {
		USE_PROFILES: { svg: true, svgFilters: true },
		ADD_TAGS: ['marker', 'defs', 'tspan'],
		ADD_ATTR: [
			'viewBox',
			'markerWidth',
			'markerHeight',
			'markerUnits',
			'refX',
			'refY',
			'orient',
			'marker-start',
			'marker-end',
			'vector-effect',
			'stroke-dasharray',
			'stroke-linecap',
			'stroke-linejoin',
			'text-anchor',
		],
	})
})

function adjustZoom(next: number) {
	zoom.value = Math.max(0.15, Math.min(4, next))
}

function resetView() {
	panX.value = 0
	panY.value = 0
	zoom.value = 1
}

function fitToViewport() {
	const el = viewportRef.value
	if (!el || !svgMarkup.value) return
	const parser = new DOMParser()
	const doc = parser.parseFromString(svgMarkup.value, 'image/svg+xml')
	const svgEl = doc.documentElement
	const w = Math.max(1, Number(svgEl.getAttribute('width')) || 800)
	const h = Math.max(1, Number(svgEl.getAttribute('height')) || 600)
	const rect = el.getBoundingClientRect()
	const scaleX = (rect.width * 0.88) / w
	const scaleY = (rect.height * 0.88) / h
	zoom.value = Math.max(0.15, Math.min(1.5, Math.min(scaleX, scaleY)))
	panX.value = 0
	panY.value = 0
}

function onPointerDown(e: PointerEvent) {
	if (e.button !== 0) return
	isPanning.value = true
	panStartX = e.clientX
	panStartY = e.clientY
	panOriginX = panX.value
	panOriginY = panY.value
	;(e.currentTarget as HTMLElement)?.setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
	if (!isPanning.value) return
	panX.value = panOriginX + (e.clientX - panStartX)
	panY.value = panOriginY + (e.clientY - panStartY)
}

function onPointerUp(e: PointerEvent) {
	if (!isPanning.value) return
	isPanning.value = false
	try {
		;(e.currentTarget as HTMLElement)?.releasePointerCapture(e.pointerId)
	} catch {
		// ignore
	}
}

function onWheel(e: WheelEvent) {
	const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1
	adjustZoom(zoom.value * factor)
}

function handleDownloadSvg() {
	if (!scene.value) return
	downloadSvg(scene.value, { theme: sceneTheme.value, background: true })
	toast.success('SVG downloaded')
}

async function handleDownloadPng() {
	if (!scene.value || isExportingPng.value) return
	isExportingPng.value = true
	try {
		await downloadPng(scene.value, { theme: sceneTheme.value, background: true, scale: 2 })
		toast.success('PNG downloaded')
	} catch (err) {
		console.error(err)
		toast.error('Failed to export PNG')
	} finally {
		isExportingPng.value = false
	}
}

function goToLogin() {
	window.location.href = `/login?redirect-to=${encodeURIComponent(window.location.pathname)}`
}

async function loadShared(token: string) {
	isLoading.value = true
	errorMessage.value = ''
	scene.value = null
	try {
		const data = await spacesStore.getPublicSpace(token)
		title.value = data.title
		if (data.scene_json) {
			const parsed = JSON.parse(data.scene_json) as SceneDocument
			if (parsed?.schemaVersion === 2 && parsed.items && Array.isArray(parsed.order)) {
				scene.value = {
					...parsed,
					meta: { ...parsed.meta, title: data.title },
				}
			} else {
				errorMessage.value = 'This space contains an unsupported canvas format.'
			}
		} else {
			errorMessage.value = 'This shared space is empty.'
		}
		await nextTick()
		fitToViewport()
	} catch {
		errorMessage.value = 'This link may have been revoked, changed, or set to private.'
	} finally {
		isLoading.value = false
	}
}

watch(
	() => props.token,
	(next) => {
		if (next) void loadShared(next)
	},
)

onMounted(() => {
	void loadShared(props.token)
})
</script>
