import type { ShapeDefinition, ShapeProperties } from '../types'

const baseProps: ShapeProperties = {
	fill: '#FFFFFF',
	stroke: '#334155',
	strokeWidth: 1.5,
	dash: 'solid',
	shadow: false,
	cornerRadius: 6,
}

export const architectureShapes: ShapeDefinition[] = [
	{
		type: 'uml-class',
		label: 'UML Class',
		category: 'architecture',
		defaultSize: { width: 170, height: 110 },
		defaultProperties: { ...baseProps, fill: '#f8fafc' },
		keywords: ['uml', 'class', 'oop', 'diagram', 'box'],
		getGeometry: ({ width, height, properties }) => {
			const h = height
			const w = width
			const sw = properties.strokeWidth / 2
			return {
				kind: 'path',
				viewBox: `0 0 ${w} ${h}`,
				d: `M${sw} ${sw} H${w - sw} V${h - sw} H${sw} Z M${sw} ${Math.round(h * 0.28)} H${w - sw} M${sw} ${Math.round(h * 0.64)} H${w - sw}`,
			}
		},
	},
	{
		type: 'uml-actor',
		label: 'UML Actor',
		category: 'architecture',
		defaultSize: { width: 64, height: 96 },
		defaultProperties: { ...baseProps, fill: '#f1f5f9' },
		keywords: ['uml', 'actor', 'user', 'person', 'stick'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 64 96',
			d: 'M32 24 A10 10 0 1 1 32 4 A10 10 0 1 1 32 24 M32 24 V58 M14 38 H50 M32 58 L16 88 M32 58 L48 88',
		}),
	},
	{
		type: 'uml-component',
		label: 'UML Component',
		category: 'architecture',
		defaultSize: { width: 160, height: 84 },
		defaultProperties: { ...baseProps, fill: '#eff6ff', stroke: '#2563eb' },
		keywords: ['uml', 'component', 'service', 'module'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 160 84',
			d: 'M18 4 H156 V80 H18 V62 H4 V46 H18 V38 H4 V22 H18 Z M18 22 H30 V38 H18 M18 46 H30 V62 H18',
		}),
	},
	{
		type: 'uml-note',
		label: 'UML Note',
		category: 'architecture',
		defaultSize: { width: 150, height: 90 },
		defaultProperties: { ...baseProps, fill: '#fefce8', stroke: '#ca8a04' },
		keywords: ['uml', 'note', 'comment', 'annotation'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 150 90',
			d: 'M2 2 H126 L148 24 V88 H2 Z M126 2 V24 H148',
		}),
	},
	{
		type: 'erd-entity',
		label: 'ERD Entity',
		category: 'architecture',
		defaultSize: { width: 168, height: 88 },
		defaultProperties: { ...baseProps, fill: '#f5f3ff', stroke: '#7c3aed' },
		keywords: ['erd', 'entity', 'table', 'database', 'doctype'],
		getGeometry: ({ width, height, properties }) => {
			const sw = properties.strokeWidth / 2
			return {
				kind: 'rect',
				width: width - properties.strokeWidth,
				height: height - properties.strokeWidth,
				rx: 4,
				ry: 4,
				...(sw ? {} : {}),
			}
		},
	},
	{
		type: 'erd-weak-entity',
		label: 'ERD Weak Entity',
		category: 'architecture',
		defaultSize: { width: 168, height: 88 },
		defaultProperties: { ...baseProps, fill: '#faf5ff', stroke: '#7c3aed' },
		keywords: ['erd', 'weak', 'entity', 'child', 'table'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 168 88',
			d: 'M2 2 H166 V86 H2 Z M8 8 H160 V80 H8 Z',
		}),
	},
	{
		type: 'bpmn-gateway',
		label: 'BPMN Gateway',
		category: 'architecture',
		defaultSize: { width: 80, height: 80 },
		defaultProperties: { ...baseProps, fill: '#fffbeb', stroke: '#d97706' },
		keywords: ['bpmn', 'gateway', 'exclusive', 'xor', 'decision'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 80 80',
			d: 'M40 4 L76 40 L40 76 L4 40 Z M28 28 L52 52 M52 28 L28 52',
		}),
	},
	{
		type: 'bpmn-event-start',
		label: 'BPMN Start Event',
		category: 'architecture',
		defaultSize: { width: 64, height: 64 },
		defaultProperties: { ...baseProps, fill: '#dcfce7', stroke: '#16a34a', strokeWidth: 2 },
		keywords: ['bpmn', 'start', 'event', 'trigger'],
		getGeometry: ({ width, height, properties }) => ({
			kind: 'circle',
			r: Math.min(width, height) / 2 - properties.strokeWidth / 2,
		}),
	},
	{
		type: 'bpmn-event-end',
		label: 'BPMN End Event',
		category: 'architecture',
		defaultSize: { width: 64, height: 64 },
		defaultProperties: { ...baseProps, fill: '#fee2e2', stroke: '#dc2626', strokeWidth: 4 },
		keywords: ['bpmn', 'end', 'event', 'terminate'],
		getGeometry: ({ width, height, properties }) => ({
			kind: 'circle',
			r: Math.min(width, height) / 2 - properties.strokeWidth / 2,
		}),
	},
	{
		type: 'cloud-server',
		label: 'Cloud Server',
		category: 'architecture',
		defaultSize: { width: 140, height: 84 },
		defaultProperties: { ...baseProps, fill: '#f0f9ff', stroke: '#0284c7' },
		keywords: ['cloud', 'server', 'node', 'api', 'backend'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 140 84',
			d: 'M6 10 H134 V32 H6 Z M6 32 H134 V54 H6 Z M6 54 H134 V76 H6 Z M18 21 H28 M18 43 H28 M18 65 H28',
		}),
	},
	{
		type: 'cloud-queue',
		label: 'Message Queue',
		category: 'architecture',
		defaultSize: { width: 160, height: 64 },
		defaultProperties: { ...baseProps, fill: '#fff7ed', stroke: '#ea580c' },
		keywords: ['cloud', 'queue', 'redis', 'kafka', 'worker', 'bus'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 160 64',
			d: 'M4 8 H156 V56 H4 Z M42 8 V56 M80 8 V56 M118 8 V56',
		}),
	},
	{
		type: 'cloud-storage',
		label: 'Cloud Storage',
		category: 'architecture',
		defaultSize: { width: 130, height: 88 },
		defaultProperties: { ...baseProps, fill: '#ecfdf5', stroke: '#059669' },
		keywords: ['cloud', 'storage', 'bucket', 's3', 'cloud', 'object'],
		getGeometry: () => ({
			kind: 'path',
			viewBox: '0 0 130 88',
			d: 'M32 70 C14 70 4 58 4 44 C4 32 14 22 26 22 C30 10 42 4 56 4 C74 4 88 16 90 32 C94 30 98 30 102 30 C116 30 126 40 126 52 C126 62 118 70 106 70 Z',
		}),
	},
]
