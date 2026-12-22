import type { ConnectorProperties } from '@/connectors/types'
import type { FrameProperties } from '@/frames/types'
import type { ShapeProperties } from '@/shapes/types'
import type { TextProperties } from '@/text/types'

export type Point = { x: number; y: number }

export type Rect = { x: number; y: number; width: number; height: number }

export type AnchorSide = 'top' | 'right' | 'bottom' | 'left'

export type GridStyle = 'dots' | 'lines' | 'none'

export type ThemeMode = 'light' | 'dark'

export type ToolId = 'select' | 'hand' | 'connector' | 'text' | 'pen'

export type EditingKind = 'text' | 'shape' | 'frame' | 'connector-label'

export interface AnchorBinding {
	itemId: string
	side: AnchorSide
	/** Normalized 0..1 offset along the edge (0.5 = centered cardinal port) */
	offset: number
}

export interface ConnectorEndpoint {
	x: number
	y: number
	binding?: AnchorBinding | null
}

export interface ConnectorLabel {
	text: string
	/** Normalized 0..1 distance along the routed path (0.5 = midpoint) */
	position: number
	style?: Partial<TextProperties>
}

export interface ShapeText {
	content: string
	properties: TextProperties
	verticalAlign: 'top' | 'center' | 'bottom'
}

export interface BaseBoxItem {
	id: string
	x: number
	y: number
	width: number
	height: number
	rotation: number
	parentId?: string | null
	locked?: boolean
	hidden?: boolean
	opacity?: number
	name?: string
}

export interface ShapeCanvasItem extends BaseBoxItem {
	kind: 'shape'
	shapeType: string
	properties: ShapeProperties
	text?: ShapeText
}

export interface FrameCanvasItem extends BaseBoxItem {
	kind: 'frame'
	frameType: string
	label: string
	properties: FrameProperties
	clipContent?: boolean
}

export interface TextCanvasItem extends BaseBoxItem {
	kind: 'text'
	presetType: string
	content: string
	properties: TextProperties
}

export interface GroupCanvasItem extends BaseBoxItem {
	kind: 'group'
}

export interface ConnectorCanvasItem {
	id: string
	kind: 'connector'
	connectorType: string
	routing: 'straight' | 'elbow' | 'curved'
	start: ConnectorEndpoint
	end: ConnectorEndpoint
	waypoints: Point[]
	label?: ConnectorLabel | null
	properties: ConnectorProperties
	parentId?: string | null
	locked?: boolean
	hidden?: boolean
	opacity?: number
	name?: string
}

export type BoxCanvasItem =
	| ShapeCanvasItem
	| FrameCanvasItem
	| TextCanvasItem
	| GroupCanvasItem

export type CanvasItem = BoxCanvasItem | ConnectorCanvasItem

export interface GridSettings {
	visible: boolean
	snap: boolean
	size: number
	style: GridStyle
}

export interface CameraState {
	panX: number
	panY: number
	zoom: number
}

export interface SceneMeta {
	title: string
	theme: ThemeMode
	grid: GridSettings
	snapToObjects: boolean
	renderMode: 'clean' | 'sketch'
	updatedAt?: string
}

export interface SceneDocument {
	schemaVersion: 2
	meta: SceneMeta
	camera: CameraState
	items: Record<string, CanvasItem>
	order: string[]
}

export function isConnectorItem(item: CanvasItem): item is ConnectorCanvasItem {
	return item.kind === 'connector'
}

export function isBoxItem(item: CanvasItem): item is BoxCanvasItem {
	return item.kind !== 'connector'
}
