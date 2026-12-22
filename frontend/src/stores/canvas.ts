import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
	CanvasItem,
	ConnectorCanvasItem,
	FrameCanvasItem,
	ShapeCanvasItem,
	TextCanvasItem,
} from '@/canvas/types'
import type { ConnectorDefinition } from '@/connectors/types'
import type { FrameDefinition } from '@/frames/types'
import type { ShapeDefinition } from '@/shapes/types'
import type { TextDefinition, TextProperties } from '@/text/types'

const MAX_HISTORY = 50

let nextId = 1
function createId(prefix: string): string {
	return `${prefix}-${Date.now()}-${nextId++}`
}

function cloneItems(items: CanvasItem[]): CanvasItem[] {
	return JSON.parse(JSON.stringify(items)) as CanvasItem[]
}

export const useCanvasStore = defineStore('canvas', () => {
	const items = ref<CanvasItem[]>([])
	const selectedId = ref<string | null>(null)
	const editingTextId = ref<string | null>(null)
	const history = ref<CanvasItem[][]>([])
	const future = ref<CanvasItem[][]>([])

	const panX = ref(0)
	const panY = ref(0)
	const zoom = ref(1)

	const selectedItem = computed<CanvasItem | null>(
		() => items.value.find((item) => item.id === selectedId.value) ?? null,
	)

	const canUndo = computed(() => history.value.length > 0)
	const canRedo = computed(() => future.value.length > 0)

	function pushHistory() {
		history.value.push(cloneItems(items.value))
		if (history.value.length > MAX_HISTORY) {
			history.value.shift()
		}
		future.value = []
	}

	function getSpawnCenter(width: number, height: number) {
		const offset = (items.value.length % 8) * 18 - 54
		const cx = window.innerWidth / 2 - panX.value + offset
		const cy = window.innerHeight / 2 - panY.value + offset
		return {
			x: Math.round(cx - width / 2),
			y: Math.round(cy - height / 2),
		}
	}

	function addShape(shape: ShapeDefinition) {
		pushHistory()
		const width = shape.defaultSize.width
		const height = shape.defaultSize.height
		const { x, y } = getSpawnCenter(width, height)
		const item: ShapeCanvasItem = {
			id: createId('shape'),
			kind: 'shape',
			shapeType: shape.type,
			x,
			y,
			width,
			height,
			properties: { ...shape.defaultProperties },
		}
		items.value.push(item)
		selectedId.value = item.id
		editingTextId.value = null
		return item
	}

	function addFrame(frame: FrameDefinition) {
		pushHistory()
		// Scale huge frame sizes down so they fit comfortably on screen initially
		const maxW = 480
		const maxH = 340
		const scale = Math.min(1, maxW / frame.size.width, maxH / frame.size.height)
		const width = Math.round(frame.size.width * scale)
		const height = Math.round(frame.size.height * scale)
		const { x, y } = getSpawnCenter(width, height)
		const item: FrameCanvasItem = {
			id: createId('frame'),
			kind: 'frame',
			frameType: frame.type,
			label: frame.label,
			x,
			y,
			width,
			height,
			properties: { ...frame.defaultProperties },
		}
		// Keep frames behind shapes/text/connectors
		const firstNonFrameIdx = items.value.findIndex((i) => i.kind !== 'frame')
		if (firstNonFrameIdx === -1) {
			items.value.push(item)
		} else {
			items.value.splice(firstNonFrameIdx, 0, item)
		}
		selectedId.value = item.id
		editingTextId.value = null
		return item
	}

	function addText(
		preset: TextDefinition,
		overrides?: Partial<TextProperties>,
	) {
		pushHistory()
		const width = 200
		const height = Math.max(36, Math.round(preset.defaultProperties.fontSize * 2))
		const { x, y } = getSpawnCenter(width, height)
		const item: TextCanvasItem = {
			id: createId('text'),
			kind: 'text',
			presetType: preset.type,
			content: preset.previewText,
			x,
			y,
			width,
			height,
			properties: {
				...preset.defaultProperties,
				...overrides,
			},
		}
		items.value.push(item)
		selectedId.value = item.id
		editingTextId.value = item.id
		return item
	}

	function addConnector(connector: ConnectorDefinition) {
		pushHistory()
		const width = 180
		const height = 80
		const { x, y } = getSpawnCenter(width, height)
		const item: ConnectorCanvasItem = {
			id: createId('conn'),
			kind: 'connector',
			connectorType: connector.type,
			x1: x,
			y1: y + height,
			x2: x + width,
			y2: y,
			properties: { ...connector.defaultProperties },
		}
		items.value.push(item)
		selectedId.value = item.id
		editingTextId.value = null
		return item
	}

	function selectItem(id: string | null) {
		selectedId.value = id
		if (editingTextId.value && editingTextId.value !== id) {
			editingTextId.value = null
		}
	}

	function updateSelectedTextProperties(patch: Partial<TextProperties>) {
		const item = selectedItem.value
		if (!item || item.kind !== 'text') return
		pushHistory()
		item.properties = { ...item.properties, ...patch }
	}

	function deleteSelected() {
		if (!selectedId.value) return
		const idx = items.value.findIndex((item) => item.id === selectedId.value)
		if (idx === -1) return
		pushHistory()
		items.value.splice(idx, 1)
		selectedId.value = null
		editingTextId.value = null
	}

	function undo() {
		const prev = history.value.pop()
		if (!prev) return
		future.value.push(cloneItems(items.value))
		items.value = prev
		if (
			selectedId.value &&
			!items.value.some((item) => item.id === selectedId.value)
		) {
			selectedId.value = null
		}
		editingTextId.value = null
	}

	function redo() {
		const next = future.value.pop()
		if (!next) return
		history.value.push(cloneItems(items.value))
		items.value = next
		if (
			selectedId.value &&
			!items.value.some((item) => item.id === selectedId.value)
		) {
			selectedId.value = null
		}
		editingTextId.value = null
	}

	return {
		items,
		selectedId,
		selectedItem,
		editingTextId,
		panX,
		panY,
		zoom,
		canUndo,
		canRedo,
		pushHistory,
		addShape,
		addFrame,
		addText,
		addConnector,
		selectItem,
		updateSelectedTextProperties,
		deleteSelected,
		undo,
		redo,
	}
})
