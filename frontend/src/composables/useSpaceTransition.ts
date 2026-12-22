import { reactive, readonly } from 'vue'
import { readPersistedSettings } from '@/stores/settings'
import type { SpaceCanvasMeta } from '@/stores/spaces'

export interface CardRect {
	top: number
	left: number
	width: number
	height: number
	right: number
	bottom: number
	radius: string
}

type TransitionPhase = 'idle' | 'expanding' | 'fading'

interface SpaceTransitionState {
	phase: TransitionPhase
	expanded: boolean
	rect: CardRect | null
	viewport: { width: number; height: number }
	title: string
	sourceSpaceName: string | null
	canvasMeta: SpaceCanvasMeta | null
	openedFromCard: boolean
}

const state = reactive<SpaceTransitionState>({
	phase: 'idle',
	expanded: false,
	rect: null,
	viewport: { width: 0, height: 0 },
	title: '',
	sourceSpaceName: null,
	canvasMeta: null,
	openedFromCard: false,
})

let expandTimer: ReturnType<typeof setTimeout> | null = null
let fadeTimer: ReturnType<typeof setTimeout> | null = null
let raf1: number | null = null
let raf2: number | null = null

export const EXPAND_DURATION_MS = 460
export const FADE_DURATION_MS = 220

function clearTimers() {
	if (expandTimer) {
		clearTimeout(expandTimer)
		expandTimer = null
	}
	if (fadeTimer) {
		clearTimeout(fadeTimer)
		fadeTimer = null
	}
	if (raf1 !== null) {
		cancelAnimationFrame(raf1)
		raf1 = null
	}
	if (raf2 !== null) {
		cancelAnimationFrame(raf2)
		raf2 = null
	}
}

export function prefersReducedMotion(): boolean {
	if (readPersistedSettings().reducedMotion) return true
	if (typeof window === 'undefined' || !window.matchMedia) return false
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useSpaceTransition() {
	function startExpandFromElement(
		el: HTMLElement | null,
		spaceName: string,
		title: string,
		onCovered: () => void,
		canvasMeta?: SpaceCanvasMeta | null,
	) {
		clearTimers()

		if (!el || prefersReducedMotion()) {
			state.phase = 'idle'
			state.expanded = false
			state.rect = null
			state.sourceSpaceName = null
			state.canvasMeta = null
			state.openedFromCard = false
			onCovered()
			return
		}

		const domRect = el.getBoundingClientRect()
		const computed = window.getComputedStyle(el)
		const radius = computed.borderRadius || '8px'

		state.rect = {
			top: domRect.top,
			left: domRect.left,
			width: domRect.width,
			height: domRect.height,
			right: domRect.right,
			bottom: domRect.bottom,
			radius,
		}
		state.viewport = {
			width: window.innerWidth,
			height: window.innerHeight,
		}
		state.title = title
		state.sourceSpaceName = spaceName
		state.canvasMeta = canvasMeta ?? null
		state.openedFromCard = true
		state.expanded = false
		state.phase = 'expanding'

		// Wait for initial clipped frame to paint before expanding to fullscreen
		raf1 = requestAnimationFrame(() => {
			raf2 = requestAnimationFrame(() => {
				state.expanded = true
			})
		})

		expandTimer = setTimeout(() => {
			onCovered()
		}, EXPAND_DURATION_MS)
	}

	function startExpandFromCenter(
		spaceName: string,
		title: string,
		onCovered: () => void,
		canvasMeta?: SpaceCanvasMeta | null,
	) {
		clearTimers()

		if (prefersReducedMotion()) {
			state.phase = 'idle'
			state.expanded = false
			state.rect = null
			state.sourceSpaceName = null
			state.canvasMeta = null
			state.openedFromCard = false
			onCovered()
			return
		}

		const vw = window.innerWidth
		const vh = window.innerHeight
		const width = Math.min(340, vw * 0.8)
		const height = Math.min(200, vh * 0.5)
		const left = (vw - width) / 2
		const top = (vh - height) / 2

		state.rect = {
			top,
			left,
			width,
			height,
			right: left + width,
			bottom: top + height,
			radius: '12px',
		}
		state.viewport = { width: vw, height: vh }
		state.title = title
		state.sourceSpaceName = spaceName
		state.canvasMeta = canvasMeta ?? null
		state.openedFromCard = true
		state.expanded = false
		state.phase = 'expanding'

		raf1 = requestAnimationFrame(() => {
			raf2 = requestAnimationFrame(() => {
				state.expanded = true
			})
		})

		expandTimer = setTimeout(() => {
			onCovered()
		}, EXPAND_DURATION_MS)
	}

	function finishReveal() {
		if (state.phase === 'idle') return
		if (expandTimer) {
			clearTimeout(expandTimer)
			expandTimer = null
		}
		state.expanded = true
		state.phase = 'fading'
		state.openedFromCard = false

		fadeTimer = setTimeout(() => {
			reset()
		}, FADE_DURATION_MS + 40)
	}

	function reset() {
		clearTimers()
		state.phase = 'idle'
		state.expanded = false
		state.rect = null
		state.title = ''
		state.sourceSpaceName = null
		state.canvasMeta = null
		state.openedFromCard = false
	}

	return {
		state: readonly(state),
		startExpandFromElement,
		startExpandFromCenter,
		finishReveal,
		reset,
	}
}
