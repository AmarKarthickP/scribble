<template>
	<div
		class="fixed bottom-16 left-4 z-20 w-[200px] h-[136px] rounded-4 border border-outline-gray-1 bg-surface-base/95 backdrop-blur shadow-lg overflow-hidden select-none"
		@pointerdown.stop="onPointerDown"
		@pointermove.stop="onPointerMove"
		@pointerup.stop="onPointerUp"
		@pointercancel.stop="onPointerUp"
	>
		<svg
			:viewBox="`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`"
			class="w-full h-full cursor-crosshair"
			preserveAspectRatio="xMidYMid meet"
		>
			<!-- Items -->
			<template v-for="item in itemsList" :key="item.id">
				<rect
					v-if="isBoxItem(item) && item.kind !== 'group'"
					:x="item.x"
					:y="item.y"
					:width="Math.max(4, item.width)"
					:height="Math.max(4, item.height)"
					:rx="item.kind === 'frame' ? 8 : 4"
					:fill="itemFill(item)"
					:stroke="isSelected(item.id) ? 'var(--scribble-primary)' : itemStroke(item)"
					:stroke-width="isSelected(item.id) ? strokeScale * 2 : strokeScale"
					:opacity="item.kind === 'freehand' ? 0.6 : 0.9"
				/>
			</template>

			<!-- Viewport Rectangle -->
			<rect
				:x="viewportWorld.x"
				:y="viewportWorld.y"
				:width="viewportWorld.width"
				:height="viewportWorld.height"
				fill="var(--scribble-primary)"
				fill-opacity="0.1"
				stroke="var(--scribble-primary)"
				:stroke-width="strokeScale * 1.5"
				rx="4"
			/>
		</svg>
		<button
			type="button"
			class="absolute top-1 right-1 size-5 rounded-full bg-surface-base/80 border border-outline-gray-1 flex items-center justify-center text-ink-gray-5 hover:text-ink-gray-9"
			aria-label="Close minimap"
			@pointerdown.stop
			@click="$emit('close')"
		>
			<span class="lucide-x size-3" />
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { unionRects, getItemBounds } from '@/canvas/geometry'
import { isBoxItem, type BoxCanvasItem, type Rect } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'

defineEmits<{
	close: []
}>()

const store = useCanvasStore()
const isDragging = ref(false)

const itemsList = computed(() =>
	store.orderedItems.filter((item) => !item.hidden),
)

const viewportWorld = computed<Rect>(() => {
	const w = typeof window !== 'undefined' ? window.innerWidth : 1280
	const h = typeof window !== 'undefined' ? window.innerHeight : 800
	const z = store.camera.zoom || 1
	return {
		x: -store.camera.panX / z,
		y: -store.camera.panY / z,
		width: w / z,
		height: h / z,
	}
})

const bounds = computed<Rect>(() => {
	const rects: Rect[] = [viewportWorld.value]
	for (const item of itemsList.value) {
		const b = getItemBounds(item, store.items)
		if (b) rects.push(b)
	}
	const u = unionRects(rects) ?? { x: -400, y: -300, width: 1200, height: 800 }
	const pad = Math.max(u.width, u.height) * 0.08
	return {
		x: u.x - pad,
		y: u.y - pad,
		width: Math.max(100, u.width + pad * 2),
		height: Math.max(100, u.height + pad * 2),
	}
})

const strokeScale = computed(() => Math.max(1, bounds.value.width / 180))

function isSelected(id: string): boolean {
	return store.selectedIds.includes(id)
}

function itemFill(item: BoxCanvasItem): string {
	if (item.kind === 'sticky') return item.color || '#fef08a'
	if (item.kind === 'frame') return store.meta.theme === 'dark' ? '#262626' : '#f3f4f6'
	if (item.kind === 'shape') return item.properties.fill || '#e5e7eb'
	if (item.kind === 'latex') return store.meta.theme === 'dark' ? '#525252' : '#d4d4d8'
	return store.meta.theme === 'dark' ? '#404040' : '#d1d5db'
}

function itemStroke(item: BoxCanvasItem): string {
	if (item.kind === 'frame') return store.meta.theme === 'dark' ? '#525252' : '#9ca3af'
	return 'none'
}

function panToClientPoint(e: PointerEvent) {
	const el = e.currentTarget as HTMLElement
	const rect = el.getBoundingClientRect()
	const nx = (e.clientX - rect.left) / rect.width
	const ny = (e.clientY - rect.top) / rect.height
	const worldX = bounds.value.x + nx * bounds.value.width
	const worldY = bounds.value.y + ny * bounds.value.height
	const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
	const vh = typeof window !== 'undefined' ? window.innerHeight : 800
	const z = store.camera.zoom || 1
	store.camera.panX = vw / 2 - worldX * z
	store.camera.panY = vh / 2 - worldY * z
}

function onPointerDown(e: PointerEvent) {
	isDragging.value = true
	;(e.currentTarget as HTMLElement)?.setPointerCapture(e.pointerId)
	panToClientPoint(e)
}

function onPointerMove(e: PointerEvent) {
	if (!isDragging.value) return
	panToClientPoint(e)
}

function onPointerUp(e: PointerEvent) {
	isDragging.value = false
	try {
		;(e.currentTarget as HTMLElement)?.releasePointerCapture(e.pointerId)
	} catch {
		// ignore
	}
}
</script>
