import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { RouteInput, RouteResult } from '../src/canvas/router'
import type {
  AnchorSide,
  BoxCanvasItem,
  CanvasItem,
  ConnectorCanvasItem,
  FrameCanvasItem,
  Point,
  Rect,
  SceneDocument,
  ShapeCanvasItem,
  TextCanvasItem,
} from '../src/canvas/types'
import type { ShapeDefinition } from '../src/shapes/types'

interface FlowchartTemplatePalette {
  name: string
  accent: string
  swatches: [string, string, string, string]
}

interface FlowchartTemplateDefinition {
  id: string
  title: string
  category: string
  description: string
  nodeCount: number
  connectorCount: number
  keywords: string[]
  palette: FlowchartTemplatePalette
  buildScene: (title?: string) => SceneDocument
}

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(currentDir, '..')
const srcDir = path.resolve(frontendDir, 'src')
const require = createRequire(import.meta.url)
const test = require('node:test') as (name: string, fn: () => void | Promise<void>) => void

// Allow loading modules such as @/shapes/registry that re-export a .vue SFC
const moduleHooks = require('node:module') as unknown as {
  _extensions?: Record<string, (mod: { exports: unknown }, filename: string) => void>
}
if (moduleHooks._extensions && !moduleHooks._extensions['.vue']) {
  moduleHooks._extensions['.vue'] = (mod) => {
    mod.exports = { default: {} }
  }
}

const g = globalThis as unknown as {
  window?: Record<string, unknown>
  localStorage?: Storage
}
if (!g.window) {
  g.window = {}
}
if (!g.localStorage) {
  const store = new Map<string, string>()
  g.localStorage = {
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
const { useCanvasStore } = loadModule('./src/stores/canvas.ts') as {
  useCanvasStore: () => {
    meta: { title: string; theme: 'light' | 'dark' }
    items: Record<string, CanvasItem>
    order: string[]
    itemCount: number
    isDirty: boolean
    canUndo: boolean
    canRedo: boolean
    setTheme: (theme: 'light' | 'dark') => void
    resetToBlank: (title?: string) => void
    replaceSceneItems: (doc: SceneDocument) => void
    insertSceneItems: (doc: SceneDocument) => string[]
    undo: () => boolean
    redo: () => boolean
  }
}
const { routeConnector } = loadModule('./src/canvas/router.ts') as {
  routeConnector: (input: RouteInput) => RouteResult
}
const { FLOWCHART_TEMPLATES } = loadModule('./src/templates/flowcharts.ts') as {
  FLOWCHART_TEMPLATES: FlowchartTemplateDefinition[]
}
const { adaptTemplateItemsForTheme } = loadModule('./src/templates/helpers.ts') as {
  adaptTemplateItemsForTheme: (
    items: Record<string, CanvasItem>,
    theme: 'light' | 'dark',
  ) => Record<string, CanvasItem>
}
const { getShapeByType } = loadModule('./src/shapes/registry.ts') as {
  getShapeByType: (type: string) => ShapeDefinition | undefined
}
const {
  getItemAnchorWorld,
  getItemBounds,
  getShapeTextInset,
  oppositeSide,
  rectsIntersect,
} = loadModule('./src/canvas/geometry.ts') as {
  getItemAnchorWorld: (
    item: BoxCanvasItem,
    binding: { itemId: string; side: AnchorSide; offset: number },
  ) => Point
  getItemBounds: (item: CanvasItem, items: Record<string, CanvasItem>) => Rect
  getShapeTextInset: (shapeType: string) => { px: number; py: number }
  oppositeSide: (side: AnchorSide) => AnchorSide
  rectsIntersect: (a: Rect, b: Rect) => boolean
}

function isBox(item: CanvasItem): item is BoxCanvasItem {
  return item.kind !== 'connector'
}

function isConnector(item: CanvasItem): item is ConnectorCanvasItem {
  return item.kind === 'connector'
}

function isShape(item: CanvasItem): item is ShapeCanvasItem {
  return item.kind === 'shape'
}

function isFrame(item: CanvasItem): item is FrameCanvasItem {
  return item.kind === 'frame'
}

function isText(item: CanvasItem): item is TextCanvasItem {
  return item.kind === 'text'
}

function hexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '')
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null
  return [
    Number.parseInt(normalized.slice(0, 2), 16) / 255,
    Number.parseInt(normalized.slice(2, 4), 16) / 255,
    Number.parseInt(normalized.slice(4, 6), 16) / 255,
  ]
}

function hexLuminance(hex: string): number | null {
  const rgb = hexRgb(hex)
  if (!rgb) return null
  const [r, g, b] = rgb
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function isNeutralHex(hex: string): boolean {
  const rgb = hexRgb(hex)
  if (!rgb) return false
  const max = Math.max(...rgb)
  const min = Math.min(...rgb)
  return max - min < 0.18
}

test('FLOWCHART_TEMPLATES exposes 10 distinct templates and palettes', () => {
  assert.ok(Array.isArray(FLOWCHART_TEMPLATES), 'FLOWCHART_TEMPLATES must be an array')
  assert.equal(FLOWCHART_TEMPLATES.length, 10, 'Expected exactly 10 flowchart templates')

  const ids = new Set<string>()
  const titles = new Set<string>()
  const paletteNames = new Set<string>()
  const swatchSets = new Set<string>()

  for (const tpl of FLOWCHART_TEMPLATES) {
    assert.ok(tpl.id.trim().length > 0, 'Template id must be non-empty')
    assert.ok(tpl.title.trim().length > 0, `Template ${tpl.id} title must be non-empty`)
    assert.ok(tpl.palette.name.trim().length > 0, `Template ${tpl.id} palette.name must be non-empty`)
    assert.equal(tpl.palette.swatches.length, 4, `Template ${tpl.id} must define 4 palette swatches`)

    assert.ok(!ids.has(tpl.id), `Duplicate template id: ${tpl.id}`)
    assert.ok(!titles.has(tpl.title), `Duplicate template title: ${tpl.title}`)
    assert.ok(!paletteNames.has(tpl.palette.name), `Duplicate palette name: ${tpl.palette.name}`)

    const normalizedSwatches = tpl.palette.swatches
      .map((s) => s.trim().toLowerCase())
      .sort()
      .join(',')
    for (const swatch of tpl.palette.swatches) {
      assert.match(swatch, /^#[0-9a-fA-F]{3,8}$/, `Invalid swatch hex ${swatch} in ${tpl.id}`)
    }
    assert.ok(
      !swatchSets.has(normalizedSwatches),
      `Duplicate palette.swatches set on template ${tpl.id}: ${normalizedSwatches}`,
    )

    ids.add(tpl.id)
    titles.add(tpl.title)
    paletteNames.add(tpl.palette.name)
    swatchSets.add(normalizedSwatches)
  }
})

test('Each template builds a valid, non-overlapping SceneDocument v2 with bound ports and positive text insets', () => {
  for (const tpl of FLOWCHART_TEMPLATES) {
    const doc = tpl.buildScene()
    assert.equal(doc.schemaVersion, 2, `${tpl.id}: schemaVersion must be 2`)
    assert.deepEqual(
      doc.camera,
      { panX: 0, panY: 0, zoom: 1 },
      `${tpl.id}: initial camera must be { panX: 0, panY: 0, zoom: 1 }`,
    )
    assert.ok(doc.meta.title.trim().length > 0, `${tpl.id}: meta.title must be non-empty`)
    assert.ok(
      doc.meta.theme === 'light' || doc.meta.theme === 'dark',
      `${tpl.id}: meta.theme must be light or dark`,
    )

    const allItems = Object.values(doc.items)
    assert.ok(doc.order.length === allItems.length, `${tpl.id}: order must match items count`)
    for (const id of doc.order) {
      assert.ok(doc.items[id], `${tpl.id}: order references missing item ${id}`)
    }

    // Frames must appear before contained children in order
    const orderIndex = new Map(doc.order.map((id, idx) => [id, idx]))
    for (const item of allItems) {
      if (item.parentId) {
        const parentIdx = orderIndex.get(item.parentId)
        const itemIdx = orderIndex.get(item.id)
        assert.ok(
          parentIdx !== undefined && itemIdx !== undefined && parentIdx < itemIdx,
          `${tpl.id}: parent ${item.parentId} must precede child ${item.id} in order`,
        )
      }
    }

    const shapes = allItems.filter(isShape)
    const connectors = allItems.filter(isConnector)

    assert.ok(
      shapes.length >= 8 && shapes.length <= 14,
      `${tpl.id}: expected 8..14 shape nodes, got ${shapes.length}`,
    )
    assert.ok(
      connectors.length >= 7,
      `${tpl.id}: expected >= 7 connectors, got ${connectors.length}`,
    )

    // Validate shape definitions, text inset clearance, and non-empty labels
    for (const shape of shapes) {
      const def = getShapeByType(shape.shapeType)
      assert.ok(def, `${tpl.id}: unknown shapeType "${shape.shapeType}" on ${shape.id}`)

      const label = shape.text?.content?.trim() ?? ''
      assert.ok(label.length > 0, `${tpl.id}: shape ${shape.id} must have a non-empty label`)

      const { px, py } = getShapeTextInset(shape.shapeType)
      assert.ok(
        shape.width - 2 * px > 0 && shape.height - 2 * py > 0,
        `${tpl.id}: shape ${shape.id} (${shape.shapeType}, ${shape.width}x${shape.height}) has non-positive text inset area`,
      )

      if (shape.shapeType === 'flowchart-predefined-process') {
        const barInset = Math.ceil(shape.width * 0.22)
        const effectiveInset = Math.max(px, barInset)
        const innerWidth = shape.width - 2 * effectiveInset
        assert.ok(
          innerWidth >= 100,
          `${tpl.id}: predefined-process ${shape.id} (${shape.width}px) inner clear width between 0.22*w bars (${innerWidth}px) is too narrow (< 100px)`,
        )
      }
    }

    // Validate zero bounding-box overlaps among non-frame items
    const nonFrameBoxes = allItems.filter((item): item is BoxCanvasItem => isBox(item) && !isFrame(item))
    for (let i = 0; i < nonFrameBoxes.length; i++) {
      for (let j = i + 1; j < nonFrameBoxes.length; j++) {
        const a = nonFrameBoxes[i]
        const b = nonFrameBoxes[j]
        const boundsA = getItemBounds(a, doc.items)
        const boundsB = getItemBounds(b, doc.items)
        assert.equal(
          rectsIntersect(boundsA, boundsB),
          false,
          `${tpl.id}: overlapping items ${a.id} (${JSON.stringify(boundsA)}) and ${b.id} (${JSON.stringify(boundsB)})`,
        )
      }
    }

    // Validate connector bindings and unique anchor port coordinates across start & end endpoints
    const usedPorts = new Set<string>()
    for (const conn of connectors) {
      assert.ok(conn.start.binding, `${tpl.id}: connector ${conn.id} must have start.binding`)
      assert.ok(conn.end.binding, `${tpl.id}: connector ${conn.id} must have end.binding`)

      const startTarget = doc.items[conn.start.binding.itemId]
      const endTarget = doc.items[conn.end.binding.itemId]
      assert.ok(
        startTarget && isBox(startTarget),
        `${tpl.id}: connector ${conn.id} start.binding.itemId "${conn.start.binding.itemId}" must reference a box item`,
      )
      assert.ok(
        endTarget && isBox(endTarget),
        `${tpl.id}: connector ${conn.id} end.binding.itemId "${conn.end.binding.itemId}" must reference a box item`,
      )

      const startPt = getItemAnchorWorld(startTarget, conn.start.binding)
      const endPt = getItemAnchorWorld(endTarget, conn.end.binding)

      const startPortKey = `${startTarget.id}:${conn.start.binding.side}:${Math.round(startPt.x * 10)},${Math.round(startPt.y * 10)}`
      const endPortKey = `${endTarget.id}:${conn.end.binding.side}:${Math.round(endPt.x * 10)},${Math.round(endPt.y * 10)}`

      assert.ok(
        !usedPorts.has(startPortKey),
        `${tpl.id}: stacked connector anchor on ${startTarget.id} (${conn.start.binding.side} @ ${startPt.x},${startPt.y})`,
      )
      usedPorts.add(startPortKey)

      assert.ok(
        !usedPorts.has(endPortKey),
        `${tpl.id}: stacked connector anchor on ${endTarget.id} (${conn.end.binding.side} @ ${endPt.x},${endPt.y})`,
      )
      usedPorts.add(endPortKey)
    }
  }
})

test('adaptTemplateItemsForTheme adapts frames, connectors, and standalone text for dark theme contrast', () => {
  for (const tpl of FLOWCHART_TEMPLATES) {
    const lightDoc = tpl.buildScene()
    const adaptedDark = adaptTemplateItemsForTheme(lightDoc.items, 'dark')
    const adaptedLight = adaptTemplateItemsForTheme(lightDoc.items, 'light')

    assert.equal(
      Object.keys(adaptedDark).length,
      Object.keys(lightDoc.items).length,
      `${tpl.id}: adaptTemplateItemsForTheme('dark') must preserve all item IDs`,
    )
    assert.equal(
      Object.keys(adaptedLight).length,
      Object.keys(lightDoc.items).length,
      `${tpl.id}: adaptTemplateItemsForTheme('light') must preserve all item IDs`,
    )

    for (const [id, item] of Object.entries(adaptedDark)) {
      const orig = lightDoc.items[id]
      assert.ok(orig, `${tpl.id}: missing original item ${id}`)

      if (isFrame(item) && isFrame(orig)) {
        const origLum = hexLuminance(orig.properties.fill)
        const darkLum = hexLuminance(item.properties.fill)
        if (origLum !== null && origLum > 0.5 && darkLum !== null) {
          assert.ok(
            darkLum < 0.25,
            `${tpl.id}: dark-adapted frame ${id} fill ${item.properties.fill} should be dark (lum=${darkLum.toFixed(3)})`,
          )
        }
      } else if (isConnector(item) && isConnector(orig)) {
        const origLum = hexLuminance(orig.properties.stroke)
        const darkLum = hexLuminance(item.properties.stroke)
        if (darkLum !== null) {
          assert.ok(
            darkLum >= 0.06,
            `${tpl.id}: dark-adapted connector ${id} stroke ${item.properties.stroke} is too dark (lum=${darkLum.toFixed(3)})`,
          )
          if (origLum !== null && origLum < 0.12 && isNeutralHex(orig.properties.stroke)) {
            assert.ok(
              darkLum > 0.25,
              `${tpl.id}: dark-adapted neutral connector ${id} stroke ${item.properties.stroke} should lighten for dark mode (lum=${darkLum.toFixed(3)})`,
            )
          }
        }
      } else if (isText(item) && isText(orig)) {
        const origLum = hexLuminance(orig.properties.color)
        const darkLum = hexLuminance(item.properties.color)
        if (origLum !== null && origLum < 0.2 && darkLum !== null) {
          assert.ok(
            darkLum > 0.45,
            `${tpl.id}: dark-adapted standalone text ${id} color ${item.properties.color} should be light (lum=${darkLum.toFixed(3)})`,
          )
        }
      }
    }
  }
})

function segmentCrossesOtherRect(a: Point, b: Point, rect: Rect): boolean {
  const minX = Math.min(a.x, b.x)
  const maxX = Math.max(a.x, b.x)
  const minY = Math.min(a.y, b.y)
  const maxY = Math.max(a.y, b.y)
  return maxX > rect.x - 6 && minX < rect.x + rect.width + 6 && maxY > rect.y - 6 && minY < rect.y + rect.height + 6
}

test('Collinear facing elbow connectors across all 10 templates route cleanly in 2 points without U-turn detours', () => {
  let checkedCollinearCount = 0

  for (const tpl of FLOWCHART_TEMPLATES) {
    const doc = tpl.buildScene()
    const allItems = Object.values(doc.items)
    const connectors = allItems.filter(isConnector)
    const boxRects = allItems
      .filter((item): item is BoxCanvasItem => isBox(item) && !isFrame(item))
      .map((item) => ({ id: item.id, rect: getItemBounds(item, doc.items) }))

    for (const conn of connectors) {
      if (conn.routing !== 'elbow' || (conn.waypoints?.length ?? 0) > 0) continue
      if (!conn.start.binding || !conn.end.binding) continue

      const startTarget = doc.items[conn.start.binding.itemId]
      const endTarget = doc.items[conn.end.binding.itemId]
      if (!startTarget || !endTarget || !isBox(startTarget) || !isBox(endTarget)) continue

      const startSide = conn.start.binding.side
      const endSide = conn.end.binding.side
      if (oppositeSide(startSide) !== endSide) continue

      const startPt = getItemAnchorWorld(startTarget, conn.start.binding)
      const endPt = getItemAnchorWorld(endTarget, conn.end.binding)

      const isFacingCollinear =
        (startSide === 'right' && Math.abs(startPt.y - endPt.y) < 1 && endPt.x > startPt.x) ||
        (startSide === 'left' && Math.abs(startPt.y - endPt.y) < 1 && startPt.x > endPt.x) ||
        (startSide === 'bottom' && Math.abs(startPt.x - endPt.x) < 1 && endPt.y > startPt.y) ||
        (startSide === 'top' && Math.abs(startPt.x - endPt.x) < 1 && startPt.y > endPt.y)

      if (!isFacingCollinear) continue

      const otherObstacles = boxRects
        .filter((entry) => entry.id !== startTarget.id && entry.id !== endTarget.id)
        .map((entry) => entry.rect)

      if (otherObstacles.some((rect) => segmentCrossesOtherRect(startPt, endPt, rect))) {
        continue
      }

      checkedCollinearCount++
      const routed = routeConnector({
        routing: 'elbow',
        start: startPt,
        end: endPt,
        startSide,
        endSide,
        sourceRect: getItemBounds(startTarget, doc.items),
        targetRect: getItemBounds(endTarget, doc.items),
        obstacles: otherObstacles,
        cornerRadius: conn.properties.cornerRadius,
      })

      assert.equal(
        routed.points.length,
        2,
        `${tpl.id}: collinear facing connector ${conn.id} (${startTarget.id}:${startSide} -> ${endTarget.id}:${endSide}) routed with ${routed.points.length} points instead of 2: ${JSON.stringify(routed.points)}`,
      )
    }
  }

  assert.ok(checkedCollinearCount >= 20, `Expected >= 20 collinear facing connectors checked, got ${checkedCollinearCount}`)
})

test('useCanvasStore replaceSceneItems and insertSceneItems handle ID remapping, dark adaptation, dirty state, and undo', () => {
  setActivePinia(createPinia())
  const canvas = useCanvasStore()
  canvas.resetToBlank('Test Space')
  canvas.setTheme('dark')

  const tpl = FLOWCHART_TEMPLATES[0]
  const doc = tpl.buildScene(tpl.title)
  const originalIds = new Set(doc.order)

  // 1. replaceSceneItems on empty dark canvas
  canvas.replaceSceneItems(doc)
  assert.equal(canvas.isDirty, true, 'replaceSceneItems must mark canvas dirty')
  assert.equal(canvas.canUndo, true, 'replaceSceneItems must push an undoable patch')
  assert.equal(canvas.meta.title, 'Test Space', 'replaceSceneItems must preserve space title')
  assert.equal(canvas.meta.theme, 'dark', 'replaceSceneItems must preserve canvas theme')
  assert.equal(canvas.itemCount, doc.order.length, 'replaceSceneItems must insert all template items')

  for (const id of canvas.order) {
    assert.ok(!originalIds.has(id), `Expected remapped ID different from template ID ${id}`)
    const item = canvas.items[id]
    assert.ok(item, `Missing remapped item ${id}`)
    if (isConnector(item)) {
      if (item.start.binding) {
        assert.ok(canvas.items[item.start.binding.itemId], 'Remapped connector start.binding must exist')
      }
      if (item.end.binding) {
        assert.ok(canvas.items[item.end.binding.itemId], 'Remapped connector end.binding must exist')
      }
    } else if (isText(item)) {
      const lum = hexLuminance(item.properties.color)
      if (lum !== null) {
        assert.ok(lum > 0.45, `Dark canvas replaceSceneItems text ${id} should adapt to light color, got ${item.properties.color}`)
      }
    }
  }

  // Undo restores empty canvas
  assert.equal(canvas.undo(), true)
  assert.equal(canvas.itemCount, 0, 'Undo after replaceSceneItems must restore prior empty canvas')

  // Redo restores replaced template, then insertSceneItems appends below existing items
  assert.equal(canvas.redo(), true)
  const firstCount = canvas.itemCount
  const firstMaxY = Math.max(
    ...Object.values(canvas.items)
      .filter(isBox)
      .map((b) => b.y + b.height),
  )

  const secondDoc = FLOWCHART_TEMPLATES[1].buildScene()
  const insertedIds = canvas.insertSceneItems(secondDoc)
  assert.ok(insertedIds.length > 0, 'insertSceneItems must return inserted top-level IDs')
  assert.equal(
    canvas.itemCount,
    firstCount + secondDoc.order.length,
    'insertSceneItems must preserve existing items and add incoming items',
  )

  const insertedBoxYs = insertedIds
    .map((id) => canvas.items[id])
    .filter((item): item is BoxCanvasItem => Boolean(item && isBox(item)))
    .map((b) => b.y)
  assert.ok(
    Math.min(...insertedBoxYs) > firstMaxY,
    `Expected inserted template boxes (${Math.min(...insertedBoxYs)}) to be placed below existing bounds (${firstMaxY})`,
  )

  // Undo removes only the inserted template cleanly
  assert.equal(canvas.undo(), true)
  assert.equal(canvas.itemCount, firstCount, 'Undo after insertSceneItems must restore exact prior itemCount')
})
