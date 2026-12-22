export type TextCategory = 'headings' | 'body' | 'blocks'

export type TextAlign = 'left' | 'center' | 'right'

export type FontCategory = 'sans' | 'serif' | 'display' | 'mono' | 'handwriting'

export interface FontOption {
	id: string
	label: string
	family: string
	category: FontCategory
}

export interface TextProperties {
	fontSize: number
	fontWeight: number
	/** Font id from `fonts.ts` (e.g. 'inter', 'georgia', 'jetbrains-mono') or a raw CSS font-family stack */
	fontFamily: string
	fontStyle?: 'normal' | 'italic'
	textDecoration?: 'none' | 'underline' | 'line-through'
	color: string
	textAlign: TextAlign
	verticalAlign?: 'top' | 'center' | 'bottom'
	lineHeight: number
	backgroundColor?: string
	borderLeftColor?: string
	padding?: string
	borderRadius?: string
}

export interface TextDefinition {
	type: string
	label: string
	previewText: string
	category: TextCategory
	keywords?: string[]
	defaultProperties: TextProperties
}
