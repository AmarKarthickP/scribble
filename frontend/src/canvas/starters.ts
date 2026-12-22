import { buildTemplateScene } from '@/templates/registry'
import type { SceneDocument } from './types'

export type StarterId = 'blank' | 'flowchart' | 'approval'

export function buildTemplateOrStarterScene(id: string, title: string): SceneDocument {
	if (id === 'blank' || id === 'flowchart' || id === 'approval') {
		return buildStarterScene(id, title)
	}
	return buildTemplateScene(id, title) ?? buildStarterScene('blank', title)
}

function baseMeta(title: string): SceneDocument['meta'] {
	return {
		title,
		theme: 'light',
		grid: { visible: true, snap: false, size: 20, style: 'dots' },
		snapToObjects: true,
		renderMode: 'clean',
	}
}

function shapeText(content: string) {
	return {
		content,
		verticalAlign: 'center' as const,
		properties: {
			fontSize: 14,
			fontWeight: 500,
			fontFamily: 'inter',
			color: '#171717',
			textAlign: 'center' as const,
			verticalAlign: 'center' as const,
			lineHeight: 1.35,
		},
	}
}

export function buildStarterScene(starter: StarterId, title: string): SceneDocument {
	if (starter === 'flowchart') {
		return {
			schemaVersion: 2,
			meta: baseMeta(title),
			camera: { panX: 0, panY: 0, zoom: 1 },
			items: {
				's-start': {
					id: 's-start',
					kind: 'shape',
					shapeType: 'flowchart-terminator',
					name: 'Start',
					x: 520,
					y: 120,
					width: 140,
					height: 60,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#dcfce7', stroke: '#16a34a', strokeWidth: 1.5 },
					text: shapeText('Start'),
				},
				's-step': {
					id: 's-step',
					kind: 'shape',
					shapeType: 'flowchart-process',
					name: 'Process',
					x: 510,
					y: 250,
					width: 160,
					height: 76,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#ffffff', stroke: '#1f2937', strokeWidth: 1.5, cornerRadius: 8 },
					text: shapeText('Collect Input'),
				},
				's-dec': {
					id: 's-dec',
					kind: 'shape',
					shapeType: 'flowchart-decision',
					name: 'Decision',
					x: 520,
					y: 400,
					width: 140,
					height: 110,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#fef9c3', stroke: '#ca8a04', strokeWidth: 1.5 },
					text: shapeText('Valid?'),
				},
				's-end': {
					id: 's-end',
					kind: 'shape',
					shapeType: 'flowchart-terminator',
					name: 'Done',
					x: 760,
					y: 425,
					width: 140,
					height: 60,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#dbeafe', stroke: '#2563eb', strokeWidth: 1.5 },
					text: shapeText('Done'),
				},
				'c-1': {
					id: 'c-1',
					kind: 'connector',
					connectorType: 'connector-elbow-arrow',
					routing: 'elbow',
					start: { x: 590, y: 180, binding: { itemId: 's-start', side: 'bottom', offset: 0.5 } },
					end: { x: 590, y: 250, binding: { itemId: 's-step', side: 'top', offset: 0.5 } },
					waypoints: [],
					label: null,
					opacity: 1,
					properties: { stroke: '#374151', strokeWidth: 1.5, dash: 'solid', startMarker: 'none', endMarker: 'arrow', cornerRadius: 8 },
				},
				'c-2': {
					id: 'c-2',
					kind: 'connector',
					connectorType: 'connector-elbow-arrow',
					routing: 'elbow',
					start: { x: 590, y: 326, binding: { itemId: 's-step', side: 'bottom', offset: 0.5 } },
					end: { x: 590, y: 400, binding: { itemId: 's-dec', side: 'top', offset: 0.5 } },
					waypoints: [],
					label: null,
					opacity: 1,
					properties: { stroke: '#374151', strokeWidth: 1.5, dash: 'solid', startMarker: 'none', endMarker: 'arrow', cornerRadius: 8 },
				},
				'c-3': {
					id: 'c-3',
					kind: 'connector',
					connectorType: 'connector-elbow-arrow',
					routing: 'elbow',
					start: { x: 660, y: 455, binding: { itemId: 's-dec', side: 'right', offset: 0.5 } },
					end: { x: 760, y: 455, binding: { itemId: 's-end', side: 'left', offset: 0.5 } },
					waypoints: [],
					label: { text: 'Yes', position: 0.5 },
					opacity: 1,
					properties: { stroke: '#374151', strokeWidth: 1.5, dash: 'solid', startMarker: 'none', endMarker: 'arrow', cornerRadius: 8 },
				},
			},
			order: ['s-start', 's-step', 's-dec', 's-end', 'c-1', 'c-2', 'c-3'],
		}
	}

	if (starter === 'approval') {
		return {
			schemaVersion: 2,
			meta: baseMeta(title),
			camera: { panX: 0, panY: 0, zoom: 1 },
			items: {
				'a-frame': {
					id: 'a-frame',
					kind: 'frame',
					frameType: 'frame-custom',
					label: 'Approval Flow',
					name: 'Approval Flow',
					x: 240,
					y: 160,
					width: 780,
					height: 360,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#ffffff', stroke: '#9ca3af', strokeWidth: 1.5, cornerRadius: 8, dashed: true },
				},
				'a-req': {
					id: 'a-req',
					kind: 'shape',
					shapeType: 'rounded-rectangle',
					name: 'Request',
					x: 290,
					y: 295,
					width: 150,
					height: 76,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#f3f4f6', stroke: '#374151', strokeWidth: 1.5, cornerRadius: 10 },
					text: shapeText('Submit Request'),
				},
				'a-rev': {
					id: 'a-rev',
					kind: 'shape',
					shapeType: 'flowchart-decision',
					name: 'Review',
					x: 525,
					y: 278,
					width: 140,
					height: 110,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#fef9c3', stroke: '#ca8a04', strokeWidth: 1.5 },
					text: shapeText('Approved?'),
				},
				'a-ok': {
					id: 'a-ok',
					kind: 'shape',
					shapeType: 'rounded-rectangle',
					name: 'Approved',
					x: 760,
					y: 225,
					width: 150,
					height: 68,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#dcfce7', stroke: '#16a34a', strokeWidth: 1.5, cornerRadius: 10 },
					text: shapeText('Fulfill'),
				},
				'a-rej': {
					id: 'a-rej',
					kind: 'shape',
					shapeType: 'rounded-rectangle',
					name: 'Revise',
					x: 760,
					y: 375,
					width: 150,
					height: 68,
					rotation: 0,
					opacity: 1,
					properties: { fill: '#fee2e2', stroke: '#dc2626', strokeWidth: 1.5, cornerRadius: 10 },
					text: shapeText('Revise'),
				},
				'ac-1': {
					id: 'ac-1',
					kind: 'connector',
					connectorType: 'connector-elbow-arrow',
					routing: 'elbow',
					start: { x: 440, y: 333, binding: { itemId: 'a-req', side: 'right', offset: 0.5 } },
					end: { x: 525, y: 333, binding: { itemId: 'a-rev', side: 'left', offset: 0.5 } },
					waypoints: [],
					label: null,
					opacity: 1,
					properties: { stroke: '#374151', strokeWidth: 1.5, dash: 'solid', startMarker: 'none', endMarker: 'arrow', cornerRadius: 8 },
				},
				'ac-2': {
					id: 'ac-2',
					kind: 'connector',
					connectorType: 'connector-elbow-arrow',
					routing: 'elbow',
					start: { x: 665, y: 333, binding: { itemId: 'a-rev', side: 'right', offset: 0.5 } },
					end: { x: 760, y: 259, binding: { itemId: 'a-ok', side: 'left', offset: 0.5 } },
					waypoints: [],
					label: { text: 'Yes', position: 0.5 },
					opacity: 1,
					properties: { stroke: '#16a34a', strokeWidth: 1.5, dash: 'solid', startMarker: 'none', endMarker: 'arrow', cornerRadius: 8 },
				},
				'ac-3': {
					id: 'ac-3',
					kind: 'connector',
					connectorType: 'connector-elbow-arrow',
					routing: 'elbow',
					start: { x: 665, y: 333, binding: { itemId: 'a-rev', side: 'right', offset: 0.5 } },
					end: { x: 760, y: 409, binding: { itemId: 'a-rej', side: 'left', offset: 0.5 } },
					waypoints: [],
					label: { text: 'No', position: 0.5 },
					opacity: 1,
					properties: { stroke: '#dc2626', strokeWidth: 1.5, dash: 'solid', startMarker: 'none', endMarker: 'arrow', cornerRadius: 8 },
				},
			},
			order: ['a-frame', 'a-req', 'a-rev', 'a-ok', 'a-rej', 'ac-1', 'ac-2', 'ac-3'],
		}
	}

	return {
		schemaVersion: 2,
		meta: baseMeta(title),
		camera: { panX: 0, panY: 0, zoom: 1 },
		items: {},
		order: [],
	}
}
