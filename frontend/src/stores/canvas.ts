import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import {
	MAX_ZOOM,
	MIN_ZOOM,
	ZOOM_PRESETS,
	clampZoom,
	zoomAtPoint,
} from '@/canvas/camera'
import {
	computeQuickAddPlacement,
	getDefaultCornerRadiusForShape,
	getItemAnchorWorld,
	getItemBounds,
	inferBestFacingSides,
	normalizeAngle,
	oppositeSide,
	resolveConnectorPoints,
	supportsCornerRadiusShape,
	unionRects,
} from '@/canvas/geometry'
import { computeAutoLayout, type LayoutDirection } from '@/canvas/layout'
import { normalizeFreehandPoints } from '@/canvas/ink'
import {
	isBoxItem,
	isConnectorItem,
	type AnchorBinding,
	type AnchorSide,
	type BoxCanvasItem,
	type CameraState,
	type CanvasItem,
	type ConnectorCanvasItem,
	type ConnectorLabel,
	type EditingKind,
	type FrameCanvasItem,
	type FreehandCanvasItem,
	type GridSettings,
	type GroupCanvasItem,
	type ImageCanvasItem,
	type ItemNote,
	type LatexCanvasItem,
	type Point,
	type Rect,
	type SceneDocument,
	type SceneMeta,
	type ShapeCanvasItem,
	type StickyCanvasItem,
	type TextCanvasItem,
	type ThemeMode,
} from '@/canvas/types'
import { getConnectorByType, type ConnectorDefinition, type ConnectorProperties } from '@/connectors/registry'
import type { FrameDefinition, FrameProperties } from '@/frames/types'
import { getShapeByType, type ShapeDefinition, type ShapeProperties } from '@/shapes/registry'
import { DEFAULT_FONT_ID } from '@/text/fonts'
import type { TextDefinition, TextProperties } from '@/text/types'
import { adaptTemplateItemsForTheme } from '@/templates/helpers'
import { HistoryManager, cloneItem, type ScenePatch } from './history'
import { useSettingsStore } from './settings'

const DRAFT_STORAGE_KEY = 'scribble:draft:v2'

let nextId = 1
function createId(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${(nextId++).toString(36)}`
}

function defaultShapeTextProperties(
	color = '#171717',
	fontFamily = DEFAULT_FONT_ID,
): TextProperties {
	return {
		fontSize: 14,
		fontWeight: 500,
		fontFamily,
		color,
		textAlign: 'center',
		verticalAlign: 'center',
		lineHeight: 1.35,
	}
}

interface StyleClipboardPayload {
	kind: 'shape' | 'frame' | 'text' | 'connector'
	properties: Record<string, unknown>
	opacity?: number
}

export interface ViewportInsets {
	top: number
	right: number
	bottom: number
	left: number
}

const DEFAULT_VIEWPORT_INSETS: ViewportInsets = {
	top: 76,
	right: 48,
	bottom: 68,
	left: 84,
}

export const useCanvasStore = defineStore('canvas', () => {
	const settingsStore = useSettingsStore()

	function defaultMeta(): SceneMeta {
		const s = settingsStore.settings
		return {
			title: s.defaultSpaceTitle || 'Untitled',
			theme: 'light',
			grid: {
				visible: s.defaultGridVisible,
				snap: s.defaultSnapToGrid,
				size: s.defaultGridSize,
				style: s.defaultGridStyle,
			},
			snapToObjects: s.defaultSnapToObjects,
			renderMode: 'clean',
		}
	}

	const items = reactive<Record<string, CanvasItem>>({})
	const order = ref<string[]>([])
	const meta = reactive<SceneMeta>(defaultMeta())
	const camera = reactive<CameraState>({ panX: 0, panY: 0, zoom: 1 })
	const viewportInsets = ref<ViewportInsets>({ ...DEFAULT_VIEWPORT_INSETS })

	const selectedIds = ref<string[]>([])
	const editingId = ref<string | null>(null)
	const editingKind = ref<EditingKind | null>(null)

	const history = new HistoryManager()
	const historyVersion = ref(0)

	const clipboard = ref<CanvasItem[]>([])
	const pasteCount = ref(0)
	const styleClipboard = ref<StyleClipboardPayload | null>(null)

	const isDirty = ref(false)
	const lastSavedAt = ref<string | null>(null)
	const activeSpaceName = ref<string | null>(null)
	let autoSaveTimer: ReturnType<typeof setTimeout> | null = null
	let remoteSaveHandler: ((doc: SceneDocument) => Promise<void>) | null = null

	function setRemoteSaveHandler(
		handler: ((doc: SceneDocument) => Promise<void>) | null,
		spaceName: string | null = null,
	) {
		remoteSaveHandler = handler
		activeSpaceName.value = spaceName
	}

	const canUndo = computed(() => {
		void historyVersion.value
		return history.canUndo
	})
	const canRedo = computed(() => {
		void historyVersion.value
		return history.canRedo
	})

	const selectedId = computed<string | null>(() =>
		selectedIds.value.length === 1 ? selectedIds.value[0] : null,
	)

	const selectedItems = computed<CanvasItem[]>(() =>
		selectedIds.value
			.map((id) => items[id])
			.filter((item): item is CanvasItem => Boolean(item)),
	)

	const selectedItem = computed<CanvasItem | null>(() =>
		selectedItems.value.length === 1 ? selectedItems.value[0] : null,
	)

	const primarySelectedItem = computed<CanvasItem | null>(
		() => selectedItems.value[0] ?? null,
	)

	const selectionBounds = computed<Rect | null>(() => {
		if (selectedItems.value.length === 0) return null
		return unionRects(selectedItems.value.map((i) => getItemBounds(i, items)))
	})

	const orderedItems = computed<CanvasItem[]>(() =>
		order.value
			.map((id) => items[id])
			.filter((item): item is CanvasItem => Boolean(item)),
	)

	const itemCount = computed(() => order.value.length)

	function markDirty() {
		isDirty.value = true
		if (autoSaveTimer) clearTimeout(autoSaveTimer)
		if (!settingsStore.settings.autoSaveEnabled) return
		autoSaveTimer = setTimeout(() => {
			if (remoteSaveHandler) {
				void saveNow(true)
			} else {
				saveDraft(true)
			}
		}, 1200)
	}

	async function saveNow(silent = false): Promise<boolean> {
		if (autoSaveTimer) {
			clearTimeout(autoSaveTimer)
			autoSaveTimer = null
		}
		if (!remoteSaveHandler) {
			return saveDraft(silent)
		}
		try {
			await remoteSaveHandler(serializeScene())
			isDirty.value = false
			lastSavedAt.value = new Date().toISOString()
			return true
		} catch (err) {
			if (!silent) console.error('Failed to save space', err)
			return false
		}
	}

	function resetToBlank(title?: string) {
		const resolvedTitle =
			title?.trim() || settingsStore.settings.defaultSpaceTitle || 'Untitled'
		loadScene({
			schemaVersion: 2,
			meta: {
				...defaultMeta(),
				title: resolvedTitle,
			},
			camera: { panX: 0, panY: 0, zoom: 1 },
			items: {},
			order: [],
		})
	}

	function bumpHistory() {
		historyVersion.value++
		markDirty()
	}

	function applyPatch(patch: ScenePatch, direction: 'undo' | 'redo') {
		const targetItems = direction === 'undo' ? patch.beforeItems : patch.afterItems
		for (const [id, value] of Object.entries(targetItems)) {
			if (value === null) {
				delete items[id]
			} else {
				items[id] = cloneItem(value)
			}
		}
		const nextOrder = direction === 'undo' ? patch.beforeOrder : patch.afterOrder
		if (nextOrder) {
			order.value = [...nextOrder]
		}
		// Keep only valid selections
		selectedIds.value = selectedIds.value.filter((id) => Boolean(items[id]))
		if (editingId.value && !items[editingId.value]) {
			stopEditing()
		}
		bumpHistory()
	}

	function beginTransaction(ids: string[], includeOrder = false) {
		const expanded = expandWithDescendants(ids)
		// Also capture connected connectors if endpoints may snap/shift
		history.beginTransaction(
			expanded,
			items,
			includeOrder ? order.value : undefined,
		)
	}

	function captureInTransaction(id: string) {
		history.captureInTransaction(id, items)
	}

	function commitTransaction(): boolean {
		const changed = history.commitTransaction(items, order.value)
		if (changed) bumpHistory()
		return changed
	}

	function cancelTransaction() {
		history.cancelTransaction()
	}

	function recordMutation(
		touchedIds: string[],
		includeOrder: boolean,
		mutate: () => void,
	) {
		beginTransaction(touchedIds, includeOrder)
		mutate()
		commitTransaction()
	}

	function getSpawnCenter(width: number, height: number): Point {
		const offset = (order.value.length % 7) * 20 - 60
		const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
		const vh = typeof window !== 'undefined' ? window.innerHeight : 720
		const cx = (vw / 2 - camera.panX) / camera.zoom + offset
		const cy = (vh / 2 - camera.panY) / camera.zoom + offset
		return {
			x: Math.round(cx - width / 2),
			y: Math.round(cy - height / 2),
		}
	}

	function getChildren(parentId: string): CanvasItem[] {
		return order.value
			.map((id) => items[id])
			.filter((item): item is CanvasItem => Boolean(item) && item.parentId === parentId)
	}

	function expandWithDescendants(ids: string[]): string[] {
		const result = new Set<string>()
		const queue = [...ids]
		while (queue.length > 0) {
			const id = queue.shift()!
			if (result.has(id) || !items[id]) continue
			result.add(id)
			const item = items[id]
			if (item.kind === 'frame' || item.kind === 'group') {
				for (const child of getChildren(id)) {
					queue.push(child.id)
				}
			}
		}
		return [...result]
	}

	function insertItem(item: CanvasItem, atFront = true) {
		const id = item.id
		const beforeOrder = [...order.value]
		items[id] = item
		if (atFront) {
			order.value.push(id)
		} else {
			// Place frames behind non-frames while stacking frames on top of earlier frames
			const firstNonFrame = order.value.findIndex((existingId) => {
				const existing = items[existingId]
				return existing && existing.kind !== 'frame'
			})
			if (firstNonFrame === -1) {
				order.value.push(id)
			} else {
				order.value.splice(firstNonFrame, 0, id)
			}
		}
		history.recordPatch({
			beforeItems: { [id]: null },
			afterItems: { [id]: cloneItem(item) },
			beforeOrder,
			afterOrder: [...order.value],
		})
		bumpHistory()
	}

	// ---- Create Items ----

	function addShape(
		shape: ShapeDefinition,
		pos?: Point,
		overrides?: Partial<ShapeProperties>,
	): ShapeCanvasItem {
		const width = shape.defaultSize.width
		const height = shape.defaultSize.height
		const spawn = pos
			? { x: Math.round(pos.x - width / 2), y: Math.round(pos.y - height / 2) }
			: getSpawnCenter(width, height)
		const item: ShapeCanvasItem = {
			id: createId('shape'),
			kind: 'shape',
			shapeType: shape.type,
			name: shape.label,
			x: spawn.x,
			y: spawn.y,
			width,
			height,
			rotation: 0,
			opacity: 1,
			properties: {
				...shape.defaultProperties,
				strokeWidth: settingsStore.settings.defaultStrokeWidth,
				...(shape.defaultProperties.cornerRadius !== undefined
					? { cornerRadius: settingsStore.settings.defaultCornerRadius }
					: {}),
				stroke: meta.theme === 'dark' && shape.defaultProperties.stroke === 'currentColor'
					? '#e5e7eb'
					: '#1f2937',
				fill: meta.theme === 'dark' && shape.defaultProperties.fill.toLowerCase() === '#ffffff'
					? '#1f1f23'
					: shape.defaultProperties.fill,
				...overrides,
			},
			text: {
				content: '',
				properties: defaultShapeTextProperties(
					meta.theme === 'dark' ? '#f3f4f6' : '#171717',
					settingsStore.settings.defaultFontFamily,
				),
				verticalAlign: 'center',
			},
		}
		insertItem(item, true)
		selectItems([item.id])
		stopEditing()
		return item
	}

	function addFrame(frame: FrameDefinition, pos?: Point): FrameCanvasItem {
		const maxW = 520
		const maxH = 380
		const scale = Math.min(1, maxW / frame.size.width, maxH / frame.size.height)
		const width = Math.round(frame.size.width * scale)
		const height = Math.round(frame.size.height * scale)
		const spawn = pos
			? { x: Math.round(pos.x - width / 2), y: Math.round(pos.y - height / 2) }
			: getSpawnCenter(width, height)
		const item: FrameCanvasItem = {
			id: createId('frame'),
			kind: 'frame',
			frameType: frame.type,
			name: frame.label,
			label: frame.label,
			x: spawn.x,
			y: spawn.y,
			width,
			height,
			rotation: 0,
			opacity: 1,
			clipContent: false,
			properties: {
				...frame.defaultProperties,
				strokeWidth: settingsStore.settings.defaultStrokeWidth,
				...(frame.defaultProperties.cornerRadius !== undefined
					? { cornerRadius: settingsStore.settings.defaultCornerRadius }
					: {}),
				stroke: meta.theme === 'dark' ? '#52525b' : '#9ca3af',
				fill: meta.theme === 'dark' ? '#18181b' : '#ffffff',
			},
		}
		insertItem(item, false)
		selectItems([item.id])
		stopEditing()
		return item
	}

	function addText(
		preset: TextDefinition,
		overrides?: Partial<TextProperties>,
		pos?: Point,
	): TextCanvasItem {
		const width = 200
		const height = Math.max(36, Math.round(preset.defaultProperties.fontSize * 2))
		const spawn = pos
			? { x: Math.round(pos.x), y: Math.round(pos.y) }
			: getSpawnCenter(width, height)
		const item: TextCanvasItem = {
			id: createId('text'),
			kind: 'text',
			presetType: preset.type,
			name: preset.label,
			content: preset.previewText,
			x: spawn.x,
			y: spawn.y,
			width,
			height,
			rotation: 0,
			opacity: 1,
			properties: {
				...preset.defaultProperties,
				fontFamily: settingsStore.settings.defaultFontFamily,
				color: meta.theme === 'dark' ? '#f3f4f6' : '#171717',
				...overrides,
			},
		}
		insertItem(item, true)
		selectItems([item.id])
		startEditing(item.id, 'text')
		return item
	}

	function addConnector(
		connector: ConnectorDefinition,
		options?: {
			start?: { x: number; y: number; binding?: AnchorBinding | null }
			end?: { x: number; y: number; binding?: AnchorBinding | null }
		},
	): ConnectorCanvasItem {
		const width = 180
		const height = 80
		const spawn = getSpawnCenter(width, height)
		const item: ConnectorCanvasItem = {
			id: createId('conn'),
			kind: 'connector',
			connectorType: connector.type,
			name: connector.label,
			routing: connector.routing,
			start: options?.start ?? { x: spawn.x, y: spawn.y + height, binding: null },
			end: options?.end ?? { x: spawn.x + width, y: spawn.y, binding: null },
			waypoints: [],
			label: null,
			opacity: 1,
			properties: {
				...connector.defaultProperties,
				strokeWidth: settingsStore.settings.defaultStrokeWidth,
				stroke: meta.theme === 'dark' ? '#d4d4d8' : '#374151',
				cornerRadius: settingsStore.settings.defaultCornerRadius,
				jumpOver: false,
			},
		}
		insertItem(item, true)
		selectItems([item.id])
		stopEditing()
		return item
	}

	function createBoundConnector(
		start: { x: number; y: number; binding?: AnchorBinding | null },
		end: { x: number; y: number; binding?: AnchorBinding | null },
		connectorType?: string,
	): ConnectorCanvasItem {
		const routing = settingsStore.settings.defaultConnectorRouting
		const fallbackType =
			routing === 'straight'
				? 'connector-straight-arrow'
				: routing === 'curved'
					? 'connector-curved-arrow'
					: 'connector-elbow-arrow'
		const resolvedType = connectorType ?? fallbackType
		const def = getConnectorByType(resolvedType) ?? getConnectorByType('connector-straight-arrow')!
		return addConnector(def, { start, end })
	}

	/**
	 * Whimsical-style Quick-Add: spawns a matching shape offset from `side` and binds an elbow connector.
	 */
	function quickAddConnectedShape(
		sourceId: string,
		side: AnchorSide,
		shapeType?: string,
	): ShapeCanvasItem | null {
		const source = items[sourceId]
		if (!source || !isBoxItem(source) || source.kind === 'frame') return null

		const resolvedType =
			shapeType ?? (source.kind === 'shape' ? source.shapeType : 'flowchart-process')
		const def = getShapeByType(resolvedType) ?? getShapeByType('flowchart-process')
		if (!def) return null

		const width = source.kind === 'shape' ? source.width : def.defaultSize.width
		const height = source.kind === 'shape' ? source.height : def.defaultSize.height
		const { x, y } = computeQuickAddPlacement(source, side, width, height)

		const newShapeId = createId('shape')
		const newConnId = createId('conn')
		const targetSide = oppositeSide(side)
		const beforeOrder = [...order.value]

		const newShape: ShapeCanvasItem = {
			id: newShapeId,
			kind: 'shape',
			shapeType: def.type,
			name: def.label,
			x: Math.round(x),
			y: Math.round(y),
			width: Math.round(width),
			height: Math.round(height),
			rotation: 0,
			opacity: 1,
			properties:
				source.kind === 'shape'
					? { ...source.properties }
					: {
							...def.defaultProperties,
							strokeWidth: settingsStore.settings.defaultStrokeWidth,
							...(def.defaultProperties.cornerRadius !== undefined
								? { cornerRadius: settingsStore.settings.defaultCornerRadius }
								: {}),
							stroke: meta.theme === 'dark' ? '#e5e7eb' : '#1f2937',
							fill: meta.theme === 'dark' ? '#1f1f23' : '#ffffff',
						},
			text: {
				content: '',
				properties: defaultShapeTextProperties(
					meta.theme === 'dark' ? '#f3f4f6' : '#171717',
					settingsStore.settings.defaultFontFamily,
				),
				verticalAlign: 'center',
			},
		}

		const startPt = getItemAnchorWorld(source, { itemId: source.id, side, offset: 0.5 })
		const endPt = getItemAnchorWorld(newShape, { itemId: newShape.id, side: targetSide, offset: 0.5 })
		const defaultRouting = settingsStore.settings.defaultConnectorRouting
		const connType =
			defaultRouting === 'straight'
				? 'connector-straight-arrow'
				: defaultRouting === 'curved'
					? 'connector-curved-arrow'
					: 'connector-elbow-arrow'
		const connDef = getConnectorByType(connType)!

		const newConnector: ConnectorCanvasItem = {
			id: newConnId,
			kind: 'connector',
			connectorType: connDef.type,
			name: connDef.label,
			routing: defaultRouting,
			start: { x: startPt.x, y: startPt.y, binding: { itemId: source.id, side, offset: 0.5 } },
			end: { x: endPt.x, y: endPt.y, binding: { itemId: newShapeId, side: targetSide, offset: 0.5 } },
			waypoints: [],
			label: null,
			opacity: 1,
			properties: {
				...connDef.defaultProperties,
				strokeWidth: settingsStore.settings.defaultStrokeWidth,
				stroke: meta.theme === 'dark' ? '#d4d4d8' : '#374151',
				cornerRadius: settingsStore.settings.defaultCornerRadius,
				jumpOver: false,
			},
		}

		items[newShapeId] = newShape
		items[newConnId] = newConnector
		order.value.push(newShapeId, newConnId)

		history.recordPatch({
			beforeItems: { [newShapeId]: null, [newConnId]: null },
			afterItems: {
				[newShapeId]: cloneItem(newShape),
				[newConnId]: cloneItem(newConnector),
			},
			beforeOrder,
			afterOrder: [...order.value],
		})
		bumpHistory()
		selectItems([newShapeId])
		if (newShape.kind === 'shape') {
			startEditing(newShapeId, 'shape')
		}
		return newShape
	}

	/**
	 * Connects two existing shapes cleanly using best facing sides.
	 */
	function connectTwoItems(sourceId: string, targetId: string) {
		const src = items[sourceId]
		const dst = items[targetId]
		if (!src || !dst || !isBoxItem(src) || !isBoxItem(dst) || sourceId === targetId) return
		const { startSide, endSide } = inferBestFacingSides(src, dst)
		const startPt = getItemAnchorWorld(src, { itemId: src.id, side: startSide, offset: 0.5 })
		const endPt = getItemAnchorWorld(dst, { itemId: dst.id, side: endSide, offset: 0.5 })
		createBoundConnector(
			{ x: startPt.x, y: startPt.y, binding: { itemId: src.id, side: startSide, offset: 0.5 } },
			{ x: endPt.x, y: endPt.y, binding: { itemId: dst.id, side: endSide, offset: 0.5 } },
		)
	}

	// ---- Selection & Editing ----

	function selectItems(ids: string[]) {
		const unique = [...new Set(ids)].filter((id) => Boolean(items[id]))
		selectedIds.value = unique
		if (editingId.value && !unique.includes(editingId.value)) {
			stopEditing()
		}
	}

	function selectItem(id: string | null) {
		selectItems(id ? [id] : [])
	}

	function toggleSelection(id: string) {
		if (!items[id]) return
		if (selectedIds.value.includes(id)) {
			selectedIds.value = selectedIds.value.filter((x) => x !== id)
		} else {
			selectedIds.value = [...selectedIds.value, id]
		}
	}

	function selectAll() {
		selectedIds.value = order.value.filter((id) => {
			const item = items[id]
			return item && !item.hidden && !item.locked
		})
	}

	function clearSelection() {
		selectedIds.value = []
		stopEditing()
	}

	function startEditing(id: string, kind: EditingKind) {
		if (!items[id] || items[id].locked) return
		editingId.value = id
		editingKind.value = kind
		if (!selectedIds.value.includes(id)) {
			selectedIds.value = [id]
		}
	}

	function stopEditing() {
		editingId.value = null
		editingKind.value = null
	}

	// ---- Transformations ----

	function moveItemsBy(ids: string[], dx: number, dy: number) {
		const expandedSet = new Set(expandWithDescendants(ids))
		for (const id of expandedSet) {
			const item = items[id]
			if (!item || item.locked) continue
			if (isBoxItem(item)) {
				item.x += dx
				item.y += dy
			} else {
				const startBoundMoving = Boolean(
					item.start.binding && expandedSet.has(item.start.binding.itemId),
				)
				const endBoundMoving = Boolean(
					item.end.binding && expandedSet.has(item.end.binding.itemId),
				)
				if (!item.start.binding) {
					item.start.x += dx
					item.start.y += dy
				}
				if (!item.end.binding) {
					item.end.x += dx
					item.end.y += dy
				}
				// Shift manual waypoints when both ends move together
				if (
					item.waypoints.length > 0 &&
					(!item.start.binding || startBoundMoving) &&
					(!item.end.binding || endBoundMoving)
				) {
					item.waypoints = item.waypoints.map((wp) => ({ x: wp.x + dx, y: wp.y + dy }))
				}
			}
		}
		// Keep group bounding boxes synced when child items move
		syncGroupBounds()
	}

	function syncGroupBounds() {
		for (const id of order.value) {
			const item = items[id]
			if (!item || item.kind !== 'group') continue
			const children = getChildren(id)
			if (children.length === 0) continue
			const rect = unionRects(children.map((c) => getItemBounds(c, items)))
			if (rect) {
				item.x = rect.x
				item.y = rect.y
				item.width = rect.width
				item.height = rect.height
			}
		}
	}

	function nudgeSelected(dx: number, dy: number) {
		const unlocked = selectedIds.value.filter((id) => items[id] && !items[id].locked)
		if (unlocked.length === 0) return
		recordMutation(unlocked, false, () => {
			moveItemsBy(unlocked, dx, dy)
		})
	}

	function setItemRect(id: string, rect: Partial<Rect>) {
		const item = items[id]
		if (!item || !isBoxItem(item) || item.locked) return
		recordMutation([id], false, () => {
			if (rect.x !== undefined) item.x = Math.round(rect.x)
			if (rect.y !== undefined) item.y = Math.round(rect.y)
			if (rect.width !== undefined) item.width = Math.max(16, Math.round(rect.width))
			if (rect.height !== undefined) item.height = Math.max(16, Math.round(rect.height))
		})
	}

	function setSelectedRotation(angleDeg: number) {
		const targets = selectedIds.value.filter((id) => {
			const i = items[id]
			return i && isBoxItem(i) && !i.locked
		})
		if (targets.length === 0) return
		recordMutation(targets, false, () => {
			const norm = normalizeAngle(Math.round(angleDeg))
			for (const id of targets) {
				const item = items[id] as BoxCanvasItem
				item.rotation = norm
			}
		})
	}

	function setSelectedOpacity(opacity: number) {
		const targets = selectedIds.value.filter((id) => items[id] && !items[id].locked)
		if (targets.length === 0) return
		recordMutation(targets, false, () => {
			for (const id of targets) {
				items[id].opacity = Math.min(1, Math.max(0.05, opacity))
			}
		})
	}

	// ---- Property Updates ----

	function updateSelectedShapeProperties(patch: Partial<ShapeProperties>) {
		const targets = selectedIds.value.filter((id) => items[id]?.kind === 'shape' && !items[id].locked)
		if (targets.length === 0) return
		recordMutation(targets, false, () => {
			for (const id of targets) {
				const item = items[id] as ShapeCanvasItem
				item.properties = { ...item.properties, ...patch }
			}
		})
	}

	function changeShapeType(id: string, nextShapeType: string) {
		const item = items[id]
		if (!item || item.kind !== 'shape' || item.locked || item.shapeType === nextShapeType) return
		const def = getShapeByType(nextShapeType)
		if (!def) return
		recordMutation([id], false, () => {
			item.shapeType = def.type
			item.name = def.label
			const nextProps: ShapeProperties = { ...item.properties }
			if (supportsCornerRadiusShape(def.type)) {
				nextProps.cornerRadius =
					def.defaultProperties.cornerRadius !== undefined
						? item.properties.cornerRadius && item.properties.cornerRadius > 0
							? item.properties.cornerRadius
							: (settingsStore.settings.defaultCornerRadius || def.defaultProperties.cornerRadius)
						: getDefaultCornerRadiusForShape(def.type)
			} else {
				delete nextProps.cornerRadius
			}
			item.properties = nextProps
		})
	}

	function updateSelectedFrameProperties(patch: Partial<FrameProperties>) {
		const targets = selectedIds.value.filter((id) => items[id]?.kind === 'frame' && !items[id].locked)
		if (targets.length === 0) return
		recordMutation(targets, false, () => {
			for (const id of targets) {
				const item = items[id] as FrameCanvasItem
				item.properties = { ...item.properties, ...patch }
			}
		})
	}

	function updateSelectedConnectorProperties(
		patch: Partial<ConnectorProperties>,
		routing?: 'straight' | 'elbow' | 'curved',
	) {
		const targets = selectedIds.value.filter((id) => items[id]?.kind === 'connector' && !items[id].locked)
		if (targets.length === 0) return
		recordMutation(targets, false, () => {
			for (const id of targets) {
				const item = items[id] as ConnectorCanvasItem
				item.properties = { ...item.properties, ...patch }
				if (routing) {
					item.routing = routing
					item.waypoints = []
				}
			}
		})
	}

	function updateSelectedTextProperties(patch: Partial<TextProperties>) {
		const targets = selectedIds.value.filter((id) => {
			const i = items[id]
			return i && !i.locked && (i.kind === 'text' || i.kind === 'shape' || i.kind === 'connector')
		})
		if (targets.length === 0) return
		recordMutation(targets, false, () => {
			for (const id of targets) {
				const item = items[id]
				if (item.kind === 'text') {
					item.properties = { ...item.properties, ...patch }
				} else if (item.kind === 'shape') {
					const existing = item.text ?? {
						content: '',
						properties: defaultShapeTextProperties(meta.theme === 'dark' ? '#f3f4f6' : '#171717'),
						verticalAlign: 'center' as const,
					}
					item.text = {
						...existing,
						verticalAlign: patch.verticalAlign ?? existing.verticalAlign,
						properties: { ...existing.properties, ...patch },
					}
				} else if (item.kind === 'connector' && item.label) {
					item.label = {
						...item.label,
						style: { ...(item.label.style ?? {}), ...patch },
					}
				}
			}
		})
	}

	function setShapeTextContent(id: string, content: string) {
		const item = items[id]
		if (!item || item.kind !== 'shape') return
		if (!item.text) {
			item.text = {
				content,
				properties: defaultShapeTextProperties(meta.theme === 'dark' ? '#f3f4f6' : '#171717'),
				verticalAlign: 'center',
			}
		} else {
			item.text.content = content
		}
		markDirty()
	}

	function setFrameLabel(id: string, label: string) {
		const item = items[id]
		if (!item || item.kind !== 'frame') return
		item.label = label
		item.name = label
		markDirty()
	}

	function setConnectorLabelText(id: string, text: string) {
		const item = items[id]
		if (!item || item.kind !== 'connector') return
		if (!text.trim() && !editingId.value) {
			item.label = null
		} else {
			item.label = {
				text,
				position: item.label?.position ?? 0.5,
				style: item.label?.style,
			}
		}
		markDirty()
	}

	function ensureConnectorLabel(id: string): ConnectorLabel | null {
		const item = items[id]
		if (!item || item.kind !== 'connector') return null
		if (!item.label) {
			item.label = { text: '', position: 0.5 }
		}
		return item.label
	}

	function updateConnectorEndpoint(
		id: string,
		which: 'start' | 'end',
		point: Point,
		binding: AnchorBinding | null,
	) {
		const item = items[id]
		if (!item || item.kind !== 'connector') return
		item[which] = { x: Math.round(point.x), y: Math.round(point.y), binding }
	}

	function resetConnectorWaypoints(id: string) {
		const item = items[id]
		if (!item || item.kind !== 'connector') return
		recordMutation([id], false, () => {
			item.waypoints = []
		})
	}

	function flipSelected(axis: 'h' | 'v') {
		const targets = selectedIds.value.filter((id) => items[id] && !items[id].locked)
		if (targets.length === 0) return
		const bounds = unionRects(targets.map((id) => getItemBounds(items[id], items)))
		if (!bounds) return
		const cx = bounds.x + bounds.width / 2
		const cy = bounds.y + bounds.height / 2
		recordMutation(targets, false, () => {
			for (const id of targets) {
				const item = items[id]
				if (isBoxItem(item)) {
					if (axis === 'h') {
						item.x = 2 * cx - (item.x + item.width)
						item.rotation = normalizeAngle(-item.rotation)
					} else {
						item.y = 2 * cy - (item.y + item.height)
						item.rotation = normalizeAngle(180 - item.rotation)
					}
				} else {
					const flipPt = (p: Point) => ({
						x: axis === 'h' ? 2 * cx - p.x : p.x,
						y: axis === 'v' ? 2 * cy - p.y : p.y,
					})
					if (!item.start.binding) Object.assign(item.start, flipPt(item.start))
					if (!item.end.binding) Object.assign(item.end, flipPt(item.end))
					item.waypoints = item.waypoints.map(flipPt)
				}
			}
		})
	}

	// ---- Group / Ungroup ----

	function groupSelected() {
		const eligible = selectedIds.value.filter((id) => {
			const i = items[id]
			return i && !i.locked && i.kind !== 'frame'
		})
		if (eligible.length < 2) return
		const rect = unionRects(eligible.map((id) => getItemBounds(items[id], items)))
		if (!rect) return
		const groupId = createId('group')
		const group: GroupCanvasItem = {
			id: groupId,
			kind: 'group',
			name: 'Group',
			x: rect.x,
			y: rect.y,
			width: rect.width,
			height: rect.height,
			rotation: 0,
			opacity: 1,
		}
		recordMutation([...eligible, groupId], true, () => {
			items[groupId] = group
			for (const id of eligible) {
				items[id].parentId = groupId
			}
			const insertAt = Math.min(...eligible.map((id) => order.value.indexOf(id)))
			order.value.splice(Math.max(0, insertAt), 0, groupId)
		})
		selectItems([groupId])
	}

	function ungroupSelected() {
		const groups = selectedIds.value.filter((id) => items[id]?.kind === 'group')
		if (groups.length === 0) return
		const childIds: string[] = []
		const touched = [...groups]
		for (const gid of groups) {
			for (const child of getChildren(gid)) {
				childIds.push(child.id)
				touched.push(child.id)
			}
		}
		recordMutation(touched, true, () => {
			for (const gid of groups) {
				for (const child of getChildren(gid)) {
					child.parentId = null
				}
				delete items[gid]
				order.value = order.value.filter((id) => id !== gid)
			}
		})
		selectItems(childIds)
	}

	// ---- Align, Distribute, Z-Order, Lock ----

	function alignSelected(
		edge: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom',
	) {
		const targets = selectedIds.value.filter((id) => {
			const i = items[id]
			return i && isBoxItem(i) && !i.locked
		})
		if (targets.length < 2) return
		const rects = targets.map((id) => ({ id, rect: getItemBounds(items[id], items) }))
		const union = unionRects(rects.map((r) => r.rect))
		if (!union) return

		recordMutation(targets, false, () => {
			for (const { id, rect } of rects) {
				let dx = 0
				let dy = 0
				if (edge === 'left') dx = union.x - rect.x
				if (edge === 'center') dx = union.x + union.width / 2 - (rect.x + rect.width / 2)
				if (edge === 'right') dx = union.x + union.width - (rect.x + rect.width)
				if (edge === 'top') dy = union.y - rect.y
				if (edge === 'middle') dy = union.y + union.height / 2 - (rect.y + rect.height / 2)
				if (edge === 'bottom') dy = union.y + union.height - (rect.y + rect.height)
				if (dx || dy) moveItemsBy([id], Math.round(dx), Math.round(dy))
			}
		})
	}

	function distributeSelected(axis: 'horizontal' | 'vertical') {
		const targets = selectedIds.value.filter((id) => {
			const i = items[id]
			return i && isBoxItem(i) && !i.locked
		})
		if (targets.length < 3) return
		const entries = targets
			.map((id) => ({ id, rect: getItemBounds(items[id], items) }))
			.sort((a, b) => (axis === 'horizontal' ? a.rect.x - b.rect.x : a.rect.y - b.rect.y))

		recordMutation(targets, false, () => {
			if (axis === 'horizontal') {
				const first = entries[0].rect.x
				const last = entries[entries.length - 1].rect.x + entries[entries.length - 1].rect.width
				const totalW = entries.reduce((sum, e) => sum + e.rect.width, 0)
				const gap = (last - first - totalW) / (entries.length - 1)
				let cursor = first
				for (const e of entries) {
					const dx = cursor - e.rect.x
					if (Math.abs(dx) > 0.5) moveItemsBy([e.id], Math.round(dx), 0)
					cursor += e.rect.width + gap
				}
			} else {
				const first = entries[0].rect.y
				const last = entries[entries.length - 1].rect.y + entries[entries.length - 1].rect.height
				const totalH = entries.reduce((sum, e) => sum + e.rect.height, 0)
				const gap = (last - first - totalH) / (entries.length - 1)
				let cursor = first
				for (const e of entries) {
					const dy = cursor - e.rect.y
					if (Math.abs(dy) > 0.5) moveItemsBy([e.id], 0, Math.round(dy))
					cursor += e.rect.height + gap
				}
			}
		})
	}

	function reorderSelected(action: 'front' | 'forward' | 'backward' | 'back') {
		if (selectedIds.value.length === 0) return
		const sel = new Set(selectedIds.value)
		recordMutation([], true, () => {
			const arr = [...order.value]
			if (action === 'front') {
				const rest = arr.filter((id) => !sel.has(id))
				const moving = arr.filter((id) => sel.has(id))
				order.value = [...rest, ...moving]
			} else if (action === 'back') {
				const moving = arr.filter((id) => sel.has(id))
				const rest = arr.filter((id) => !sel.has(id))
				order.value = [...moving, ...rest]
			} else if (action === 'forward') {
				for (let i = arr.length - 2; i >= 0; i--) {
					if (sel.has(arr[i]) && !sel.has(arr[i + 1])) {
						;[arr[i], arr[i + 1]] = [arr[i + 1], arr[i]]
					}
				}
				order.value = arr
			} else {
				for (let i = 1; i < arr.length; i++) {
					if (sel.has(arr[i]) && !sel.has(arr[i - 1])) {
						;[arr[i], arr[i - 1]] = [arr[i - 1], arr[i]]
					}
				}
				order.value = arr
			}
		})
	}

	function toggleLockSelected() {
		if (selectedIds.value.length === 0) return
		const allLocked = selectedIds.value.every((id) => items[id]?.locked)
		recordMutation(selectedIds.value, false, () => {
			for (const id of selectedIds.value) {
				if (items[id]) items[id].locked = !allLocked
			}
		})
	}

	// ---- Delete / Clipboard / Duplicate ----

	function deleteIds(ids: string[]) {
		if (ids.length === 0) return
		const toDelete = new Set<string>()
		const toUnparent = new Set<string>()
		const toDetach = new Set<string>()

		for (const id of ids) {
			const item = items[id]
			if (!item || item.locked) continue
			toDelete.add(id)
			if (item.kind === 'group') {
				for (const desc of expandWithDescendants([id])) {
					toDelete.add(desc)
				}
			} else if (item.kind === 'frame') {
				for (const child of getChildren(id)) {
					if (!ids.includes(child.id)) toUnparent.add(child.id)
				}
			}
		}
		if (toDelete.size === 0) return

		// Find connectors whose endpoints are bound to deleted items so they cleanly detach
		for (const id of order.value) {
			const item = items[id]
			if (!item || !isConnectorItem(item) || toDelete.has(id)) continue
			if (
				(item.start.binding && toDelete.has(item.start.binding.itemId)) ||
				(item.end.binding && toDelete.has(item.end.binding.itemId))
			) {
				toDetach.add(id)
			}
		}

		const touched = [...toDelete, ...toUnparent, ...toDetach]
		recordMutation(touched, true, () => {
			for (const cid of toDetach) {
				const conn = items[cid] as ConnectorCanvasItem
				const resolved = resolveConnectorPoints(conn, items)
				if (conn.start.binding && toDelete.has(conn.start.binding.itemId)) {
					conn.start = { x: resolved.start.x, y: resolved.start.y, binding: null }
				}
				if (conn.end.binding && toDelete.has(conn.end.binding.itemId)) {
					conn.end = { x: resolved.end.x, y: resolved.end.y, binding: null }
				}
			}
			for (const cid of toUnparent) {
				if (items[cid]) items[cid].parentId = null
			}
			for (const id of toDelete) {
				delete items[id]
			}
			order.value = order.value.filter((id) => !toDelete.has(id))
		})
		selectedIds.value = selectedIds.value.filter((id) => !toDelete.has(id))
		if (editingId.value && toDelete.has(editingId.value)) {
			stopEditing()
		}
	}

	function deleteSelected() {
		deleteIds([...selectedIds.value])
	}

	function copySelected() {
		const expanded = expandWithDescendants(selectedIds.value)
		if (expanded.length === 0) return
		const expandedSet = new Set(expanded)
		// Sort by z-order and preserve connectors connecting copied items
		const ordered = order.value.filter((id) => expandedSet.has(id))
		clipboard.value = ordered.map((id) => cloneItem(items[id]))
		pasteCount.value = 0
	}

	function cutSelected() {
		copySelected()
		deleteSelected()
	}

	function cloneWithOffset(sourceItems: CanvasItem[], dx: number, dy: number): string[] {
		if (sourceItems.length === 0) return []
		const idMap = new Map<string, string>()
		for (const src of sourceItems) {
			idMap.set(src.id, createId(src.kind))
		}
		const newIds: string[] = []
		const beforeItems: Record<string, CanvasItem | null> = {}
		const afterItems: Record<string, CanvasItem | null> = {}
		const beforeOrder = [...order.value]

		for (const src of sourceItems) {
			const clone = cloneItem(src)
			const newId = idMap.get(src.id)!
			clone.id = newId
			clone.locked = false
			if (clone.parentId && idMap.has(clone.parentId)) {
				clone.parentId = idMap.get(clone.parentId)!
			} else if (clone.parentId) {
				clone.parentId = null
			}

			if (isBoxItem(clone)) {
				clone.x += dx
				clone.y += dy
			} else {
				const startMapped = clone.start.binding ? idMap.get(clone.start.binding.itemId) : undefined
				const endMapped = clone.end.binding ? idMap.get(clone.end.binding.itemId) : undefined
				clone.start = {
					x: clone.start.x + dx,
					y: clone.start.y + dy,
					binding: startMapped && clone.start.binding
						? { ...clone.start.binding, itemId: startMapped }
						: null,
				}
				clone.end = {
					x: clone.end.x + dx,
					y: clone.end.y + dy,
					binding: endMapped && clone.end.binding
						? { ...clone.end.binding, itemId: endMapped }
						: null,
				}
				clone.waypoints = clone.waypoints.map((wp) => ({ x: wp.x + dx, y: wp.y + dy }))
			}

			items[newId] = clone
			order.value.push(newId)
			beforeItems[newId] = null
			afterItems[newId] = cloneItem(clone)
			newIds.push(newId)
		}

		history.recordPatch({
			beforeItems,
			afterItems,
			beforeOrder,
			afterOrder: [...order.value],
		})
		bumpHistory()
		return newIds
	}

	function pasteClipboard(offset?: Point) {
		if (clipboard.value.length === 0) return
		pasteCount.value++
		const step = offset ?? { x: 24 * pasteCount.value, y: 24 * pasteCount.value }
		const newIds = cloneWithOffset(clipboard.value, step.x, step.y)
		// Select top-level pasted items (those whose parent isn't also pasted)
		const newSet = new Set(newIds)
		const roots = newIds.filter((id) => !items[id]?.parentId || !newSet.has(items[id].parentId!))
		selectItems(roots)
	}

	function duplicateSelected(dx = 24, dy = 24): string[] {
		const expanded = expandWithDescendants(selectedIds.value)
		if (expanded.length === 0) return []
		const expandedSet = new Set(expanded)
		const ordered = order.value
			.filter((id) => expandedSet.has(id))
			.map((id) => items[id])
		const newIds = cloneWithOffset(ordered, dx, dy)
		const newSet = new Set(newIds)
		const roots = newIds.filter((id) => !items[id]?.parentId || !newSet.has(items[id].parentId!))
		selectItems(roots)
		return roots
	}

	function copyStyle() {
		const item = selectedItem.value
		if (
			!item ||
			(item.kind !== 'shape' &&
				item.kind !== 'frame' &&
				item.kind !== 'text' &&
				item.kind !== 'connector')
		) {
			return
		}
		styleClipboard.value = {
			kind: item.kind,
			properties: JSON.parse(JSON.stringify(item.properties)),
			opacity: item.opacity,
		}
	}

	function pasteStyle() {
		if (!styleClipboard.value || selectedIds.value.length === 0) return
		const src = styleClipboard.value
		const matching = selectedIds.value.filter(
			(id) => items[id]?.kind === src.kind && !items[id].locked,
		)
		if (matching.length === 0) return
		recordMutation(matching, false, () => {
			for (const id of matching) {
				const target = items[id]
				if (
					target.kind !== 'shape' &&
					target.kind !== 'frame' &&
					target.kind !== 'text' &&
					target.kind !== 'connector'
				) {
					continue
				}
				Object.assign(target.properties, JSON.parse(JSON.stringify(src.properties)))
				target.opacity = src.opacity ?? 1
			}
		})
	}

	// ---- History ----

	function undo(): boolean {
		const patch = history.popUndo()
		if (!patch) return false
		history.pushRedo(patch)
		applyPatch(patch, 'undo')
		return true
	}

	function redo(): boolean {
		const patch = history.popRedo()
		if (!patch) return false
		history.pushUndo(patch)
		applyPatch(patch, 'redo')
		return true
	}

	// ---- Camera & Settings ----

	function setZoom(nextZoom: number, anchorScreen?: Point) {
		const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
		const vh = typeof window !== 'undefined' ? window.innerHeight : 720
		const anchor = anchorScreen ?? { x: vw / 2, y: vh / 2 }
		const next = zoomAtPoint(camera, anchor, nextZoom)
		camera.panX = next.panX
		camera.panY = next.panY
		camera.zoom = next.zoom
	}

	function zoomStep(direction: 'in' | 'out', anchorScreen?: Point) {
		const cur = camera.zoom
		if (direction === 'in') {
			const next = ZOOM_PRESETS.find((z) => z > cur + 0.01) ?? MAX_ZOOM
			setZoom(next, anchorScreen)
		} else {
			const next = [...ZOOM_PRESETS].reverse().find((z) => z < cur - 0.01) ?? MIN_ZOOM
			setZoom(next, anchorScreen)
		}
	}

	function resetZoom() {
		setZoom(1)
	}

	function setViewportInsets(insets: Partial<ViewportInsets>) {
		viewportInsets.value = {
			...viewportInsets.value,
			...insets,
		}
	}

	function fitToScreen(
		viewportWidth?: number,
		viewportHeight?: number,
		customInsets?: Partial<ViewportInsets>,
	) {
		const vw = viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280)
		const vh = viewportHeight ?? (typeof window !== 'undefined' ? window.innerHeight : 720)
		const allRects = orderedItems.value
			.filter((i) => !i.hidden)
			.map((i) => getItemBounds(i, items))
		const bounds = unionRects(allRects)
		if (!bounds) {
			camera.panX = 0
			camera.panY = 0
			camera.zoom = 1
			return
		}
		const merged = { ...viewportInsets.value, ...customInsets }
		const isNarrow = vw < 768
		const padLeft = isNarrow ? Math.min(36, merged.left) : merged.left
		const padRight = isNarrow ? Math.min(36, merged.right) : merged.right
		const padTop = isNarrow ? Math.min(64, merged.top) : merged.top
		const padBottom = isNarrow ? Math.min(64, merged.bottom) : merged.bottom
		const availW = Math.max(120, vw - padLeft - padRight)
		const availH = Math.max(120, vh - padTop - padBottom)
		const zoom = clampZoom(
			Math.min(1.5, availW / bounds.width, availH / bounds.height),
		)
		const cx = bounds.x + bounds.width / 2
		const cy = bounds.y + bounds.height / 2
		const centerX = padLeft + availW / 2
		const centerY = padTop + availH / 2
		camera.panX = centerX - cx * zoom
		camera.panY = centerY - cy * zoom
		camera.zoom = zoom
	}

	function setGrid(patch: Partial<GridSettings>) {
		Object.assign(meta.grid, patch)
		markDirty()
	}

	function setSnapToObjects(val: boolean) {
		meta.snapToObjects = val
		markDirty()
	}

	function setTitle(title: string) {
		meta.title = title.trim() || 'Untitled'
		markDirty()
	}

	function setTheme(theme: ThemeMode) {
		meta.theme = theme
		markDirty()
	}

	// ---- Serialization & Local Draft Persistence ----

	function serializeScene(): SceneDocument {
		return {
			schemaVersion: 2,
			meta: {
				...JSON.parse(JSON.stringify(meta)),
				updatedAt: new Date().toISOString(),
			},
			camera: { panX: camera.panX, panY: camera.panY, zoom: camera.zoom },
			items: JSON.parse(JSON.stringify(items)),
			order: [...order.value],
		}
	}

	function loadScene(doc: SceneDocument) {
		for (const key of Object.keys(items)) {
			delete items[key]
		}
		for (const [id, item] of Object.entries(doc.items ?? {})) {
			items[id] = cloneItem(item)
		}
		order.value = (doc.order ?? []).filter((id) => Boolean(items[id]))
		Object.assign(meta, defaultMeta(), doc.meta ?? {})
		if (doc.camera) {
			camera.panX = doc.camera.panX ?? 0
			camera.panY = doc.camera.panY ?? 0
			camera.zoom = clampZoom(doc.camera.zoom ?? 1)
		}
		selectedIds.value = []
		stopEditing()
		history.clear()
		historyVersion.value++
		isDirty.value = false
	}

	function saveDraft(silent = false): boolean {
		if (autoSaveTimer) {
			clearTimeout(autoSaveTimer)
			autoSaveTimer = null
		}
		try {
			const serialized = JSON.stringify(serializeScene())
			localStorage.setItem(DRAFT_STORAGE_KEY, serialized)
			isDirty.value = false
			lastSavedAt.value = new Date().toISOString()
			return true
		} catch {
			if (!silent) return false
			return false
		}
	}

	function restoreDraft(): boolean {
		try {
			const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
			if (!raw) return false
			const parsed = JSON.parse(raw) as SceneDocument
			if (parsed?.schemaVersion === 2 && parsed.items && Array.isArray(parsed.order)) {
				loadScene(parsed)
				lastSavedAt.value = parsed.meta?.updatedAt ?? null
				return true
			}
		} catch {
			return false
		}
		return false
	}

	function clearCanvas() {
		if (order.value.length === 0) return
		const beforeItems: Record<string, CanvasItem | null> = {}
		const afterItems: Record<string, CanvasItem | null> = {}
		for (const id of order.value) {
			beforeItems[id] = cloneItem(items[id])
			afterItems[id] = null
			delete items[id]
		}
		const beforeOrder = [...order.value]
		order.value = []
		history.recordPatch({
			beforeItems,
			afterItems,
			beforeOrder,
			afterOrder: [],
		})
		selectedIds.value = []
		stopEditing()
		bumpHistory()
	}

	function remapSceneItems(
		doc: SceneDocument,
		offsetX = 0,
		offsetY = 0,
	): { mappedItems: Record<string, CanvasItem>; mappedOrder: string[]; topLevelIds: string[] } {
		const sourceOrder = (doc.order ?? []).filter((id) => Boolean(doc.items?.[id]))
		const idMap = new Map<string, string>()
		for (const oldId of sourceOrder) {
			const src = doc.items[oldId]
			idMap.set(oldId, createId(src.kind))
		}

		const rawMapped: Record<string, CanvasItem> = {}
		const mappedOrder: string[] = []

		for (const oldId of sourceOrder) {
			const clone = cloneItem(doc.items[oldId])
			const newId = idMap.get(oldId)!
			clone.id = newId
			clone.locked = false
			if (clone.parentId && idMap.has(clone.parentId)) {
				clone.parentId = idMap.get(clone.parentId)!
			} else {
				clone.parentId = null
			}

			if (isBoxItem(clone)) {
				clone.x = Math.round(clone.x + offsetX)
				clone.y = Math.round(clone.y + offsetY)
			} else {
				const startMapped = clone.start.binding
					? idMap.get(clone.start.binding.itemId)
					: undefined
				const endMapped = clone.end.binding
					? idMap.get(clone.end.binding.itemId)
					: undefined
				clone.start = {
					x: Math.round(clone.start.x + offsetX),
					y: Math.round(clone.start.y + offsetY),
					binding:
						startMapped && clone.start.binding
							? { ...clone.start.binding, itemId: startMapped }
							: null,
				}
				clone.end = {
					x: Math.round(clone.end.x + offsetX),
					y: Math.round(clone.end.y + offsetY),
					binding:
						endMapped && clone.end.binding
							? { ...clone.end.binding, itemId: endMapped }
							: null,
				}
				clone.waypoints = (clone.waypoints ?? []).map((wp) => ({
					x: Math.round(wp.x + offsetX),
					y: Math.round(wp.y + offsetY),
				}))
			}

			rawMapped[newId] = clone
			mappedOrder.push(newId)
		}

		const mappedItems = adaptTemplateItemsForTheme(rawMapped, meta.theme)
		const newSet = new Set(mappedOrder)
		const topLevelIds = mappedOrder.filter((id) => {
			const parent = mappedItems[id]?.parentId
			return !parent || !newSet.has(parent)
		})

		return { mappedItems, mappedOrder, topLevelIds }
	}

	function replaceSceneItems(doc: SceneDocument) {
		stopEditing()
		cancelTransaction()

		const { mappedItems, mappedOrder } = remapSceneItems(doc, 0, 0)
		const beforeItems: Record<string, CanvasItem | null> = {}
		const afterItems: Record<string, CanvasItem | null> = {}
		const beforeOrder = [...order.value]

		for (const id of beforeOrder) {
			if (items[id]) {
				beforeItems[id] = cloneItem(items[id])
				afterItems[id] = null
				delete items[id]
			}
		}

		for (const newId of mappedOrder) {
			const item = mappedItems[newId]
			items[newId] = item
			beforeItems[newId] = null
			afterItems[newId] = cloneItem(item)
		}

		order.value = [...mappedOrder]
		history.recordPatch({
			beforeItems,
			afterItems,
			beforeOrder,
			afterOrder: [...order.value],
		})
		selectItems([])
		bumpHistory()
	}

	function insertSceneItems(doc: SceneDocument): string[] {
		stopEditing()
		cancelTransaction()

		const incomingRects = (doc.order ?? [])
			.map((id) => doc.items?.[id])
			.filter((i): i is CanvasItem => Boolean(i))
			.map((i) => getItemBounds(i, doc.items))
		const incomingBounds = unionRects(incomingRects)

		const existingRects = orderedItems.value
			.filter((i) => !i.hidden)
			.map((i) => getItemBounds(i, items))
		const existingBounds = unionRects(existingRects)

		let dx = 0
		let dy = 0
		if (existingBounds && incomingBounds) {
			dx = Math.round(existingBounds.x - incomingBounds.x)
			dy = Math.round(existingBounds.y + existingBounds.height + 64 - incomingBounds.y)
		}

		const { mappedItems, mappedOrder, topLevelIds } = remapSceneItems(doc, dx, dy)
		if (mappedOrder.length === 0) return []

		const beforeItems: Record<string, CanvasItem | null> = {}
		const afterItems: Record<string, CanvasItem | null> = {}
		const beforeOrder = [...order.value]

		for (const newId of mappedOrder) {
			const item = mappedItems[newId]
			items[newId] = item
			beforeItems[newId] = null
			afterItems[newId] = cloneItem(item)
		}

		order.value = [...order.value, ...mappedOrder]
		history.recordPatch({
			beforeItems,
			afterItems,
			beforeOrder,
			afterOrder: [...order.value],
		})
		selectItems(topLevelIds)
		bumpHistory()
		return topLevelIds
	}

	// ------------------------------------------------------------------
	// Phase 3: Sticky Notes, LaTeX, Freehand Ink, Images, Notes, Layers, Auto-Layout
	// ------------------------------------------------------------------

	function addStickyNote(color = '#fef08a', pos?: Point): StickyCanvasItem {
		const width = 190
		const height = 160
		const spawn = pos
			? { x: Math.round(pos.x), y: Math.round(pos.y) }
			: getSpawnCenter(width, height)
		const item: StickyCanvasItem = {
			id: createId('sticky'),
			kind: 'sticky',
			name: 'Sticky Note',
			content: '',
			color,
			textColor: '#1f2937',
			fontSize: 14,
			x: spawn.x,
			y: spawn.y,
			width,
			height,
			rotation: 0,
		}
		const beforeOrder = [...order.value]
		items[item.id] = item
		order.value.push(item.id)
		history.recordPatch({
			beforeItems: { [item.id]: null },
			afterItems: { [item.id]: cloneItem(item) },
			beforeOrder,
			afterOrder: [...order.value],
		})
		selectItem(item.id)
		bumpHistory()
		return item
	}

	function setStickyContent(id: string, content: string) {
		const item = items[id]
		if (!item || item.kind !== 'sticky') return
		item.content = content
		bumpHistory()
	}

	function setStickyColor(id: string, color: string) {
		const item = items[id]
		if (!item || item.kind !== 'sticky') return
		const before = cloneItem(item)
		item.color = color
		history.recordPatch({
			beforeItems: { [id]: before },
			afterItems: { [id]: cloneItem(item) },
		})
		bumpHistory()
	}

	function addLatex(expression = 'E = mc^2', pos?: Point): LatexCanvasItem {
		const width = 220
		const height = 76
		const spawn = pos
			? { x: Math.round(pos.x), y: Math.round(pos.y) }
			: getSpawnCenter(width, height)
		const item: LatexCanvasItem = {
			id: createId('latex'),
			kind: 'latex',
			name: 'LaTeX Equation',
			expression,
			color: meta.theme === 'dark' ? '#f5f5f5' : '#171717',
			fontSize: 22,
			x: spawn.x,
			y: spawn.y,
			width,
			height,
			rotation: 0,
		}
		const beforeOrder = [...order.value]
		items[item.id] = item
		order.value.push(item.id)
		history.recordPatch({
			beforeItems: { [item.id]: null },
			afterItems: { [item.id]: cloneItem(item) },
			beforeOrder,
			afterOrder: [...order.value],
		})
		selectItem(item.id)
		bumpHistory()
		return item
	}

	function setLatexExpression(id: string, expression: string) {
		const item = items[id]
		if (!item || item.kind !== 'latex') return
		item.expression = expression
		bumpHistory()
	}

	function addFreehandStroke(
		worldPoints: Array<[number, number, number]>,
		opts: { stroke?: string; size?: number; isHighlighter?: boolean } = {},
	): FreehandCanvasItem | null {
		if (worldPoints.length < 2) return null
		const norm = normalizeFreehandPoints(worldPoints, opts.isHighlighter ? 14 : 8)
		const item: FreehandCanvasItem = {
			id: createId('ink'),
			kind: 'freehand',
			name: opts.isHighlighter ? 'Highlighter Stroke' : 'Ink Stroke',
			x: Math.round(norm.x),
			y: Math.round(norm.y),
			width: Math.round(norm.width),
			height: Math.round(norm.height),
			rotation: 0,
			points: norm.points,
			stroke: opts.stroke ?? (opts.isHighlighter ? '#facc15' : meta.theme === 'dark' ? '#f5f5f5' : '#171717'),
			size: opts.size ?? 4,
			isHighlighter: Boolean(opts.isHighlighter),
			opacity: opts.isHighlighter ? 0.45 : 1,
		}
		const beforeOrder = [...order.value]
		items[item.id] = item
		order.value.push(item.id)
		history.recordPatch({
			beforeItems: { [item.id]: null },
			afterItems: { [item.id]: cloneItem(item) },
			beforeOrder,
			afterOrder: [...order.value],
		})
		bumpHistory()
		return item
	}

	function addImageItem(
		src: string,
		alt = 'Image',
		width = 280,
		height = 200,
		pos?: Point,
	): ImageCanvasItem {
		const spawn = pos
			? { x: Math.round(pos.x), y: Math.round(pos.y) }
			: getSpawnCenter(width, height)
		const item: ImageCanvasItem = {
			id: createId('img'),
			kind: 'image',
			name: alt || 'Image',
			src,
			alt,
			x: spawn.x,
			y: spawn.y,
			width,
			height,
			rotation: 0,
		}
		const beforeOrder = [...order.value]
		items[item.id] = item
		order.value.push(item.id)
		history.recordPatch({
			beforeItems: { [item.id]: null },
			afterItems: { [item.id]: cloneItem(item) },
			beforeOrder,
			afterOrder: [...order.value],
		})
		selectItem(item.id)
		bumpHistory()
		return item
	}

	function setItemNote(id: string, note: ItemNote | null) {
		const item = items[id]
		if (!item || !isBoxItem(item)) return
		const before = cloneItem(item)
		const hasContent = Boolean(
			note && (note.markdown?.trim() || note.code?.trim() || note.subSpaceId),
		)
		item.note = hasContent ? { ...note } : null
		history.recordPatch({
			beforeItems: { [id]: before },
			afterItems: { [id]: cloneItem(item) },
		})
		bumpHistory()
	}

	function toggleItemLock(id: string) {
		const item = items[id]
		if (!item) return
		const before = cloneItem(item)
		item.locked = !item.locked
		history.recordPatch({
			beforeItems: { [id]: before },
			afterItems: { [id]: cloneItem(item) },
		})
		bumpHistory()
	}

	function toggleItemHidden(id: string) {
		const item = items[id]
		if (!item) return
		const before = cloneItem(item)
		item.hidden = !item.hidden
		if (item.hidden) {
			selectedIds.value = selectedIds.value.filter((sid) => sid !== id)
		}
		history.recordPatch({
			beforeItems: { [id]: before },
			afterItems: { [id]: cloneItem(item) },
		})
		bumpHistory()
	}

	function renameItem(id: string, name: string) {
		const item = items[id]
		if (!item) return
		const clean = name.trim()
		if (!clean) return
		const before = cloneItem(item)
		item.name = clean
		if (item.kind === 'frame') item.label = clean
		history.recordPatch({
			beforeItems: { [id]: before },
			afterItems: { [id]: cloneItem(item) },
		})
		bumpHistory()
	}

	function moveItemOrder(id: string, delta: -1 | 1) {
		const idx = order.value.indexOf(id)
		if (idx === -1) return
		const nextIdx = idx + delta
		if (nextIdx < 0 || nextIdx >= order.value.length) return
		const beforeOrder = [...order.value]
		const copy = [...order.value]
		const [moved] = copy.splice(idx, 1)
		copy.splice(nextIdx, 0, moved)
		order.value = copy
		history.recordPatch({
			beforeItems: {},
			afterItems: {},
			beforeOrder,
			afterOrder: [...order.value],
		})
		bumpHistory()
	}

	function applyAutoLayout(direction: LayoutDirection = 'TB'): number {
		const targetIds = selectedIds.value.length > 1 ? selectedIds.value : undefined
		const { positions } = computeAutoLayout(items, order.value, {
			direction,
			selectedIds: targetIds,
		})
		const ids = Object.keys(positions)
		if (ids.length === 0) return 0

		const beforeItems: Record<string, CanvasItem | null> = {}
		const afterItems: Record<string, CanvasItem | null> = {}
		for (const id of ids) {
			const item = items[id]
			if (!item || !isBoxItem(item) || item.locked) continue
			beforeItems[id] = cloneItem(item)
			item.x = positions[id].x
			item.y = positions[id].y
			afterItems[id] = cloneItem(item)
		}
		if (Object.keys(beforeItems).length > 0) {
			history.recordPatch({ beforeItems, afterItems })
			bumpHistory()
		}
		return Object.keys(beforeItems).length
	}

	return {
		items,
		order,
		meta,
		camera,
		viewportInsets,
		selectedIds,
		selectedId,
		selectedItems,
		selectedItem,
		primarySelectedItem,
		selectionBounds,
		orderedItems,
		itemCount,
		editingId,
		editingKind,
		canUndo,
		canRedo,
		styleClipboard,
		clipboard,
		isDirty,
		lastSavedAt,
		activeSpaceName,
		setRemoteSaveHandler,
		saveNow,
		resetToBlank,
		beginTransaction,
		captureInTransaction,
		commitTransaction,
		cancelTransaction,
		getChildren,
		expandWithDescendants,
		addShape,
		addFrame,
		addText,
		addConnector,
		addStickyNote,
		setStickyContent,
		setStickyColor,
		addLatex,
		setLatexExpression,
		addFreehandStroke,
		addImageItem,
		setItemNote,
		toggleItemLock,
		toggleItemHidden,
		renameItem,
		moveItemOrder,
		applyAutoLayout,
		createBoundConnector,
		quickAddConnectedShape,
		connectTwoItems,
		selectItems,
		selectItem,
		toggleSelection,
		selectAll,
		clearSelection,
		startEditing,
		stopEditing,
		moveItemsBy,
		syncGroupBounds,
		nudgeSelected,
		setItemRect,
		setSelectedRotation,
		setSelectedOpacity,
		updateSelectedShapeProperties,
		changeShapeType,
		updateSelectedFrameProperties,
		updateSelectedConnectorProperties,
		updateSelectedTextProperties,
		setShapeTextContent,
		setFrameLabel,
		setConnectorLabelText,
		ensureConnectorLabel,
		updateConnectorEndpoint,
		resetConnectorWaypoints,
		flipSelected,
		groupSelected,
		ungroupSelected,
		alignSelected,
		distributeSelected,
		reorderSelected,
		toggleLockSelected,
		deleteIds,
		deleteSelected,
		copySelected,
		cutSelected,
		pasteClipboard,
		duplicateSelected,
		copyStyle,
		pasteStyle,
		undo,
		redo,
		setZoom,
		zoomStep,
		resetZoom,
		setViewportInsets,
		fitToScreen,
		setGrid,
		setSnapToObjects,
		setTitle,
		setTheme,
		serializeScene,
		loadScene,
		saveDraft,
		restoreDraft,
		clearCanvas,
		replaceSceneItems,
		insertSceneItems,
	}
})
