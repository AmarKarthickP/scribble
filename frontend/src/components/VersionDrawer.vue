<template>
	<Transition
		enter-active-class="transition-transform duration-300 ease-out"
		enter-from-class="translate-x-full"
		enter-to-class="translate-x-0"
		leave-active-class="transition-transform duration-200 ease-in"
		leave-from-class="translate-x-0"
		leave-to-class="translate-x-full"
	>
		<aside
			v-if="open"
			class="fixed right-0 top-0 bottom-0 z-30 w-[340px] max-w-[92vw] bg-surface-elevation-1 border-l border-outline-gray-1 shadow-xl flex flex-col"
			aria-label="Version History"
		>
			<!-- Header -->
			<div class="flex items-center justify-between px-4 py-3.5 border-b border-outline-gray-1 shrink-0">
				<div class="flex items-center gap-2">
					<span class="lucide-history size-4 text-ink-gray-6" />
					<h2 class="text-sm font-semibold text-ink-gray-9">Version History</h2>
				</div>
				<Button
					variant="ghost"
					theme="gray"
					size="sm"
					icon="lucide-x"
					aria-label="Close version history"
					@click="open = false"
				/>
			</div>

			<!-- Save named snapshot -->
			<div class="p-3.5 border-b border-outline-gray-1 bg-surface-gray-1/50 shrink-0">
				<form class="flex items-center gap-2" @submit.prevent="handleCreateSnapshot">
					<TextInput
						v-model="newLabel"
						size="sm"
						placeholder="Snapshot label (optional)"
						class="flex-1"
					/>
					<Button
						type="submit"
						variant="solid"
						theme="gray"
						size="sm"
						label="Save"
						:loading="isSaving"
					/>
				</form>
				<p class="text-[11px] text-ink-gray-5 mt-1.5">
					Saves an immutable snapshot you can restore anytime.
				</p>
			</div>

			<!-- Timeline list -->
			<div class="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
				<div v-if="isLoading" class="py-10 flex flex-col items-center gap-2 text-ink-gray-5">
					<span class="lucide-loader-2 size-5 animate-spin" />
					<span class="text-xs">Loading history…</span>
				</div>

				<div
					v-else-if="versions.length === 0"
					class="py-12 px-4 text-center flex flex-col items-center gap-2"
				>
					<span class="lucide-clock size-6 text-ink-gray-4" />
					<p class="text-sm font-medium text-ink-gray-7">No snapshots yet</p>
					<p class="text-xs text-ink-gray-5">
						Save a snapshot above or publish this space to create one automatically.
					</p>
				</div>

				<div
					v-for="ver in versions"
					:key="ver.name"
					class="group rounded-4 border border-outline-gray-1 bg-surface-base p-3 hover:border-outline-gray-2 transition-colors"
				>
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<div class="flex items-center gap-1.5">
								<span class="text-[11px] font-mono font-medium text-ink-gray-5">
									v{{ ver.version_number }}
								</span>
								<span class="text-xs font-medium text-ink-gray-9 truncate">
									{{ ver.label }}
								</span>
							</div>
							<div class="flex items-center gap-2 mt-1 text-[11px] text-ink-gray-5">
								<span>{{ formatDate(ver.creation) }}</span>
								<span>·</span>
								<span>{{ ver.node_count }} items</span>
								<span
									v-if="ver.is_auto"
									class="rounded-full bg-surface-gray-2 px-1.5 py-0 text-[10px] text-ink-gray-6"
								>
									auto
								</span>
							</div>
							<p class="text-[11px] text-ink-gray-4 mt-0.5 truncate">
								by {{ ver.created_by_name || ver.created_by }}
							</p>
						</div>
					</div>

					<div class="flex items-center justify-end gap-1.5 mt-2.5 pt-2 border-t border-outline-gray-1">
						<Button
							variant="ghost"
							theme="red"
							size="sm"
							icon="lucide-trash-2"
							tooltip="Delete snapshot"
							aria-label="Delete snapshot"
							@click="handleDelete(ver)"
						/>
						<Button
							variant="subtle"
							theme="gray"
							size="sm"
							label="Restore"
							icon-left="lucide-rotate-ccw"
							:loading="restoringId === ver.name"
							@click="handleRestore(ver)"
						/>
					</div>
				</div>
			</div>
		</aside>
	</Transition>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button, TextInput, toast } from 'frappe-ui'
import type { SceneDocument } from '@/canvas/types'
import { useCanvasStore } from '@/stores/canvas'
import { useSpacesStore, type ScribbleVersionEntry } from '@/stores/spaces'

const props = defineProps<{
	spaceName: string
}>()

const emit = defineEmits<{
	restored: [versionNumber: number]
}>()

const open = defineModel<boolean>({ required: true })

const canvas = useCanvasStore()
const spacesStore = useSpacesStore()

const versions = ref<ScribbleVersionEntry[]>([])
const isLoading = ref(false)
const isSaving = ref(false)
const restoringId = ref<string | null>(null)
const newLabel = ref('')

function formatDate(raw: string): string {
	try {
		const dt = new Date(raw.replace(' ', 'T'))
		return dt.toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		})
	} catch {
		return raw
	}
}

async function fetchVersions() {
	if (!props.spaceName) return
	isLoading.value = true
	try {
		versions.value = await spacesStore.listVersions(props.spaceName)
	} catch (err) {
		console.error(err)
		toast.error('Could not load version history')
	} finally {
		isLoading.value = false
	}
}

async function handleCreateSnapshot() {
	if (!props.spaceName || isSaving.value) return
	isSaving.value = true
	try {
		const created = await spacesStore.createVersion(props.spaceName, newLabel.value.trim())
		versions.value = [created, ...versions.value]
		newLabel.value = ''
		toast.success(`Saved snapshot v${created.version_number}`)
	} catch (err) {
		console.error(err)
		toast.error('Could not create snapshot')
	} finally {
		isSaving.value = false
	}
}

async function handleRestore(ver: ScribbleVersionEntry) {
	if (restoringId.value) return
	restoringId.value = ver.name
	try {
		const res = await spacesStore.restoreVersion(ver.name)
		const parsed = JSON.parse(res.scene_json) as SceneDocument
		canvas.loadScene({
			...parsed,
			meta: { ...parsed.meta, title: res.title },
		})
		await fetchVersions()
		emit('restored', res.restored_version)
		toast.success(`Restored version v${res.restored_version}`)
	} catch (err) {
		console.error(err)
		toast.error('Could not restore version')
	} finally {
		restoringId.value = null
	}
}

async function handleDelete(ver: ScribbleVersionEntry) {
	try {
		await spacesStore.deleteVersion(ver.name)
		versions.value = versions.value.filter((v) => v.name !== ver.name)
		toast.success(`Deleted snapshot v${ver.version_number}`)
	} catch (err) {
		console.error(err)
		toast.error('Could not delete snapshot')
	}
}

watch(open, (isOpen) => {
	if (isOpen) void fetchVersions()
})
</script>
