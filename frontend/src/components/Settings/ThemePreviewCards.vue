<template>
	<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
		<!-- Light Theme Card -->
		<button
			type="button"
			data-theme-card="light"
			:aria-pressed="selectedScheme === 'light'"
			class="text-left rounded-6 border overflow-hidden cursor-pointer transition-all bg-surface-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			:class="
				selectedScheme === 'light'
					? 'border-outline-gray-7 ring-1 ring-outline-gray-7/20'
					: 'border-outline-gray-2 hover:border-outline-gray-4'
			"
			@click="selectScheme('light')"
		>
			<div class="pl-4 pt-3.5 bg-surface-gray-2">
				<div class="bg-white rounded-tl-1 border-t border-l border-gray-200/80 overflow-hidden">
					<div class="flex gap-1 py-1 px-1.5 border-b border-gray-100">
						<span class="size-1.5 bg-[#FF5F57] rounded-full" />
						<span class="size-1.5 bg-[#FEBC2D] rounded-full" />
						<span class="size-1.5 bg-[#28C840] rounded-full" />
					</div>
					<div class="p-2.5 space-y-2">
						<div class="flex items-center gap-1.5">
							<span class="size-2.5 rounded-1 bg-indigo-500/80" />
							<span class="text-[11px] font-semibold text-gray-700">Scribble</span>
						</div>
						<div class="flex items-center gap-1.5">
							<div class="h-4 flex-1 rounded-1 bg-indigo-50 border border-indigo-200" />
							<div class="h-0.5 w-3 bg-gray-300" />
							<div class="h-4 flex-1 rounded-1 bg-emerald-50 border border-emerald-200" />
						</div>
					</div>
				</div>
			</div>
			<div class="flex items-center justify-between px-3 py-2 border-t border-outline-gray-1">
				<span class="text-sm font-medium text-ink-gray-8">Light</span>
				<span
					class="rounded-full size-3.5 transition-colors"
					:class="
						selectedScheme === 'light'
							? 'border-4 border-outline-gray-7'
							: 'border border-outline-gray-4'
					"
				/>
			</div>
		</button>

		<!-- Dark Theme Card -->
		<button
			type="button"
			data-theme-card="dark"
			:aria-pressed="selectedScheme === 'dark'"
			class="text-left rounded-6 border overflow-hidden cursor-pointer transition-all bg-surface-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			:class="
				selectedScheme === 'dark'
					? 'border-outline-gray-7 ring-1 ring-outline-gray-7/20'
					: 'border-outline-gray-2 hover:border-outline-gray-4'
			"
			@click="selectScheme('dark')"
		>
			<div class="pl-4 pt-3.5 bg-surface-gray-2">
				<div class="bg-zinc-900 rounded-tl-1 border-t border-l border-zinc-800 overflow-hidden">
					<div class="flex gap-1 py-1 px-1.5 border-b border-zinc-800">
						<span class="size-1.5 bg-[#FF5F57] rounded-full" />
						<span class="size-1.5 bg-[#FEBC2D] rounded-full" />
						<span class="size-1.5 bg-[#28C840] rounded-full" />
					</div>
					<div class="p-2.5 space-y-2">
						<div class="flex items-center gap-1.5">
							<span class="size-2.5 rounded-1 bg-indigo-400" />
							<span class="text-[11px] font-semibold text-zinc-200">Scribble</span>
						</div>
						<div class="flex items-center gap-1.5">
							<div class="h-4 flex-1 rounded-1 bg-indigo-950/80 border border-indigo-700/70" />
							<div class="h-0.5 w-3 bg-zinc-600" />
							<div class="h-4 flex-1 rounded-1 bg-emerald-950/80 border border-emerald-700/70" />
						</div>
					</div>
				</div>
			</div>
			<div class="flex items-center justify-between px-3 py-2 border-t border-outline-gray-1">
				<span class="text-sm font-medium text-ink-gray-8">Dark</span>
				<span
					class="rounded-full size-3.5 transition-colors"
					:class="
						selectedScheme === 'dark'
							? 'border-4 border-outline-gray-7'
							: 'border border-outline-gray-4'
					"
				/>
			</div>
		</button>

		<!-- System Theme Card -->
		<button
			type="button"
			data-theme-card="system"
			:aria-pressed="selectedScheme === 'system'"
			class="text-left rounded-6 border overflow-hidden cursor-pointer transition-all bg-surface-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			:class="
				selectedScheme === 'system'
					? 'border-outline-gray-7 ring-1 ring-outline-gray-7/20'
					: 'border-outline-gray-2 hover:border-outline-gray-4'
			"
			@click="selectScheme('system')"
		>
			<div class="flex">
				<div class="flex-1 pl-3 pt-3.5 bg-surface-gray-2">
					<div class="bg-white rounded-tl-1 border-t border-l border-gray-200/80 overflow-hidden h-full">
						<div class="flex gap-1 py-1 px-1.5 border-b border-gray-100">
							<span class="size-1.5 bg-[#FF5F57] rounded-full" />
							<span class="size-1.5 bg-[#FEBC2D] rounded-full" />
							<span class="size-1.5 bg-[#28C840] rounded-full" />
						</div>
						<div class="p-2 space-y-2">
							<span class="block text-[11px] font-semibold text-gray-700 truncate">Light</span>
							<div class="h-4 w-full rounded-1 bg-indigo-50 border border-indigo-200" />
						</div>
					</div>
				</div>
				<div class="flex-1 pl-3 pt-3.5 bg-surface-gray-3">
					<div class="bg-zinc-900 rounded-tl-1 border-t border-l border-zinc-800 overflow-hidden h-full">
						<div class="flex gap-1 py-1 px-1.5 border-b border-zinc-800">
							<span class="size-1.5 bg-[#FF5F57] rounded-full" />
							<span class="size-1.5 bg-[#FEBC2D] rounded-full" />
							<span class="size-1.5 bg-[#28C840] rounded-full" />
						</div>
						<div class="p-2 space-y-2">
							<span class="block text-[11px] font-semibold text-zinc-200 truncate">Dark</span>
							<div class="h-4 w-full rounded-1 bg-indigo-950/80 border border-indigo-700/70" />
						</div>
					</div>
				</div>
			</div>
			<div class="flex items-center justify-between px-3 py-2 border-t border-outline-gray-1">
				<span class="text-sm font-medium text-ink-gray-8">System</span>
				<span
					class="rounded-full size-3.5 transition-colors"
					:class="
						selectedScheme === 'system'
							? 'border-4 border-outline-gray-7'
							: 'border border-outline-gray-4'
					"
				/>
			</div>
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useColorScheme, type ColorScheme } from 'frappe-ui'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore } from '@/stores/settings'

const route = useRoute()
const canvas = useCanvasStore()
const settingsStore = useSettingsStore()
const { resolvedColorScheme, setColorScheme } = useColorScheme()

const selectedScheme = computed(() => settingsStore.settings.colorScheme)

function selectScheme(scheme: ColorScheme) {
	settingsStore.updateSettings({ colorScheme: scheme })
	setColorScheme(scheme)
	if (route.name === 'Space') {
		canvas.setTheme(resolvedColorScheme.value)
	}
}
</script>
