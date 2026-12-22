import dagre from '@dagrejs/dagre'
import { isBoxItem, isConnectorItem, type CanvasItem, type Point } from '@/canvas/types'

export type LayoutDirection = 'TB' | 'LR' | 'BT' | 'RL'

export interface LayoutResult {
	positions: Record<string, Point>
}

export function computeAutoLayout(
	items: Record<string, CanvasItem>,
	order: string[],
	options: {
		direction?: LayoutDirection
		nodeSep?: number
		rankSep?: number
		selectedIds?: string[]
	} = {},
): LayoutResult {
	const direction = options.direction ?? 'TB'
	const nodeSep = options.nodeSep ?? 56
	const rankSep = options.rankSep ?? 72
	const selectedSet = options.selectedIds?.length ? new Set(options.selectedIds) : null

	const g = new dagre.graphlib.Graph()
	g.setGraph({
		rankdir: direction,
		nodesep: nodeSep,
		ranksep: rankSep,
		marginx: 40,
		marginy: 40,
	})
	g.setDefaultEdgeLabel(() => ({}))

	const nodeIds = new Set<string>()
	let anchorMinX = Infinity
	let anchorMinY = Infinity

	for (const id of order) {
		const item = items[id]
		if (!item || item.hidden) continue
		if (selectedSet && !selectedSet.has(id)) continue
		if (item.kind === 'frame' || item.kind === 'group' || item.kind === 'freehand') continue
		if (!isBoxItem(item)) continue
		nodeIds.add(id)
		if (item.x < anchorMinX) anchorMinX = item.x
		if (item.y < anchorMinY) anchorMinY = item.y
		g.setNode(id, { width: Math.max(40, item.width), height: Math.max(30, item.height) })
	}

	if (nodeIds.size === 0) {
		return { positions: {} }
	}

	for (const id of order) {
		const item = items[id]
		if (!item || !isConnectorItem(item) || item.hidden) continue
		const srcId = item.start.binding?.itemId
		const tgtId = item.end.binding?.itemId
		if (srcId && tgtId && nodeIds.has(srcId) && nodeIds.has(tgtId) && srcId !== tgtId) {
			g.setEdge(srcId, tgtId)
		}
	}

	dagre.layout(g)

	const positions: Record<string, Point> = {}
	let newMinX = Infinity
	let newMinY = Infinity
	for (const id of nodeIds) {
		const n = g.node(id)
		if (!n) continue
		const topLeftX = n.x - n.width / 2
		const topLeftY = n.y - n.height / 2
		if (topLeftX < newMinX) newMinX = topLeftX
		if (topLeftY < newMinY) newMinY = topLeftY
		positions[id] = { x: topLeftX, y: topLeftY }
	}

	// Preserve original top-left anchor so the diagram stays near where the user had it
	const offsetX = Number.isFinite(anchorMinX) && Number.isFinite(newMinX) ? anchorMinX - newMinX : 0
	const offsetY = Number.isFinite(anchorMinY) && Number.isFinite(newMinY) ? anchorMinY - newMinY : 0

	for (const id of Object.keys(positions)) {
		positions[id] = {
			x: Math.round(positions[id].x + offsetX),
			y: Math.round(positions[id].y + offsetY),
		}
	}

	return { positions }
}
