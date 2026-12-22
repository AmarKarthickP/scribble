import type { ConnectorProperties } from '@/connectors/types'
import type { FrameProperties } from '@/frames/types'
import type { ShapeProperties } from '@/shapes/types'
import type { TextProperties } from '@/text/types'

export interface BaseCanvasItem {
	id: string
	x: number
	y: number
	width: number
	height: number
}

export interface ShapeCanvasItem extends BaseCanvasItem {
	kind: 'shape'
	shapeType: string
	properties: ShapeProperties
}

export interface FrameCanvasItem extends BaseCanvasItem {
	kind: 'frame'
	frameType: string
	label: string
	properties: FrameProperties
}

export interface TextCanvasItem extends BaseCanvasItem {
	kind: 'text'
	presetType: string
	content: string
	properties: TextProperties
}

export interface ConnectorCanvasItem {
	id: string
	kind: 'connector'
	connectorType: string
	x1: number
	y1: number
	x2: number
	y2: number
	properties: ConnectorProperties
}

export type CanvasItem =
	| ShapeCanvasItem
	| FrameCanvasItem
	| TextCanvasItem
	| ConnectorCanvasItem
