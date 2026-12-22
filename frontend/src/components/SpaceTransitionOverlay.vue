<template>
	<div
		v-if="state.phase !== 'idle' && state.rect"
		class="space-transition-overlay fixed inset-0 z-50 pointer-events-none overflow-hidden"
		:class="{ 'is-fading': state.phase === 'fading' }"
		aria-hidden="true"
	>
		<!-- Soft backdrop scrim over Home while card expands -->
		<div
			class="absolute inset-0 bg-surface-base/70 transition-opacity duration-300 ease-out"
			:class="state.expanded ? 'opacity-100' : 'opacity-0'"
		/>

		<!-- Expanding canvas surface using GPU-composited clip-path -->
		<div
			class="expanding-surface absolute inset-0 bg-surface-base"
			:class="{ dark: state.canvasMeta?.theme === 'dark' }"
			:style="[surfaceClipStyle, surfaceGridStyle]"
		>
			<!-- Card preview content fades out quickly as it opens into the canvas -->
			<div
				class="absolute flex flex-col overflow-hidden transition-opacity duration-200 ease-out"
				:class="state.expanded ? 'opacity-0' : 'opacity-100'"
				:style="cardInnerStyle"
			>
				<div class="h-28 border-b border-outline-gray-1 flex items-center justify-center text-ink-gray-4">
					<span class="lucide-workflow size-7 opacity-40" />
				</div>
				<div class="flex-1 bg-surface-sidebar p-3.5">
					<div class="text-sm font-medium text-ink-gray-8 truncate">
						{{ state.title }}
					</div>
				</div>
			</div>
		</div>

		<!-- Crisp initial card border frame that softens away as expansion begins -->
		<div
			class="absolute border border-outline-gray-2 shadow-lg transition-opacity duration-200 ease-out"
			:class="state.expanded ? 'opacity-0' : 'opacity-100'"
			:style="cardFrameStyle"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import { getGridBackgroundStyle } from '@/canvas/camera'
import { useSpaceTransition } from '@/composables/useSpaceTransition'

const { state } = useSpaceTransition()

const surfaceGridStyle = computed<CSSProperties>(() => {
	const grid = state.canvasMeta?.grid ?? { visible: true, size: 20, style: 'dots' as const }
	return getGridBackgroundStyle({ panX: 0, panY: 0, zoom: 1 }, { ...grid, snap: false })
})

const surfaceClipStyle = computed<CSSProperties>(() => {
	const r = state.rect
	if (!r) return {}

	if (state.expanded) {
		return {
			clipPath: 'inset(0px 0px 0px 0px round 0px)',
		}
	}

	const rightInset = Math.max(0, state.viewport.width - r.right)
	const bottomInset = Math.max(0, state.viewport.height - r.bottom)

	return {
		clipPath: `inset(${r.top}px ${rightInset}px ${bottomInset}px ${r.left}px round ${r.radius})`,
	}
})

const cardInnerStyle = computed<CSSProperties>(() => {
	const r = state.rect
	if (!r) return {}
	return {
		top: `${r.top}px`,
		left: `${r.left}px`,
		width: `${r.width}px`,
		height: `${r.height}px`,
	}
})

const cardFrameStyle = computed<CSSProperties>(() => {
	const r = state.rect
	if (!r) return {}
	return {
		top: `${r.top}px`,
		left: `${r.left}px`,
		width: `${r.width}px`,
		height: `${r.height}px`,
		borderRadius: r.radius,
	}
})
</script>

<style scoped>
.space-transition-overlay {
	opacity: 1;
	transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.space-transition-overlay.is-fading {
	opacity: 0;
}

.expanding-surface {
	will-change: clip-path;
	transition: clip-path 460ms cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
