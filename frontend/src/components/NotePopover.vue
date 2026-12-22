<template>
	<Dialog
		v-model:open="open"
		:title="itemTitle"
		size="md"
	>
		<div class="flex flex-col gap-4 py-1">
			<!-- Markdown note -->
			<div class="flex flex-col gap-1.5">
				<label class="text-xs font-medium text-ink-gray-6">Notes (Markdown)</label>
				<textarea
					v-model="draft.markdown"
					rows="4"
					placeholder="Add rich context, decisions, specs, or links…"
					class="w-full rounded-4 border border-outline-gray-2 bg-surface-base p-2.5 text-sm text-ink-gray-9 outline-none focus:border-primary resize-y"
				/>
			</div>

			<!-- Code snippet -->
			<div class="flex flex-col gap-1.5">
				<div class="flex items-center justify-between">
					<label class="text-xs font-medium text-ink-gray-6">Code snippet (optional)</label>
					<input
						v-model="draft.codeLanguage"
						type="text"
						placeholder="e.g. ts, python, sql"
						class="w-28 h-6 rounded-2 border border-outline-gray-2 bg-surface-base px-2 text-[11px] font-mono text-ink-gray-7 outline-none"
					/>
				</div>
				<textarea
					v-model="draft.code"
					rows="3"
					placeholder="Paste code or pseudo-code…"
					class="w-full rounded-4 border border-outline-gray-2 bg-surface-gray-1/60 p-2.5 text-xs font-mono text-ink-gray-9 outline-none focus:border-primary resize-y"
				/>
			</div>

			<!-- Linked sub-diagram -->
			<div class="flex flex-col gap-1.5">
				<label class="text-xs font-medium text-ink-gray-6">Linked sub-diagram (optional)</label>
				<div class="flex items-center gap-2">
					<select
						v-model="draft.subSpaceId"
						class="flex-1 h-8 rounded-3 border border-outline-gray-2 bg-surface-base px-2.5 text-xs text-ink-gray-8 outline-none"
					>
						<option :value="null">None</option>
						<option
							v-for="sp in spacesStore.spaces"
							:key="sp.name"
							:value="sp.name"
						>
							{{ sp.title }}
						</option>
					</select>
					<router-link
						v-if="draft.subSpaceId"
						:to="{ name: 'Space', params: { name: draft.subSpaceId } }"
						class="inline-flex items-center gap-1 h-8 px-2.5 rounded-3 border border-outline-gray-2 text-xs font-medium text-ink-gray-7 hover:bg-surface-gray-1"
					>
						<span>Open</span>
						<span class="lucide-external-link size-3" />
					</router-link>
				</div>
			</div>

			<div class="flex items-center justify-between pt-2 border-t border-outline-gray-1">
				<Button
					variant="ghost"
					theme="red"
					size="sm"
					label="Clear note"
					@click="clearNote"
				/>
				<div class="flex items-center gap-2">
					<Button
						variant="outline"
						theme="gray"
						size="sm"
						label="Cancel"
						@click="open = false"
					/>
					<Button
						variant="solid"
						theme="gray"
						size="sm"
						label="Save note"
						@click="saveNote"
					/>
				</div>
			</div>
		</div>
	</Dialog>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Button, Dialog, toast } from 'frappe-ui'
import { isBoxItem, type ItemNote } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'
import { useSpacesStore } from '@/stores/spaces'

const props = defineProps<{
	itemId: string | null
}>()

const open = defineModel<boolean>({ required: true })

const canvas = useCanvasStore()
const spacesStore = useSpacesStore()

const draft = reactive<ItemNote>({
	markdown: '',
	code: '',
	codeLanguage: '',
	subSpaceId: null,
	subSpaceTitle: null,
})

const targetItem = computed(() => {
	if (!props.itemId) return null
	const item = canvas.items[props.itemId]
	return item && isBoxItem(item) ? item : null
})

const itemTitle = computed(() => {
	const item = targetItem.value
	if (!item) return 'Node Note'
	return `Note · ${item.name || item.kind}`
})

watch(open, (isOpen) => {
	if (!isOpen) return
	if (!spacesStore.hasLoaded) {
		void spacesStore.fetchSpaces()
	}
	const existing = targetItem.value?.note
	draft.markdown = existing?.markdown ?? ''
	draft.code = existing?.code ?? ''
	draft.codeLanguage = existing?.codeLanguage ?? ''
	draft.subSpaceId = existing?.subSpaceId ?? null
	draft.subSpaceTitle = existing?.subSpaceTitle ?? null
})

function saveNote() {
	if (!props.itemId) return
	const linked = draft.subSpaceId
		? spacesStore.spaces.find((s) => s.name === draft.subSpaceId)
		: undefined
	canvas.setItemNote(props.itemId, {
		markdown: draft.markdown,
		code: draft.code,
		codeLanguage: draft.codeLanguage,
		subSpaceId: draft.subSpaceId,
		subSpaceTitle: linked?.title ?? null,
	})
	toast.success('Note saved')
	open.value = false
}

function clearNote() {
	if (!props.itemId) return
	canvas.setItemNote(props.itemId, null)
	toast.success('Note cleared')
	open.value = false
}
</script>
