import { pointsToSvgPath } from '@/canvas/ink'
import { getItemBounds, resolveConnectorPoints, unionRects } from '@/canvas/geometry'
import { getPointAlongPolyline, routeConnector } from '@/canvas/router'
import {
	isBoxItem,
	isConnectorItem,
	type CanvasItem,
	type ConnectorCanvasItem,
	type FrameCanvasItem,
	type Rect,
	type SceneDocument,
	type ShapeCanvasItem,
	type TextCanvasItem,
	type ThemeMode,
} from '@/canvas/types'
import { getShapeByType } from '@/shapes/registry'
import { resolveFontFamily } from '@/text/fonts'

export type ExportFormat = 'svg' | 'png' | 'pdf' | 'json'

export interface ExportSvgOptions {
	padding?: number
	background?: boolean
	theme?: ThemeMode
}

export interface ExportPngOptions extends ExportSvgOptions {
	scale?: 1 | 2 | 3
}

export interface ExportPdfOptions extends ExportSvgOptions {
	mode?: 'fit' | 'frames'
}

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;')
}

function dashArray(dash: string | undefined): string | undefined {
	if (dash === 'dashed') return '6 4'
	if (dash === 'dotted') return '1.5 4'
	return undefined
}

function connectorDashArray(dash: string | undefined): string | undefined {
	if (dash === 'dashed') return '7 5'
	if (dash === 'dotted') return '2 5'
	return undefined
}

function markerId(type: string, color: string): string {
	const safeColor = color.replace(/[^a-zA-Z0-9]/g, '')
	return `scribble-m-${type}-${safeColor}`
}

export function sanitizeFilename(title: string): string {
	const cleaned = (title || 'untitled')
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9-_]+/g, '-')
		.replace(/^-+|-+$/g, '')
	return cleaned || 'untitled'
}

function getSceneBounds(scene: SceneDocument, padding: number): Rect {
	const rects: Rect[] = []
	for (const id of scene.order) {
		const item = scene.items[id]
		if (!item || item.hidden || item.kind === 'group') continue
		const bounds = getItemBounds(item, scene.items)
		if (bounds) rects.push(bounds)
	}
	const combined = unionRects(rects)
	if (!combined) {
		return { x: 0, y: 0, width: 800, height: 600 }
	}
	return {
		x: combined.x - padding,
		y: combined.y - padding,
		width: Math.max(1, combined.width + padding * 2),
		height: Math.max(1, combined.height + padding * 2),
	}
}

function renderWrappedTextSvg(
	text: string,
	x: number,
	y: number,
	width: number,
	height: number,
	opts: {
		fontSize: number
		fontWeight: number | string
		fontFamily: string
		color: string
		textAlign?: 'left' | 'center' | 'right'
		verticalAlign?: 'top' | 'center' | 'bottom'
		lineHeight?: number
	},
): string {
	if (!text) return ''
	const fontSize = opts.fontSize || 14
	const lineHeightPx = fontSize * (opts.lineHeight || 1.35)
	const approxCharWidth = fontSize * 0.56
	const maxCharsPerLine = Math.max(1, Math.floor(Math.max(16, width) / approxCharWidth))

	const lines: string[] = []
	for (const rawParagraph of text.split('\n')) {
		if (!rawParagraph) {
			lines.push('')
			continue
		}
		const words = rawParagraph.split(/\s+/)
		let current = ''
		for (const word of words) {
			if (!current) {
				current = word
			} else if ((current + ' ' + word).length <= maxCharsPerLine) {
				current += ' ' + word
			} else {
				lines.push(current)
				current = word
			}
		}
		if (current) lines.push(current)
	}

	const totalHeight = lines.length * lineHeightPx
	const vAlign = opts.verticalAlign ?? 'top'
	let startY = y + fontSize * 0.85
	if (vAlign === 'center') {
		startY = y + (height - totalHeight) / 2 + fontSize * 0.85
	} else if (vAlign === 'bottom') {
		startY = y + height - totalHeight + fontSize * 0.85
	}

	const align = opts.textAlign ?? 'left'
	let anchorX = x
	let textAnchor = 'start'
	if (align === 'center') {
		anchorX = x + width / 2
		textAnchor = 'middle'
	} else if (align === 'right') {
		anchorX = x + width
		textAnchor = 'end'
	}

	const family = escapeXml(resolveFontFamily(opts.fontFamily))
	const tspans = lines
		.map(
			(line, idx) =>
				`<tspan x="${anchorX.toFixed(1)}" y="${(startY + idx * lineHeightPx).toFixed(1)}">${escapeXml(line || ' ')}</tspan>`,
		)
		.join('')

	return `<text font-family="${family}" font-size="${fontSize}" font-weight="${opts.fontWeight}" fill="${escapeXml(opts.color)}" text-anchor="${textAnchor}">${tspans}</text>`
}

function renderFrameSvg(item: FrameCanvasItem, theme: ThemeMode): string {
	const opacity = item.opacity ?? 1
	const fill = item.properties.fill || (theme === 'dark' ? '#1c1c1c' : '#ffffff')
	const stroke = item.properties.stroke || (theme === 'dark' ? '#3a3a3a' : '#d4d4d4')
	const sw = item.properties.strokeWidth ?? 1
	const r = item.properties.cornerRadius ?? 8
	const labelColor = theme === 'dark' ? '#a3a3a3' : '#737373'
	const transform = item.rotation
		? ` transform="rotate(${item.rotation} ${(item.x + item.width / 2).toFixed(1)} ${(item.y + item.height / 2).toFixed(1)})"`
		: ''
	return [
		`<g opacity="${opacity}"${transform}>`,
		`<text x="${item.x.toFixed(1)}" y="${(item.y - 6).toFixed(1)}" font-family="'Inter', ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="500" fill="${labelColor}">${escapeXml(item.label || 'Frame')}</text>`,
		`<rect x="${item.x.toFixed(1)}" y="${item.y.toFixed(1)}" width="${item.width.toFixed(1)}" height="${item.height.toFixed(1)}" rx="${r}" ry="${r}" fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" />`,
		`</g>`,
	].join('')
}

function renderShapeSvg(item: ShapeCanvasItem): string {
	const def = getShapeByType(item.shapeType)
	if (!def) return ''
	const props = { ...def.defaultProperties, ...item.properties }
	const g = def.getGeometry?.({
		width: item.width,
		height: item.height,
		properties: props,
	})
	if (!g) return ''

	const sw = props.strokeWidth ?? 1.5
	const half = sw / 2
	const dash = dashArray(props.dash)
	const dashAttr = dash ? ` stroke-dasharray="${dash}"` : ''
	const opacity = item.opacity ?? 1
	const cx = item.x + item.width / 2
	const cy = item.y + item.height / 2
	const transform = item.rotation
		? ` transform="translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) rotate(${item.rotation} ${(item.width / 2).toFixed(1)} ${(item.height / 2).toFixed(1)})"`
		: ` transform="translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)})"`

	let shapeEl = ''
	if (g.kind === 'rect') {
		shapeEl = `<rect x="${half}" y="${half}" width="${g.width}" height="${g.height}" rx="${g.rx}" ry="${g.ry}" fill="${escapeXml(props.fill)}" stroke="${escapeXml(props.stroke)}" stroke-width="${sw}"${dashAttr} stroke-linejoin="round" />`
	} else if (g.kind === 'circle') {
		shapeEl = `<circle cx="${g.r + half}" cy="${g.r + half}" r="${g.r}" fill="${escapeXml(props.fill)}" stroke="${escapeXml(props.stroke)}" stroke-width="${sw}"${dashAttr} />`
	} else if (g.kind === 'ellipse') {
		shapeEl = `<ellipse cx="${g.rx + half}" cy="${g.ry + half}" rx="${g.rx}" ry="${g.ry}" fill="${escapeXml(props.fill)}" stroke="${escapeXml(props.stroke)}" stroke-width="${sw}"${dashAttr} />`
	} else if (g.kind === 'polygon') {
		shapeEl = `<polygon points="${escapeXml(g.points)}" transform="translate(${half}, ${half})" fill="${escapeXml(props.fill)}" stroke="${escapeXml(props.stroke)}" stroke-width="${sw}"${dashAttr} stroke-linejoin="round" />`
	} else if (g.kind === 'path') {
		const vbParts = g.viewBox.split(/\s+/).map(Number)
		const vbW = vbParts[2] || item.width
		const vbH = vbParts[3] || item.height
		const sx = item.width / vbW
		const sy = item.height / vbH
		shapeEl = `<g transform="scale(${sx.toFixed(4)}, ${sy.toFixed(4)})"><path d="${escapeXml(g.d)}" fill="${escapeXml(props.fill)}" stroke="${escapeXml(props.stroke)}" stroke-width="${sw}"${dashAttr} stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" /></g>`
	}

	let textEl = ''
	if (item.text?.content) {
		const pad = 10
		const tp = item.text.properties
		textEl = renderWrappedTextSvg(
			item.text.content,
			pad,
			pad,
			Math.max(0, item.width - pad * 2),
			Math.max(0, item.height - pad * 2),
			{
				fontSize: tp.fontSize ?? 14,
				fontWeight: tp.fontWeight ?? 500,
				fontFamily: tp.fontFamily ?? 'inter',
				color: tp.color ?? '#171717',
				textAlign: tp.textAlign ?? 'center',
				verticalAlign: item.text.verticalAlign ?? 'center',
				lineHeight: tp.lineHeight ?? 1.35,
			},
		)
	}

	void cx
	void cy
	return `<g opacity="${opacity}"${transform}>${shapeEl}${textEl}</g>`
}

function renderTextSvg(item: TextCanvasItem): string {
	const opacity = item.opacity ?? 1
	const tp = item.properties
	const transform = item.rotation
		? ` transform="rotate(${item.rotation} ${(item.x + item.width / 2).toFixed(1)} ${(item.y + item.height / 2).toFixed(1)})"`
		: ''
	const content = renderWrappedTextSvg(item.content || '', item.x, item.y, item.width, item.height, {
		fontSize: tp.fontSize ?? 16,
		fontWeight: tp.fontWeight ?? 400,
		fontFamily: tp.fontFamily ?? 'inter',
		color: tp.color ?? '#171717',
		textAlign: tp.textAlign ?? 'left',
		verticalAlign: 'top',
		lineHeight: tp.lineHeight ?? 1.4,
	})
	return `<g opacity="${opacity}"${transform}>${content}</g>`
}

function buildMarkerDef(type: string, color: string, bgFill: string): string {
	const id = markerId(type, color)
	const safeColor = escapeXml(color)
	if (type === 'arrow') {
		return `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M2 1.5L8.5 5L2 8.5" fill="none" stroke="${safeColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></marker>`
	}
	if (type === 'filled-arrow') {
		return `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M1.5 1.5L8.5 5L1.5 8.5Z" fill="${safeColor}" /></marker>`
	}
	if (type === 'circle') {
		return `<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto" markerUnits="strokeWidth"><circle cx="5" cy="5" r="3.2" fill="${escapeXml(bgFill)}" stroke="${safeColor}" stroke-width="1.5" /></marker>`
	}
	if (type === 'diamond') {
		return `<marker id="${id}" viewBox="0 0 12 10" refX="6" refY="5" markerWidth="6.5" markerHeight="5.5" orient="auto" markerUnits="strokeWidth"><path d="M1 5L6 1.5L11 5L6 8.5Z" fill="${escapeXml(bgFill)}" stroke="${safeColor}" stroke-width="1.5" stroke-linejoin="round" /></marker>`
	}
	return ''
}

function renderConnectorSvg(
	item: ConnectorCanvasItem,
	items: Record<string, CanvasItem>,
	theme: ThemeMode,
	markers: Map<string, { type: string; color: string }>,
): string {
	const resolved = resolveConnectorPoints(item, items)
	const src = item.start.binding ? items[item.start.binding.itemId] : null
	const tgt = item.end.binding ? items[item.end.binding.itemId] : null
	const sourceRect = src && isBoxItem(src) ? { x: src.x, y: src.y, width: src.width, height: src.height } : null
	const targetRect = tgt && isBoxItem(tgt) ? { x: tgt.x, y: tgt.y, width: tgt.width, height: tgt.height } : null

	const route = routeConnector({
		routing: item.routing ?? 'straight',
		start: resolved.start,
		end: resolved.end,
		startSide: resolved.startSide,
		endSide: resolved.endSide,
		startRotation: src && isBoxItem(src) ? src.rotation : 0,
		endRotation: tgt && isBoxItem(tgt) ? tgt.rotation : 0,
		waypoints: item.waypoints,
		sourceRect,
		targetRect,
		cornerRadius: item.properties.cornerRadius ?? 8,
	})

	const color = item.properties.stroke || (theme === 'dark' ? '#d4d4d4' : '#383838')
	const sw = item.properties.strokeWidth ?? 1.75
	const dash = connectorDashArray(item.properties.dash)
	const dashAttr = dash ? ` stroke-dasharray="${dash}"` : ''
	const startM = item.properties.startMarker
	const endM = item.properties.endMarker

	let startAttr = ''
	if (startM && startM !== 'none') {
		const id = markerId(startM, color)
		markers.set(id, { type: startM, color })
		startAttr = ` marker-start="url(#${id})"`
	}
	let endAttr = ''
	if (endM && endM !== 'none') {
		const id = markerId(endM, color)
		markers.set(id, { type: endM, color })
		endAttr = ` marker-end="url(#${id})"`
	}

	const labelParts: string[] = []
	if (item.label?.text) {
		const pt = getPointAlongPolyline(route.points, item.label.position ?? 0.5)
		const fontSize = item.label.style?.fontSize ?? 12
		const estW = Math.max(24, item.label.text.length * fontSize * 0.62 + 12)
		const estH = fontSize + 8
		const bg = theme === 'dark' ? '#171717' : '#ffffff'
		const fg = item.label.style?.color || (theme === 'dark' ? '#f5f5f5' : '#171717')
		labelParts.push(
			`<rect x="${(pt.x - estW / 2).toFixed(1)}" y="${(pt.y - estH / 2).toFixed(1)}" width="${estW.toFixed(1)}" height="${estH.toFixed(1)}" rx="4" fill="${escapeXml(bg)}" />`,
		)
		labelParts.push(
			`<text x="${pt.x.toFixed(1)}" y="${(pt.y + fontSize * 0.35).toFixed(1)}" font-family="'Inter', ui-sans-serif, system-ui, sans-serif" font-size="${fontSize}" font-weight="500" fill="${escapeXml(fg)}" text-anchor="middle">${escapeXml(item.label.text)}</text>`,
		)
	}

	const opacity = item.opacity ?? 1
	return `<g opacity="${opacity}"><path d="${escapeXml(route.d)}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}"${dashAttr} stroke-linecap="round" stroke-linejoin="round"${startAttr}${endAttr} />${labelParts.join('')}</g>`
}

export function exportSceneToSvg(
	scene: SceneDocument,
	options: ExportSvgOptions = {},
): string {
	const padding = options.padding ?? 48
	const theme: ThemeMode = options.theme ?? scene.meta.theme ?? 'light'
	const includeBackground = options.background ?? true
	const bgFill = theme === 'dark' ? '#121212' : '#f8f8f8'
	const markerFill = theme === 'dark' ? '#121212' : '#ffffff'

	const bounds = getSceneBounds(scene, padding)
	const markers = new Map<string, { type: string; color: string }>()

	const framesSvg: string[] = []
	const boxesSvg: string[] = []
	const connectorsSvg: string[] = []

	for (const id of scene.order) {
		const item = scene.items[id]
		if (!item || item.hidden) continue
		if (item.kind === 'frame') {
			framesSvg.push(renderFrameSvg(item, theme))
		} else if (item.kind === 'shape') {
			boxesSvg.push(renderShapeSvg(item))
		} else if (item.kind === 'text') {
			boxesSvg.push(renderTextSvg(item))
		} else if (item.kind === 'sticky') {
			const pad = 12
			const textEl = renderWrappedTextSvg(
				item.content || '',
				item.x + pad,
				item.y + pad,
				Math.max(0, item.width - pad * 2),
				Math.max(0, item.height - pad * 2),
				{
					fontSize: item.fontSize ?? 14,
					fontWeight: 400,
					fontFamily: 'inter',
					color: item.textColor || '#1f2937',
					textAlign: 'left',
					verticalAlign: 'top',
					lineHeight: 1.45,
				},
			)
			boxesSvg.push(
				`<g opacity="${item.opacity ?? 1}"><rect x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}" rx="8" fill="${escapeXml(item.color)}" stroke="#00000018" stroke-width="1" />${textEl}</g>`,
			)
		} else if (item.kind === 'freehand') {
			const d = pointsToSvgPath(item.points, {
				size: item.size,
				isHighlighter: item.isHighlighter,
			})
			if (d) {
				boxesSvg.push(
					`<g opacity="${item.opacity ?? 1}" transform="translate(${item.x}, ${item.y})"><path d="${escapeXml(d)}" fill="${escapeXml(item.stroke)}" /></g>`,
				)
			}
		} else if (item.kind === 'image') {
			boxesSvg.push(
				`<g opacity="${item.opacity ?? 1}"><image href="${escapeXml(item.src)}" x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}" preserveAspectRatio="xMidYMid meet" /></g>`,
			)
		} else if (item.kind === 'latex') {
			const textEl = renderWrappedTextSvg(
				item.expression || '',
				item.x + 8,
				item.y + 8,
				Math.max(0, item.width - 16),
				Math.max(0, item.height - 16),
				{
					fontSize: Math.max(14, item.fontSize ?? 20),
					fontWeight: 500,
					fontFamily: 'serif',
					color: item.color || (theme === 'dark' ? '#f5f5f5' : '#171717'),
					textAlign: 'center',
					verticalAlign: 'center',
				},
			)
			boxesSvg.push(`<g opacity="${item.opacity ?? 1}">${textEl}</g>`)
		} else if (isConnectorItem(item)) {
			connectorsSvg.push(renderConnectorSvg(item, scene.items, theme, markers))
		}
	}

	const defs =
		markers.size > 0
			? `<defs>${Array.from(markers.values())
					.map((m) => buildMarkerDef(m.type, m.color, markerFill))
					.join('')}</defs>`
			: ''

	const bgRect = includeBackground
		? `<rect x="${bounds.x.toFixed(1)}" y="${bounds.y.toFixed(1)}" width="${bounds.width.toFixed(1)}" height="${bounds.height.toFixed(1)}" fill="${bgFill}" />`
		: ''

	return [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.x.toFixed(1)} ${bounds.y.toFixed(1)} ${bounds.width.toFixed(1)} ${bounds.height.toFixed(1)}" width="${Math.round(bounds.width)}" height="${Math.round(bounds.height)}">`,
		defs,
		bgRect,
		framesSvg.join(''),
		boxesSvg.join(''),
		connectorsSvg.join(''),
		`</svg>`,
	].join('')
}

function triggerDownload(blob: Blob, filename: string): void {
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.download = filename
	document.body.appendChild(link)
	link.click()
	document.body.removeChild(link)
	setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadSvg(scene: SceneDocument, options: ExportSvgOptions = {}): void {
	const svg = exportSceneToSvg(scene, options)
	const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
	triggerDownload(blob, `${sanitizeFilename(scene.meta.title)}.svg`)
}

export async function exportSceneToPngBlob(
	scene: SceneDocument,
	options: ExportPngOptions = {},
): Promise<Blob> {
	const scale = options.scale ?? 2
	const svg = exportSceneToSvg(scene, options)
	const parser = new DOMParser()
	const doc = parser.parseFromString(svg, 'image/svg+xml')
	const svgEl = doc.documentElement
	const width = Math.max(1, Number(svgEl.getAttribute('width')) || 800)
	const height = Math.max(1, Number(svgEl.getAttribute('height')) || 600)

	const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
	const url = URL.createObjectURL(svgBlob)
	try {
		const img = await new Promise<HTMLImageElement>((resolve, reject) => {
			const el = new Image()
			el.onload = () => resolve(el)
			el.onerror = () => reject(new Error('Failed to rasterize SVG'))
			el.src = url
		})
		const canvas = document.createElement('canvas')
		canvas.width = Math.round(width * scale)
		canvas.height = Math.round(height * scale)
		const ctx = canvas.getContext('2d')
		if (!ctx) throw new Error('Canvas 2D context unavailable')
		ctx.scale(scale, scale)
		ctx.drawImage(img, 0, 0, width, height)
		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, 'image/png'),
		)
		if (!blob) throw new Error('PNG encoding failed')
		return blob
	} finally {
		URL.revokeObjectURL(url)
	}
}

export async function downloadPng(
	scene: SceneDocument,
	options: ExportPngOptions = {},
): Promise<void> {
	const blob = await exportSceneToPngBlob(scene, options)
	triggerDownload(blob, `${sanitizeFilename(scene.meta.title)}.png`)
}

export function downloadJson(scene: SceneDocument): void {
	const json = JSON.stringify(scene, null, 2)
	const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
	triggerDownload(blob, `${sanitizeFilename(scene.meta.title)}.scribble.json`)
}

export async function copyPngToClipboard(
	scene: SceneDocument,
	options: ExportPngOptions = {},
): Promise<void> {
	const blob = await exportSceneToPngBlob(scene, options)
	await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

export function exportSceneToPdf(
	scene: SceneDocument,
	options: ExportPdfOptions = {},
): boolean {
	const mode = options.mode ?? 'fit'
	const theme: ThemeMode = options.theme ?? scene.meta.theme ?? 'light'
	const bgColor = options.background === false ? '#ffffff' : theme === 'dark' ? '#121212' : '#f8f8f8'
	const pages: string[] = []

	if (mode === 'frames') {
		const frameIds = scene.order.filter((id) => {
			const item = scene.items[id]
			return item && item.kind === 'frame' && !item.hidden
		})
		if (frameIds.length > 0) {
			for (const fid of frameIds) {
				const frame = scene.items[fid] as FrameCanvasItem
				const pad = options.padding ?? 24
				const bounds: Rect = {
					x: frame.x - pad,
					y: frame.y - pad,
					width: Math.max(1, frame.width + pad * 2),
					height: Math.max(1, frame.height + pad * 2),
				}
				const svg = exportSceneToSvg(scene, {
					...options,
					theme,
					padding: pad,
				}).replace(
					/viewBox="[^"]+"/,
					`viewBox="${bounds.x.toFixed(1)} ${bounds.y.toFixed(1)} ${bounds.width.toFixed(1)} ${bounds.height.toFixed(1)}"`,
				)
				pages.push(`<section class="page">${svg}</section>`)
			}
		}
	}

	if (pages.length === 0) {
		const svg = exportSceneToSvg(scene, { ...options, theme })
		pages.push(`<section class="page">${svg}</section>`)
	}

	const win = window.open('', '_blank', 'width=1024,height=768')
	if (!win) return false
	win.document.open()
	win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeXml(scene.meta.title || 'Scribble Export')}</title>
<style>
  @page { margin: 12mm; }
  html, body { margin: 0; padding: 0; background: ${bgColor}; }
  .page {
    width: 100%;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    page-break-after: always;
    break-after: page;
  }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .page svg { max-width: 100%; max-height: 100%; width: auto; height: auto; }
  @media print {
    .page { height: auto; min-height: 92vh; }
  }
</style>
</head>
<body>${pages.join('')}
<script>window.addEventListener('load', () => { setTimeout(() => { window.print(); }, 180); });</script>
</body>
</html>`)
	win.document.close()
	return true
}

export function importSceneFromJson(raw: string): SceneDocument {
	const parsed = JSON.parse(raw) as Partial<SceneDocument>
	if (
		!parsed ||
		parsed.schemaVersion !== 2 ||
		typeof parsed.items !== 'object' ||
		parsed.items === null ||
		!Array.isArray(parsed.order)
	) {
		throw new Error('Invalid Scribble JSON file. Expected schemaVersion 2 scene document.')
	}
	return {
		schemaVersion: 2,
		meta: {
			title: parsed.meta?.title || 'Imported Space',
			theme: parsed.meta?.theme === 'dark' ? 'dark' : 'light',
			grid: {
				visible: parsed.meta?.grid?.visible ?? true,
				snap: parsed.meta?.grid?.snap ?? true,
				size: parsed.meta?.grid?.size ?? 20,
				style:
					parsed.meta?.grid?.style === 'lines' || parsed.meta?.grid?.style === 'none'
						? parsed.meta.grid.style
						: 'dots',
			},
			snapToObjects: parsed.meta?.snapToObjects ?? true,
			renderMode: parsed.meta?.renderMode === 'sketch' ? 'sketch' : 'clean',
		},
		camera: {
			panX: parsed.camera?.panX ?? 0,
			panY: parsed.camera?.panY ?? 0,
			zoom: parsed.camera?.zoom ?? 1,
		},
		items: parsed.items as Record<string, CanvasItem>,
		order: parsed.order,
	}
}
