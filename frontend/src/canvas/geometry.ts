import {
	isBoxItem,
	isConnectorItem,
	type AnchorBinding,
	type AnchorSide,
	type BoxCanvasItem,
	type CanvasItem,
	type ConnectorCanvasItem,
	type Point,
	type Rect,
} from './types'

export const ANCHOR_SIDES: AnchorSide[] = ['top', 'right', 'bottom', 'left']

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

export function normalizeAngle(angleDeg: number): number {
	const mod = angleDeg % 360
	return mod < 0 ? mod + 360 : mod
}

export function snapAngle(angleDeg: number, step = 15): number {
	return Math.round(angleDeg / step) * step
}

export function getRectCenter(rect: Rect): Point {
	return {
		x: rect.x + rect.width / 2,
		y: rect.y + rect.height / 2,
	}
}

export function rotatePoint(pt: Point, center: Point, angleDeg: number): Point {
	if (!angleDeg) return { x: pt.x, y: pt.y }
	const rad = (angleDeg * Math.PI) / 180
	const cos = Math.cos(rad)
	const sin = Math.sin(rad)
	const dx = pt.x - center.x
	const dy = pt.y - center.y
	return {
		x: center.x + dx * cos - dy * sin,
		y: center.y + dx * sin + dy * cos,
	}
}

export function unrotatePoint(pt: Point, center: Point, angleDeg: number): Point {
	return rotatePoint(pt, center, -angleDeg)
}

export function getBoxCorners(item: Rect & { rotation?: number }): Point[] {
	const center = getRectCenter(item)
	const raw: Point[] = [
		{ x: item.x, y: item.y },
		{ x: item.x + item.width, y: item.y },
		{ x: item.x + item.width, y: item.y + item.height },
		{ x: item.x, y: item.y + item.height },
	]
	if (!item.rotation) return raw
	return raw.map((p) => rotatePoint(p, center, item.rotation!))
}

export function getRotatedBoundingRect(rect: Rect, rotationDeg = 0): Rect {
	if (!rotationDeg) return { ...rect }
	const corners = getBoxCorners({ ...rect, rotation: rotationDeg })
	let minX = Infinity
	let minY = Infinity
	let maxX = -Infinity
	let maxY = -Infinity
	for (const c of corners) {
		if (c.x < minX) minX = c.x
		if (c.y < minY) minY = c.y
		if (c.x > maxX) maxX = c.x
		if (c.y > maxY) maxY = c.y
	}
	return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

export function getSideNormal(side: AnchorSide, rotationDeg = 0): Point {
	const base: Record<AnchorSide, Point> = {
		top: { x: 0, y: -1 },
		right: { x: 1, y: 0 },
		bottom: { x: 0, y: 1 },
		left: { x: -1, y: 0 },
	}
	const v = base[side]
	if (!rotationDeg) return v
	return rotatePoint(v, { x: 0, y: 0 }, rotationDeg)
}

export function getItemAnchorLocal(
	item: BoxCanvasItem,
	side: AnchorSide,
	offset = 0.5,
): Point {
	const t = clamp(offset, 0, 1)
	const { x, y, width, height } = item
	switch (side) {
		case 'top':
			return { x: x + width * t, y }
		case 'bottom':
			return { x: x + width * t, y: y + height }
		case 'left':
			return { x, y: y + height * t }
		case 'right':
			return { x: x + width, y: y + height * t }
	}
}

export function getItemAnchorWorld(item: BoxCanvasItem, binding: AnchorBinding): Point {
	const local = getItemAnchorLocal(item, binding.side, binding.offset)
	if (!item.rotation) return local
	return rotatePoint(local, getRectCenter(item), item.rotation)
}

export function getCardinalPorts(
	item: BoxCanvasItem,
): Array<{ side: AnchorSide; point: Point; binding: AnchorBinding }> {
	return ANCHOR_SIDES.map((side) => {
		const binding: AnchorBinding = { itemId: item.id, side, offset: 0.5 }
		return {
			side,
			binding,
			point: getItemAnchorWorld(item, binding),
		}
	})
}

export function resolveConnectorPoints(
	connector: ConnectorCanvasItem,
	items: Record<string, CanvasItem>,
): { start: Point; end: Point; startSide: AnchorSide | null; endSide: AnchorSide | null } {
	const startTarget = connector.start.binding
		? items[connector.start.binding.itemId]
		: undefined
	const endTarget = connector.end.binding
		? items[connector.end.binding.itemId]
		: undefined

	const start =
		startTarget && isBoxItem(startTarget) && connector.start.binding
			? getItemAnchorWorld(startTarget, connector.start.binding)
			: { x: connector.start.x, y: connector.start.y }

	const end =
		endTarget && isBoxItem(endTarget) && connector.end.binding
			? getItemAnchorWorld(endTarget, connector.end.binding)
			: { x: connector.end.x, y: connector.end.y }

	return {
		start,
		end,
		startSide:
			startTarget && isBoxItem(startTarget) && connector.start.binding
				? connector.start.binding.side
				: null,
		endSide:
			endTarget && isBoxItem(endTarget) && connector.end.binding
				? connector.end.binding.side
				: null,
	}
}

export function getItemBounds(
	item: CanvasItem,
	items: Record<string, CanvasItem>,
): Rect {
	if (isConnectorItem(item)) {
		const { start, end } = resolveConnectorPoints(item, items)
		const pts = [start, ...item.waypoints, end]
		let minX = Infinity
		let minY = Infinity
		let maxX = -Infinity
		let maxY = -Infinity
		for (const p of pts) {
			if (p.x < minX) minX = p.x
			if (p.y < minY) minY = p.y
			if (p.x > maxX) maxX = p.x
			if (p.y > maxY) maxY = p.y
		}
		return {
			x: minX,
			y: minY,
			width: Math.max(1, maxX - minX),
			height: Math.max(1, maxY - minY),
		}
	}
	return getRotatedBoundingRect(item, item.rotation)
}

export function unionRects(rects: Rect[]): Rect | null {
	if (rects.length === 0) return null
	let minX = Infinity
	let minY = Infinity
	let maxX = -Infinity
	let maxY = -Infinity
	for (const r of rects) {
		if (r.x < minX) minX = r.x
		if (r.y < minY) minY = r.y
		if (r.x + r.width > maxX) maxX = r.x + r.width
		if (r.y + r.height > maxY) maxY = r.y + r.height
	}
	return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
	return !(
		a.x + a.width < b.x ||
		a.x > b.x + b.width ||
		a.y + a.height < b.y ||
		a.y > b.y + b.height
	)
}

export function rectContainsRect(outer: Rect, inner: Rect): boolean {
	return (
		inner.x >= outer.x &&
		inner.y >= outer.y &&
		inner.x + inner.width <= outer.x + outer.width &&
		inner.y + inner.height <= outer.y + outer.height
	)
}

export function pointInRect(pt: Point, rect: Rect): boolean {
	return (
		pt.x >= rect.x &&
		pt.x <= rect.x + rect.width &&
		pt.y >= rect.y &&
		pt.y <= rect.y + rect.height
	)
}

export function distance(a: Point, b: Point): number {
	return Math.hypot(b.x - a.x, b.y - a.y)
}

export interface SnapAnchorResult {
	itemId: string
	binding: AnchorBinding
	point: Point
	distance: number
	isPort: boolean
}

/**
 * Finds the best attachment anchor near `point` across visible box items.
 * Prefers cardinal center ports (0.5) over arbitrary edge points.
 */
export function findNearestAnchor(
	point: Point,
	items: Record<string, CanvasItem>,
	order: string[],
	options: {
		excludeIds?: Set<string>
		portRadius?: number
		edgeRadius?: number
	} = {},
): SnapAnchorResult | null {
	const exclude = options.excludeIds ?? new Set<string>()
	const portRadius = options.portRadius ?? 22
	const edgeRadius = options.edgeRadius ?? 18

	let best: SnapAnchorResult | null = null

	// Walk topmost items first
	for (let i = order.length - 1; i >= 0; i--) {
		const id = order[i]
		if (exclude.has(id)) continue
		const item = items[id]
		if (!item || !isBoxItem(item) || item.hidden || item.kind === 'group') continue
		// Skip frames unless cursor is near edge (avoid capturing clicks inside frame)
		if (item.kind === 'frame') continue

		const center = getRectCenter(item)
		const local = unrotatePoint(point, center, item.rotation)

		// 1. Check cardinal center ports first
		for (const side of ANCHOR_SIDES) {
			const portLocal = getItemAnchorLocal(item, side, 0.5)
			const d = distance(local, portLocal)
			if (d <= portRadius) {
				const score = d - 6 // slight preference for cardinal centers
				if (!best || score < best.distance - (best.isPort ? 6 : 0)) {
					best = {
						itemId: id,
						binding: { itemId: id, side, offset: 0.5 },
						point: rotatePoint(portLocal, center, item.rotation),
						distance: d,
						isPort: true,
					}
				}
			}
		}

		if (best?.isPort && best.itemId === id) continue

		// 2. Check closest point along each side edge
		const candidates: Array<{ side: AnchorSide; offset: number; pt: Point }> = [
			{
				side: 'top',
				offset: clamp((local.x - item.x) / Math.max(1, item.width), 0.1, 0.9),
				pt: { x: 0, y: 0 },
			},
			{
				side: 'bottom',
				offset: clamp((local.x - item.x) / Math.max(1, item.width), 0.1, 0.9),
				pt: { x: 0, y: 0 },
			},
			{
				side: 'left',
				offset: clamp((local.y - item.y) / Math.max(1, item.height), 0.1, 0.9),
				pt: { x: 0, y: 0 },
			},
			{
				side: 'right',
				offset: clamp((local.y - item.y) / Math.max(1, item.height), 0.1, 0.9),
				pt: { x: 0, y: 0 },
			},
		]

		for (const c of candidates) {
			const edgeLocal = getItemAnchorLocal(item, c.side, c.offset)
			const d = distance(local, edgeLocal)
			if (d <= edgeRadius && (!best || (!best.isPort && d < best.distance))) {
				best = {
					itemId: id,
					binding: { itemId: id, side: c.side, offset: Number(c.offset.toFixed(3)) },
					point: rotatePoint(edgeLocal, center, item.rotation),
					distance: d,
					isPort: false,
				}
			}
		}
	}

	return best
}

export function oppositeSide(side: AnchorSide): AnchorSide {
	switch (side) {
		case 'top':
			return 'bottom'
		case 'bottom':
			return 'top'
		case 'left':
			return 'right'
		case 'right':
			return 'left'
	}
}

export const QUICK_ADD_GAP = 88

export const CORNER_RADIUS_SHAPE_TYPES = new Set([
	'rectangle',
	'rounded-rectangle',
	'flowchart-process',
	'flowchart-alternate-process',
])

export function supportsCornerRadiusShape(shapeType: string): boolean {
	return CORNER_RADIUS_SHAPE_TYPES.has(shapeType)
}

export function getDefaultCornerRadiusForShape(shapeType: string): number {
	return shapeType === 'rounded-rectangle' || shapeType === 'flowchart-alternate-process'
		? 12
		: 0
}

export function computeQuickAddPlacement(
	source: Rect,
	side: AnchorSide,
	width: number,
	height: number,
	gap = QUICK_ADD_GAP,
): Point {
	let x: number
	let y: number
	if (side === 'right') {
		x = source.x + source.width + gap
		y = source.y + (source.height - height) / 2
	} else if (side === 'left') {
		x = source.x - width - gap
		y = source.y + (source.height - height) / 2
	} else if (side === 'bottom') {
		x = source.x + (source.width - width) / 2
		y = source.y + source.height + gap
	} else {
		x = source.x + (source.width - width) / 2
		y = source.y - height - gap
	}
	return { x: Math.round(x), y: Math.round(y) }
}

export function inferBestFacingSides(
	src: Rect,
	dst: Rect,
): { startSide: AnchorSide; endSide: AnchorSide } {
	const sc = getRectCenter(src)
	const dc = getRectCenter(dst)
	const dx = dc.x - sc.x
	const dy = dc.y - sc.y
	if (Math.abs(dx) >= Math.abs(dy)) {
		return dx >= 0
			? { startSide: 'right', endSide: 'left' }
			: { startSide: 'left', endSide: 'right' }
	}
	return dy >= 0
		? { startSide: 'bottom', endSide: 'top' }
		: { startSide: 'top', endSide: 'bottom' }
}

/**
 * Returns safe padding inset for text labels inside non-rectangular flowchart shapes.
 */
export function getShapeTextInset(
	shapeType: string,
	width?: number,
	height?: number,
): {
	px: number
	py: number
} {
	if (shapeType.includes('diamond') || shapeType.includes('decision') || shapeType === 'rhombus') {
		return { px: 20, py: 20 }
	}
	if (shapeType.includes('triangle') || shapeType === 'flowchart-extract' || shapeType === 'flowchart-merge') {
		return { px: 18, py: 22 }
	}
	if (shapeType === 'flowchart-magnetic-disk') {
		return { px: 10, py: 26 }
	}
	if (shapeType === 'flowchart-document' || shapeType === 'flowchart-multidocument') {
		return { px: 10, py: 14 }
	}
	if (shapeType === 'parallelogram' || shapeType === 'flowchart-data' || shapeType === 'trapezoid' || shapeType === 'flowchart-manual-operation') {
		return { px: 18, py: 12 }
	}
	if (shapeType === 'flowchart-predefined-process') {
		return {
			px: width ? Math.max(24, Math.ceil(width * 0.24)) : 24,
			py: height ? Math.max(12, Math.round(height * 0.14)) : 12,
		}
	}
	return { px: 12, py: 12 }
}
