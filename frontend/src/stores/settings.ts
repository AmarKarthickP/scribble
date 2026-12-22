import { defineStore } from 'pinia'
import type { ColorScheme } from 'frappe-ui'
import { reactive, readonly } from 'vue'
import type { GridStyle } from '@/canvas/types'
import type { ConnectorRouting } from '@/connectors/types'
import { DEFAULT_FONT_ID, fontsById } from '@/text/fonts'

export type GridSize = 10 | 16 | 20 | 40

export const SETTINGS_STORAGE_KEY = 'scribble:settings:v1'

export interface ScribbleSettingsState {
	// Appearance & Preferences
	colorScheme: ColorScheme
	reducedMotion: boolean

	// Canvas & Grid Defaults
	defaultGridVisible: boolean
	defaultGridStyle: GridStyle
	defaultGridSize: GridSize
	defaultSnapToGrid: boolean
	defaultSnapToObjects: boolean

	// Editor & Flowchart Defaults
	defaultFontFamily: string
	defaultStrokeWidth: number
	defaultConnectorRouting: ConnectorRouting
	defaultCornerRadius: number
	showQuickAddHandles: boolean
	autoSaveEnabled: boolean
	autoFitTemplates: boolean

	// Workspace Defaults
	defaultSpaceTitle: string
	confirmBeforeClear: boolean
}

export function getDefaultScribbleSettings(): ScribbleSettingsState {
	return {
		colorScheme: 'light',
		reducedMotion: false,
		defaultGridVisible: true,
		defaultGridStyle: 'dots',
		defaultGridSize: 20,
		defaultSnapToGrid: false,
		defaultSnapToObjects: true,
		defaultFontFamily: DEFAULT_FONT_ID,
		defaultStrokeWidth: 1.5,
		defaultConnectorRouting: 'elbow',
		defaultCornerRadius: 8,
		showQuickAddHandles: true,
		autoSaveEnabled: true,
		autoFitTemplates: true,
		defaultSpaceTitle: 'Untitled',
		confirmBeforeClear: true,
	}
}

function isColorScheme(value: unknown): value is ColorScheme {
	return value === 'light' || value === 'dark' || value === 'system'
}

function isGridStyle(value: unknown): value is GridStyle {
	return value === 'dots' || value === 'lines' || value === 'none'
}

function isGridSize(value: unknown): value is GridSize {
	return value === 10 || value === 16 || value === 20 || value === 40
}

function isConnectorRouting(value: unknown): value is ConnectorRouting {
	return value === 'elbow' || value === 'straight' || value === 'curved'
}

function normalizeSettings(raw: Partial<ScribbleSettingsState> | null | undefined): ScribbleSettingsState {
	const defaults = getDefaultScribbleSettings()
	if (!raw || typeof raw !== 'object') return defaults

	return {
		colorScheme: isColorScheme(raw.colorScheme) ? raw.colorScheme : defaults.colorScheme,
		reducedMotion:
			typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : defaults.reducedMotion,
		defaultGridVisible:
			typeof raw.defaultGridVisible === 'boolean'
				? raw.defaultGridVisible
				: defaults.defaultGridVisible,
		defaultGridStyle: isGridStyle(raw.defaultGridStyle)
			? raw.defaultGridStyle
			: defaults.defaultGridStyle,
		defaultGridSize: isGridSize(raw.defaultGridSize)
			? raw.defaultGridSize
			: defaults.defaultGridSize,
		defaultSnapToGrid:
			typeof raw.defaultSnapToGrid === 'boolean'
				? raw.defaultSnapToGrid
				: defaults.defaultSnapToGrid,
		defaultSnapToObjects:
			typeof raw.defaultSnapToObjects === 'boolean'
				? raw.defaultSnapToObjects
				: defaults.defaultSnapToObjects,
		defaultFontFamily:
			typeof raw.defaultFontFamily === 'string' && fontsById[raw.defaultFontFamily]
				? raw.defaultFontFamily
				: defaults.defaultFontFamily,
		defaultStrokeWidth:
			typeof raw.defaultStrokeWidth === 'number' &&
			Number.isFinite(raw.defaultStrokeWidth) &&
			raw.defaultStrokeWidth > 0 &&
			raw.defaultStrokeWidth <= 8
				? raw.defaultStrokeWidth
				: defaults.defaultStrokeWidth,
		defaultConnectorRouting: isConnectorRouting(raw.defaultConnectorRouting)
			? raw.defaultConnectorRouting
			: defaults.defaultConnectorRouting,
		defaultCornerRadius:
			typeof raw.defaultCornerRadius === 'number' &&
			Number.isFinite(raw.defaultCornerRadius) &&
			raw.defaultCornerRadius >= 0 &&
			raw.defaultCornerRadius <= 32
				? raw.defaultCornerRadius
				: defaults.defaultCornerRadius,
		showQuickAddHandles:
			typeof raw.showQuickAddHandles === 'boolean'
				? raw.showQuickAddHandles
				: defaults.showQuickAddHandles,
		autoSaveEnabled:
			typeof raw.autoSaveEnabled === 'boolean'
				? raw.autoSaveEnabled
				: defaults.autoSaveEnabled,
		autoFitTemplates:
			typeof raw.autoFitTemplates === 'boolean'
				? raw.autoFitTemplates
				: defaults.autoFitTemplates,
		defaultSpaceTitle:
			typeof raw.defaultSpaceTitle === 'string' && raw.defaultSpaceTitle.trim().length > 0
				? raw.defaultSpaceTitle.slice(0, 120)
				: defaults.defaultSpaceTitle,
		confirmBeforeClear:
			typeof raw.confirmBeforeClear === 'boolean'
				? raw.confirmBeforeClear
				: defaults.confirmBeforeClear,
	}
}

export function readPersistedSettings(): ScribbleSettingsState {
	if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
		return getDefaultScribbleSettings()
	}
	try {
		const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
		if (!raw) {
			const fallbackTheme = localStorage.getItem('theme')
			const defaults = getDefaultScribbleSettings()
			if (isColorScheme(fallbackTheme)) {
				defaults.colorScheme = fallbackTheme
			}
			return defaults
		}
		const parsed = JSON.parse(raw) as Partial<ScribbleSettingsState>
		return normalizeSettings(parsed)
	} catch {
		return getDefaultScribbleSettings()
	}
}

function writePersistedSettings(state: ScribbleSettingsState): void {
	if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
	try {
		localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state))
	} catch {
		// Ignore quota/storage errors in restricted contexts
	}
}

export const useSettingsStore = defineStore('scribble-settings', () => {
	const state = reactive<ScribbleSettingsState>(readPersistedSettings())

	function updateSettings(patch: Partial<ScribbleSettingsState>): void {
		const merged = normalizeSettings({ ...state, ...patch })
		Object.assign(state, merged)
		writePersistedSettings(merged)
	}

	function resetDefaults(): void {
		const defaults = getDefaultScribbleSettings()
		Object.assign(state, defaults)
		writePersistedSettings(defaults)
	}

	return {
		settings: readonly(state),
		updateSettings,
		resetDefaults,
	}
})
