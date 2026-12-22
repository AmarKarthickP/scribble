/* global process, console, document, localStorage, window, fetch, URLSearchParams, URL */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'

const BASE_URL = process.env.SCRIBBLE_BASE_URL || 'http://think.localhost:8000'
const SCRIBBLE_USER = process.env.SCRIBBLE_USER || 'Administrator'
const SCRIBBLE_PASSWORD = process.env.SCRIBBLE_PASSWORD || 'admin'
const PLAYWRIGHT_PATH =
  process.env.PLAYWRIGHT_PATH ||
  '/home/amarkarthickp/frappe-bench/apps/insights/frontend/node_modules/playwright/index.mjs'
const SCREENSHOT_DIR =
  process.env.SCREENSHOT_DIR ||
  '/home/amarkarthickp/.gemini/antigravity/scratch/teamwork_tmp/scribble-e2e'

const EXPECTED_TEMPLATES = [
  { id: 'cicd-pipeline', title: 'CI/CD Release Pipeline' },
  { id: 'customer-onboarding', title: 'Customer Onboarding Journey' },
  { id: 'ecommerce-fulfillment', title: 'Order Fulfillment & Returns' },
  { id: 'incident-triage', title: 'Incident Triage & Escalation' },
  { id: 'saas-billing', title: 'SaaS Billing & Dunning Lifecycle' },
  { id: 'ai-support-routing', title: 'AI Support Agent & Handoff' },
  { id: 'enterprise-sales', title: 'Enterprise Deal Qualification' },
  { id: 'design-sprint', title: 'Product Design Sprint Loop' },
  { id: 'data-etl-pipeline', title: 'Data Warehouse ETL Pipeline' },
  { id: 'hiring-pipeline', title: 'Candidate Hiring Pipeline' },
]

const SETTINGS_TABS = [
  'Profile',
  'Preferences',
  'Canvas & Grid',
  'Flowchart Defaults',
  'Workspace',
  'Keyboard Shortcuts',
]

async function loginToFrappe(page) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' })
  const result = await page.evaluate(
    async ({ usr, pwd }) => {
      const body = new URLSearchParams({ usr, pwd })
      const res = await fetch('/api/method/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        credentials: 'include',
      })
      const json = await res.json().catch(() => ({}))
      return { status: res.status, json }
    },
    { usr: SCRIBBLE_USER, pwd: SCRIBBLE_PASSWORD },
  )
  assert.equal(result.status, 200, `Frappe login failed with HTTP ${result.status}`)
  assert.equal(
    result.json.message,
    'Logged In',
    `Unexpected login response: ${JSON.stringify(result.json)}`,
  )
}

const VISIBLE_DIALOG_SELECTOR = '[role="dialog"]:not([inert]):visible'

async function waitForVisibleDialog(page) {
  const dialog = page.locator(VISIBLE_DIALOG_SELECTOR).last()
  await dialog.waitFor({ state: 'visible', timeout: 10000 })
  return dialog
}

async function waitForDialogClosed(page) {
  await page.waitForFunction(
    () => {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]:not([inert])'))
      return dialogs.every((el) => {
        const style = window.getComputedStyle(el)
        return style.display === 'none' || style.visibility === 'hidden' || el.getClientRects().length === 0
      })
    },
    null,
    { timeout: 10000 },
  )
}

async function openTemplatesDialogFromHome(page) {
  const trigger = page
    .locator('button:visible')
    .filter({ hasText: /Templates|Browse 10 Flowchart Templates/i })
    .first()
  await trigger.waitFor({ state: 'visible', timeout: 10000 })
  await trigger.click()
  return waitForVisibleDialog(page)
}

async function openTemplatesDialogInSpace(page) {
  const trigger = page.locator('button:has(.lucide-layout-template):visible').first()
  await trigger.waitFor({ state: 'visible', timeout: 10000 })
  await trigger.click()
  return waitForVisibleDialog(page)
}

async function openSettingsViaButton(page) {
  const trigger = page
    .locator('button[aria-label="Settings"]:visible, button:has(.lucide-settings):visible')
    .first()
  await trigger.waitFor({ state: 'visible', timeout: 10000 })
  await trigger.click()
  return waitForVisibleDialog(page)
}

async function inspectRenderedCanvas(page, templateTitle) {
  await page.waitForTimeout(450)
  const metrics = await page.evaluate(() => {
    const stage = document.querySelector('.will-change-transform')
    if (!stage) {
      return { foundStage: false, shapeCount: 0, connectorCount: 0, overlaps: [], obscuredByFormatPanel: [] }
    }

    const connectorLayer = stage.querySelector('svg[width="1"][height="1"]')
    const connectorGroups = connectorLayer
      ? Array.from(connectorLayer.querySelectorAll(':scope > g'))
      : []

    const connectorCount = connectorGroups.filter((g) => {
      const paths = Array.from(g.querySelectorAll('path')).filter((p) => {
        const d = p.getAttribute('d') || ''
        return d.trim().length > 0 && p.getAttribute('stroke') !== 'var(--scribble-primary)'
      })
      return paths.length > 0
    }).length

    // Detect open right-side Format panel if visible
    let formatPanelLeft = window.innerWidth
    for (const heading of Array.from(document.querySelectorAll('h1'))) {
      if (heading.textContent?.trim() === 'Format') {
        const panel = heading.closest('div.fixed')
        if (panel) {
          const style = window.getComputedStyle(panel)
          const pRect = panel.getBoundingClientRect()
          if (style.opacity !== '0' && pRect.width > 0 && pRect.left < window.innerWidth) {
            formatPanelLeft = Math.min(formatPanelLeft, pRect.left)
          }
        }
      }
    }

    const allSvgs = Array.from(stage.querySelectorAll('svg'))
    const shapeSvgs = allSvgs.filter((svg) => svg !== connectorLayer)
    const boxes = shapeSvgs.map((svg, idx) => {
      const rect = svg.getBoundingClientRect()
      return {
        idx,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
      }
    })

    const overlaps = []
    const tolerance = 1.5
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]
        const b = boxes[j]
        const separated =
          a.right <= b.x + tolerance ||
          a.x >= b.right - tolerance ||
          a.bottom <= b.y + tolerance ||
          a.y >= b.bottom - tolerance
        if (!separated) {
          overlaps.push({ a, b })
        }
      }
    }

    const outOfBounds = boxes.filter(
      (b) =>
        b.left < 0 ||
        b.top < 0 ||
        b.bottom > window.innerHeight ||
        b.right > formatPanelLeft + 1,
    )

    return {
      foundStage: true,
      shapeCount: boxes.length,
      connectorCount,
      invalidSizedShapes: boxes.filter((b) => b.width <= 0 || b.height <= 0).length,
      overlaps,
      outOfBounds,
      formatPanelLeft,
    }
  })

  assert.ok(metrics.foundStage, `${templateTitle}: canvas GPU stage not rendered`)
  assert.ok(
    metrics.shapeCount >= 8 && metrics.shapeCount <= 14,
    `${templateTitle}: expected 8..14 rendered shape SVGs, got ${metrics.shapeCount}`,
  )
  assert.equal(
    metrics.invalidSizedShapes,
    0,
    `${templateTitle}: found ${metrics.invalidSizedShapes} zero-sized shape SVGs`,
  )
  assert.ok(
    metrics.connectorCount >= 7,
    `${templateTitle}: expected >= 7 rendered connectors, got ${metrics.connectorCount}`,
  )
  assert.equal(
    metrics.overlaps.length,
    0,
    `${templateTitle}: detected ${metrics.overlaps.length} overlapping shape rects in live DOM: ${JSON.stringify(metrics.overlaps[0])}`,
  )
  assert.equal(
    metrics.outOfBounds.length,
    0,
    `${templateTitle}: ${metrics.outOfBounds.length} shapes clipped or obscured by Format panel (formatPanelLeft=${metrics.formatPanelLeft}): ${JSON.stringify(metrics.outOfBounds[0])}`,
  )
}

function rowSwitch(settingsDialog, titleText) {
  return settingsDialog
    .locator('div.flex.items-center')
    .filter({ hasText: titleText })
    .getByRole('switch')
    .first()
}

async function resolveChromiumExecutable(chromium) {
  if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_EXECUTABLE_PATH
  }
  const defaultPath = chromium.executablePath()
  try {
    await fs.access(defaultPath)
    return defaultPath
  } catch {
    const cacheDir = path.join(process.env.HOME || '/home/amarkarthickp', '.cache', 'ms-playwright')
    try {
      const entries = await fs.readdir(cacheDir)
      const candidates = []
      for (const entry of entries) {
        if (entry.startsWith('chromium_headless_shell-')) {
          candidates.push(path.join(cacheDir, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'))
        } else if (entry.startsWith('chromium-')) {
          candidates.push(path.join(cacheDir, entry, 'chrome-linux64', 'chrome'))
        }
      }
      for (const candidate of candidates) {
        try {
          await fs.access(candidate)
          return candidate
        } catch {
          // continue searching
        }
      }
    } catch {
      // fallback to default
    }
    return undefined
  }
}

async function main() {
  await fs.mkdir(SCREENSHOT_DIR, { recursive: true })
  const { chromium } = await import(PLAYWRIGHT_PATH)
  const executablePath = await resolveChromiumExecutable(chromium)

  const parsedBase = new URL(BASE_URL)
  const resolverRule =
    parsedBase.hostname && parsedBase.hostname !== '127.0.0.1' && parsedBase.hostname !== 'localhost'
      ? [`--host-resolver-rules=MAP ${parsedBase.hostname} 127.0.0.1`]
      : []

  const browser = await chromium.launch({
    headless: true,
    args: resolverRule,
    ...(executablePath ? { executablePath } : {}),
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  const pageErrors = []
  const consoleErrors = []
  const httpFailures = []

  page.on('pageerror', (err) => {
    pageErrors.push(err?.stack || err?.message || String(err))
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 400) {
      httpFailures.push(`${res.status()} ${res.request().method()} ${res.url()}`)
    }
  })

  let createdSpaceName = null

  try {
    await loginToFrappe(page)
    await page.goto(`${BASE_URL}/scribble`, { waitUntil: 'networkidle' })
    await page.evaluate(() => {
      localStorage.removeItem('scribble:settings:v1')
      localStorage.removeItem('theme')
    })
    await page.reload({ waitUntil: 'networkidle' })

    // 1. Verify TemplatesDialog on Home (all 10 templates + search filter)
    const homeDialog = await openTemplatesDialogFromHome(page)
    for (const tpl of EXPECTED_TEMPLATES) {
      await homeDialog.locator(`[data-template-id="${tpl.id}"]`).waitFor({ state: 'visible' })
    }

    const searchInput = homeDialog.locator('input[type="search"]').first()
    await searchInput.fill('CI/CD')
    await homeDialog.locator('[data-template-id="cicd-pipeline"]').waitFor({ state: 'visible' })
    await homeDialog.locator('[data-template-id="hiring-pipeline"]').waitFor({ state: 'hidden' })
    await searchInput.fill('')
    await homeDialog.locator('[data-template-id="hiring-pipeline"]').waitFor({ state: 'visible' })

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00-templates-gallery.png') })

    // 2. Create a space from the first template via Home TemplatesDialog
    await homeDialog.locator(`[data-template-id="${EXPECTED_TEMPLATES[0].id}"]`).click()
    const spaceNameInput = homeDialog.locator('input[aria-label="New space name"]').first()
    await spaceNameInput.fill('__E2E_Acceptance_Test_Space__')
    await homeDialog.locator('button').filter({ hasText: /^Create Space$/i }).first().click()

    await page.waitForURL(/\/scribble\/space\/[^/?#]+/, { timeout: 15000 })
    const match = page.url().match(/\/scribble\/space\/([^/?#]+)/)
    createdSpaceName = match ? decodeURIComponent(match[1]) : null
    assert.ok(createdSpaceName, `Expected space URL after creating from template, got ${page.url()}`)

    await page.waitForLoadState('networkidle')

    // 3. Load and verify all 10 templates inside Space canvas
    for (let i = 0; i < EXPECTED_TEMPLATES.length; i++) {
      const tpl = EXPECTED_TEMPLATES[i]
      if (i > 0) {
        const spaceDialog = await openTemplatesDialogInSpace(page)
        await spaceDialog.locator(`[data-template-id="${tpl.id}"]`).click()

        const replaceBtn = spaceDialog
          .locator('button')
          .filter({ hasText: /Replace Canvas/i })
          .first()
        await replaceBtn.waitFor({ state: 'visible', timeout: 5000 })
        await replaceBtn.click()
        await waitForDialogClosed(page)
      }

      await inspectRenderedCanvas(page, tpl.title)
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${String(i + 1).padStart(2, '0')}-${tpl.id}.png`),
      })
    }

    // 4. Verify Insert Below Existing + Ctrl+Z undo in Space canvas
    const preInsertCount = await page.evaluate(() => {
      const stage = document.querySelector('.will-change-transform')
      const connectorLayer = stage?.querySelector('svg[width="1"][height="1"]')
      return Array.from(stage?.querySelectorAll('svg') ?? []).filter((s) => s !== connectorLayer)
        .length
    })
    const insertDialog = await openTemplatesDialogInSpace(page)
    await insertDialog.locator('[data-template-id="cicd-pipeline"]').click()
    await insertDialog.locator('button').filter({ hasText: /Insert Below Existing/i }).first().click()
    await waitForDialogClosed(page)
    await page.waitForTimeout(300)
    const postInsertCount = await page.evaluate(() => {
      const stage = document.querySelector('.will-change-transform')
      const connectorLayer = stage?.querySelector('svg[width="1"][height="1"]')
      return Array.from(stage?.querySelectorAll('svg') ?? []).filter((s) => s !== connectorLayer)
        .length
    })
    assert.ok(
      postInsertCount > preInsertCount,
      `Expected Insert Below Existing to increase shape count (${preInsertCount} -> ${postInsertCount})`,
    )
    await page.keyboard.press('Control+z')
    await page.waitForTimeout(250)
    const postUndoCount = await page.evaluate(() => {
      const stage = document.querySelector('.will-change-transform')
      const connectorLayer = stage?.querySelector('svg[width="1"][height="1"]')
      return Array.from(stage?.querySelectorAll('svg') ?? []).filter((s) => s !== connectorLayer)
        .length
    })
    assert.equal(
      postUndoCount,
      preInsertCount,
      `Expected Ctrl+Z to restore pre-insert shape count (${preInsertCount}), got ${postUndoCount}`,
    )

    // 5. Verify SettingsDialog via UI button, Escape close, and Ctrl+Shift+, shortcut
    await openSettingsViaButton(page)
    await page.keyboard.press('Escape')
    await waitForDialogClosed(page)

    await page.keyboard.press('Control+Shift+,')
    const settingsDialog = await waitForVisibleDialog(page)

    // Navigate all 6 tabs and capture screenshots
    for (let t = 0; t < SETTINGS_TABS.length; t++) {
      const tabLabel = SETTINGS_TABS[t]
      const tab = settingsDialog.getByRole('tab', { name: new RegExp(tabLabel, 'i') }).first()
      await tab.waitFor({ state: 'visible', timeout: 10000 })
      await tab.click()
      const selected = await tab.getAttribute('aria-selected')
      assert.equal(selected, 'true', `Expected tab "${tabLabel}" to become selected`)
      const panel = settingsDialog.locator('[role="tabpanel"]:visible').first()
      await panel.waitFor({ state: 'visible', timeout: 10000 })
      const text = (await panel.innerText()).trim()
      assert.ok(text.length > 0, `Expected tab panel "${tabLabel}" to render content`)
      if (t === 1) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-settings-preferences.png') })
      } else if (t === 2) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12-settings-canvas.png') })
      }
    }

    // 6. Toggle settings and verify persistence across page reload
    await settingsDialog.getByRole('tab', { name: /Preferences/i }).first().click()
    await settingsDialog.locator('[data-theme-card="dark"]').click()
    const reducedMotionSwitch = rowSwitch(settingsDialog, 'Reduced motion')
    await reducedMotionSwitch.waitFor({ state: 'visible', timeout: 10000 })
    const initialReducedMotion = (await reducedMotionSwitch.getAttribute('aria-checked')) === 'true'
    await reducedMotionSwitch.click()
    const updatedReducedMotion = (await reducedMotionSwitch.getAttribute('aria-checked')) === 'true'
    assert.notEqual(
      updatedReducedMotion,
      initialReducedMotion,
      'Expected Reduced motion switch state to toggle',
    )

    await settingsDialog.getByRole('tab', { name: /Canvas & Grid/i }).first().click()
    const snapSwitch = rowSwitch(settingsDialog, 'Snap to grid')
    await snapSwitch.waitFor({ state: 'visible', timeout: 10000 })
    const initialSnap = (await snapSwitch.getAttribute('aria-checked')) === 'true'
    await snapSwitch.click()
    const updatedSnap = (await snapSwitch.getAttribute('aria-checked')) === 'true'
    assert.notEqual(updatedSnap, initialSnap, 'Expected Snap to grid switch to toggle')

    await page.keyboard.press('Escape')
    await waitForDialogClosed(page)

    // Reload and verify persistence
    await page.reload({ waitUntil: 'networkidle' })
    const storedRaw = await page.evaluate(() => localStorage.getItem('scribble:settings:v1'))
    assert.ok(storedRaw, 'Expected scribble:settings:v1 to be persisted in localStorage')
    const stored = JSON.parse(storedRaw)
    assert.equal(stored.colorScheme, 'dark', 'Expected dark theme to persist in localStorage')
    assert.equal(
      stored.reducedMotion,
      updatedReducedMotion,
      'Expected reducedMotion to persist in localStorage',
    )
    assert.equal(
      stored.defaultSnapToGrid,
      updatedSnap,
      'Expected defaultSnapToGrid to persist in localStorage',
    )

    await page.keyboard.press('Control+Shift+,')
    const reopenedSettings = await waitForVisibleDialog(page)

    await reopenedSettings.getByRole('tab', { name: /Preferences/i }).first().click()
    assert.equal(
      await reopenedSettings.locator('[data-theme-card="dark"]').getAttribute('aria-pressed'),
      'true',
      'Expected Dark theme card to remain active after reload',
    )
    assert.equal(
      (await rowSwitch(reopenedSettings, 'Reduced motion').getAttribute('aria-checked')) === 'true',
      updatedReducedMotion,
      'Expected Reduced motion switch state to persist across reload',
    )

    await reopenedSettings.getByRole('tab', { name: /Canvas & Grid/i }).first().click()
    assert.equal(
      (await rowSwitch(reopenedSettings, 'Snap to grid').getAttribute('aria-checked')) === 'true',
      updatedSnap,
      'Expected Snap to grid state to persist across reload',
    )

    // Restore light theme & reset defaults cleanly
    await reopenedSettings.getByRole('tab', { name: /Preferences/i }).first().click()
    await reopenedSettings.locator('[data-theme-card="light"]').click()
    await page.keyboard.press('Escape')
    await waitForDialogClosed(page)

    // 7. Mobile viewport (375x812) check for SettingsDialog zero horizontal overflow
    await page.setViewportSize({ width: 375, height: 812 })
    await page.keyboard.press('Control+Shift+,')
    const mobileSettings = await waitForVisibleDialog(page)
    for (const tabLabel of ['Canvas & Grid', 'Flowchart Defaults', 'Workspace']) {
      const tab = mobileSettings.getByRole('tab', { name: new RegExp(tabLabel, 'i') }).first()
      await tab.click()
      const panel = mobileSettings.locator('[role="tabpanel"]:visible').first()
      await panel.waitFor({ state: 'visible', timeout: 10000 })
      const overflow = await page.evaluate(() => {
        const panelEl = document.querySelector('[role="dialog"]:not([inert]) [role="tabpanel"]:not([hidden])')
        const docOverflow = document.documentElement.scrollWidth - window.innerWidth
        const panelOverflow = panelEl ? panelEl.scrollWidth - panelEl.clientWidth : 0
        return {
          docScrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          docOverflow,
          panelScrollWidth: panelEl?.scrollWidth ?? 0,
          panelClientWidth: panelEl?.clientWidth ?? 0,
          panelOverflow,
        }
      })
      assert.ok(
        overflow.docOverflow <= 1,
        `Mobile 375px horizontal doc overflow on "${tabLabel}": ${JSON.stringify(overflow)}`,
      )
      assert.ok(
        overflow.panelOverflow <= 1,
        `Mobile 375px horizontal panel overflow on "${tabLabel}": ${JSON.stringify(overflow)}`,
      )
    }
    await page.keyboard.press('Escape')
    await waitForDialogClosed(page)
    await page.setViewportSize({ width: 1440, height: 900 })
  } finally {
    if (createdSpaceName) {
      await page
        .evaluate(async (spaceName) => {
          const csrfToken = window.csrf_token || window.frappe?.csrf_token || ''
          const body = new URLSearchParams({ name: spaceName })
          await fetch('/api/method/scribble.api.space.delete_space', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              ...(csrfToken ? { 'X-Frappe-CSRF-Token': csrfToken } : {}),
            },
            body,
            credentials: 'include',
          })
        }, createdSpaceName)
        .catch(() => {})
    }
    await browser.close()
  }

  assert.deepEqual(pageErrors, [], `Uncaught pageerror(s): ${pageErrors.join('\n')}`)
  assert.deepEqual(
    consoleErrors,
    [],
    `Console error(s): ${consoleErrors.join('\n')}\nHTTP >=400 responses: ${httpFailures.join('\n')}`,
  )
  console.log(`E2E acceptance passed! Screenshots written to ${SCREENSHOT_DIR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
