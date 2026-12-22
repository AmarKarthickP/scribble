import getStroke from 'perfect-freehand'

export function pointsToSvgPath(
	points: Array<[number, number, number]>,
	options: {
		size?: number
		thinning?: number
		smoothing?: number
		streamline?: number
		isHighlighter?: boolean
	} = {},
): string {
	if (points.length === 0) return ''
	const size = options.size ?? 4
	const stroke = getStroke(points, {
		size: options.isHighlighter ? size * 2.8 : size,
		thinning: options.isHighlighter ? 0 : (options.thinning ?? 0.5),
		smoothing: options.smoothing ?? 0.55,
		streamline: options.streamline ?? 0.5,
		simulatePressure: true,
	})
	if (!stroke.length) return ''

	const d = stroke.reduce(
		(acc, [x0, y0], i, arr) => {
			const [x1, y1] = arr[(i + 1) % arr.length]
			acc.push(x0.toFixed(1), y0.toFixed(1), ((x0 + x1) / 2).toFixed(1), ((y0 + y1) / 2).toFixed(1))
			return acc
		},
		['M', ...stroke[0].map((v) => v.toFixed(1)), 'Q'],
	)
	d.push('Z')
	return d.join(' ')
}

export function normalizeFreehandPoints(
	worldPoints: Array<[number, number, number]>,
	padding = 8,
): {
	x: number
	y: number
	width: number
	height: number
	points: Array<[number, number, number]>
} {
	if (worldPoints.length === 0) {
		return { x: 0, y: 0, width: 1, height: 1, points: [] }
	}
	let minX = Infinity
	let minY = Infinity
	let maxX = -Infinity
	let maxY = -Infinity
	for (const [px, py] of worldPoints) {
		if (px < minX) minX = px
		if (py < minY) minY = py
		if (px > maxX) maxX = px
		if (py > maxY) maxY = py
	}
	const originX = minX - padding
	const originY = minY - padding
	const width = Math.max(8, maxX - minX + padding * 2)
	const height = Math.max(8, maxY - minY + padding * 2)
	return {
		x: originX,
		y: originY,
		width,
		height,
		points: worldPoints.map(([px, py, pressure]) => [
			px - originX,
			py - originY,
			pressure,
		]),
	}
}
