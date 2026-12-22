import { getItemAnchorLocal } from '@/canvas/geometry'
import {
	isBoxItem,
	isConnectorItem,
	type AnchorSide,
	type CanvasItem,
	type ConnectorCanvasItem,
	type FrameCanvasItem,
	type SceneDocument,
	type ShapeCanvasItem,
	type TextCanvasItem,
	type ThemeMode,
} from '@/canvas/types'
import { getConnectorByType } from '@/connectors/registry'
import { getShapeByType } from '@/shapes/registry'
import { DEFAULT_FONT_ID } from '@/text/fonts'

export interface TemplateNodeSpec {
	id: string
	shapeType: string
	label: string
	x: number
	y: number
	width: number
	height: number
	fill: string
	stroke: string
	strokeWidth?: number
	textColor?: string
	fontSize?: number
	fontWeight?: number
	cornerRadius?: number
	dash?: 'solid' | 'dashed' | 'dotted'
	shadow?: boolean
	parentId?: string | null
	name?: string
}

export interface TemplateFrameSpec {
	id: string
	label: string
	x: number
	y: number
	width: number
	height: number
	fill?: string
	stroke?: string
	strokeWidth?: number
	cornerRadius?: number
	dashed?: boolean
}

export interface TemplateTextSpec {
	id: string
	content: string
	x: number
	y: number
	width: number
	height: number
	fontSize?: number
	fontWeight?: number
	color?: string
	textAlign?: 'left' | 'center' | 'right'
	parentId?: string | null
}

export interface TemplateConnectorSpec {
	id: string
	from: {
		itemId: string
		side: AnchorSide
		offset?: number
	}
	to: {
		itemId: string
		side: AnchorSide
		offset?: number
	}
	label?: string
	labelPosition?: number
	connectorType?: string
	routing?: 'elbow' | 'straight' | 'curved'
	stroke?: string
	strokeWidth?: number
	dash?: 'solid' | 'dashed' | 'dotted'
	cornerRadius?: number
	labelColor?: string
}

export function makeTemplateFrame(spec: TemplateFrameSpec): FrameCanvasItem {
	return {
		id: spec.id,
		kind: 'frame',
		frameType: 'frame-custom',
		label: spec.label,
		name: spec.label,
		x: Math.round(spec.x),
		y: Math.round(spec.y),
		width: Math.round(spec.width),
		height: Math.round(spec.height),
		rotation: 0,
		opacity: 1,
		clipContent: false,
		properties: {
			fill: spec.fill ?? '#f8fafc',
			stroke: spec.stroke ?? '#cbd5e1',
			strokeWidth: spec.strokeWidth ?? 1.5,
			cornerRadius: spec.cornerRadius ?? 14,
			dashed: spec.dashed ?? true,
		},
	}
}

export function makeTemplateNode(spec: TemplateNodeSpec): ShapeCanvasItem {
	const def = getShapeByType(spec.shapeType)
	const width = Math.round(spec.width)
	const height = Math.round(spec.height)
	return {
		id: spec.id,
		kind: 'shape',
		shapeType: spec.shapeType,
		name: spec.name ?? spec.label,
		x: Math.round(spec.x),
		y: Math.round(spec.y),
		width,
		height,
		rotation: 0,
		opacity: 1,
		parentId: spec.parentId ?? null,
		properties: {
			...(def?.defaultProperties ?? {}),
			fill: spec.fill,
			stroke: spec.stroke,
			strokeWidth: spec.strokeWidth ?? 1.75,
			...(spec.cornerRadius !== undefined ? { cornerRadius: spec.cornerRadius } : {}),
			...(spec.dash ? { dash: spec.dash } : {}),
			...(spec.shadow !== undefined ? { shadow: spec.shadow } : {}),
		},
		text: {
			content: spec.label,
			verticalAlign: 'center',
			properties: {
				fontSize: spec.fontSize ?? 13,
				fontWeight: spec.fontWeight ?? 600,
				fontFamily: DEFAULT_FONT_ID,
				color: spec.textColor ?? '#0f172a',
				textAlign: 'center',
				verticalAlign: 'center',
				lineHeight: 1.3,
			},
		},
	}
}

export function makeTemplateText(spec: TemplateTextSpec): TextCanvasItem {
	return {
		id: spec.id,
		kind: 'text',
		presetType: 'heading',
		name: spec.content,
		content: spec.content,
		x: Math.round(spec.x),
		y: Math.round(spec.y),
		width: Math.round(spec.width),
		height: Math.round(spec.height),
		rotation: 0,
		opacity: 1,
		parentId: spec.parentId ?? null,
		properties: {
			fontSize: spec.fontSize ?? 20,
			fontWeight: spec.fontWeight ?? 700,
			fontFamily: DEFAULT_FONT_ID,
			color: spec.color ?? '#0f172a',
			textAlign: spec.textAlign ?? 'left',
			lineHeight: 1.25,
		},
	}
}

export function makeTemplateConnector(
	spec: TemplateConnectorSpec,
	items: Record<string, CanvasItem>,
): ConnectorCanvasItem {
	const connectorType = spec.connectorType ?? 'connector-elbow-arrow'
	const def = getConnectorByType(connectorType) ?? getConnectorByType('connector-elbow-arrow')!
	const fromItem = items[spec.from.itemId]
	const toItem = items[spec.to.itemId]
	const startOffset = spec.from.offset ?? 0.5
	const endOffset = spec.to.offset ?? 0.5

	const startPt =
		fromItem && isBoxItem(fromItem)
			? getItemAnchorLocal(fromItem, spec.from.side, startOffset)
			: { x: 0, y: 0 }
	const endPt =
		toItem && isBoxItem(toItem)
			? getItemAnchorLocal(toItem, spec.to.side, endOffset)
			: { x: 0, y: 0 }

	return {
		id: spec.id,
		kind: 'connector',
		connectorType,
		name: spec.label ? `Connector (${spec.label})` : def.label,
		routing: spec.routing ?? def.routing,
		start: {
			x: Math.round(startPt.x),
			y: Math.round(startPt.y),
			binding: {
				itemId: spec.from.itemId,
				side: spec.from.side,
				offset: startOffset,
			},
		},
		end: {
			x: Math.round(endPt.x),
			y: Math.round(endPt.y),
			binding: {
				itemId: spec.to.itemId,
				side: spec.to.side,
				offset: endOffset,
			},
		},
		waypoints: [],
		label: spec.label
			? {
					text: spec.label,
					position: spec.labelPosition ?? 0.5,
					...(spec.labelColor ? { style: { color: spec.labelColor } } : {}),
				}
			: null,
		opacity: 1,
		properties: {
			...def.defaultProperties,
			stroke: spec.stroke ?? '#475569',
			strokeWidth: spec.strokeWidth ?? 1.75,
			dash: spec.dash ?? def.defaultProperties.dash,
			cornerRadius: spec.cornerRadius ?? 8,
			jumpOver: false,
		},
	}
}

export function createTemplateScene(config: {
	title: string
	frames?: TemplateFrameSpec[]
	texts?: TemplateTextSpec[]
	nodes: TemplateNodeSpec[]
	connectors: TemplateConnectorSpec[]
}): SceneDocument {
	const items: Record<string, CanvasItem> = {}
	const order: string[] = []

	for (const frameSpec of config.frames ?? []) {
		const frame = makeTemplateFrame(frameSpec)
		items[frame.id] = frame
		order.push(frame.id)
	}

	for (const textSpec of config.texts ?? []) {
		const text = makeTemplateText(textSpec)
		items[text.id] = text
		order.push(text.id)
	}

	for (const nodeSpec of config.nodes) {
		const node = makeTemplateNode(nodeSpec)
		items[node.id] = node
		order.push(node.id)
	}

	for (const connSpec of config.connectors) {
		const conn = makeTemplateConnector(connSpec, items)
		items[conn.id] = conn
		order.push(conn.id)
	}

	return {
		schemaVersion: 2,
		meta: {
			title: config.title,
			theme: 'light',
			grid: {
				visible: true,
				snap: false,
				size: 20,
				style: 'dots',
			},
			snapToObjects: true,
			renderMode: 'clean',
		},
		camera: { panX: 0, panY: 0, zoom: 1 },
		items,
		order,
	}
}

function parseHexRgb(hex: string): [number, number, number] | null {
	const clean = hex.trim().replace(/^#/, '')
	const normalized =
		clean.length === 3
			? clean
					.split('')
					.map((c) => c + c)
					.join('')
			: clean
	if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null
	return [
		Number.parseInt(normalized.slice(0, 2), 16),
		Number.parseInt(normalized.slice(2, 4), 16),
		Number.parseInt(normalized.slice(4, 6), 16),
	]
}

function rgbToHex(r: number, g: number, b: number): string {
	const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
	return (
		'#' +
		[clampByte(r), clampByte(g), clampByte(b)]
			.map((v) => v.toString(16).padStart(2, '0'))
			.join('')
	)
}

function relativeLuminance(hex: string): number | null {
	const rgb = parseHexRgb(hex)
	if (!rgb) return null
	const toLinear = (c: number) => {
		const s = c / 255
		return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
	}
	return 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2])
}

function isNeutralColor(hex: string): boolean {
	const rgb = parseHexRgb(hex)
	if (!rgb) return false
	const max = Math.max(...rgb) / 255
	const min = Math.min(...rgb) / 255
	return max - min < 0.18
}

function lightenHexForDarkMode(hex: string, amount = 0.75): string {
	const rgb = parseHexRgb(hex)
	if (!rgb) return '#f1f5f9'
	const target: [number, number, number] = [248, 250, 252]
	return rgbToHex(
		rgb[0] + (target[0] - rgb[0]) * amount,
		rgb[1] + (target[1] - rgb[1]) * amount,
		rgb[2] + (target[2] - rgb[2]) * amount,
	)
}

/**
 * Adapts light-authored template items for dark canvas backgrounds without mutating input objects.
 */
export function adaptTemplateItemsForTheme(
	items: Record<string, CanvasItem>,
	theme: ThemeMode,
): Record<string, CanvasItem> {
	if (theme !== 'dark') return items
	const adapted: Record<string, CanvasItem> = {}
	for (const [id, raw] of Object.entries(items)) {
		const item = JSON.parse(JSON.stringify(raw)) as CanvasItem
		if (item.kind === 'frame') {
			const fillLum = relativeLuminance(item.properties.fill)
			const strokeLum = relativeLuminance(item.properties.stroke)
			if (fillLum === null || fillLum > 0.5) {
				item.properties.fill = '#18181b'
			}
			if (strokeLum !== null && (strokeLum > 0.65 || strokeLum < 0.1)) {
				item.properties.stroke = '#52525b'
			}
		} else if (item.kind === 'text') {
			const lum = relativeLuminance(item.properties.color)
			if (lum !== null && lum < 0.25) {
				item.properties.color = isNeutralColor(item.properties.color)
					? '#f1f5f9'
					: lightenHexForDarkMode(item.properties.color, 0.76)
			}
		} else if (isConnectorItem(item)) {
			const strokeLum = relativeLuminance(item.properties.stroke)
			if (strokeLum !== null && strokeLum < 0.15) {
				item.properties.stroke = isNeutralColor(item.properties.stroke)
					? '#cbd5e1'
					: lightenHexForDarkMode(item.properties.stroke, 0.45)
			}
			const labelColor = item.label?.style?.color
			if (labelColor && item.label?.style) {
				const labelLum = relativeLuminance(labelColor)
				if (labelLum !== null && labelLum < 0.25) {
					item.label.style.color = isNeutralColor(labelColor)
						? '#f1f5f9'
						: lightenHexForDarkMode(labelColor, 0.72)
				}
			}
		}
		adapted[id] = item
	}
	return adapted
}
