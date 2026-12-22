export type ConnectorCategory = 'lines' | 'straight' | 'elbow' | 'curved'

export type ConnectorRouting = 'straight' | 'elbow' | 'curved'

export type ConnectorMarker = 'none' | 'arrow' | 'filled-arrow' | 'circle' | 'diamond'

export type ConnectorDash = 'solid' | 'dashed' | 'dotted'

export interface ConnectorProperties {
	stroke: string
	strokeWidth: number
	dash: ConnectorDash
	startMarker: ConnectorMarker
	endMarker: ConnectorMarker
	cornerRadius?: number
	jumpOver?: boolean
}

export interface ConnectorDefinition {
	type: string
	label: string
	category: ConnectorCategory
	routing: ConnectorRouting
	keywords?: string[]
	defaultProperties: ConnectorProperties
}
