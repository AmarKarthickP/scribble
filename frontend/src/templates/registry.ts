import { FLOWCHART_TEMPLATES } from './flowcharts'
import type { FlowchartTemplateCategory, FlowchartTemplateDefinition } from './types'
import type { SceneDocument } from '@/canvas/types'

export { FLOWCHART_TEMPLATES }

export const flowchartTemplatesById: Record<string, FlowchartTemplateDefinition> =
	Object.fromEntries(FLOWCHART_TEMPLATES.map((tpl) => [tpl.id, tpl]))

export function getFlowchartTemplateById(
	id: string,
): FlowchartTemplateDefinition | undefined {
	return flowchartTemplatesById[id]
}

export const flowchartTemplateCategories: FlowchartTemplateCategory[] = Array.from(
	new Set(FLOWCHART_TEMPLATES.map((tpl) => tpl.category)),
)

export function buildTemplateScene(id: string, title?: string): SceneDocument | null {
	const tpl = getFlowchartTemplateById(id)
	if (!tpl) return null
	return tpl.buildScene(title ?? tpl.title)
}
