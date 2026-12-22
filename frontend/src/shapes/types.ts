import type { Component } from 'vue'

export type ShapeCategory = 'basic' | 'block-arrows' | 'flowchart' | 'equation' | 'architecture'

export interface ShapeSize {
	width: number
	height: number
}

export interface ShapeProperties {
	fill: string
	stroke: string
	strokeWidth: number
	dash?: 'solid' | 'dashed' | 'dotted'
	shadow?: boolean
	cornerRadius?: number
	sides?: number
	points?: number
}

export type ShapeGeometry =
	| {
			kind: 'rect'
			width: number
			height: number
			rx?: number
			ry?: number
	  }
	| {
			kind: 'circle'
			r: number
	  }
	| {
			kind: 'ellipse'
			rx: number
			ry: number
	  }
	| {
			kind: 'polygon'
			points: string
	  }
	| {
			kind: 'path'
			d: string
			viewBox: string
	  }

export interface GeometryContext {
	width: number
	height: number
	properties: ShapeProperties
}

export interface ShapeDefinition {
	type: string
	label: string
	category: ShapeCategory
	defaultSize: ShapeSize
	defaultProperties: ShapeProperties
	keywords?: string[]
	getGeometry?: (ctx: GeometryContext) => ShapeGeometry
	/** Escape hatch for complex/interactive shapes rendered by a custom Vue component */
	component?: Component
}

export interface CanvasElement {
	id: string
	type: string
	x: number
	y: number
	width: number
	height: number
	rotation?: number
	text?: string
	properties: ShapeProperties
}
