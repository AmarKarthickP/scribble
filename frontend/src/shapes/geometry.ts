function formatPoint(x: number, y: number): string {
	return `${x.toFixed(2)},${y.toFixed(2)}`
}

export function regularPolygonPoints(
	width: number,
	height: number,
	sides: number,
): string {
	const count = Math.max(3, Math.round(sides))
	const cx = width / 2
	const cy = height / 2
	const rx = width / 2
	const ry = height / 2

	return Array.from({ length: count }, (_, i) => {
		const angle = (2 * Math.PI * i) / count - Math.PI / 2
		return formatPoint(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle))
	}).join(' ')
}

export function starPoints(
	width: number,
	height: number,
	points: number,
	innerRatio = 0.42,
): string {
	const count = Math.max(3, Math.round(points))
	const cx = width / 2
	const cy = height / 2
	const outerRx = width / 2
	const outerRy = height / 2
	const innerRx = outerRx * innerRatio
	const innerRy = outerRy * innerRatio

	return Array.from({ length: count * 2 }, (_, i) => {
		const isOuter = i % 2 === 0
		const rx = isOuter ? outerRx : innerRx
		const ry = isOuter ? outerRy : innerRy
		const angle = (Math.PI * i) / count - Math.PI / 2
		return formatPoint(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle))
	}).join(' ')
}

export function trianglePoints(width: number, height: number): string {
	return [
		formatPoint(width / 2, 0),
		formatPoint(width, height),
		formatPoint(0, height),
	].join(' ')
}

export function invertedTrianglePoints(width: number, height: number): string {
	return [
		formatPoint(0, 0),
		formatPoint(width, 0),
		formatPoint(width / 2, height),
	].join(' ')
}

export function diamondPoints(width: number, height: number): string {
	return [
		formatPoint(width / 2, 0),
		formatPoint(width, height / 2),
		formatPoint(width / 2, height),
		formatPoint(0, height / 2),
	].join(' ')
}

export function parallelogramPoints(
	width: number,
	height: number,
	skewRatio = 0.2,
): string {
	const skew = width * skewRatio
	return [
		formatPoint(skew, 0),
		formatPoint(width, 0),
		formatPoint(width - skew, height),
		formatPoint(0, height),
	].join(' ')
}

export function trapezoidPoints(
	width: number,
	height: number,
	insetRatio = 0.18,
): string {
	const inset = width * insetRatio
	return [
		formatPoint(inset, 0),
		formatPoint(width - inset, 0),
		formatPoint(width, height),
		formatPoint(0, height),
	].join(' ')
}

export function crossPoints(width: number, height: number): string {
	const x1 = width * 0.34
	const x2 = width * 0.66
	const y1 = height * 0.34
	const y2 = height * 0.66

	return [
		formatPoint(x1, 0),
		formatPoint(x2, 0),
		formatPoint(x2, y1),
		formatPoint(width, y1),
		formatPoint(width, y2),
		formatPoint(x2, y2),
		formatPoint(x2, height),
		formatPoint(x1, height),
		formatPoint(x1, y2),
		formatPoint(0, y2),
		formatPoint(0, y1),
		formatPoint(x1, y1),
	].join(' ')
}
