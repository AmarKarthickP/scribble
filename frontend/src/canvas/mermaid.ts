import dagre from '@dagrejs/dagre'
import {
	isBoxItem,
	isConnectorItem,
	type AnchorSide,
	type CanvasItem,
	type ConnectorCanvasItem,
	type SceneDocument,
	type ShapeCanvasItem,
} from '@/canvas/types'
import { DEFAULT_FONT_ID } from '@/text/fonts'

export type MermaidDirection = 'TD' | 'TB' | 'LR' | 'RL' | 'BT'

interface ParsedNode {
	id: string
	label: string
	shapeType: string
	width: number
	height: number
	fill: string
	stroke: string
}

interface ParsedEdge {
	from: string
	to: string
	label?: string
	dash: 'solid' | 'dashed'
	strokeWidth: number
	hasArrow: boolean
}

export interface MermaidParseResult {
	direction: MermaidDirection
	nodes: ParsedNode[]
	edges: ParsedEdge[]
	scene: SceneDocument
}

const NODE_STYLE_MAP: Record<string, { fill: string; stroke: string }> = {
	'flowchart-terminator': { fill: '#dcfce7', stroke: '#16a34a' },
	'flowchart-decision': { fill: '#fef3c7', stroke: '#d97706' },
	'flowchart-database': { fill: '#ede9fe', stroke: '#7c3aed' },
	'basic-ellipse': { fill: '#dbeafe', stroke: '#2563eb' },
	'flowchart-data': { fill: '#e0f2fe', stroke: '#0284c7' },
	'basic-rounded-rectangle': { fill: '#f3f4f6', stroke: '#4b5563' },
	'basic-rectangle': { fill: '#ffffff', stroke: '#374151' },
}

function stripQuotes(value: string): string {
	const trimmed = value.trim()
	if (
		(trimmed.startsWith('"') && trimmed.endsWith('"')) ||
		(trimmed.startsWith("'") && trimmed.endsWith("'"))
	) {
		return trimmed.slice(1, -1)
	}
	return trimmed
}

function parseNodeToken(raw: string): ParsedNode | null {
	const s = raw.trim()
	if (!s) return null

	const patterns: Array<{ regex: RegExp; shapeType: string; w: number; h: number }> = [
		{ regex: /^([A-Za-z0-9_-]+)\s*\(\((.+)\)\)$/, shapeType: 'basic-ellipse', w: 96, h: 96 },
		{ regex: /^([A-Za-z0-9_-]+)\s*\(\[(.+)\]\)$/, shapeType: 'flowchart-terminator', w: 168, h: 64 },
		{ regex: /^([A-Za-z0-9_-]+)\s*\[\((.+)\)\]$/, shapeType: 'flowchart-database', w: 148, h: 86 },
		{ regex: /^([A-Za-z0-9_-]+)\s*\[\/(.+)\/\]$/, shapeType: 'flowchart-data', w: 168, h: 68 },
		{ regex: /^([A-Za-z0-9_-]+)\s*\{(.+)\}$/, shapeType: 'flowchart-decision', w: 156, h: 96 },
		{ regex: /^([A-Za-z0-9_-]+)\s*\((.+)\)$/, shapeType: 'basic-rounded-rectangle', w: 168, h: 68 },
		{ regex: /^([A-Za-z0-9_-]+)\s*\[(.+)\]$/, shapeType: 'basic-rectangle', w: 168, h: 68 },
		{ regex: /^([A-Za-z0-9_-]+)$/, shapeType: 'basic-rounded-rectangle', w: 156, h: 64 },
	]

	for (const p of patterns) {
		const m = s.match(p.regex)
		if (m) {
			const id = m[1]
			const label = stripQuotes(m[2] ?? id)
			const style = NODE_STYLE_MAP[p.shapeType] ?? NODE_STYLE_MAP['basic-rectangle']
			return {
				id,
				label,
				shapeType: p.shapeType,
				width: Math.max(p.w, Math.min(260, label.length * 8 + 44)),
				height: p.h,
				fill: style.fill,
				stroke: style.stroke,
			}
		}
	}
	return null
}

function getSidesForDirection(dir: MermaidDirection): { out: AnchorSide; in: AnchorSide } {
	if (dir === 'LR') return { out: 'right', in: 'left' }
	if (dir === 'RL') return { out: 'left', in: 'right' }
	if (dir === 'BT') return { out: 'top', in: 'bottom' }
	return { out: 'bottom', in: 'top' }
}

export function parseMermaidFlowchart(source: string): MermaidParseResult {
	const lines = source
		.split('\n')
		.map((l) => l.trim())
		.filter((l) => l && !l.startsWith('%%'))

	let direction: MermaidDirection = 'TD'
	const nodeMap = new Map<string, ParsedNode>()
	const edges: ParsedEdge[] = []

	const ensureNode = (token: string): ParsedNode | null => {
		const parsed = parseNodeToken(token)
		if (!parsed) return null
		const existing = nodeMap.get(parsed.id)
		if (!existing) {
			nodeMap.set(parsed.id, parsed)
			return parsed
		}
		// Upgrade bare node reference if richer declaration appears later
		if (existing.label === existing.id && parsed.label !== parsed.id) {
			Object.assign(existing, parsed)
		}
		return existing
	}

	for (const line of lines) {
		const headerMatch = line.match(/^(?:flowchart|graph)\s+(TD|TB|LR|RL|BT)\b/i)
		if (headerMatch) {
			direction = headerMatch[1].toUpperCase() as MermaidDirection
			continue
		}
		if (/^(?:subgraph|end|classDef|class|style|linkStyle)\b/i.test(line)) {
			continue
		}

		// Edge patterns: A -->|label| B, A -- label --> B, A -.-> B, A ==> B, A --- B
		const labeledPipeMatch = line.match(/^(.+?)\s*(-->|-\.->|==>|---)\s*\|([^|]+)\|\s*(.+)$/)
		const labeledInlineMatch = !labeledPipeMatch
			? line.match(/^(.+?)\s*--\s*(.+?)\s*-->\s*(.+)$/)
			: null
		const plainEdgeMatch =
			!labeledPipeMatch && !labeledInlineMatch
				? line.match(/^(.+?)\s*(-->|-\.->|==>|---)\s*(.+)$/)
				: null

		if (labeledPipeMatch) {
			const [, left, op, label, right] = labeledPipeMatch
			const from = ensureNode(left)
			const to = ensureNode(right)
			if (from && to) {
				edges.push({
					from: from.id,
					to: to.id,
					label: label.trim(),
					dash: op === '-.->' ? 'dashed' : 'solid',
					strokeWidth: op === '==>' ? 3 : 1.75,
					hasArrow: op !== '---',
				})
			}
			continue
		}

		if (labeledInlineMatch) {
			const [, left, label, right] = labeledInlineMatch
			const from = ensureNode(left)
			const to = ensureNode(right)
			if (from && to) {
				edges.push({
					from: from.id,
					to: to.id,
					label: label.trim(),
					dash: 'solid',
					strokeWidth: 1.75,
					hasArrow: true,
				})
			}
			continue
		}

		if (plainEdgeMatch) {
			const [, left, op, right] = plainEdgeMatch
			const from = ensureNode(left)
			const to = ensureNode(right)
			if (from && to) {
				edges.push({
					from: from.id,
					to: to.id,
					dash: op === '-.->' ? 'dashed' : 'solid',
					strokeWidth: op === '==>' ? 3 : 1.75,
					hasArrow: op !== '---',
				})
			}
			continue
		}

		ensureNode(line)
	}

	const nodes = Array.from(nodeMap.values())
	const g = new dagre.graphlib.Graph()
	g.setGraph({
		rankdir: direction === 'TD' ? 'TB' : direction,
		nodesep: 56,
		ranksep: 72,
		marginx: 48,
		marginy: 48,
	})
	g.setDefaultEdgeLabel(() => ({}))

	for (const n of nodes) {
		g.setNode(n.id, { width: n.width, height: n.height })
	}
	for (const e of edges) {
		g.setEdge(e.from, e.to)
	}
	if (nodes.length > 0) {
		dagre.layout(g)
	}

	const items: Record<string, CanvasItem> = {}
	const order: string[] = []
	const stamp = Date.now().toString(36)
	const idMap = new Map<string, string>()

	for (const n of nodes) {
		const laid = g.node(n.id) ?? { x: 0, y: 0 }
		const itemId = `mmd-${stamp}-${n.id}`
		idMap.set(n.id, itemId)
		const item: ShapeCanvasItem = {
			id: itemId,
			kind: 'shape',
			shapeType: n.shapeType,
			name: n.label,
			x: Math.round(laid.x - n.width / 2),
			y: Math.round(laid.y - n.height / 2),
			width: n.width,
			height: n.height,
			rotation: 0,
			properties: {
				fill: n.fill,
				stroke: n.stroke,
				strokeWidth: 1.75,
				dash: 'solid',
				shadow: false,
				cornerRadius: 10,
			},
			text: {
				content: n.label,
				verticalAlign: 'center',
				properties: {
					fontSize: 14,
					fontWeight: 500,
					fontFamily: DEFAULT_FONT_ID,
					color: '#171717',
					textAlign: 'center',
					lineHeight: 1.3,
				},
			},
		}
		items[itemId] = item
		order.push(itemId)
	}

	const sides = getSidesForDirection(direction)
	edges.forEach((e, idx) => {
		const srcId = idMap.get(e.from)
		const tgtId = idMap.get(e.to)
		if (!srcId || !tgtId) return
		const srcItem = items[srcId] as ShapeCanvasItem
		const tgtItem = items[tgtId] as ShapeCanvasItem
		const connId = `mmd-edge-${stamp}-${idx}`
		const conn: ConnectorCanvasItem = {
			id: connId,
			kind: 'connector',
			connectorType: 'elbow-arrow',
			routing: 'elbow',
			start: {
				x: srcItem.x + srcItem.width / 2,
				y: srcItem.y + srcItem.height,
				binding: { itemId: srcId, side: sides.out, offset: 0.5 },
			},
			end: {
				x: tgtItem.x + tgtItem.width / 2,
				y: tgtItem.y,
				binding: { itemId: tgtId, side: sides.in, offset: 0.5 },
			},
			waypoints: [],
			label: e.label ? { text: e.label, position: 0.5 } : null,
			properties: {
				stroke: '#4b5563',
				strokeWidth: e.strokeWidth,
				dash: e.dash,
				startMarker: 'none',
				endMarker: e.hasArrow ? 'filled-arrow' : 'none',
				cornerRadius: 8,
			},
		}
		items[connId] = conn
		order.push(connId)
	})

	const scene: SceneDocument = {
		schemaVersion: 2,
		meta: {
			title: 'Mermaid Flowchart',
			theme: 'light',
			grid: { visible: true, snap: true, size: 20, style: 'dots' },
			snapToObjects: true,
			renderMode: 'clean',
		},
		camera: { panX: 0, panY: 0, zoom: 1 },
		items,
		order,
	}

	return { direction, nodes, edges, scene }
}

function escapeMermaidLabel(text: string): string {
	return (text || '').replaceAll('\n', ' ').replaceAll('"', "'").trim()
}

export function exportSceneToMermaid(
	scene: SceneDocument,
	direction: MermaidDirection = 'TD',
): string {
	const lines: string[] = [`flowchart ${direction}`]
	const nodeAlias = new Map<string, string>()
	let counter = 1

	for (const id of scene.order) {
		const item = scene.items[id]
		if (!item || !isBoxItem(item) || item.hidden) continue
		if (item.kind === 'group' || item.kind === 'frame' || item.kind === 'freehand') continue
		const alias = `N${counter++}`
		nodeAlias.set(id, alias)
		const rawLabel =
			item.kind === 'shape'
				? item.text?.content || item.name || alias
				: item.kind === 'text' || item.kind === 'sticky'
					? item.content || item.name || alias
					: item.kind === 'latex'
						? item.expression || 'Formula'
						: item.name || alias
		const label = escapeMermaidLabel(rawLabel)
		if (item.kind === 'shape' && item.shapeType === 'flowchart-decision') {
			lines.push(`    ${alias}{"${label}"}`)
		} else if (item.kind === 'shape' && item.shapeType === 'flowchart-terminator') {
			lines.push(`    ${alias}(["${label}"])`)
		} else if (item.kind === 'shape' && item.shapeType === 'flowchart-database') {
			lines.push(`    ${alias}[("${label}")]`)
		} else if (item.kind === 'shape' && item.shapeType === 'basic-ellipse') {
			lines.push(`    ${alias}(("${label}"))`)
		} else {
			lines.push(`    ${alias}["${label}"]`)
		}
	}

	for (const id of scene.order) {
		const item = scene.items[id]
		if (!item || !isConnectorItem(item) || item.hidden) continue
		const srcId = item.start.binding?.itemId
		const tgtId = item.end.binding?.itemId
		const from = srcId ? nodeAlias.get(srcId) : undefined
		const to = tgtId ? nodeAlias.get(tgtId) : undefined
		if (!from || !to) continue
		const arrow = item.properties.dash === 'dashed' ? '-.->' : '-->'
		const label = item.label?.text ? `|${escapeMermaidLabel(item.label.text)}|` : ''
		lines.push(`    ${from} ${arrow}${label} ${to}`)
	}

	return lines.join('\n')
}
