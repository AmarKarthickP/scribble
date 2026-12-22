export type FrameCategory = 'custom' | 'presentation' | 'devices' | 'social'

export type FrameVariant = 'plain' | 'browser' | 'tablet' | 'mobile'

export interface FrameSize {
	width: number
	height: number
}

export interface FrameProperties {
	fill: string
	stroke: string
	strokeWidth: number
	cornerRadius?: number
	dashed?: boolean
}

export interface FrameDefinition {
	type: string
	label: string
	subtitle: string
	category: FrameCategory
	variant?: FrameVariant
	size: FrameSize
	keywords?: string[]
	defaultProperties: FrameProperties
}
