<template>
	<component
		:is="shape.component"
		v-if="shape.component"
		:width="resolvedWidth"
		:height="resolvedHeight"
		v-bind="resolvedProperties"
	/>
	<svg
		v-else-if="geometry"
		:viewBox="viewBox"
		width="100%"
		height="100%"
		fill="none"
		class="overflow-visible"
		:style="shadowStyle"
		:preserveAspectRatio="preserveAspectRatio"
		xmlns="http://www.w3.org/2000/svg"
	>
		<rect
			v-if="geometry.kind === 'rect'"
			:x="halfStroke"
			:y="halfStroke"
			:width="geometry.width"
			:height="geometry.height"
			:rx="geometry.rx"
			:ry="geometry.ry"
			:fill="resolvedProperties.fill"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="strokeDasharray"
			stroke-linejoin="round"
			vector-effect="non-scaling-stroke"
		/>
		<circle
			v-else-if="geometry.kind === 'circle'"
			:cx="geometry.r + halfStroke"
			:cy="geometry.r + halfStroke"
			:r="geometry.r"
			:fill="resolvedProperties.fill"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="strokeDasharray"
			vector-effect="non-scaling-stroke"
		/>
		<ellipse
			v-else-if="geometry.kind === 'ellipse'"
			:cx="geometry.rx + halfStroke"
			:cy="geometry.ry + halfStroke"
			:rx="geometry.rx"
			:ry="geometry.ry"
			:fill="resolvedProperties.fill"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="strokeDasharray"
			vector-effect="non-scaling-stroke"
		/>
		<polygon
			v-else-if="geometry.kind === 'polygon'"
			:points="geometry.points"
			:transform="`translate(${halfStroke}, ${halfStroke})`"
			:fill="resolvedProperties.fill"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="strokeDasharray"
			stroke-linejoin="round"
			vector-effect="non-scaling-stroke"
		/>
		<path
			v-else-if="geometry.kind === 'path'"
			:d="geometry.d"
			:fill="resolvedProperties.fill"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="strokeDasharray"
			stroke-linejoin="round"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>
	</svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ShapeDefinition, ShapeProperties } from './types'

const props = defineProps<{
	shape: ShapeDefinition
	width?: number
	height?: number
	properties?: Partial<ShapeProperties>
}>()

const resolvedWidth = computed(() => props.width ?? props.shape.defaultSize.width)
const resolvedHeight = computed(() => props.height ?? props.shape.defaultSize.height)
const resolvedProperties = computed<ShapeProperties>(() => ({
	...props.shape.defaultProperties,
	...props.properties,
}))
const halfStroke = computed(() => resolvedProperties.value.strokeWidth / 2)

const geometry = computed(() =>
	props.shape.getGeometry?.({
		width: resolvedWidth.value,
		height: resolvedHeight.value,
		properties: resolvedProperties.value,
	}),
)

const strokeDasharray = computed(() => {
	switch (resolvedProperties.value.dash) {
		case 'dashed':
			return '6 4'
		case 'dotted':
			return '1.5 4'
		default:
			return undefined
	}
})

const shadowStyle = computed(() =>
	resolvedProperties.value.shadow
		? { filter: 'drop-shadow(0 4px 10px rgb(0 0 0 / 0.14))' }
		: undefined,
)

const preserveAspectRatio = computed(() =>
	geometry.value?.kind === 'path' ? 'none' : 'xMidYMid meet',
)

const viewBox = computed(() => {
	const g = geometry.value
	if (!g) return '0 0 100 100'
	if (g.kind === 'path') return g.viewBox

	const sw = resolvedProperties.value.strokeWidth
	if (g.kind === 'circle') {
		const size = g.r * 2 + sw
		return `0 0 ${size} ${size}`
	}
	return `0 0 ${resolvedWidth.value + sw} ${resolvedHeight.value + sw}`
})
</script>
