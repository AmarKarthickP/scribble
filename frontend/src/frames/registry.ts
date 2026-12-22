import type { FrameCategory, FrameDefinition, FrameProperties } from './types'

const DEFAULT_FRAME_STYLE: FrameProperties = {
	fill: '#FFFFFF',
	stroke: 'currentColor',
	strokeWidth: 1.5,
	cornerRadius: 8,
}

export const frameCategories: { id: FrameCategory; label: string }[] = [
	{ id: 'custom', label: 'Custom' },
	{ id: 'presentation', label: 'Presentation' },
	{ id: 'devices', label: 'Devices' },
	{ id: 'social', label: 'Social' },
]

export const frames: FrameDefinition[] = [
	// Custom
	{
		type: 'frame-custom',
		label: 'Custom Frame',
		subtitle: '1200 × 800',
		category: 'custom',
		variant: 'plain',
		size: { width: 1200, height: 800 },
		keywords: ['custom', 'blank', 'free', 'frame'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE, dashed: true },
	},
	{
		type: 'frame-square',
		label: 'Square',
		subtitle: '800 × 800',
		category: 'custom',
		variant: 'plain',
		size: { width: 800, height: 800 },
		keywords: ['square', '1:1', 'blank'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE, dashed: true },
	},

	// Presentation
	{
		type: 'frame-slide-16-9',
		label: 'Slide 16:9',
		subtitle: '1920 × 1080',
		category: 'presentation',
		variant: 'plain',
		size: { width: 1920, height: 1080 },
		keywords: ['slide', 'deck', '16:9', 'widescreen', 'hd'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
	{
		type: 'frame-slide-4-3',
		label: 'Slide 4:3',
		subtitle: '1024 × 768',
		category: 'presentation',
		variant: 'plain',
		size: { width: 1024, height: 768 },
		keywords: ['slide', 'deck', '4:3', 'standard'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
	{
		type: 'frame-letter',
		label: 'Letter',
		subtitle: '816 × 1056',
		category: 'presentation',
		variant: 'plain',
		size: { width: 816, height: 1056 },
		keywords: ['paper', 'doc', 'us letter', 'print'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
	{
		type: 'frame-a4-portrait',
		label: 'A4 Portrait',
		subtitle: '794 × 1123',
		category: 'presentation',
		variant: 'plain',
		size: { width: 794, height: 1123 },
		keywords: ['a4', 'paper', 'portrait', 'print'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
	{
		type: 'frame-a4-landscape',
		label: 'A4 Landscape',
		subtitle: '1123 × 794',
		category: 'presentation',
		variant: 'plain',
		size: { width: 1123, height: 794 },
		keywords: ['a4', 'paper', 'landscape', 'print'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},

	// Devices
	{
		type: 'frame-desktop',
		label: 'Desktop',
		subtitle: '1440 × 900',
		category: 'devices',
		variant: 'browser',
		size: { width: 1440, height: 900 },
		keywords: ['web', 'browser', 'desktop', 'monitor'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE, cornerRadius: 10 },
	},
	{
		type: 'frame-laptop',
		label: 'Laptop',
		subtitle: '1280 × 800',
		category: 'devices',
		variant: 'browser',
		size: { width: 1280, height: 800 },
		keywords: ['web', 'laptop', 'macbook', 'screen'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE, cornerRadius: 10 },
	},
	{
		type: 'frame-tablet',
		label: 'Tablet',
		subtitle: '768 × 1024',
		category: 'devices',
		variant: 'tablet',
		size: { width: 768, height: 1024 },
		keywords: ['tablet', 'ipad', 'device'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE, cornerRadius: 12 },
	},
	{
		type: 'frame-mobile',
		label: 'Mobile',
		subtitle: '390 × 844',
		category: 'devices',
		variant: 'mobile',
		size: { width: 390, height: 844 },
		keywords: ['phone', 'mobile', 'ios', 'android'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE, cornerRadius: 16 },
	},

	// Social
	{
		type: 'frame-social-post',
		label: 'Social Post',
		subtitle: '1080 × 1080',
		category: 'social',
		variant: 'plain',
		size: { width: 1080, height: 1080 },
		keywords: ['social', 'instagram', 'post', 'square'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
	{
		type: 'frame-social-story',
		label: 'Story / Reel',
		subtitle: '1080 × 1920',
		category: 'social',
		variant: 'plain',
		size: { width: 1080, height: 1920 },
		keywords: ['social', 'story', 'reel', 'vertical', '9:16'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
	{
		type: 'frame-social-banner',
		label: 'Banner',
		subtitle: '1500 × 500',
		category: 'social',
		variant: 'plain',
		size: { width: 1500, height: 500 },
		keywords: ['social', 'header', 'banner', 'cover'],
		defaultProperties: { ...DEFAULT_FRAME_STYLE },
	},
]

export const framesByType: Record<string, FrameDefinition> = Object.fromEntries(
	frames.map((frame) => [frame.type, frame]),
)

export function getFrameByType(type: string): FrameDefinition | undefined {
	return framesByType[type]
}

export { default as FrameRenderer } from './FrameRenderer.vue'
export * from './types'
