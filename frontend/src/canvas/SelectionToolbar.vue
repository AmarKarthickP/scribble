<template>
	<div
		ref="toolbarRef"
		class="absolute z-30 flex items-center gap-0.5 rounded-full border border-outline-gray-1 bg-surface-base/95 backdrop-blur px-1.5 py-1 shadow-lg transition-opacity duration-150"
		:class="effectiveDimmed ? 'opacity-25 pointer-events-none' : 'opacity-100'"
		:style="toolbarStyle"
		@pointerdown.stop
	>
		<!-- Edit Text -->
		<Tooltip text="Edit text (Enter)" side="top" :hover-delay="300">
			<button
				type="button"
				aria-label="Edit text"
				class="h-7 w-7 rounded-full flex items-center justify-center text-ink-gray-7 hover:bg-surface-gray-2 hover:text-ink-gray-9 transition-colors cursor-pointer"
				@click="emit('edit-text')"
			>
				<svg
					viewBox="0 0 20 20"
					class="size-4"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M3.5 6V4.5a1 1 0 0 1 1-1H6" />
					<path d="M14 3.5h1.5a1 1 0 0 1 1 1V6" />
					<path d="M16.5 14v1.5a1 1 0 0 1-1 1H14" />
					<path d="M6 16.5H4.5a1 1 0 0 1-1-1V14" />
					<path d="M7.5 7.5h5" />
					<path d="M10 7.5v5.5" />
				</svg>
			</button>
		</Tooltip>

		<!-- Quick Style / Color Popover -->
		<Popover
			v-model:open="styleOpen"
			side="top"
			align="center"
			:offset="10"
			:collision-padding="16"
		>
			<template #trigger>
				<button
					type="button"
					title="Style & color"
					aria-label="Style & color"
					class="h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer"
					:class="
						styleOpen
							? 'bg-primary/10 text-primary'
							: 'text-ink-gray-7 hover:bg-surface-gray-2 hover:text-ink-gray-9'
					"
				>
					<span class="lucide-palette size-4" />
				</button>
			</template>
			<template #default="{ close }">
				<div class="w-52 p-2.5 space-y-2.5" @pointerdown.stop>
					<div class="space-y-1.5">
						<div class="flex items-center justify-between">
							<span class="text-xs font-medium text-ink-gray-6">Fill</span>
							<button
								type="button"
								class="text-[11px] font-medium text-ink-gray-5 hover:text-ink-gray-8 cursor-pointer"
								@click="store.updateSelectedShapeProperties({ fill: 'transparent' })"
							>
								None
							</button>
						</div>
						<div class="grid grid-cols-7 gap-1">
							<button
								v-for="color in fillSwatches"
								:key="color"
								type="button"
								class="size-6 rounded-1 border border-black/10 transition-transform hover:scale-110 cursor-pointer"
								:class="item.properties.fill === color ? 'ring-2 ring-primary ring-offset-1' : ''"
								:style="{ backgroundColor: color }"
								:title="color"
								@click="store.updateSelectedShapeProperties({ fill: color })"
							/>
						</div>
					</div>
					<div class="space-y-1.5">
						<span class="text-xs font-medium text-ink-gray-6">Stroke</span>
						<div class="grid grid-cols-7 gap-1">
							<button
								v-for="color in strokeSwatches"
								:key="color"
								type="button"
								class="size-6 rounded-1 border border-black/10 transition-transform hover:scale-110 cursor-pointer"
								:class="item.properties.stroke === color ? 'ring-2 ring-primary ring-offset-1' : ''"
								:style="{ backgroundColor: color }"
								:title="color"
								@click="store.updateSelectedShapeProperties({ stroke: color })"
							/>
						</div>
					</div>
					<Divider />
					<Button
						variant="subtle"
						theme="gray"
						size="sm"
						label="More in Format"
						icon-right="lucide-arrow-right"
						class="w-full justify-between"
						@click="
							close();
							emit('open-format', 'style')
						"
					/>
				</div>
			</template>
		</Popover>

		<!-- Change Shape Popover -->
		<Popover
			v-model:open="shapeOpen"
			side="top"
			align="center"
			:offset="10"
			:collision-padding="16"
		>
			<template #trigger>
				<button
					type="button"
					title="Change shape"
					aria-label="Change shape"
					class="h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer"
					:class="
						shapeOpen
							? 'bg-primary/10 text-primary'
							: 'text-ink-gray-7 hover:bg-surface-gray-2 hover:text-ink-gray-9'
					"
				>
					<svg
						viewBox="0 0 20 20"
						class="size-4"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<rect x="11" y="3.5" width="5.5" height="5" rx="1" />
						<rect x="11" y="11.5" width="5.5" height="5" rx="1" />
						<path d="M3.5 14v-3.5a3 3 0 0 1 3-3H8.5" />
						<path d="M6.8 5.5 9 7.5 6.8 9.5" />
					</svg>
				</button>
			</template>
			<template #default="{ close }">
				<div class="w-52 p-2.5 space-y-2" @pointerdown.stop>
					<span class="text-xs font-medium text-ink-gray-6">Switch shape</span>
					<div class="grid grid-cols-4 gap-1.5">
						<Tooltip
							v-for="shape in switchableShapes"
							:key="shape.type"
							:text="shape.label"
							side="bottom"
							:hover-delay="200"
						>
							<button
								type="button"
								:aria-label="shape.label"
								class="h-9 w-full rounded-2 flex items-center justify-center p-1.5 transition-colors cursor-pointer"
								:class="
									item.shapeType === shape.type
										? 'bg-primary/10 text-primary ring-1 ring-primary/40'
										: 'text-ink-gray-6 hover:bg-surface-gray-2 hover:text-ink-gray-9'
								"
								@click="
									store.changeShapeType(item.id, shape.type);
									close()
								"
							>
								<ShapeRenderer :shape="shape" />
							</button>
						</Tooltip>
					</div>
				</div>
			</template>
		</Popover>

		<div class="w-px h-4 bg-outline-gray-2 mx-1" />

		<!-- Add / Edit Popup Note (Vexlio-style) -->
		<button
			type="button"
			:title="hasNote ? 'Edit popup note' : 'Add popup note'"
			class="h-7 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
			:class="
				hasNote
					? 'bg-amber-400/20 text-amber-800 dark:text-amber-300 hover:bg-amber-400/30'
					: 'text-ink-gray-7 hover:bg-surface-gray-2 hover:text-ink-gray-9'
			"
			@click="emit('open-note')"
		>
			<span
				:class="hasNote ? 'lucide-sticky-note size-3.5 text-amber-600 dark:text-amber-400' : 'lucide-plus size-3.5'"
			/>
			<span>{{ hasNote ? 'Edit popup' : 'Add popup' }}</span>
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { Button, Divider, Popover, Tooltip } from 'frappe-ui'
import type { ShapeCanvasItem } from '@/canvas/types'
import { ShapeRenderer, getShapeByType, type ShapeDefinition } from '@/shapes/registry'
import { useCanvasStore } from '@/stores/canvas'

export interface SelectionToolbarAnchor {
	centerX: number
	/** Top Y coordinate of the selection's clearance zone (in container screen px) */
	topY: number
	/** Bottom Y coordinate of the selection's clearance zone (in container screen px) */
	bottomY: number
	containerWidth: number
	containerHeight: number
}

const props = defineProps<{
	item: ShapeCanvasItem
	anchor: SelectionToolbarAnchor
	dimmed?: boolean
}>()

const emit = defineEmits<{
	'edit-text': []
	'open-note': []
	'open-format': [tab: 'style' | 'text' | 'arrange']
}>()

const store = useCanvasStore()
const toolbarRef = ref<HTMLElement | null>(null)
const { width: toolbarW, height: toolbarH } = useElementSize(toolbarRef)

const styleOpen = ref(false)
const shapeOpen = ref(false)

watch(
	() => props.item.id,
	() => {
		styleOpen.value = false
		shapeOpen.value = false
	},
)

const effectiveDimmed = computed(() => Boolean(props.dimmed && !styleOpen.value && !shapeOpen.value))

const hasNote = computed(() => {
	const note = props.item.note
	return Boolean(note && (note.markdown?.trim() || note.code?.trim() || note.subSpaceId))
})

const fillSwatches = [
	'#ffffff',
	'#f3f4f6',
	'#dbeafe',
	'#dcfce7',
	'#fef9c3',
	'#fee2e2',
	'#f3e8ff',
]

const strokeSwatches = [
	'#171717',
	'#4b5563',
	'#2563eb',
	'#16a34a',
	'#ca8a04',
	'#dc2626',
	'#551db5',
]

const SWITCHABLE_SHAPE_IDS = [
	'rectangle',
	'rounded-rectangle',
	'flowchart-process',
	'flowchart-alternate-process',
	'flowchart-decision',
	'flowchart-terminator',
	'circle',
	'ellipse',
	'flowchart-data',
	'flowchart-document',
	'flowchart-preparation',
	'flowchart-magnetic-disk',
]

const switchableShapes = computed<ShapeDefinition[]>(() =>
	SWITCHABLE_SHAPE_IDS.map((id) => getShapeByType(id)).filter((s): s is ShapeDefinition => Boolean(s)),
)

const toolbarStyle = computed(() => {
	const w = toolbarW.value || 228
	const h = toolbarH.value || 38
	const halfW = w / 2
	const leftSafe = Math.max(12, store.viewportInsets.left)
	const rightSafe = Math.max(12, store.viewportInsets.right - 20)
	const topSafe = Math.max(12, store.viewportInsets.top - 8)
	const bottomSafe = Math.max(12, store.viewportInsets.bottom)

	const minX = leftSafe + halfW
	const maxX = Math.max(minX, props.anchor.containerWidth - rightSafe - halfW)
	const x = Math.max(minX, Math.min(maxX, props.anchor.centerX))

	let y = props.anchor.topY - h - 10
	if (y < topSafe) {
		y = Math.min(props.anchor.containerHeight - h - bottomSafe, props.anchor.bottomY + 10)
	}
	y = Math.max(topSafe, y)

	return {
		left: `${Math.round(x - halfW)}px`,
		top: `${Math.round(y)}px`,
	}
})
</script>
