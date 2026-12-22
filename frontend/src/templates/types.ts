import type { SceneDocument } from '@/canvas/types'

export type FlowchartTemplateCategory =
	| 'Engineering'
	| 'Product & Growth'
	| 'Operations'
	| 'Finance & SaaS'
	| 'AI & Automation'
	| 'Sales & CRM'
	| 'Data & Architecture'
	| 'People & HR'

export interface FlowchartTemplatePalette {
	name: string
	accent: string
	/** 4 representative hex fills/accents for UI chips */
	swatches: [string, string, string, string]
}

export interface FlowchartTemplateDefinition {
	id: string
	title: string
	category: FlowchartTemplateCategory
	description: string
	nodeCount: number
	connectorCount: number
	keywords: string[]
	palette: FlowchartTemplatePalette
	buildScene: (title?: string) => SceneDocument
}
