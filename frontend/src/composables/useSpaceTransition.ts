import { reactive, readonly } from 'vue'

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
	openedFromCard: boolean
}

const state = reactive<SpaceTransitionState>({
	phase: 'idle',
	expanded: false,
	rect: null,
	viewport: { width: 0, height: 0 },
	title: '',
	sourceSpaceName: null,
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
	if (typeof window === 'undefined' || !window.matchMedia) return false
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useSpaceTransition() {
	function startExpandFromElement(
		el: HTMLElement | null,
		spaceName: string,
		title: string,
		onCovered: () => void,
	) {
		clearTimers()

		if (!el || prefersReducedMotion()) {
			state.phase = 'idle'
			state.expanded = false
			state.rect = null
			state.sourceSpaceName = null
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
		state.openedFromCard = false
	}

	return {
		state: readonly(state),
		startExpandFromElement,
		finishReveal,
		reset,
	}
}
