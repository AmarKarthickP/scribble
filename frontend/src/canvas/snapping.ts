import type { Rect } from './types'

export interface GuideLine {
	orientation: 'vertical' | 'horizontal'
	position: number
	start: number
	end: number
	kind: 'align' | 'center' | 'spacing'
	label?: string
}

export interface SnapOptions {
	gridEnabled: boolean
	gridSize: number
	snapToObjects: boolean
	threshold?: number
}

export interface MoveSnapResult {
	dx: number
	dy: number
	guides: GuideLine[]
}

export function snapToGrid(value: number, gridSize: number): number {
	return Math.round(value / gridSize) * gridSize
}

export function computeMoveSnap(
	moving: Rect,
	candidates: Rect[],
	options: SnapOptions,
): MoveSnapResult {
	const threshold = options.threshold ?? 6
	const guides: GuideLine[] = []
	let bestDx: number | null = null
	let bestDxAbs = threshold + 0.01
	let bestXGuide: GuideLine | null = null

	let bestDy: number | null = null
	let bestDyAbs = threshold + 0.01
	let bestYGuide: GuideLine | null = null

	if (options.snapToObjects && candidates.length > 0) {
		const mLeft = moving.x
		const mMidX = moving.x + moving.width / 2
		const mRight = moving.x + moving.width

		const mTop = moving.y
		const mMidY = moving.y + moving.height / 2
		const mBottom = moving.y + moving.height

		const mXs: Array<{ val: number; isCenter: boolean }> = [
			{ val: mLeft, isCenter: false },
			{ val: mMidX, isCenter: true },
			{ val: mRight, isCenter: false },
		]
		const mYs: Array<{ val: number; isCenter: boolean }> = [
			{ val: mTop, isCenter: false },
			{ val: mMidY, isCenter: true },
			{ val: mBottom, isCenter: false },
		]

		for (const c of candidates) {
			const cXs: Array<{ val: number; isCenter: boolean }> = [
				{ val: c.x, isCenter: false },
				{ val: c.x + c.width / 2, isCenter: true },
				{ val: c.x + c.width, isCenter: false },
			]
			const cYs: Array<{ val: number; isCenter: boolean }> = [
				{ val: c.y, isCenter: false },
				{ val: c.y + c.height / 2, isCenter: true },
				{ val: c.y + c.height, isCenter: false },
			]

			for (const mx of mXs) {
				for (const cx of cXs) {
					const delta = cx.val - mx.val
					const abs = Math.abs(delta)
					if (abs < bestDxAbs) {
						bestDxAbs = abs
						bestDx = delta
						bestXGuide = {
							orientation: 'vertical',
							position: cx.val,
							start: Math.min(moving.y, c.y) - 16,
							end: Math.max(moving.y + moving.height, c.y + c.height) + 16,
							kind: mx.isCenter && cx.isCenter ? 'center' : 'align',
						}
					}
				}
			}

			for (const my of mYs) {
				for (const cy of cYs) {
					const delta = cy.val - my.val
					const abs = Math.abs(delta)
					if (abs < bestDyAbs) {
						bestDyAbs = abs
						bestDy = delta
						bestYGuide = {
							orientation: 'horizontal',
							position: cy.val,
							start: Math.min(moving.x, c.x) - 16,
							end: Math.max(moving.x + moving.width, c.x + c.width) + 16,
							kind: my.isCenter && cy.isCenter ? 'center' : 'align',
						}
					}
				}
			}
		}

		// Equal horizontal spacing detector (if no direct edge snap won)
		if (bestDx === null && candidates.length >= 2) {
			const rowCandidates = candidates
				.filter((c) => {
					const overlapY = Math.min(moving.y + moving.height, c.y + c.height) - Math.max(moving.y, c.y)
					return overlapY > 0
				})
				.sort((a, b) => a.x - b.x)

			for (let i = 0; i < rowCandidates.length - 1; i++) {
				const a = rowCandidates[i]
				const b = rowCandidates[i + 1]
				const gap = b.x - (a.x + a.width)
				if (gap <= 4) continue
				// Test moving right after `b`
				const idealRight = b.x + b.width + gap
				const diffRight = idealRight - moving.x
				if (Math.abs(diffRight) <= threshold && Math.abs(diffRight) < bestDxAbs) {
					bestDxAbs = Math.abs(diffRight)
					bestDx = diffRight
					const midY = moving.y + moving.height / 2
					guides.push(
						{
							orientation: 'horizontal',
							position: midY,
							start: a.x + a.width,
							end: b.x,
							kind: 'spacing',
							label: `${Math.round(gap)}`,
						},
						{
							orientation: 'horizontal',
							position: midY,
							start: b.x + b.width,
							end: idealRight,
							kind: 'spacing',
							label: `${Math.round(gap)}`,
						},
					)
				}
				// Test moving between `a` and `b`
				const betweenSpace = b.x - (a.x + a.width)
				if (betweenSpace > moving.width + 8) {
					const idealCenter = a.x + a.width + (betweenSpace - moving.width) / 2
					const diffMid = idealCenter - moving.x
					if (Math.abs(diffMid) <= threshold && Math.abs(diffMid) < bestDxAbs) {
						bestDxAbs = Math.abs(diffMid)
						bestDx = diffMid
						const eachGap = (betweenSpace - moving.width) / 2
						const midY = moving.y + moving.height / 2
						guides.push(
							{
								orientation: 'horizontal',
								position: midY,
								start: a.x + a.width,
								end: idealCenter,
								kind: 'spacing',
								label: `${Math.round(eachGap)}`,
							},
							{
								orientation: 'horizontal',
								position: midY,
								start: idealCenter + moving.width,
								end: b.x,
								kind: 'spacing',
								label: `${Math.round(eachGap)}`,
							},
						)
					}
				}
			}
		}

		// Equal vertical spacing detector
		if (bestDy === null && candidates.length >= 2) {
			const colCandidates = candidates
				.filter((c) => {
					const overlapX = Math.min(moving.x + moving.width, c.x + c.width) - Math.max(moving.x, c.x)
					return overlapX > 0
				})
				.sort((a, b) => a.y - b.y)

			for (let i = 0; i < colCandidates.length - 1; i++) {
				const a = colCandidates[i]
				const b = colCandidates[i + 1]
				const gap = b.y - (a.y + a.height)
				if (gap <= 4) continue
				const idealBelow = b.y + b.height + gap
				const diffBelow = idealBelow - moving.y
				if (Math.abs(diffBelow) <= threshold && Math.abs(diffBelow) < bestDyAbs) {
					bestDyAbs = Math.abs(diffBelow)
					bestDy = diffBelow
					const midX = moving.x + moving.width / 2
					guides.push(
						{
							orientation: 'vertical',
							position: midX,
							start: a.y + a.height,
							end: b.y,
							kind: 'spacing',
							label: `${Math.round(gap)}`,
						},
						{
							orientation: 'vertical',
							position: midX,
							start: b.y + b.height,
							end: idealBelow,
							kind: 'spacing',
							label: `${Math.round(gap)}`,
						},
					)
				}
			}
		}
	}

	let dx = bestDx ?? 0
	let dy = bestDy ?? 0

	if (bestXGuide) guides.push(bestXGuide)
	if (bestYGuide) guides.push(bestYGuide)

	if (options.gridEnabled) {
		if (bestDx === null) {
			dx = snapToGrid(moving.x, options.gridSize) - moving.x
		}
		if (bestDy === null) {
			dy = snapToGrid(moving.y, options.gridSize) - moving.y
		}
	}

	return { dx, dy, guides }
}
