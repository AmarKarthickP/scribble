import { getSideNormal } from './geometry'
import type { AnchorSide, Point, Rect } from './types'

const EXIT_MARGIN = 26
const OBSTACLE_PAD = 12
const BRIDGE_RADIUS = 6

export interface RouteInput {
	routing: 'straight' | 'elbow' | 'curved'
	start: Point
	end: Point
	startSide: AnchorSide | null
	endSide: AnchorSide | null
	startRotation?: number
	endRotation?: number
	waypoints?: Point[]
	sourceRect?: Rect | null
	targetRect?: Rect | null
	obstacles?: Rect[]
	cornerRadius?: number
	jumpOverSegments?: Segment[]
}

export interface Segment {
	a: Point
	b: Point
	horizontal: boolean
}

export interface RouteResult {
	points: Point[]
	d: string
	segments: Segment[]
	/** Midpoint drag handles for orthogonal segments */
	bendHandles: Array<{
		index: number
		point: Point
		orientation: 'horizontal' | 'vertical'
	}>
}

function inflateRect(rect: Rect, pad: number): Rect {
	return {
		x: rect.x - pad,
		y: rect.y - pad,
		width: rect.width + pad * 2,
		height: rect.height + pad * 2,
	}
}

function isHorizontalSide(side: AnchorSide | null): boolean | null {
	if (!side) return null
	return side === 'left' || side === 'right'
}

function segmentHitsRect(a: Point, b: Point, rect: Rect): boolean {
	const minX = Math.min(a.x, b.x)
	const maxX = Math.max(a.x, b.x)
	const minY = Math.min(a.y, b.y)
	const maxY = Math.max(a.y, b.y)
	if (Math.abs(a.y - b.y) < 0.5) {
		const y = a.y
		return y > rect.y && y < rect.y + rect.height && maxX > rect.x && minX < rect.x + rect.width
	}
	if (Math.abs(a.x - b.x) < 0.5) {
		const x = a.x
		return x > rect.x && x < rect.x + rect.width && maxY > rect.y && minY < rect.y + rect.height
	}
	return false
}

function pathHitsAnyRect(points: Point[], rects: Rect[]): boolean {
	for (let i = 0; i < points.length - 1; i++) {
		for (const r of rects) {
			if (segmentHitsRect(points[i], points[i + 1], r)) return true
		}
	}
	return false
}

function dedupeOrthogonal(pts: Point[]): Point[] {
	const out: Point[] = []
	for (const p of pts) {
		const rounded = { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }
		const prev = out[out.length - 1]
		if (prev && Math.abs(prev.x - rounded.x) < 0.5 && Math.abs(prev.y - rounded.y) < 0.5) {
			continue
		}
		out.push(rounded)
		// Drop collinear middle points
		if (out.length >= 3) {
			const a = out[out.length - 3]
			const b = out[out.length - 2]
			const c = out[out.length - 1]
			const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5
			const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5
			if (sameX || sameY) {
				out.splice(out.length - 2, 1)
			}
		}
	}
	return out
}

function manhattanLength(pts: Point[]): number {
	let len = 0
	for (let i = 0; i < pts.length - 1; i++) {
		len += Math.abs(pts[i + 1].x - pts[i].x) + Math.abs(pts[i + 1].y - pts[i].y)
	}
	return len
}

function connectTwoPointsOrtho(
	a: Point,
	b: Point,
	preferHorizontalFirst: boolean,
): Point[] {
	if (Math.abs(a.x - b.x) < 0.5 || Math.abs(a.y - b.y) < 0.5) {
		return [a, b]
	}
	if (preferHorizontalFirst) {
		return [a, { x: b.x, y: a.y }, b]
	}
	return [a, { x: a.x, y: b.y }, b]
}

function buildElbowPoints(input: RouteInput): Point[] {
	const { start, end, startSide, endSide, waypoints = [] } = input
	const srcRect = input.sourceRect ? inflateRect(input.sourceRect, OBSTACLE_PAD) : null
	const dstRect = input.targetRect ? inflateRect(input.targetRect, OBSTACLE_PAD) : null
	const ownObstacles = [srcRect, dstRect].filter(Boolean) as Rect[]
	const shrunkOwnObstacles = [input.sourceRect, input.targetRect]
		.filter((r): r is Rect => Boolean(r))
		.map((r) => inflateRect(r, -1))
	const intermediateObstacles = (input.obstacles ?? []).map((r) => inflateRect(r, 6))
	const allObstacles = [...ownObstacles, ...intermediateObstacles]

	// User manually placed waypoints — respect them cleanly in orthogonal order
	if (waypoints.length > 0) {
		const raw: Point[] = [start]
		let prev = start
		let horiz = isHorizontalSide(startSide) ?? Math.abs(waypoints[0].x - start.x) >= Math.abs(waypoints[0].y - start.y)
		for (const wp of waypoints) {
			raw.push(...connectTwoPointsOrtho(prev, wp, horiz).slice(1))
			prev = wp
			horiz = !horiz
		}
		raw.push(...connectTwoPointsOrtho(prev, end, horiz).slice(1))
		return dedupeOrthogonal(raw)
	}

	const sNorm = startSide ? getSideNormal(startSide) : null
	const eNorm = endSide ? getSideNormal(endSide) : null

	const p1 = sNorm
		? { x: start.x + sNorm.x * EXIT_MARGIN, y: start.y + sNorm.y * EXIT_MARGIN }
		: start
	const p2 = eNorm
		? { x: end.x + eNorm.x * EXIT_MARGIN, y: end.y + eNorm.y * EXIT_MARGIN }
		: end

	const startHoriz = isHorizontalSide(startSide) ?? Math.abs(end.x - start.x) >= Math.abs(end.y - start.y)
	const endHoriz = isHorizontalSide(endSide) ?? startHoriz

	// Candidate clean routes
	const candidates: Point[][] = []

	// 1. Midpoint split (3-segment Z/S shape when parallel sides)
	if (startHoriz && endHoriz) {
		const midX = (p1.x + p2.x) / 2
		candidates.push(dedupeOrthogonal([start, p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2, end]))
	} else if (!startHoriz && !endHoriz) {
		const midY = (p1.y + p2.y) / 2
		candidates.push(dedupeOrthogonal([start, p1, { x: p1.x, y: midY }, { x: p2.x, y: midY }, p2, end]))
	}

	// 2. Clean 2-segment L-shapes through exit points
	candidates.push(dedupeOrthogonal([start, p1, { x: p2.x, y: p1.y }, p2, end]))
	candidates.push(dedupeOrthogonal([start, p1, { x: p1.x, y: p2.y }, p2, end]))

	// 3. Direct midpoint without exit margin (when facing cleanly & close)
	const midXDirect = (start.x + end.x) / 2
	const midYDirect = (start.y + end.y) / 2
	if (startHoriz && endHoriz) {
		candidates.push(dedupeOrthogonal([start, { x: midXDirect, y: start.y }, { x: midXDirect, y: end.y }, end]))
	} else if (!startHoriz && !endHoriz) {
		candidates.push(dedupeOrthogonal([start, { x: start.x, y: midYDirect }, { x: end.x, y: midYDirect }, end]))
	}

	// 4. Around-the-box detour candidates (handles back-routing around source/target shapes)
	const avoidBounds = ownObstacles.length
		? {
				minX: Math.min(...ownObstacles.map((r) => r.x), p1.x, p2.x) - 18,
				maxX: Math.max(...ownObstacles.map((r) => r.x + r.width), p1.x, p2.x) + 18,
				minY: Math.min(...ownObstacles.map((r) => r.y), p1.y, p2.y) - 18,
				maxY: Math.max(...ownObstacles.map((r) => r.y + r.height), p1.y, p2.y) + 18,
			}
		: null

	if (avoidBounds) {
		for (const y of [avoidBounds.minY, avoidBounds.maxY]) {
			candidates.push(
				dedupeOrthogonal([
					start,
					p1,
					{ x: p1.x, y },
					{ x: p2.x, y },
					p2,
					end,
				]),
			)
		}
		for (const x of [avoidBounds.minX, avoidBounds.maxX]) {
			candidates.push(
				dedupeOrthogonal([
					start,
					p1,
					{ x, y: p1.y },
					{ x, y: p2.y },
					p2,
					end,
				]),
			)
		}
	}

	// Score candidates: strongly penalize crossing source/target, moderately penalize other obstacles, prefer fewer bends & shorter length
	let bestPts = candidates[0]
	let bestScore = Infinity

	for (const pts of candidates) {
		if (pts.length < 2) continue
		let score = manhattanLength(pts) + (pts.length - 2) * 35
		// Penalize entering wrong direction on first/last segment
		if (sNorm && pts.length >= 2) {
			const dx = pts[1].x - pts[0].x
			const dy = pts[1].y - pts[0].y
			if (dx * sNorm.x + dy * sNorm.y < -0.5) score += 2000
		}
		if (eNorm && pts.length >= 2) {
			const last = pts[pts.length - 1]
			const prev = pts[pts.length - 2]
			const dx = last.x - prev.x
			const dy = last.y - prev.y
			if (dx * -eNorm.x + dy * -eNorm.y < -0.5) score += 2000
		}
		// Check collisions without falsely penalizing 2-point straight facing segments
		// against source/target OBSTACLE_PAD margins.
		if (pathHitsAnyRect(pts, shrunkOwnObstacles)) {
			score += 12000
		} else if (pathHitsAnyRect(pts, intermediateObstacles)) {
			score += 4000
		} else if (pts.length > 2) {
			const inner = pts.slice(1, -1)
			if (inner.length >= 2) {
				if (pathHitsAnyRect(inner, ownObstacles)) score += 12000
				else if (pathHitsAnyRect(inner, allObstacles)) score += 4000
			}
		}
		if (score < bestScore) {
			bestScore = score
			bestPts = pts
		}
	}

	return bestPts
}

function buildRoundedOrthoPath(
	points: Point[],
	cornerRadius: number,
	jumpOverSegments: Segment[],
): string {
	if (points.length === 0) return ''
	if (points.length === 1) return `M${points[0].x} ${points[0].y}`

	let d = `M${points[0].x} ${points[0].y}`

	for (let i = 0; i < points.length - 1; i++) {
		const a = points[i]
		const b = points[i + 1]
		const isFirst = i === 0
		const isLast = i === points.length - 2

		const dx = b.x - a.x
		const dy = b.y - a.y
		const segLen = Math.hypot(dx, dy)
		const isHoriz = Math.abs(dy) < 0.5

		const rStart = !isFirst && cornerRadius > 0 ? Math.min(cornerRadius, segLen / 2) : 0
		const rEnd = !isLast && cornerRadius > 0 ? Math.min(cornerRadius, segLen / 2) : 0

		const ux = segLen > 0 ? dx / segLen : 0
		const uy = segLen > 0 ? dy / segLen : 0

		const segStart = { x: a.x + ux * rStart, y: a.y + uy * rStart }
		const segEnd = { x: b.x - ux * rEnd, y: b.y - uy * rEnd }

		if (rStart > 0) {
			d += ` Q${a.x} ${a.y} ${segStart.x} ${segStart.y}`
		}

		// Optional line jump-over bridges on horizontal segments crossing vertical segments
		if (isHoriz && jumpOverSegments.length > 0 && Math.abs(segEnd.x - segStart.x) > BRIDGE_RADIUS * 2.5) {
			const minX = Math.min(segStart.x, segEnd.x)
			const maxX = Math.max(segStart.x, segEnd.x)
			const y = segStart.y
			const crossings: number[] = []
			for (const other of jumpOverSegments) {
				if (other.horizontal) continue
				const ox = other.a.x
				const oMinY = Math.min(other.a.y, other.b.y)
				const oMaxY = Math.max(other.a.y, other.b.y)
				if (ox > minX + BRIDGE_RADIUS && ox < maxX - BRIDGE_RADIUS && y > oMinY + 2 && y < oMaxY - 2) {
					if (!crossings.some((cx) => Math.abs(cx - ox) < BRIDGE_RADIUS * 2)) {
						crossings.push(ox)
					}
				}
			}
			const dir = segEnd.x >= segStart.x ? 1 : -1
			crossings.sort((c1, c2) => (c1 - c2) * dir)
			for (const cx of crossings) {
				d += ` L${cx - BRIDGE_RADIUS * dir} ${y}`
				d += ` A${BRIDGE_RADIUS} ${BRIDGE_RADIUS} 0 0 ${dir > 0 ? 1 : 0} ${cx + BRIDGE_RADIUS * dir} ${y}`
			}
		}

		d += ` L${segEnd.x} ${segEnd.y}`
	}

	return d
}

function buildCurvedPath(input: RouteInput): { d: string; points: Point[] } {
	const { start, end, startSide, endSide, startRotation = 0, endRotation = 0, waypoints = [] } = input
	if (waypoints.length > 0) {
		const pts = [start, ...waypoints, end]
		// Catmull-Rom / quadratic smoothing through waypoints
		let d = `M${pts[0].x} ${pts[0].y}`
		for (let i = 1; i < pts.length - 1; i++) {
			const midX = (pts[i].x + pts[i + 1].x) / 2
			const midY = (pts[i].y + pts[i + 1].y) / 2
			d += ` Q${pts[i].x} ${pts[i].y} ${midX} ${midY}`
		}
		const last = pts[pts.length - 1]
		d += ` L${last.x} ${last.y}`
		return { d, points: pts }
	}

	const dist = Math.hypot(end.x - start.x, end.y - start.y)
	const tension = Math.max(40, Math.min(180, dist * 0.45))

	const sDir = startSide
		? getSideNormal(startSide, startRotation)
		: Math.abs(end.x - start.x) >= Math.abs(end.y - start.y)
			? { x: end.x >= start.x ? 1 : -1, y: 0 }
			: { x: 0, y: end.y >= start.y ? 1 : -1 }

	const eDir = endSide
		? getSideNormal(endSide, endRotation)
		: Math.abs(end.x - start.x) >= Math.abs(end.y - start.y)
			? { x: end.x >= start.x ? -1 : 1, y: 0 }
			: { x: 0, y: end.y >= start.y ? -1 : 1 }

	const cp1 = { x: start.x + sDir.x * tension, y: start.y + sDir.y * tension }
	const cp2 = { x: end.x + eDir.x * tension, y: end.y + eDir.y * tension }

	const d = `M${start.x} ${start.y} C${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${end.x} ${end.y}`
	// Sample curve into polyline points for label midpoint calculation
	const samples: Point[] = []
	const steps = 16
	for (let i = 0; i <= steps; i++) {
		const t = i / steps
		const mt = 1 - t
		samples.push({
			x:
				mt * mt * mt * start.x +
				3 * mt * mt * t * cp1.x +
				3 * mt * t * t * cp2.x +
				t * t * t * end.x,
			y:
				mt * mt * mt * start.y +
				3 * mt * mt * t * cp1.y +
				3 * mt * t * t * cp2.y +
				t * t * t * end.y,
		})
	}
	return { d, points: samples }
}

export function extractSegments(points: Point[]): Segment[] {
	const segs: Segment[] = []
	for (let i = 0; i < points.length - 1; i++) {
		const a = points[i]
		const b = points[i + 1]
		segs.push({
			a,
			b,
			horizontal: Math.abs(b.y - a.y) < 0.5,
		})
	}
	return segs
}

export function routeConnector(input: RouteInput): RouteResult {
	if (input.routing === 'curved') {
		const { d, points } = buildCurvedPath(input)
		return {
			points,
			d,
			segments: extractSegments(points),
			bendHandles: [],
		}
	}

	if (input.routing === 'elbow') {
		const points = buildElbowPoints(input)
		const segments = extractSegments(points)
		const d = buildRoundedOrthoPath(
			points,
			input.cornerRadius ?? 8,
			input.jumpOverSegments ?? [],
		)
		const bendHandles: RouteResult['bendHandles'] = []
		// Offer drag handles on interior segments longer than 28px
		for (let i = 1; i < segments.length - 1; i++) {
			const seg = segments[i]
			const len = Math.hypot(seg.b.x - seg.a.x, seg.b.y - seg.a.y)
			if (len < 28) continue
			bendHandles.push({
				index: i,
				point: { x: (seg.a.x + seg.b.x) / 2, y: (seg.a.y + seg.b.y) / 2 },
				orientation: seg.horizontal ? 'horizontal' : 'vertical',
			})
		}
		return { points, d, segments, bendHandles }
	}

	// Straight (supports optional waypoints)
	const points = [input.start, ...(input.waypoints ?? []), input.end]
	const d = points
		.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`)
		.join(' ')
	return {
		points,
		d,
		segments: extractSegments(points),
		bendHandles: [],
	}
}

export function getPointAlongPolyline(points: Point[], t = 0.5): Point {
	if (points.length === 0) return { x: 0, y: 0 }
	if (points.length === 1) return { ...points[0] }

	const lengths: number[] = []
	let total = 0
	for (let i = 0; i < points.length - 1; i++) {
		const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y)
		lengths.push(len)
		total += len
	}
	if (total < 0.01) return { ...points[0] }

	const target = Math.max(0, Math.min(1, t)) * total
	let acc = 0
	for (let i = 0; i < lengths.length; i++) {
		if (acc + lengths[i] >= target) {
			const localT = lengths[i] > 0 ? (target - acc) / lengths[i] : 0
			return {
				x: points[i].x + (points[i + 1].x - points[i].x) * localT,
				y: points[i].y + (points[i + 1].y - points[i].y) * localT,
			}
		}
		acc += lengths[i]
	}
	return { ...points[points.length - 1] }
}
