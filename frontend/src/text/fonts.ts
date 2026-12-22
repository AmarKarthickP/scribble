import type { FontOption } from './types'

export const fonts: FontOption[] = [
	// Sans-serif
	{
		id: 'inter',
		label: 'Inter',
		family: "'Inter', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'poppins',
		label: 'Poppins',
		family: "'Poppins', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'roboto',
		label: 'Roboto',
		family: "'Roboto', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'open-sans',
		label: 'Open Sans',
		family: "'Open Sans', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'lato',
		label: 'Lato',
		family: "'Lato', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'montserrat',
		label: 'Montserrat',
		family: "'Montserrat', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'nunito',
		label: 'Nunito',
		family: "'Nunito', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'dm-sans',
		label: 'DM Sans',
		family: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'plus-jakarta-sans',
		label: 'Plus Jakarta Sans',
		family: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'work-sans',
		label: 'Work Sans',
		family: "'Work Sans', ui-sans-serif, system-ui, sans-serif",
		category: 'sans',
	},
	{
		id: 'system-sans',
		label: 'System Sans',
		family: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
		category: 'sans',
	},

	// Serif
	{
		id: 'playfair-display',
		label: 'Playfair Display',
		family: "'Playfair Display', Georgia, ui-serif, serif",
		category: 'serif',
	},
	{
		id: 'merriweather',
		label: 'Merriweather',
		family: "'Merriweather', Georgia, ui-serif, serif",
		category: 'serif',
	},
	{
		id: 'lora',
		label: 'Lora',
		family: "'Lora', Georgia, ui-serif, serif",
		category: 'serif',
	},
	{
		id: 'georgia',
		label: 'Georgia',
		family: "Georgia, 'Times New Roman', ui-serif, serif",
		category: 'serif',
	},

	// Display
	{
		id: 'oswald',
		label: 'Oswald',
		family: "'Oswald', ui-sans-serif, sans-serif",
		category: 'display',
	},
	{
		id: 'bebas-neue',
		label: 'Bebas Neue',
		family: "'Bebas Neue', ui-sans-serif, sans-serif",
		category: 'display',
	},
	{
		id: 'pacifico',
		label: 'Pacifico',
		family: "'Pacifico', cursive",
		category: 'display',
	},

	// Monospace
	{
		id: 'jetbrains-mono',
		label: 'JetBrains Mono',
		family: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
		category: 'mono',
	},
	{
		id: 'fira-code',
		label: 'Fira Code',
		family: "'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
		category: 'mono',
	},
	{
		id: 'source-code-pro',
		label: 'Source Code Pro',
		family: "'Source Code Pro', ui-monospace, SFMono-Regular, Menlo, monospace",
		category: 'mono',
	},

	// Handwriting
	{
		id: 'caveat',
		label: 'Caveat',
		family: "'Caveat', cursive",
		category: 'handwriting',
	},
	{
		id: 'patrick-hand',
		label: 'Patrick Hand',
		family: "'Patrick Hand', cursive",
		category: 'handwriting',
	},
	{
		id: 'shadows-into-light',
		label: 'Shadows Into Light',
		family: "'Shadows Into Light', cursive",
		category: 'handwriting',
	},
	{
		id: 'indie-flower',
		label: 'Indie Flower',
		family: "'Indie Flower', cursive",
		category: 'handwriting',
	},
]

export const DEFAULT_FONT_ID = 'inter'

export const fontsById: Record<string, FontOption> = Object.fromEntries(
	fonts.map((font) => [font.id, font]),
)

export function resolveFontFamily(fontId: string | undefined): string {
	if (!fontId) return fontsById[DEFAULT_FONT_ID].family
	return fontsById[fontId]?.family ?? fontId
}
