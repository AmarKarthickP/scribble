import type {
	ConnectorCategory,
	ConnectorDefinition,
	ConnectorProperties,
} from './types'

const BASE_CONNECTOR: ConnectorProperties = {
	stroke: 'currentColor',
	strokeWidth: 1.5,
	dash: 'solid',
	startMarker: 'none',
	endMarker: 'none',
}

export const connectorCategories: { id: ConnectorCategory; label: string }[] = [
	{ id: 'lines', label: 'Lines' },
	{ id: 'straight', label: 'Straight' },
	{ id: 'elbow', label: 'Elbow' },
	{ id: 'curved', label: 'Curved' },
]

export const connectors: ConnectorDefinition[] = [
	// Lines
	{
		type: 'line-straight',
		label: 'Line',
		category: 'lines',
		routing: 'straight',
		keywords: ['line', 'straight', 'solid'],
		defaultProperties: { ...BASE_CONNECTOR },
	},
	{
		type: 'line-dashed',
		label: 'Dashed Line',
		category: 'lines',
		routing: 'straight',
		keywords: ['line', 'dash', 'dashed'],
		defaultProperties: { ...BASE_CONNECTOR, dash: 'dashed' },
	},
	{
		type: 'line-dotted',
		label: 'Dotted Line',
		category: 'lines',
		routing: 'straight',
		keywords: ['line', 'dot', 'dotted'],
		defaultProperties: { ...BASE_CONNECTOR, dash: 'dotted' },
	},
	{
		type: 'line-elbow',
		label: 'Elbow Line',
		category: 'lines',
		routing: 'elbow',
		keywords: ['line', 'elbow', 'step', 'orthogonal'],
		defaultProperties: { ...BASE_CONNECTOR },
	},
	{
		type: 'line-curved',
		label: 'Curved Line',
		category: 'lines',
		routing: 'curved',
		keywords: ['line', 'curve', 'bezier'],
		defaultProperties: { ...BASE_CONNECTOR },
	},

	// Straight arrows
	{
		type: 'connector-straight-arrow',
		label: 'Straight Arrow',
		category: 'straight',
		routing: 'straight',
		keywords: ['arrow', 'straight'],
		defaultProperties: { ...BASE_CONNECTOR, endMarker: 'arrow' },
	},
	{
		type: 'connector-straight-filled',
		label: 'Straight Filled Arrow',
		category: 'straight',
		routing: 'straight',
		keywords: ['arrow', 'straight', 'filled', 'solid'],
		defaultProperties: { ...BASE_CONNECTOR, endMarker: 'filled-arrow' },
	},
	{
		type: 'connector-straight-double',
		label: 'Straight Double Arrow',
		category: 'straight',
		routing: 'straight',
		keywords: ['arrow', 'straight', 'double', 'both'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'arrow',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-straight-dashed',
		label: 'Straight Dashed Arrow',
		category: 'straight',
		routing: 'straight',
		keywords: ['arrow', 'straight', 'dashed'],
		defaultProperties: {
			...BASE_CONNECTOR,
			dash: 'dashed',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-straight-dot',
		label: 'Straight Dot Arrow',
		category: 'straight',
		routing: 'straight',
		keywords: ['arrow', 'straight', 'circle', 'dot'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'circle',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-straight-diamond',
		label: 'Straight Diamond Arrow',
		category: 'straight',
		routing: 'straight',
		keywords: ['arrow', 'straight', 'diamond', 'uml'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'diamond',
			endMarker: 'arrow',
		},
	},

	// Elbow arrows
	{
		type: 'connector-elbow-arrow',
		label: 'Elbow Arrow',
		category: 'elbow',
		routing: 'elbow',
		keywords: ['arrow', 'elbow', 'step', 'orthogonal'],
		defaultProperties: { ...BASE_CONNECTOR, endMarker: 'arrow' },
	},
	{
		type: 'connector-elbow-filled',
		label: 'Elbow Filled Arrow',
		category: 'elbow',
		routing: 'elbow',
		keywords: ['arrow', 'elbow', 'filled', 'solid'],
		defaultProperties: { ...BASE_CONNECTOR, endMarker: 'filled-arrow' },
	},
	{
		type: 'connector-elbow-double',
		label: 'Elbow Double Arrow',
		category: 'elbow',
		routing: 'elbow',
		keywords: ['arrow', 'elbow', 'double', 'both'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'arrow',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-elbow-dashed',
		label: 'Elbow Dashed Arrow',
		category: 'elbow',
		routing: 'elbow',
		keywords: ['arrow', 'elbow', 'dashed'],
		defaultProperties: {
			...BASE_CONNECTOR,
			dash: 'dashed',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-elbow-dot',
		label: 'Elbow Dot Arrow',
		category: 'elbow',
		routing: 'elbow',
		keywords: ['arrow', 'elbow', 'circle', 'dot'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'circle',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-elbow-diamond',
		label: 'Elbow Diamond Arrow',
		category: 'elbow',
		routing: 'elbow',
		keywords: ['arrow', 'elbow', 'diamond', 'uml'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'diamond',
			endMarker: 'arrow',
		},
	},

	// Curved arrows
	{
		type: 'connector-curved-arrow',
		label: 'Curved Arrow',
		category: 'curved',
		routing: 'curved',
		keywords: ['arrow', 'curved', 'bezier'],
		defaultProperties: { ...BASE_CONNECTOR, endMarker: 'arrow' },
	},
	{
		type: 'connector-curved-filled',
		label: 'Curved Filled Arrow',
		category: 'curved',
		routing: 'curved',
		keywords: ['arrow', 'curved', 'filled', 'solid'],
		defaultProperties: { ...BASE_CONNECTOR, endMarker: 'filled-arrow' },
	},
	{
		type: 'connector-curved-double',
		label: 'Curved Double Arrow',
		category: 'curved',
		routing: 'curved',
		keywords: ['arrow', 'curved', 'double', 'both'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'arrow',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-curved-dashed',
		label: 'Curved Dashed Arrow',
		category: 'curved',
		routing: 'curved',
		keywords: ['arrow', 'curved', 'dashed'],
		defaultProperties: {
			...BASE_CONNECTOR,
			dash: 'dashed',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-curved-dot',
		label: 'Curved Dot Arrow',
		category: 'curved',
		routing: 'curved',
		keywords: ['arrow', 'curved', 'circle', 'dot'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'circle',
			endMarker: 'arrow',
		},
	},
	{
		type: 'connector-curved-diamond',
		label: 'Curved Diamond Arrow',
		category: 'curved',
		routing: 'curved',
		keywords: ['arrow', 'curved', 'diamond', 'uml'],
		defaultProperties: {
			...BASE_CONNECTOR,
			startMarker: 'diamond',
			endMarker: 'arrow',
		},
	},
]

export const connectorsByType: Record<string, ConnectorDefinition> =
	Object.fromEntries(connectors.map((c) => [c.type, c]))

export function getConnectorByType(
	type: string,
): ConnectorDefinition | undefined {
	return connectorsByType[type]
}

export { default as ConnectorRenderer } from './ConnectorRenderer.vue'
export * from './types'
