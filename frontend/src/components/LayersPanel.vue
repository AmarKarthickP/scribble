<template>
	<Transition
		enter-active-class="transition-all duration-200 ease-out"
		enter-from-class="translate-y-3 opacity-0"
		enter-to-class="translate-y-0 opacity-100"
		leave-active-class="transition-all duration-150 ease-in"
		leave-from-class="translate-y-0 opacity-100"
		leave-to-class="translate-y-3 opacity-0"
	>
		<aside
			v-if="open"
			class="fixed bottom-16 right-4 z-20 w-[264px] max-h-[52vh] rounded-5 border border-outline-gray-1 bg-surface-base/95 backdrop-blur shadow-xl flex flex-col overflow-hidden"
			aria-label="Layers"
		>
			<div class="flex items-center justify-between px-3 py-2.5 border-b border-outline-gray-1 shrink-0">
				<div class="flex items-center gap-2">
					<span class="lucide-layers size-3.5 text-ink-gray-6" />
					<span class="text-xs font-semibold text-ink-gray-9">Layers</span>
					<span class="text-[10px] text-ink-gray-5">{{ reversedItems.length }}</span>
				</div>
				<Button
					variant="ghost"
					theme="gray"
					size="sm"
					icon="lucide-x"
					aria-label="Close layers"
					@click="open = false"
				/>
			</div>

			<div class="flex-1 overflow-y-auto p-1.5 flex flex-col gap-0.5">
				<div
					v-if="reversedItems.length === 0"
					class="py-8 text-center text-xs text-ink-gray-5"
				>
					No layers yet
				</div>

				<div
					v-for="item in reversedItems"
					:key="item.id"
					class="group flex items-center gap-1.5 rounded-3 px-2 py-1.5 text-xs cursor-pointer transition-colors"
					:class="
						store.selectedIds.includes(item.id)
							? 'bg-primary/10 text-ink-gray-9'
							: 'text-ink-gray-7 hover:bg-surface-gray-2'
					"
					@click="store.selectItem(item.id)"
				>
					<span :class="iconForItem(item)" class="size-3.5 text-ink-gray-5 shrink-0" />

					<input
						v-if="editingId === item.id"
						ref="renameInputRef"
						v-model="draftName"
						class="flex-1 min-w-0 bg-surface-base border border-primary rounded-1 px-1 text-xs outline-none"
						@click.stop
						@blur="commitRename(item.id)"
						@keydown.enter.prevent="commitRename(item.id)"
						@keydown.escape.prevent="editingId = null"
					/>
					<span
						v-else
						class="flex-1 min-w-0 truncate"
						:class="item.hidden ? 'line-through opacity-50' : ''"
						@dblclick.stop="startRename(item)"
					>
						{{ labelForItem(item) }}
					</span>

					<div class="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 shrink-0" @click.stop>
						<button
							type="button"
							class="p-0.5 rounded hover:bg-surface-gray-3 text-ink-gray-5"
							title="Move up"
							@click="store.moveItemOrder(item.id, 1)"
						>
							<span class="lucide-chevron-up size-3" />
						</button>
						<button
							type="button"
							class="p-0.5 rounded hover:bg-surface-gray-3 text-ink-gray-5"
							title="Move down"
							@click="store.moveItemOrder(item.id, -1)"
						>
							<span class="lucide-chevron-down size-3" />
						</button>
						<button
							type="button"
							class="p-0.5 rounded hover:bg-surface-gray-3 text-ink-gray-5"
							:title="item.hidden ? 'Show' : 'Hide'"
							@click="store.toggleItemHidden(item.id)"
						>
							<span :class="item.hidden ? 'lucide-eye-off' : 'lucide-eye'" class="size-3" />
						</button>
						<button
							type="button"
							class="p-0.5 rounded hover:bg-surface-gray-3 text-ink-gray-5"
							:title="item.locked ? 'Unlock' : 'Lock'"
							@click="store.toggleItemLock(item.id)"
						>
							<span :class="item.locked ? 'lucide-lock' : 'lucide-unlock'" class="size-3" />
						</button>
					</div>
				</div>
			</div>
		</aside>
	</Transition>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Button } from 'frappe-ui'
import type { CanvasItem } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'

const open = defineModel<boolean>({ required: true })
const store = useCanvasStore()

const editingId = ref<string | null>(null)
const draftName = ref('')
const renameInputRef = ref<HTMLInputElement[] | null>(null)

const reversedItems = computed(() => [...store.orderedItems].reverse())

function iconForItem(item: CanvasItem): string {
	switch (item.kind) {
		case 'frame':
			return 'lucide-frame'
		case 'shape':
			return 'lucide-shapes'
		case 'connector':
			return 'lucide-move-right'
		case 'text':
			return 'lucide-type'
		case 'sticky':
			return 'lucide-sticky-note'
		case 'latex':
			return 'lucide-sigma'
		case 'freehand':
			return 'lucide-pen-tool'
		case 'image':
			return 'lucide-image'
		case 'group':
			return 'lucide-group'
		default:
			return 'lucide-box'
	}
}

function labelForItem(item: CanvasItem): string {
	if (item.name) return item.name
	if (item.kind === 'frame') return item.label || 'Frame'
	if (item.kind === 'text') return item.content?.slice(0, 24) || 'Text'
	if (item.kind === 'sticky') return item.content?.slice(0, 24) || 'Sticky Note'
	if (item.kind === 'latex') return item.expression?.slice(0, 24) || 'LaTeX'
	if (item.kind === 'connector') return item.label?.text || 'Connector'
	return item.kind
}

function startRename(item: CanvasItem) {
	editingId.value = item.id
	draftName.value = labelForItem(item)
	nextTick(() => {
		const el = renameInputRef.value?.[0]
		el?.focus()
		el?.select()
	})
}

function commitRename(id: string) {
	if (editingId.value !== id) return
	store.renameItem(id, draftName.value)
	editingId.value = null
}
</script>
