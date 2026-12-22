import { FLOWCHART_TEMPLATES } from './flowcharts'
import { PHASE4_TEMPLATES } from './phase4Templates'
import type { FlowchartTemplateCategory, FlowchartTemplateDefinition } from './types'
import type { SceneDocument } from '@/canvas/types'

const ALL_TEMPLATES: FlowchartTemplateDefinition[] = [
	...FLOWCHART_TEMPLATES,
	...PHASE4_TEMPLATES,
]

export { ALL_TEMPLATES as FLOWCHART_TEMPLATES }

export const flowchartTemplatesById: Record<string, FlowchartTemplateDefinition> =
	Object.fromEntries(ALL_TEMPLATES.map((tpl) => [tpl.id, tpl]))

export function getFlowchartTemplateById(
	id: string,
): FlowchartTemplateDefinition | undefined {
	return flowchartTemplatesById[id]
}

export const flowchartTemplateCategories: FlowchartTemplateCategory[] = Array.from(
	new Set(ALL_TEMPLATES.map((tpl) => tpl.category)),
)

export function buildTemplateScene(id: string, title?: string): SceneDocument | null {
	const tpl = getFlowchartTemplateById(id)
	if (!tpl) return null
	return tpl.buildScene(title ?? tpl.title)
}
