import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { ScribbleSettingsState } from '../src/stores/settings'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(currentDir, '..')
const srcDir = path.resolve(frontendDir, 'src')
const require = createRequire(import.meta.url)
const test = require('node:test') as (name: string, fn: () => void | Promise<void>) => void

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

const g = globalThis as unknown as {
  window?: Record<string, unknown>
  localStorage?: Storage
}
if (!g.window) {
  g.window = {}
}
g.localStorage = createMemoryStorage()

type JitiLoader = (id: string) => Record<string, unknown>
const createJiti = require(path.resolve(frontendDir, 'node_modules/jiti')) as (
  filename: string,
  opts?: { alias?: Record<string, string> },
) => JitiLoader

const loadModule = createJiti(path.resolve(frontendDir, 'package.json'), {
  alias: {
    '@': srcDir,
  },
})

const { createPinia, setActivePinia } = loadModule('pinia') as {
  createPinia: () => unknown
  setActivePinia: (pinia: unknown) => void
}

const {
  SETTINGS_STORAGE_KEY,
  getDefaultScribbleSettings,
  readPersistedSettings,
  useSettingsStore,
} = loadModule('./src/stores/settings.ts') as {
  SETTINGS_STORAGE_KEY: string
  getDefaultScribbleSettings: () => ScribbleSettingsState
  readPersistedSettings: () => ScribbleSettingsState
  useSettingsStore: () => {
    settings: Readonly<ScribbleSettingsState>
    updateSettings: (patch: Partial<ScribbleSettingsState>) => void
    resetDefaults: () => void
  }
}

test('readPersistedSettings returns defaults and recovers from corrupt or invalid localStorage', () => {
  g.localStorage!.clear()
  const defaults = getDefaultScribbleSettings()
  assert.deepEqual(readPersistedSettings(), defaults)

  // Falls back to legacy theme key when scribble:settings:v1 is absent
  g.localStorage!.setItem('theme', 'dark')
  assert.equal(readPersistedSettings().colorScheme, 'dark')

  // Recovers safely from malformed JSON
  g.localStorage!.setItem(SETTINGS_STORAGE_KEY, '{corrupt-json!!')
  assert.deepEqual(readPersistedSettings(), defaults)

  // Sanitizes out-of-range and invalid field values while keeping valid fields
  g.localStorage!.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({
      colorScheme: 'system',
      defaultGridSize: 999,
      defaultGridStyle: 'hexagons',
      defaultStrokeWidth: 500,
      defaultCornerRadius: -10,
      defaultSpaceTitle: '   ',
      reducedMotion: true,
    }),
  )
  const sanitized = readPersistedSettings()
  assert.equal(sanitized.colorScheme, 'system')
  assert.equal(sanitized.reducedMotion, true)
  assert.equal(sanitized.defaultGridSize, defaults.defaultGridSize)
  assert.equal(sanitized.defaultGridStyle, defaults.defaultGridStyle)
  assert.equal(sanitized.defaultStrokeWidth, defaults.defaultStrokeWidth)
  assert.equal(sanitized.defaultCornerRadius, defaults.defaultCornerRadius)
  assert.equal(sanitized.defaultSpaceTitle, defaults.defaultSpaceTitle)
})

test('useSettingsStore updateSettings persists to localStorage and resetDefaults restores factory values', () => {
  g.localStorage!.clear()
  setActivePinia(createPinia())
  const store = useSettingsStore()
  const defaults = getDefaultScribbleSettings()

  assert.deepEqual({ ...store.settings }, defaults)

  store.updateSettings({
    colorScheme: 'dark',
    reducedMotion: true,
    defaultGridStyle: 'lines',
    defaultGridSize: 40,
    defaultSnapToGrid: true,
    defaultConnectorRouting: 'curved',
    defaultSpaceTitle: 'Architecture Map',
    confirmBeforeClear: false,
  })

  assert.equal(store.settings.colorScheme, 'dark')
  assert.equal(store.settings.reducedMotion, true)
  assert.equal(store.settings.defaultGridStyle, 'lines')
  assert.equal(store.settings.defaultGridSize, 40)
  assert.equal(store.settings.defaultSnapToGrid, true)
  assert.equal(store.settings.defaultConnectorRouting, 'curved')
  assert.equal(store.settings.defaultSpaceTitle, 'Architecture Map')
  assert.equal(store.settings.confirmBeforeClear, false)

  const persisted = JSON.parse(g.localStorage!.getItem(SETTINGS_STORAGE_KEY) || '{}')
  assert.equal(persisted.colorScheme, 'dark')
  assert.equal(persisted.defaultGridSize, 40)
  assert.equal(persisted.defaultSpaceTitle, 'Architecture Map')

  store.resetDefaults()
  assert.deepEqual({ ...store.settings }, defaults)
  assert.deepEqual(JSON.parse(g.localStorage!.getItem(SETTINGS_STORAGE_KEY) || '{}'), defaults)
})
