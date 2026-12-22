<template>
	<div
		v-if="open"
		class="fixed inset-x-0 bottom-6 z-40 flex items-center justify-center pointer-events-none"
	>
		<div
			class="pointer-events-auto flex items-center gap-2 rounded-full border border-outline-gray-1 bg-surface-base/95 backdrop-blur px-3 py-1.5 shadow-xl"
		>
			<Button
				variant="ghost"
				theme="gray"
				size="sm"
				icon="lucide-chevron-left"
				:disabled="currentIndex <= 0"
				aria-label="Previous slide"
				@click="go(-1)"
			/>
			<div class="flex items-center gap-2 px-2">
				<Badge
					:label="`${currentIndex + 1} / ${slides.length}`"
					theme="gray"
					variant="subtle"
					size="sm"
				/>
				<span class="text-xs font-medium text-ink-gray-9 max-w-[180px] truncate">
					{{ currentSlide?.label || 'Canvas' }}
				</span>
			</div>
			<Button
				variant="ghost"
				theme="gray"
				size="sm"
				icon="lucide-chevron-right"
				:disabled="currentIndex >= slides.length - 1"
				aria-label="Next slide"
				@click="go(1)"
			/>
			<div class="w-px h-4 bg-outline-gray-2 mx-1" />
			<Button
				variant="subtle"
				theme="gray"
				size="sm"
				label="Exit"
				icon-left="lucide-x"
				@click="open = false"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Badge, Button } from 'frappe-ui'
import type { FrameCanvasItem, Rect } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'

interface SlideTarget {
	id: string
	label: string
	bounds: Rect | null
}

const open = defineModel<boolean>({ required: true })
const canvas = useCanvasStore()

const currentIndex = ref(0)
let rafId: number | null = null

const slides = computed<SlideTarget[]>(() => {
	const frames = canvas.orderedItems.filter(
		(item): item is FrameCanvasItem => item.kind === 'frame' && !item.hidden,
	)
	if (frames.length === 0) {
		return [{ id: '__all__', label: canvas.meta.title || 'Canvas', bounds: null }]
	}
	return frames.map((f) => ({
		id: f.id,
		label: f.label || f.name || 'Frame',
		bounds: { x: f.x, y: f.y, width: f.width, height: f.height },
	}))
})

const currentSlide = computed(() => slides.value[currentIndex.value])

function animateCameraTo(bounds: Rect | null) {
	if (rafId !== null) cancelAnimationFrame(rafId)
	if (!bounds) {
		canvas.fitToScreen()
		return
	}
	const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
	const vh = typeof window !== 'undefined' ? window.innerHeight : 800
	const pad = 64
	const targetZoom = Math.max(
		0.15,
		Math.min(2.5, Math.min((vw - pad * 2) / bounds.width, (vh - pad * 2) / bounds.height)),
	)
	const cx = bounds.x + bounds.width / 2
	const cy = bounds.y + bounds.height / 2
	const targetPanX = vw / 2 - cx * targetZoom
	const targetPanY = vh / 2 - cy * targetZoom

	const startZoom = canvas.camera.zoom
	const startPanX = canvas.camera.panX
	const startPanY = canvas.camera.panY
	const duration = 380
	const startTime = performance.now()

	const step = (now: number) => {
		const t = Math.min(1, (now - startTime) / duration)
		const ease = 1 - Math.pow(1 - t, 3)
		canvas.camera.zoom = startZoom + (targetZoom - startZoom) * ease
		canvas.camera.panX = startPanX + (targetPanX - startPanX) * ease
		canvas.camera.panY = startPanY + (targetPanY - startPanY) * ease
		if (t < 1) rafId = requestAnimationFrame(step)
		else rafId = null
	}
	rafId = requestAnimationFrame(step)
}

function go(delta: -1 | 1) {
	const next = Math.max(0, Math.min(slides.value.length - 1, currentIndex.value + delta))
	if (next === currentIndex.value) return
	currentIndex.value = next
	animateCameraTo(slides.value[next].bounds)
}

function onKeyDown(e: KeyboardEvent) {
	if (!open.value) return
	if (e.key === 'ArrowRight' || e.key === ' ') {
		e.preventDefault()
		go(1)
	} else if (e.key === 'ArrowLeft') {
		e.preventDefault()
		go(-1)
	} else if (e.key === 'Escape') {
		e.preventDefault()
		open.value = false
	}
}

watch(open, (isOpen) => {
	if (isOpen) {
		currentIndex.value = 0
		animateCameraTo(slides.value[0]?.bounds ?? null)
		window.addEventListener('keydown', onKeyDown)
	} else {
		window.removeEventListener('keydown', onKeyDown)
		if (rafId !== null) {
			cancelAnimationFrame(rafId)
			rafId = null
		}
	}
})

onBeforeUnmount(() => {
	window.removeEventListener('keydown', onKeyDown)
	if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>
