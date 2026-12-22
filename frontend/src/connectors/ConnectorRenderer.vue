<template>
	<svg
		:viewBox="viewBox"
		width="100%"
		height="100%"
		fill="none"
		class="overflow-visible"
		xmlns="http://www.w3.org/2000/svg"
	>
		<defs>
			<!-- End arrow (open) -->
			<marker
				v-if="hasMarker('arrow')"
				:id="`${uid}-arrow`"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="6"
				markerHeight="6"
				orient="auto-start-reverse"
				markerUnits="strokeWidth"
			>
				<path
					d="M2 1.5L8.5 5L2 8.5"
					fill="none"
					:stroke="resolvedProperties.stroke"
					stroke-width="1.5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</marker>

			<!-- Filled arrow -->
			<marker
				v-if="hasMarker('filled-arrow')"
				:id="`${uid}-filled-arrow`"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="6"
				markerHeight="6"
				orient="auto-start-reverse"
				markerUnits="strokeWidth"
			>
				<path d="M1.5 1.5L8.5 5L1.5 8.5Z" :fill="resolvedProperties.stroke" />
			</marker>

			<!-- Circle dot -->
			<marker
				v-if="hasMarker('circle')"
				:id="`${uid}-circle`"
				viewBox="0 0 10 10"
				refX="5"
				refY="5"
				markerWidth="5"
				markerHeight="5"
				orient="auto"
				markerUnits="strokeWidth"
			>
				<circle
					cx="5"
					cy="5"
					r="3.2"
					fill="var(--scribble-marker-fill, #ffffff)"
					:stroke="resolvedProperties.stroke"
					stroke-width="1.5"
				/>
			</marker>

			<!-- Diamond -->
			<marker
				v-if="hasMarker('diamond')"
				:id="`${uid}-diamond`"
				viewBox="0 0 12 10"
				refX="6"
				refY="5"
				markerWidth="6"
				markerHeight="5"
				orient="auto"
				markerUnits="strokeWidth"
			>
				<path
					d="M1 5L6 1.5L11 5L6 8.5Z"
					fill="var(--scribble-marker-fill, #ffffff)"
					:stroke="resolvedProperties.stroke"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
			</marker>
		</defs>

		<path
			:d="pathD"
			:stroke="resolvedProperties.stroke"
			:stroke-width="resolvedProperties.strokeWidth"
			:stroke-dasharray="strokeDasharray"
			stroke-linecap="round"
			stroke-linejoin="round"
			:marker-start="startMarkerUrl"
			:marker-end="endMarkerUrl"
		/>
	</svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import type {
	ConnectorDefinition,
	ConnectorMarker,
	ConnectorProperties,
} from './types'

const props = defineProps<{
	connector: ConnectorDefinition
	properties?: Partial<ConnectorProperties>
	/** Optional override path for live canvas connectors */
	d?: string
	/** Optional override viewBox for live canvas connectors */
	viewBox?: string
}>()

const viewBox = computed(() => props.viewBox ?? '0 0 48 32')

const uid = useId()

const resolvedProperties = computed<ConnectorProperties>(() => ({
	...props.connector.defaultProperties,
	...props.properties,
}))

const defaultPaths: Record<ConnectorDefinition['routing'], string> = {
	straight: 'M6 24 L42 8',
	elbow: 'M6 24 H24 V8 H42',
	curved: 'M6 24 C24 24 24 8 42 8',
}

const pathD = computed(() => props.d ?? defaultPaths[props.connector.routing])

const strokeDasharray = computed(() => {
	switch (resolvedProperties.value.dash) {
		case 'dashed':
			return '4 3'
		case 'dotted':
			return '1 3.5'
		default:
			return undefined
	}
})

function hasMarker(marker: ConnectorMarker): boolean {
	return (
		resolvedProperties.value.startMarker === marker ||
		resolvedProperties.value.endMarker === marker
	)
}

const startMarkerUrl = computed(() => {
	const m = resolvedProperties.value.startMarker
	return m === 'none' ? undefined : `url(#${uid}-${m})`
})

const endMarkerUrl = computed(() => {
	const m = resolvedProperties.value.endMarker
	return m === 'none' ? undefined : `url(#${uid}-${m})`
})
</script>
