import type { ShapeDefinition, ShapeProperties } from '../types'

const DEFAULT_STYLE: ShapeProperties = {
	fill: '#FFFFFF',
	stroke: 'currentColor',
	strokeWidth: 1.5,
}

export const equationShapes: ShapeDefinition[] = [
	{
		type: 'equation-plus',
		label: 'Plus',
		category: 'equation',
		keywords: ['add', 'math', 'equation', '+'],
		defaultSize: { width: 100, height: 100 },
		defaultProperties: { ...DEFAULT_STYLE },
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 100 100',
			d: 'M36 10H64V36H90V64H64V90H36V64H10V36H36V10Z',
		}),
	},
	{
		type: 'equation-minus',
		label: 'Minus',
		category: 'equation',
		keywords: ['subtract', 'dash', 'math', 'equation', '-'],
		defaultSize: { width: 100, height: 100 },
		defaultProperties: { ...DEFAULT_STYLE },
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 100 100',
			d: 'M10 38H90V62H10V38Z',
		}),
	},
	{
		type: 'equation-multiply',
		label: 'Multiply',
		category: 'equation',
		keywords: ['times', 'cross', 'math', 'equation', 'x'],
		defaultSize: { width: 100, height: 100 },
		defaultProperties: { ...DEFAULT_STYLE },
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 100 100',
			d: 'M26 10L50 34L74 10L90 26L66 50L90 74L74 90L50 66L26 90L10 74L34 50L10 26L26 10Z',
		}),
	},
	{
		type: 'equation-divide',
		label: 'Divide',
		category: 'equation',
		keywords: ['division', 'slash', 'math', 'equation'],
		defaultSize: { width: 100, height: 100 },
		defaultProperties: { ...DEFAULT_STYLE },
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 100 100',
			d: 'M10 39H90V61H10V39ZM50 8A11 11 0 1 0 50 30A11 11 0 1 0 50 8ZM50 70A11 11 0 1 0 50 92A11 11 0 1 0 50 70Z',
		}),
	},
	{
		type: 'equation-equal',
		label: 'Equal',
		category: 'equation',
		keywords: ['equals', 'same', 'math', 'equation', '='],
		defaultSize: { width: 100, height: 100 },
		defaultProperties: { ...DEFAULT_STYLE },
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 100 100',
			d: 'M10 22H90V44H10V22ZM10 56H90V78H10V56Z',
		}),
	},
	{
		type: 'equation-not-equal',
		label: 'Not Equal',
		category: 'equation',
		keywords: ['inequal', 'math', 'equation', '!='],
		defaultSize: { width: 100, height: 100 },
		defaultProperties: { ...DEFAULT_STYLE },
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 100 100',
			d: 'M57 8L73 14L67 28H90V45H60L55 55H90V72H48L43 92L27 86L32 72H10V55H38L43 45H10V28H49L57 8Z',
		}),
	},
]
