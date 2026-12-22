import { architectureShapes } from './categories/architecture'
import { basicShapes } from './categories/basic'
import { blockArrowShapes } from './categories/blockArrows'
import { equationShapes } from './categories/equation'
import { flowchartShapes } from './categories/flowchart'
import type { ShapeCategory, ShapeDefinition } from './types'

export const shapeCategories: { id: ShapeCategory; label: string }[] = [
	{ id: 'basic', label: 'Basic' },
	{ id: 'block-arrows', label: 'Block Arrows' },
	{ id: 'flowchart', label: 'Flow Charts' },
	{ id: 'architecture', label: 'UML / ERD / BPMN' },
	{ id: 'equation', label: 'Equation' },
]

export const shapes: ShapeDefinition[] = [
	...basicShapes,
	...blockArrowShapes,
	...flowchartShapes,
	...architectureShapes,
	...equationShapes,
]

export const shapesByType: Record<string, ShapeDefinition> = Object.fromEntries(
	shapes.map((shape) => [shape.type, shape]),
)

export function getShapeByType(type: string): ShapeDefinition | undefined {
	return shapesByType[type]
}

export function getShapesByCategory(category: ShapeCategory): ShapeDefinition[] {
	return shapes.filter((shape) => shape.category === category)
}

export { default as ShapeRenderer } from './ShapeRenderer.vue'
export * from './types'
