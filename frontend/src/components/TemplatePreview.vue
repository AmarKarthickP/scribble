<template>
	<svg
		:viewBox="viewBox"
		:class="['w-full h-full select-none pointer-events-none', props.class]"
		preserveAspectRatio="xMidYMid meet"
		xmlns="http://www.w3.org/2000/svg"
	>
		<defs>
			<marker
				v-for="m in markerColors"
				:id="m.id"
				:key="m.id"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="5.5"
				markerHeight="5.5"
				orient="auto-start-reverse"
				markerUnits="strokeWidth"
			>
				<path
					d="M2 1.5L8.5 5L2 8.5"
					fill="none"
					:stroke="m.color"
					stroke-width="1.6"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</marker>
		</defs>

		<!-- Frames -->
		<rect
			v-for="frame in frameItems"
			:key="frame.id"
			:x="frame.x"
			:y="frame.y"
			:width="frame.width"
			:height="frame.height"
			:rx="frame.properties.cornerRadius ?? 8"
			:ry="frame.properties.cornerRadius ?? 8"
			:fill="frame.properties.fill"
			:stroke="frame.properties.stroke"
			:stroke-width="Math.max(2, frame.properties.strokeWidth)"
			:stroke-dasharray="frame.properties.dashed ? '10 6' : undefined"
		/>

		<!-- Connectors -->
		<path
			v-for="conn in connectorRoutes"
			:key="conn.id"
			:d="conn.d"
			fill="none"
			:stroke="conn.stroke"
			:stroke-width="Math.max(2.5, conn.strokeWidth)"
			:stroke-dasharray="conn.dash"
			stroke-linecap="round"
			stroke-linejoin="round"
			:marker-end="conn.markerEnd"
		/>

		<!-- Shapes -->
		<template v-for="entry in shapeEntries" :key="entry.item.id">
			<svg
				v-if="entry.geometry?.kind === 'path'"
				:x="entry.item.x"
				:y="entry.item.y"
				:width="entry.item.width"
				:height="entry.item.height"
				:viewBox="entry.geometry.viewBox"
				preserveAspectRatio="none"
				class="overflow-visible"
			>
				<path
					:d="entry.geometry.d"
					:fill="entry.item.properties.fill"
					:stroke="entry.item.properties.stroke"
					:stroke-width="Math.max(2, entry.item.properties.strokeWidth)"
					stroke-linejoin="round"
					stroke-linecap="round"
					vector-effect="non-scaling-stroke"
				/>
			</svg>
			<g
				v-else-if="entry.geometry"
				:transform="`translate(${entry.item.x}, ${entry.item.y})`"
			>
				<rect
					v-if="entry.geometry.kind === 'rect'"
					x="0"
					y="0"
					:width="entry.geometry.width"
					:height="entry.geometry.height"
					:rx="entry.geometry.rx"
					:ry="entry.geometry.ry"
					:fill="entry.item.properties.fill"
					:stroke="entry.item.properties.stroke"
					:stroke-width="Math.max(2, entry.item.properties.strokeWidth)"
					stroke-linejoin="round"
					vector-effect="non-scaling-stroke"
				/>
				<circle
					v-else-if="entry.geometry.kind === 'circle'"
					:cx="entry.geometry.r"
					:cy="entry.geometry.r"
					:r="entry.geometry.r"
					:fill="entry.item.properties.fill"
					:stroke="entry.item.properties.stroke"
					:stroke-width="Math.max(2, entry.item.properties.strokeWidth)"
					vector-effect="non-scaling-stroke"
				/>
				<ellipse
					v-else-if="entry.geometry.kind === 'ellipse'"
					:cx="entry.geometry.rx"
					:cy="entry.geometry.ry"
					:rx="entry.geometry.rx"
					:ry="entry.geometry.ry"
					:fill="entry.item.properties.fill"
					:stroke="entry.item.properties.stroke"
					:stroke-width="Math.max(2, entry.item.properties.strokeWidth)"
					vector-effect="non-scaling-stroke"
				/>
				<polygon
					v-else-if="entry.geometry.kind === 'polygon'"
					:points="entry.geometry.points"
					:fill="entry.item.properties.fill"
					:stroke="entry.item.properties.stroke"
					:stroke-width="Math.max(2, entry.item.properties.strokeWidth)"
					stroke-linejoin="round"
					vector-effect="non-scaling-stroke"
				/>
			</g>
			<text
				v-if="entry.item.text?.content"
				:x="entry.item.x + entry.item.width / 2"
				:y="entry.item.y + entry.item.height / 2"
				text-anchor="middle"
				dominant-baseline="central"
				:fill="entry.item.text.properties.color"
				font-size="14"
				font-weight="600"
				font-family="Inter, system-ui, sans-serif"
			>
				{{ entry.item.text.content }}
			</text>
		</template>

		<!-- Standalone Text -->
		<text
			v-for="txt in textItems"
			:key="txt.id"
			:x="txt.x"
			:y="txt.y + txt.height * 0.65"
			:fill="txt.properties.color"
			:font-size="Math.max(18, txt.properties.fontSize)"
			:font-weight="txt.properties.fontWeight"
			font-family="Inter, system-ui, sans-serif"
		>
			{{ txt.content }}
		</text>
	</svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import { getItemBounds, resolveConnectorPoints, unionRects } from '@/canvas/geometry'
import { routeConnector } from '@/canvas/router'
import {
	isBoxItem,
	isConnectorItem,
	type BoxCanvasItem,
	type ConnectorCanvasItem,
	type FrameCanvasItem,
	type SceneDocument,
	type ShapeCanvasItem,
	type TextCanvasItem,
} from '@/canvas/types'
import { getShapeByType } from '@/shapes/registry'

const props = defineProps<{
	scene: SceneDocument
	class?: string
}>()

const uid = useId()

const orderedItems = computed(() =>
	(props.scene.order ?? [])
		.map((id) => props.scene.items?.[id])
		.filter((item): item is NonNullable<typeof item> => Boolean(item && !item.hidden)),
)

const frameItems = computed(() =>
	orderedItems.value.filter((i): i is FrameCanvasItem => i.kind === 'frame'),
)

const textItems = computed(() =>
	orderedItems.value.filter((i): i is TextCanvasItem => i.kind === 'text'),
)

const shapeEntries = computed(() =>
	orderedItems.value
		.filter((i): i is ShapeCanvasItem => i.kind === 'shape')
		.map((item) => {
			const def = getShapeByType(item.shapeType)
			const geometry = def?.getGeometry?.({
				width: item.width,
				height: item.height,
				properties: item.properties,
			})
			return { item, geometry }
		}),
)

function markerIdFor(color: string): string {
	return `tpl-${uid}-${color.replace(/[^a-zA-Z0-9]/g, '')}`
}

const connectorItems = computed(() =>
	orderedItems.value.filter((i): i is ConnectorCanvasItem => i.kind === 'connector'),
)

const markerColors = computed(() => {
	const map = new Map<string, string>()
	for (const conn of connectorItems.value) {
		if (conn.properties.endMarker !== 'none') {
			const id = markerIdFor(conn.properties.stroke)
			if (!map.has(id)) map.set(id, conn.properties.stroke)
		}
	}
	return Array.from(map.entries()).map(([id, color]) => ({ id, color }))
})

const connectorRoutes = computed(() => {
	const items = props.scene.items ?? {}
	const boxes = orderedItems.value.filter(
		(i): i is BoxCanvasItem => isBoxItem(i) && i.kind !== 'frame' && i.kind !== 'group',
	)
	return connectorItems.value.map((conn) => {
		const resolved = resolveConnectorPoints(conn, items)
		const src = conn.start.binding ? items[conn.start.binding.itemId] : undefined
		const dst = conn.end.binding ? items[conn.end.binding.itemId] : undefined
		const sourceRect = src && isBoxItem(src) ? getItemBounds(src, items) : null
		const targetRect = dst && isBoxItem(dst) ? getItemBounds(dst, items) : null
		const obstacles =
			conn.routing === 'elbow'
				? boxes
						.filter((b) => b.id !== src?.id && b.id !== dst?.id)
						.map((b) => getItemBounds(b, items))
				: []
		const route = routeConnector({
			routing: conn.routing,
			start: resolved.start,
			end: resolved.end,
			startSide: resolved.startSide,
			endSide: resolved.endSide,
			waypoints: conn.waypoints,
			sourceRect,
			targetRect,
			obstacles,
			cornerRadius: conn.properties.cornerRadius ?? 8,
		})
		const dash =
			conn.properties.dash === 'dashed'
				? '8 5'
				: conn.properties.dash === 'dotted'
					? '2 5'
					: undefined
		return {
			id: conn.id,
			d: route.d,
			stroke: conn.properties.stroke,
			strokeWidth: conn.properties.strokeWidth,
			dash,
			markerEnd:
				conn.properties.endMarker !== 'none'
					? `url(#${markerIdFor(conn.properties.stroke)})`
					: undefined,
		}
	})
})

const viewBox = computed(() => {
	const items = props.scene.items ?? {}
	const rects = orderedItems.value
		.filter((i) => !isConnectorItem(i) || i.waypoints.length === 0)
		.map((i) => getItemBounds(i, items))
	const union = unionRects(rects)
	if (!union) return '0 0 400 240'
	const pad = 48
	return `${Math.round(union.x - pad)} ${Math.round(union.y - pad)} ${Math.round(union.width + pad * 2)} ${Math.round(union.height + pad * 2)}`
})
</script>
