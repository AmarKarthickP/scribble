<template>
	<svg
		viewBox="0 0 64 44"
		width="100%"
		height="100%"
		fill="none"
		class="overflow-visible"
		xmlns="http://www.w3.org/2000/svg"
	>
		<rect
			:x="rect.x"
			:y="rect.y"
			:width="rect.width"
			:height="rect.height"
			:rx="previewRadius"
			:ry="previewRadius"
			:fill="resolvedProperties.fill"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="resolvedProperties.dashed ? '3 2.5' : undefined"
			vector-effect="non-scaling-stroke"
		/>
		<!-- Browser top bar -->
		<line
			v-if="frame.variant === 'browser'"
			:x1="rect.x"
			:y1="rect.y + 6"
			:x2="rect.x + rect.width"
			:y2="rect.y + 6"
			:stroke="resolvedProperties.stroke"
			stroke-width="1"
			vector-effect="non-scaling-stroke"
		/>
		<!-- Mobile top speaker notch -->
		<line
			v-if="frame.variant === 'mobile'"
			:x1="rect.x + rect.width * 0.35"
			:y1="rect.y + 4"
			:x2="rect.x + rect.width * 0.65"
			:y2="rect.y + 4"
			:stroke="resolvedProperties.stroke"
			stroke-width="1"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>
		<!-- Tablet home indicator -->
		<circle
			v-if="frame.variant === 'tablet'"
			:cx="rect.x + rect.width / 2"
			:cy="rect.y + rect.height - 4"
			r="1.2"
			:fill="resolvedProperties.stroke"
		/>
	</svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { FrameDefinition, FrameProperties } from './types'

const props = defineProps<{
	frame: FrameDefinition
	properties?: Partial<FrameProperties>
}>()

const resolvedProperties = computed<FrameProperties>(() => ({
	...props.frame.defaultProperties,
	...props.properties,
}))

const previewRadius = computed(() => {
	const r = resolvedProperties.value.cornerRadius ?? 8
	return Math.max(2, Math.min(6, Math.round(r / 2.2)))
})

const rect = computed(() => {
	const boxW = 56
	const boxH = 36
	const { width, height } = props.frame.size
	const scale = Math.min(boxW / width, boxH / height)
	const w = width * scale
	const h = height * scale
	return {
		x: (64 - w) / 2,
		y: (44 - h) / 2,
		width: w,
		height: h,
	}
})
</script>
