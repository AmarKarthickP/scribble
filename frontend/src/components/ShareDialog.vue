<template>
	<Dialog
		v-model:open="open"
		:title="`Share “${title}”`"
		size="md"
	>
		<div class="flex flex-col gap-4 py-1">
			<!-- Tabs -->
			<div class="flex items-center gap-1 rounded-4 bg-surface-gray-1 p-1 border border-outline-gray-1">
				<button
					type="button"
					class="flex-1 flex items-center justify-center gap-1.5 rounded-3 px-3 py-1.5 text-xs font-medium transition-colors"
					:class="
						activeTab === 'people'
							? 'bg-surface-base text-ink-gray-9 shadow-sm'
							: 'text-ink-gray-5 hover:text-ink-gray-8'
					"
					@click="activeTab = 'people'"
				>
					<span class="lucide-users size-3.5" />
					People & Roles
					<span
						v-if="shares.length > 0"
						class="rounded-full bg-surface-gray-2 px-1.5 text-[10px] text-ink-gray-7"
					>
						{{ shares.length }}
					</span>
				</button>
				<button
					type="button"
					class="flex-1 flex items-center justify-center gap-1.5 rounded-3 px-3 py-1.5 text-xs font-medium transition-colors"
					:class="
						activeTab === 'link'
							? 'bg-surface-base text-ink-gray-9 shadow-sm'
							: 'text-ink-gray-5 hover:text-ink-gray-8'
					"
					@click="activeTab = 'link'"
				>
					<span class="lucide-link size-3.5" />
					Public Link
					<span
						v-if="isPublic"
						class="size-1.5 rounded-full bg-ink-green-3"
					/>
				</button>
			</div>

			<!-- Tab 1: People & Roles -->
			<div v-if="activeTab === 'people'" class="flex flex-col gap-3">
				<div class="flex items-center gap-2">
					<select
						v-model="targetType"
						class="h-8 rounded-3 border border-outline-gray-2 bg-surface-base px-2 text-xs text-ink-gray-8 outline-none"
						@change="onTargetTypeChange"
					>
						<option value="User">User</option>
						<option value="Role">Role</option>
					</select>
					<TextInput
						v-model="searchQuery"
						size="sm"
						:placeholder="targetType === 'User' ? 'Search user email or name…' : 'Search role…'"
						class="flex-1"
						@update:model-value="runSearch"
					/>
					<select
						v-model="newPermission"
						class="h-8 rounded-3 border border-outline-gray-2 bg-surface-base px-2 text-xs text-ink-gray-8 outline-none"
					>
						<option value="View">View</option>
						<option value="Comment">Comment</option>
						<option value="Edit">Edit</option>
					</select>
				</div>

				<!-- Search suggestions -->
				<div
					v-if="searchResults.length > 0"
					class="rounded-4 border border-outline-gray-1 bg-surface-base max-h-40 overflow-y-auto divide-y divide-outline-gray-1"
				>
					<button
						v-for="item in searchResults"
						:key="item.value"
						type="button"
						class="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-surface-gray-1 transition-colors"
						@click="handleAddShare(item)"
					>
						<div class="min-w-0">
							<p class="text-xs font-medium text-ink-gray-9 truncate">{{ item.label }}</p>
							<p v-if="item.subtitle" class="text-[11px] text-ink-gray-5 truncate">
								{{ item.subtitle }}
							</p>
						</div>
						<span class="lucide-plus size-3.5 text-ink-gray-5 shrink-0" />
					</button>
				</div>

				<!-- Existing shares list -->
				<div class="flex flex-col gap-1.5 max-h-56 overflow-y-auto">
					<div v-if="isLoadingShares" class="py-6 text-center text-xs text-ink-gray-5">
						Loading collaborators…
					</div>
					<div
						v-else-if="shares.length === 0"
						class="rounded-4 border border-dashed border-outline-gray-2 py-6 text-center text-xs text-ink-gray-5"
					>
						Not shared with any specific users or roles yet.
					</div>
					<div
						v-for="entry in shares"
						:key="entry.name"
						class="flex items-center justify-between gap-2 rounded-4 border border-outline-gray-1 bg-surface-gray-1/40 px-3 py-2"
					>
						<div class="flex items-center gap-2 min-w-0">
							<span
								:class="entry.share_type === 'Role' ? 'lucide-shield' : 'lucide-user'"
								class="size-3.5 text-ink-gray-5 shrink-0"
							/>
							<div class="min-w-0">
								<p class="text-xs font-medium text-ink-gray-9 truncate">
									{{ entry.display_name || entry.user || entry.role }}
								</p>
								<p class="text-[10px] text-ink-gray-5 truncate">
									{{ entry.share_type === 'Role' ? 'Role' : entry.user }}
								</p>
							</div>
						</div>
						<div class="flex items-center gap-1.5 shrink-0">
							<select
								:value="entry.permission"
								class="h-7 rounded-2 border border-outline-gray-2 bg-surface-base px-1.5 text-[11px] text-ink-gray-8 outline-none"
								@change="
									handleUpdateShare(
										entry,
										($event.target as HTMLSelectElement).value as 'View' | 'Comment' | 'Edit',
									)
								"
							>
								<option value="View">View</option>
								<option value="Comment">Comment</option>
								<option value="Edit">Edit</option>
							</select>
							<Button
								variant="ghost"
								theme="red"
								size="sm"
								icon="lucide-x"
								aria-label="Remove share"
								@click="handleRemoveShare(entry)"
							/>
						</div>
					</div>
				</div>
			</div>

			<!-- Tab 2: Public Link -->
			<div v-else class="flex flex-col gap-4">
				<div class="flex items-start justify-between gap-4 rounded-5 border border-outline-gray-1 bg-surface-gray-1/60 p-3.5">
					<div class="flex items-start gap-3 min-w-0">
						<div
							class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-4"
							:class="
								isPublic
									? 'bg-surface-green-2 text-ink-green-3'
									: 'bg-surface-gray-2 text-ink-gray-6'
							"
						>
							<span :class="isPublic ? 'lucide-globe' : 'lucide-lock'" class="size-4" />
						</div>
						<div class="min-w-0">
							<p class="text-sm font-medium text-ink-gray-9">
								{{ isPublic ? 'Public link access enabled' : 'Private space' }}
							</p>
							<p class="text-xs text-ink-gray-5 mt-0.5 leading-relaxed">
								{{
									isPublic
										? 'Anyone with the link can view a read-only version of this space.'
										: 'Only you, shared collaborators, and admins can access this space.'
								}}
							</p>
						</div>
					</div>
					<Switch
						:model-value="isPublic"
						:disabled="isSaving"
						@update:model-value="onTogglePublic"
					/>
				</div>

				<div v-if="isPublic && shareUrl" class="flex flex-col gap-2">
					<label class="text-xs font-medium text-ink-gray-6">Read-only share link</label>
					<div class="flex items-center gap-2">
						<TextInput
							:model-value="shareUrl"
							readonly
							size="sm"
							class="flex-1 font-mono text-xs"
							@focus="($event.target as HTMLInputElement)?.select()"
						/>
						<Button
							variant="solid"
							theme="gray"
							size="sm"
							:label="copied ? 'Copied' : 'Copy'"
							:icon-left="copied ? 'lucide-check' : 'lucide-copy'"
							@click="copyLink"
						/>
					</div>
					<div class="flex items-center justify-between pt-1">
						<button
							type="button"
							class="inline-flex items-center gap-1.5 text-xs text-ink-gray-5 hover:text-ink-gray-8 transition-colors"
							:disabled="isRegenerating"
							@click="confirmRegenerate = true"
						>
							<span class="lucide-refresh-cw size-3.5" />
							<span>Regenerate link</span>
						</button>
						<a
							:href="shareUrl"
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-1 text-xs font-medium text-ink-gray-7 hover:text-ink-gray-9 transition-colors"
						>
							<span>Open preview</span>
							<span class="lucide-external-link size-3.5" />
						</a>
					</div>
				</div>
			</div>

			<!-- Status footer -->
			<div class="flex items-center justify-between border-t border-outline-gray-1 pt-3 text-xs text-ink-gray-5">
				<div class="flex items-center gap-2">
					<span
						class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
						:class="
							status === 'Published'
								? 'bg-surface-green-2 text-ink-green-3'
								: 'bg-surface-gray-2 text-ink-gray-6'
						"
					>
						<span
							class="size-1.5 rounded-full"
							:class="status === 'Published' ? 'bg-ink-green-3' : 'bg-ink-gray-5'"
						/>
						{{ status }}
					</span>
					<span>Saved changes sync automatically.</span>
				</div>
			</div>
		</div>
	</Dialog>

	<Dialog
		v-model:open="confirmRegenerate"
		title="Regenerate Share Link"
		size="sm"
		:actions="[
			{
				label: 'Cancel',
				variant: 'outline',
				theme: 'gray',
				onClick: () => {
					confirmRegenerate = false
				},
			},
			{
				label: 'Regenerate',
				variant: 'solid',
				theme: 'red',
				loading: isRegenerating,
				onClick: handleRegenerate,
			},
		]"
	>
		<p class="text-sm text-ink-gray-7 py-1">
			Generating a new link will immediately revoke access for anyone using the previous link.
		</p>
	</Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button, Dialog, Switch, TextInput, toast } from 'frappe-ui'
import {
	useSpacesStore,
	type ScribbleShareEntry,
	type ScribbleShareTarget,
} from '@/stores/spaces'

const props = defineProps<{
	spaceName: string
	title: string
	status: 'Draft' | 'Published'
	isPublic: boolean
	shareToken: string | null
}>()

const emit = defineEmits<{
	updated: [
		payload: {
			is_public: 0 | 1
			share_token: string
			status?: 'Draft' | 'Published'
		},
	]
}>()

const open = defineModel<boolean>({ required: true })

const spacesStore = useSpacesStore()
const activeTab = ref<'people' | 'link'>('link')

// Public link state
const isSaving = ref(false)
const isRegenerating = ref(false)
const confirmRegenerate = ref(false)
const copied = ref(false)

// Granular shares state
const shares = ref<ScribbleShareEntry[]>([])
const isLoadingShares = ref(false)
const targetType = ref<'User' | 'Role'>('User')
const searchQuery = ref('')
const searchResults = ref<ScribbleShareTarget[]>([])
const newPermission = ref<'View' | 'Comment' | 'Edit'>('View')
let searchTimer: ReturnType<typeof setTimeout> | null = null

const shareUrl = computed(() => {
	if (!props.shareToken) return ''
	return `${window.location.origin}/scribble/view/${encodeURIComponent(props.shareToken)}`
})

watch(open, (isOpen) => {
	if (isOpen && props.spaceName) {
		void loadShares()
	}
})

async function loadShares() {
	isLoadingShares.value = true
	try {
		shares.value = await spacesStore.listShares(props.spaceName)
	} catch (err) {
		console.error(err)
	} finally {
		isLoadingShares.value = false
	}
}

function onTargetTypeChange() {
	searchQuery.value = ''
	searchResults.value = []
}

function runSearch(val: string) {
	if (searchTimer) clearTimeout(searchTimer)
	const q = val.trim()
	if (!q) {
		searchResults.value = []
		return
	}
	searchTimer = setTimeout(async () => {
		try {
			searchResults.value = await spacesStore.searchShareTargets(targetType.value, q)
		} catch (err) {
			console.error(err)
		}
	}, 200)
}

async function handleAddShare(target: ScribbleShareTarget) {
	try {
		const entry = await spacesStore.addShare({
			space: props.spaceName,
			share_type: targetType.value,
			permission: newPermission.value,
			user: targetType.value === 'User' ? target.value : undefined,
			role: targetType.value === 'Role' ? target.value : undefined,
		})
		const idx = shares.value.findIndex((s) => s.name === entry.name)
		if (idx !== -1) shares.value[idx] = entry
		else shares.value = [...shares.value, entry]
		searchQuery.value = ''
		searchResults.value = []
		toast.success(`Shared with ${target.label}`)
	} catch (err) {
		console.error(err)
		toast.error('Could not add collaborator')
	}
}

async function handleUpdateShare(entry: ScribbleShareEntry, permission: 'View' | 'Comment' | 'Edit') {
	try {
		await spacesStore.updateShare(entry.name, permission)
		entry.permission = permission
		toast.success('Permission updated')
	} catch (err) {
		console.error(err)
		toast.error('Could not update permission')
	}
}

async function handleRemoveShare(entry: ScribbleShareEntry) {
	try {
		await spacesStore.removeShare(entry.name)
		shares.value = shares.value.filter((s) => s.name !== entry.name)
		toast.success('Access removed')
	} catch (err) {
		console.error(err)
		toast.error('Could not remove access')
	}
}

async function onTogglePublic(nextVal: boolean) {
	if (!props.spaceName || isSaving.value) return
	isSaving.value = true
	try {
		const res = await spacesStore.updateShareSettings(props.spaceName, nextVal)
		emit('updated', {
			is_public: res.is_public,
			share_token: res.share_token,
			status: res.status,
		})
		toast.success(nextVal ? 'Public link sharing enabled' : 'Space is now private')
	} catch (err) {
		console.error(err)
		toast.error('Could not update sharing settings')
	} finally {
		isSaving.value = false
	}
}

async function handleRegenerate() {
	if (!props.spaceName || isRegenerating.value) return
	isRegenerating.value = true
	try {
		const res = await spacesStore.regenerateShareToken(props.spaceName)
		emit('updated', {
			is_public: res.is_public,
			share_token: res.share_token,
		})
		confirmRegenerate.value = false
		toast.success('Share link regenerated')
	} catch (err) {
		console.error(err)
		toast.error('Could not regenerate share link')
	} finally {
		isRegenerating.value = false
	}
}

async function copyLink() {
	if (!shareUrl.value) return
	try {
		await navigator.clipboard.writeText(shareUrl.value)
		copied.value = true
		toast.success('Share link copied')
		setTimeout(() => {
			copied.value = false
		}, 1800)
	} catch {
		toast.error('Could not copy link to clipboard')
	}
}
</script>
