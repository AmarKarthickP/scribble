import type { TextCategory, TextDefinition } from './types'

export const textCategories: { id: TextCategory; label: string }[] = [
	{ id: 'headings', label: 'Headings' },
	{ id: 'body', label: 'Body' },
	{ id: 'blocks', label: 'Blocks' },
]

export const textPresets: TextDefinition[] = [
	// Headings
	{
		type: 'text-title',
		label: 'Title',
		previewText: 'Title',
		category: 'headings',
		keywords: ['heading', 'title', 'big', 'hero'],
		defaultProperties: {
			fontSize: 24,
			fontWeight: 700,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.2,
		},
	},
	{
		type: 'text-h1',
		label: 'Heading 1',
		previewText: 'Heading 1',
		category: 'headings',
		keywords: ['heading', 'h1', 'header'],
		defaultProperties: {
			fontSize: 20,
			fontWeight: 600,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.25,
		},
	},
	{
		type: 'text-h2',
		label: 'Heading 2',
		previewText: 'Heading 2',
		category: 'headings',
		keywords: ['heading', 'h2', 'section'],
		defaultProperties: {
			fontSize: 16,
			fontWeight: 600,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.3,
		},
	},
	{
		type: 'text-subheading',
		label: 'Subheading',
		previewText: 'Subheading',
		category: 'headings',
		keywords: ['heading', 'subtitle', 'sub'],
		defaultProperties: {
			fontSize: 14,
			fontWeight: 500,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.35,
		},
	},

	// Body
	{
		type: 'text-body',
		label: 'Body Text',
		previewText: 'Body text',
		category: 'body',
		keywords: ['paragraph', 'normal', 'body', 'text'],
		defaultProperties: {
			fontSize: 14,
			fontWeight: 400,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.5,
		},
	},
	{
		type: 'text-small',
		label: 'Small Text',
		previewText: 'Small text',
		category: 'body',
		keywords: ['small', 'note', 'label'],
		defaultProperties: {
			fontSize: 12,
			fontWeight: 400,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.4,
		},
	},
	{
		type: 'text-caption',
		label: 'Caption',
		previewText: 'Caption text',
		category: 'body',
		keywords: ['caption', 'italic', 'hint'],
		defaultProperties: {
			fontSize: 12,
			fontWeight: 400,
			fontFamily: 'inter',
			fontStyle: 'italic',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.4,
		},
	},

	// Blocks
	{
		type: 'text-quote',
		label: 'Quote',
		previewText: 'Quote block',
		category: 'blocks',
		keywords: ['quote', 'blockquote', 'cite'],
		defaultProperties: {
			fontSize: 13,
			fontWeight: 400,
			fontFamily: 'georgia',
			fontStyle: 'italic',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.5,
			borderLeftColor: 'currentColor',
			padding: '2px 0 2px 10px',
		},
	},
	{
		type: 'text-bullet-list',
		label: 'Bullet List',
		previewText: '• Bullet item',
		category: 'blocks',
		keywords: ['list', 'bullet', 'ul'],
		defaultProperties: {
			fontSize: 13,
			fontWeight: 400,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.5,
		},
	},
	{
		type: 'text-numbered-list',
		label: 'Numbered List',
		previewText: '1. Numbered item',
		category: 'blocks',
		keywords: ['list', 'number', 'ol', 'ordered'],
		defaultProperties: {
			fontSize: 13,
			fontWeight: 400,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.5,
		},
	},
	{
		type: 'text-code',
		label: 'Code',
		previewText: 'const x = 1;',
		category: 'blocks',
		keywords: ['code', 'mono', 'monospace', 'snippet'],
		defaultProperties: {
			fontSize: 12,
			fontWeight: 400,
			fontFamily: 'jetbrains-mono',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.5,
			backgroundColor: 'rgb(115 115 115 / 0.1)',
			padding: '4px 8px',
			borderRadius: '6px',
		},
	},
	{
		type: 'text-callout',
		label: 'Callout',
		previewText: 'Callout note',
		category: 'blocks',
		keywords: ['callout', 'note', 'box', 'highlight'],
		defaultProperties: {
			fontSize: 13,
			fontWeight: 500,
			fontFamily: 'inter',
			color: 'currentColor',
			textAlign: 'left',
			lineHeight: 1.4,
			backgroundColor: 'rgb(115 115 115 / 0.1)',
			padding: '6px 10px',
			borderRadius: '6px',
		},
	},
]

export const textPresetsByType: Record<string, TextDefinition> =
	Object.fromEntries(textPresets.map((preset) => [preset.type, preset]))

export function getTextByType(type: string): TextDefinition | undefined {
	return textPresetsByType[type]
}

export { default as TextRenderer } from './TextRenderer.vue'
export * from './fonts'
export * from './types'
