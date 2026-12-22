<template>
	<div
		ref="canvasRef"
		class="absolute inset-0 overflow-hidden select-none"
		:class="[tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default']"
		@pointerdown="onCanvasPointerDown"
		@pointermove="onPointerMove"
		@pointerup="onPointerUp"
		@pointercancel="onPointerUp"
	>
		<!-- Pan/Zoom stage -->
		<div
			class="absolute inset-0 origin-top-left"
			:style="{
				transform: `translate(${store.panX}px, ${store.panY}px)`,
			}"
		>
			<!-- Frames, Shapes, Text -->
			<template v-for="item in store.items" :key="item.id">
				<!-- Frame -->
				<div
					v-if="item.kind === 'frame'"
					class="absolute group"
					:style="{
						left: `${item.x}px`,
						top: `${item.y}px`,
						width: `${item.width}px`,
						height: `${item.height}px`,
					}"
					@pointerdown.stop="startMove($event, item)"
				>
					<span
						class="absolute -top-5 left-0 text-[11px] font-medium text-ink-gray-5 truncate max-w-full pointer-events-none"
					>
						{{ item.label }}
					</span>
					<div
						class="w-full h-full bg-white text-ink-gray-5"
						:style="frameBoxStyle(item)"
					/>
					<div
						v-if="store.selectedId === item.id"
						class="absolute -inset-px border-2 border-blue-500 rounded-[2px] pointer-events-none"
					>
						<span
							v-for="handle in resizeHandles"
							:key="handle.id"
							class="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-sm pointer-events-auto"
							:class="handle.className"
							@pointerdown.stop="startResize($event, item, handle.id)"
						/>
					</div>
				</div>

				<!-- Shape -->
				<div
					v-else-if="item.kind === 'shape'"
					class="absolute text-ink-gray-5"
					:style="{
						left: `${item.x}px`,
						top: `${item.y}px`,
						width: `${item.width}px`,
						height: `${item.height}px`,
					}"
					@pointerdown.stop="startMove($event, item)"
				>
					<ShapeRenderer
						v-if="getShapeByType(item.shapeType)"
						:shape="getShapeByType(item.shapeType)!"
						:width="item.width"
						:height="item.height"
						:properties="item.properties"
					/>
					<div
						v-if="store.selectedId === item.id"
						class="absolute -inset-1 border border-blue-500 pointer-events-none"
					>
						<span
							v-for="handle in resizeHandles"
							:key="handle.id"
							class="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-sm pointer-events-auto"
							:class="handle.className"
							@pointerdown.stop="startResize($event, item, handle.id)"
						/>
					</div>
				</div>

				<!-- Text -->
				<div
					v-else-if="item.kind === 'text'"
					class="absolute text-ink-gray-8"
					:style="{
						left: `${item.x}px`,
						top: `${item.y}px`,
						width: `${item.width}px`,
						minHeight: `${item.height}px`,
					}"
					@pointerdown.stop="onTextPointerDown($event, item)"
					@dblclick.stop="startEditText(item)"
				>
					<textarea
						v-if="store.editingTextId === item.id"
						:ref="(el) => setTextInputRef(el, item.id)"
						v-model="item.content"
						class="w-full h-full bg-transparent resize-none outline-none overflow-hidden select-text"
						:style="textStyle(item)"
						rows="1"
						@pointerdown.stop
						@blur="stopEditText"
						@keydown.escape.stop="stopEditText"
					/>
					<div
						v-else
						class="w-full h-full whitespace-pre-wrap break-words"
						:style="textStyle(item)"
					>
						{{ item.content || 'Type something...' }}
					</div>
					<div
						v-if="store.selectedId === item.id"
						class="absolute -inset-1 border border-blue-500 pointer-events-none"
					>
						<span
							v-for="handle in resizeHandles"
							:key="handle.id"
							class="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-sm pointer-events-auto"
							:class="handle.className"
							@pointerdown.stop="startResize($event, item, handle.id)"
						/>
					</div>
				</div>

				<!-- Connector -->
				<div
					v-else-if="item.kind === 'connector'"
					class="absolute text-ink-gray-5 pointer-events-none"
					:style="connectorBoxStyle(item)"
				>
					<div
						class="w-full h-full pointer-events-auto cursor-move"
						@pointerdown.stop="startMoveConnector($event, item)"
					>
						<ConnectorRenderer
							v-if="getConnectorByType(item.connectorType)"
							:connector="getConnectorByType(item.connectorType)!"
							:properties="item.properties"
							:d="connectorLocalPath(item)"
							:viewBox="connectorViewBox(item)"
						/>
					</div>
					<template v-if="store.selectedId === item.id">
						<span
							class="absolute w-3 h-3 -ml-1.5 -mt-1.5 bg-white border-2 border-blue-500 rounded-full cursor-crosshair pointer-events-auto"
							:style="endpointStyle(item, 'start')"
							@pointerdown.stop="startDragEndpoint($event, item, 'start')"
						/>
						<span
							class="absolute w-3 h-3 -ml-1.5 -mt-1.5 bg-white border-2 border-blue-500 rounded-full cursor-crosshair pointer-events-auto"
							:style="endpointStyle(item, 'end')"
							@pointerdown.stop="startDragEndpoint($event, item, 'end')"
						/>
					</template>
				</div>
			</template>
		</div>
	</div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type {
	ConnectorCanvasItem,
	FrameCanvasItem,
	ShapeCanvasItem,
	TextCanvasItem,
} from '@/canvas/types'
import { ConnectorRenderer, getConnectorByType } from '@/connectors/registry'
import { ShapeRenderer, getShapeByType } from '@/shapes/registry'
import { useCanvasStore } from '@/stores/canvas'
import { resolveFontFamily } from '@/text/fonts'

type HandleId = 'nw' | 'ne' | 'sw' | 'se'
type BoxItem = ShapeCanvasItem | FrameCanvasItem | TextCanvasItem

const CONNECTOR_PAD = 16
const MIN_SIZE = 24

const props = defineProps<{
	tool: string
}>()

const store = useCanvasStore()
const canvasRef = ref<HTMLElement | null>(null)
const textRefs = new Map<string, HTMLTextAreaElement>()

const resizeHandles: { id: HandleId; className: string }[] = [
	{ id: 'nw', className: '-top-1.5 -left-1.5 cursor-nwse-resize' },
	{ id: 'ne', className: '-top-1.5 -right-1.5 cursor-nesw-resize' },
	{ id: 'sw', className: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
	{ id: 'se', className: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
]

type DragState =
	| { mode: 'pan'; startX: number; startY: number; origX: number; origY: number }
	| {
			mode: 'move'
			item: BoxItem
			startX: number
			startY: number
			origX: number
			origY: number
			moved: boolean
	  }
	| {
			mode: 'move-connector'
			item: ConnectorCanvasItem
			startX: number
			startY: number
			origX1: number
			origY1: number
			origX2: number
			origY2: number
			moved: boolean
	  }
	| {
			mode: 'resize'
			item: BoxItem
			handle: HandleId
			startX: number
			startY: number
			origX: number
			origY: number
			origW: number
			origH: number
			moved: boolean
	  }
	| {
			mode: 'endpoint'
			item: ConnectorCanvasItem
			which: 'start' | 'end'
			startX: number
			startY: number
			origX: number
			origY: number
			moved: boolean
	  }

let drag: DragState | null = null

function setTextInputRef(el: unknown, id: string) {
	if (el instanceof HTMLTextAreaElement) {
		textRefs.set(id, el)
		nextTick(() => {
			el.focus()
			el.select()
		})
	} else {
		textRefs.delete(id)
	}
}

function capture(event: PointerEvent) {
	canvasRef.value?.setPointerCapture?.(event.pointerId)
}

function onCanvasPointerDown(event: PointerEvent) {
	if (props.tool === 'hand') {
		drag = {
			mode: 'pan',
			startX: event.clientX,
			startY: event.clientY,
			origX: store.panX,
			origY: store.panY,
		}
		capture(event)
		return
	}
	store.selectItem(null)
}

function startMove(event: PointerEvent, item: BoxItem) {
	if (props.tool === 'hand') {
		onCanvasPointerDown(event)
		return
	}
	store.selectItem(item.id)
	drag = {
		mode: 'move',
		item,
		startX: event.clientX,
		startY: event.clientY,
		origX: item.x,
		origY: item.y,
		moved: false,
	}
	capture(event)
}

function onTextPointerDown(event: PointerEvent, item: TextCanvasItem) {
	if (store.editingTextId === item.id) return
	startMove(event, item)
}

function startEditText(item: TextCanvasItem) {
	store.selectItem(item.id)
	store.editingTextId = item.id
}

function stopEditText() {
	store.editingTextId = null
}

function startMoveConnector(event: PointerEvent, item: ConnectorCanvasItem) {
	if (props.tool === 'hand') {
		onCanvasPointerDown(event)
		return
	}
	store.selectItem(item.id)
	drag = {
		mode: 'move-connector',
		item,
		startX: event.clientX,
		startY: event.clientY,
		origX1: item.x1,
		origY1: item.y1,
		origX2: item.x2,
		origY2: item.y2,
		moved: false,
	}
	capture(event)
}

function startResize(event: PointerEvent, item: BoxItem, handle: HandleId) {
	drag = {
		mode: 'resize',
		item,
		handle,
		startX: event.clientX,
		startY: event.clientY,
		origX: item.x,
		origY: item.y,
		origW: item.width,
		origH: item.height,
		moved: false,
	}
	capture(event)
}

function startDragEndpoint(
	event: PointerEvent,
	item: ConnectorCanvasItem,
	which: 'start' | 'end',
) {
	drag = {
		mode: 'endpoint',
		item,
		which,
		startX: event.clientX,
		startY: event.clientY,
		origX: which === 'start' ? item.x1 : item.x2,
		origY: which === 'start' ? item.y1 : item.y2,
		moved: false,
	}
	capture(event)
}

function onPointerMove(event: PointerEvent) {
	if (!drag) return
	const dx = event.clientX - drag.startX
	const dy = event.clientY - drag.startY

	if (drag.mode === 'pan') {
		store.panX = drag.origX + dx
		store.panY = drag.origY + dy
		return
	}

	if (!drag.moved && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
		store.pushHistory()
		drag.moved = true
	}

	if (drag.mode === 'move') {
		drag.item.x = Math.round(drag.origX + dx)
		drag.item.y = Math.round(drag.origY + dy)
	} else if (drag.mode === 'move-connector') {
		drag.item.x1 = Math.round(drag.origX1 + dx)
		drag.item.y1 = Math.round(drag.origY1 + dy)
		drag.item.x2 = Math.round(drag.origX2 + dx)
		drag.item.y2 = Math.round(drag.origY2 + dy)
	} else if (drag.mode === 'resize') {
		let nextX = drag.origX
		let nextY = drag.origY
		let nextW = drag.origW
		let nextH = drag.origH

		if (drag.handle.includes('e')) {
			nextW = Math.max(MIN_SIZE, drag.origW + dx)
		}
		if (drag.handle.includes('s')) {
			nextH = Math.max(MIN_SIZE, drag.origH + dy)
		}
		if (drag.handle.includes('w')) {
			const clampedW = Math.max(MIN_SIZE, drag.origW - dx)
			nextX = drag.origX + (drag.origW - clampedW)
			nextW = clampedW
		}
		if (drag.handle.includes('n')) {
			const clampedH = Math.max(MIN_SIZE, drag.origH - dy)
			nextY = drag.origY + (drag.origH - clampedH)
			nextH = clampedH
		}

		drag.item.x = Math.round(nextX)
		drag.item.y = Math.round(nextY)
		drag.item.width = Math.round(nextW)
		drag.item.height = Math.round(nextH)
	} else if (drag.mode === 'endpoint') {
		if (drag.which === 'start') {
			drag.item.x1 = Math.round(drag.origX + dx)
			drag.item.y1 = Math.round(drag.origY + dy)
		} else {
			drag.item.x2 = Math.round(drag.origX + dx)
			drag.item.y2 = Math.round(drag.origY + dy)
		}
	}
}

function onPointerUp(event: PointerEvent) {
	if (!drag) return
	if (canvasRef.value?.hasPointerCapture?.(event.pointerId)) {
		canvasRef.value.releasePointerCapture(event.pointerId)
	}
	drag = null
}

function frameBoxStyle(item: FrameCanvasItem) {
	const p = item.properties
	return {
		backgroundColor: p.fill,
		border: `${p.strokeWidth}px ${p.dashed ? 'dashed' : 'solid'} ${p.stroke}`,
		borderRadius: `${p.cornerRadius ?? 2}px`,
	}
}

function textStyle(item: TextCanvasItem) {
	const p = item.properties
	return {
		fontFamily: resolveFontFamily(p.fontFamily),
		fontSize: `${p.fontSize}px`,
		fontWeight: p.fontWeight,
		fontStyle: p.fontStyle ?? 'normal',
		color: p.color,
		textAlign: p.textAlign,
		lineHeight: p.lineHeight,
		backgroundColor: p.backgroundColor,
		borderLeft: p.borderLeftColor ? `2px solid ${p.borderLeftColor}` : undefined,
		padding: p.padding,
		borderRadius: p.borderRadius,
	}
}

function connectorBounds(item: ConnectorCanvasItem) {
	const minX = Math.min(item.x1, item.x2) - CONNECTOR_PAD
	const minY = Math.min(item.y1, item.y2) - CONNECTOR_PAD
	const width = Math.abs(item.x2 - item.x1) + CONNECTOR_PAD * 2
	const height = Math.abs(item.y2 - item.y1) + CONNECTOR_PAD * 2
	return { minX, minY, width, height }
}

function connectorBoxStyle(item: ConnectorCanvasItem) {
	const { minX, minY, width, height } = connectorBounds(item)
	return {
		left: `${minX}px`,
		top: `${minY}px`,
		width: `${width}px`,
		height: `${height}px`,
	}
}

function connectorViewBox(item: ConnectorCanvasItem) {
	const { width, height } = connectorBounds(item)
	return `0 0 ${width} ${height}`
}

function connectorLocalPath(item: ConnectorCanvasItem) {
	const { minX, minY } = connectorBounds(item)
	const x1 = item.x1 - minX
	const y1 = item.y1 - minY
	const x2 = item.x2 - minX
	const y2 = item.y2 - minY
	const def = getConnectorByType(item.connectorType)
	const routing = def?.routing ?? 'straight'

	if (routing === 'elbow') {
		const midX = (x1 + x2) / 2
		return `M${x1} ${y1} H${midX} V${y2} H${x2}`
	}
	if (routing === 'curved') {
		const midX = (x1 + x2) / 2
		return `M${x1} ${y1} C${midX} ${y1} ${midX} ${y2} ${x2} ${y2}`
	}
	return `M${x1} ${y1} L${x2} ${y2}`
}

function endpointStyle(item: ConnectorCanvasItem, which: 'start' | 'end') {
	const { minX, minY } = connectorBounds(item)
	const x = (which === 'start' ? item.x1 : item.x2) - minX
	const y = (which === 'start' ? item.y1 : item.y2) - minY
	return {
		left: `${x}px`,
		top: `${y}px`,
	}
}

function onKeyDown(event: KeyboardEvent) {
	const target = event.target as HTMLElement | null
	const isTyping =
		target?.tagName === 'INPUT' ||
		target?.tagName === 'TEXTAREA' ||
		target?.isContentEditable

	if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
		if (isTyping) return
		event.preventDefault()
		if (event.shiftKey) {
			store.redo()
		} else {
			store.undo()
		}
		return
	}

	if (isTyping) return

	if (event.key === 'Delete' || event.key === 'Backspace') {
		if (store.selectedId) {
			event.preventDefault()
			store.deleteSelected()
		}
	} else if (event.key === 'Escape') {
		store.selectItem(null)
	}
}

onMounted(() => {
	window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
	window.removeEventListener('keydown', onKeyDown)
})
</script>
