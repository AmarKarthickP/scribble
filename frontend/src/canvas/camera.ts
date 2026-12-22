import type { CameraState, GridSettings, Point, Rect } from './types'

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 4.0
export const ZOOM_PRESETS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]

export function clampZoom(zoom: number): number {
	return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(zoom.toFixed(4))))
}

export function screenToWorld(
	screen: Point,
	camera: CameraState,
	containerRect?: Pick<DOMRect, 'left' | 'top'>,
): Point {
	const ox = containerRect?.left ?? 0
	const oy = containerRect?.top ?? 0
	return {
		x: (screen.x - ox - camera.panX) / camera.zoom,
		y: (screen.y - oy - camera.panY) / camera.zoom,
	}
}

export function worldToScreen(
	world: Point,
	camera: CameraState,
	containerRect?: Pick<DOMRect, 'left' | 'top'>,
): Point {
	const ox = containerRect?.left ?? 0
	const oy = containerRect?.top ?? 0
	return {
		x: world.x * camera.zoom + camera.panX + ox,
		y: world.y * camera.zoom + camera.panY + oy,
	}
}

/**
 * Zooms while keeping the world point under `anchorScreen` fixed on screen.
 */
export function zoomAtPoint(
	camera: CameraState,
	anchorScreen: Point,
	targetZoom: number,
	containerRect?: Pick<DOMRect, 'left' | 'top'>,
): CameraState {
	const nextZoom = clampZoom(targetZoom)
	if (nextZoom === camera.zoom) return { ...camera }
	const ox = containerRect?.left ?? 0
	const oy = containerRect?.top ?? 0
	const localX = anchorScreen.x - ox
	const localY = anchorScreen.y - oy
	const worldX = (localX - camera.panX) / camera.zoom
	const worldY = (localY - camera.panY) / camera.zoom
	return {
		panX: localX - worldX * nextZoom,
		panY: localY - worldY * nextZoom,
		zoom: nextZoom,
	}
}

export function fitBoundsToViewport(
	bounds: Rect,
	viewportWidth: number,
	viewportHeight: number,
	padding = 72,
): CameraState {
	if (bounds.width <= 0 || bounds.height <= 0) {
		return { panX: 0, panY: 0, zoom: 1 }
	}
	const availW = Math.max(100, viewportWidth - padding * 2)
	const availH = Math.max(100, viewportHeight - padding * 2)
	const zoom = clampZoom(
		Math.min(1.5, availW / bounds.width, availH / bounds.height),
	)
	const cx = bounds.x + bounds.width / 2
	const cy = bounds.y + bounds.height / 2
	return {
		panX: viewportWidth / 2 - cx * zoom,
		panY: viewportHeight / 2 - cy * zoom,
		zoom,
	}
}

export function getViewportWorldRect(
	camera: CameraState,
	viewportWidth: number,
	viewportHeight: number,
	margin = 160,
): Rect {
	const inv = 1 / camera.zoom
	return {
		x: -camera.panX * inv - margin,
		y: -camera.panY * inv - margin,
		width: viewportWidth * inv + margin * 2,
		height: viewportHeight * inv + margin * 2,
	}
}

export function isRectInViewport(rect: Rect, viewportWorld: Rect): boolean {
	return !(
		rect.x + rect.width < viewportWorld.x ||
		rect.x > viewportWorld.x + viewportWorld.width ||
		rect.y + rect.height < viewportWorld.y ||
		rect.y > viewportWorld.y + viewportWorld.height
	)
}

/**
 * Generates CSS background rules so dot/line grid pans and scales accurately with the camera.
 */
export function getGridBackgroundStyle(
	camera: CameraState,
	grid: GridSettings,
): Record<string, string> {
	if (!grid.visible || grid.style === 'none') {
		return { backgroundImage: 'none' }
	}
	let step = grid.size * camera.zoom
	// Keep visual grid comfortable when zoomed far out
	while (step < 12) step *= 2
	while (step > 96) step /= 2

	const posX = ((camera.panX % step) + step) % step
	const posY = ((camera.panY % step) + step) % step

	if (grid.style === 'lines') {
		return {
			backgroundImage:
				'linear-gradient(to right, var(--scribble-grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--scribble-grid-line) 1px, transparent 1px)',
			backgroundSize: `${step}px ${step}px`,
			backgroundPosition: `${posX}px ${posY}px`,
		}
	}

	const dotRadius = Math.max(0.8, Math.min(1.8, 1.15 * Math.sqrt(camera.zoom)))
	return {
		backgroundImage: `radial-gradient(var(--scribble-grid-dot) ${dotRadius}px, transparent ${dotRadius}px)`,
		backgroundSize: `${step}px ${step}px`,
		backgroundPosition: `${posX}px ${posY}px`,
	}
}
