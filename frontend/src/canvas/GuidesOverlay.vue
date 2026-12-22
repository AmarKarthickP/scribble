<template>
	<svg
		v-if="guides.length > 0"
		class="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-30"
	>
		<g v-for="(guide, idx) in guides" :key="idx">
			<line
				v-if="guide.orientation === 'vertical'"
				:x1="toScreenX(guide.position)"
				:y1="toScreenY(guide.start)"
				:x2="toScreenX(guide.position)"
				:y2="toScreenY(guide.end)"
				:stroke="guideColor(guide.kind)"
				stroke-width="1"
				:stroke-dasharray="guide.kind === 'spacing' ? 'none' : '4 3'"
			/>
			<line
				v-else
				:x1="toScreenX(guide.start)"
				:y1="toScreenY(guide.position)"
				:x2="toScreenX(guide.end)"
				:y2="toScreenY(guide.position)"
				:stroke="guideColor(guide.kind)"
				stroke-width="1"
				:stroke-dasharray="guide.kind === 'spacing' ? 'none' : '4 3'"
			/>
			<!-- Spacing end caps & pill label -->
			<template v-if="guide.kind === 'spacing'">
				<template v-if="guide.orientation === 'horizontal'">
					<line
						:x1="toScreenX(guide.start)"
						:y1="toScreenY(guide.position) - 5"
						:x2="toScreenX(guide.start)"
						:y2="toScreenY(guide.position) + 5"
						:stroke="guideColor(guide.kind)"
						stroke-width="1.2"
					/>
					<line
						:x1="toScreenX(guide.end)"
						:y1="toScreenY(guide.position) - 5"
						:x2="toScreenX(guide.end)"
						:y2="toScreenY(guide.position) + 5"
						:stroke="guideColor(guide.kind)"
						stroke-width="1.2"
					/>
					<g
						v-if="guide.label"
						:transform="`translate(${toScreenX((guide.start + guide.end) / 2)}, ${toScreenY(guide.position)})`"
					>
						<rect
							x="-16"
							y="-9"
							width="32"
							height="18"
							rx="4"
							fill="#e11d48"
						/>
						<text
							x="0"
							y="3.5"
							text-anchor="middle"
							fill="#ffffff"
							font-size="10"
							font-weight="600"
							font-family="ui-sans-serif, system-ui, sans-serif"
						>
							{{ guide.label }}
						</text>
					</g>
				</template>
				<template v-else>
					<line
						:x1="toScreenX(guide.position) - 5"
						:y1="toScreenY(guide.start)"
						:x2="toScreenX(guide.position) + 5"
						:y2="toScreenY(guide.start)"
						:stroke="guideColor(guide.kind)"
						stroke-width="1.2"
					/>
					<line
						:x1="toScreenX(guide.position) - 5"
						:y1="toScreenY(guide.end)"
						:x2="toScreenX(guide.position) + 5"
						:y2="toScreenY(guide.end)"
						:stroke="guideColor(guide.kind)"
						stroke-width="1.2"
					/>
					<g
						v-if="guide.label"
						:transform="`translate(${toScreenX(guide.position)}, ${toScreenY((guide.start + guide.end) / 2)})`"
					>
						<rect
							x="-16"
							y="-9"
							width="32"
							height="18"
							rx="4"
							fill="#e11d48"
						/>
						<text
							x="0"
							y="3.5"
							text-anchor="middle"
							fill="#ffffff"
							font-size="10"
							font-weight="600"
							font-family="ui-sans-serif, system-ui, sans-serif"
						>
							{{ guide.label }}
						</text>
					</g>
				</template>
			</template>
		</g>
	</svg>
</template>

<script setup lang="ts">
import type { GuideLine } from '@/canvas/snapping'
import type { CameraState } from '@/canvas/types'

const props = defineProps<{
	guides: GuideLine[]
	camera: CameraState
}>()

function toScreenX(worldX: number): number {
	return worldX * props.camera.zoom + props.camera.panX
}

function toScreenY(worldY: number): number {
	return worldY * props.camera.zoom + props.camera.panY
}

function guideColor(kind: GuideLine['kind']): string {
	if (kind === 'spacing') return '#e11d48'
	if (kind === 'center') return '#8b5cf6'
	return 'var(--scribble-primary)'
}
</script>
