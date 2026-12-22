<template>
	<div class="min-h-screen bg-surface-base flex flex-col">
		<!-- Minimal Header -->
		<header class="w-full px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-3 min-w-0">
				<img
					:src="logoUrl"
					alt="Scribble"
					class="h-8 sm:h-10 shrink-0"
				/>
			</div>
			<div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					label="Templates"
					icon-left="lucide-layout-template"
					class="hidden sm:inline-flex"
					@click="isTemplatesOpen = true"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-layout-template"
					aria-label="Templates"
					class="sm:hidden"
					@click="isTemplatesOpen = true"
				/>
				<Button
					v-if="spacesStore.spaces.length > 0"
					variant="solid"
					theme="gray"
					size="sm"
					label="New Space"
					icon-left="lucide-plus"
					@click="openCreateDialog('blank')"
				/>
				<Button
					variant="outline"
					theme="gray"
					size="sm"
					icon="lucide-settings"
					tooltip="Settings (Ctrl+Shift+,)"
					aria-label="Settings"
					@click="openSettings('preferences')"
				/>
				<Dropdown :options="userMenuOptions" align="end">
					<button
						type="button"
						class="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
						aria-label="Account menu"
					>
						<Avatar
							:image="currentUserAvatar"
							:label="currentUser.full_name"
							size="lg"
							theme="blue"
						/>
					</button>
				</Dropdown>
			</div>
		</header>

		<!-- Loading -->
		<div
			v-if="spacesStore.isLoading && !spacesStore.hasLoaded"
			class="flex-1 flex items-center justify-center"
		>
			<LoadingIndicator class="size-5 text-ink-gray-5" />
		</div>

		<!-- Onboarding Empty State -->
		<main
			v-else-if="spacesStore.spaces.length === 0 && !searchQuery"
			class="flex-1 flex items-center justify-center px-6 pb-16"
		>
			<div class="w-full max-w-2xl text-center space-y-8">
				<div class="space-y-3">
					<h1 class="text-4xl font-semibold text-ink-gray-9 tracking-tight">
						Welcome to Scribble
					</h1>
					<p class="text-base text-ink-gray-6 max-w-md mx-auto">
						Create clean flowcharts, map processes, and connect ideas on an infinite canvas — saved right inside Frappe.
					</p>
				</div>

				<div class="flex flex-wrap items-center justify-center gap-3">
					<Button
						variant="solid"
						theme="gray"
						size="md"
						label="Create New Space"
						icon-left="lucide-plus"
						:loading="isCreating"
						@click="openCreateDialog('blank')"
					/>
					<Button
						variant="outline"
						theme="gray"
						size="md"
						label="Browse 10 Flowchart Templates"
						icon-left="lucide-layout-template"
						@click="isTemplatesOpen = true"
					/>
				</div>

				<!-- Clean Starter Cards -->
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-left">
					<button
						v-for="starter in starters"
						:key="starter.id"
						type="button"
						class="group rounded-4 border border-outline-gray-1 bg-surface-sidebar p-4 space-y-2 hover:border-outline-gray-3 hover:shadow-sm transition-all text-left cursor-pointer"
						@click="createFromStarter(starter.id, starter.defaultTitle, $event)"
					>
						<div class="w-9 h-9 rounded-3 bg-surface-gray-2 flex items-center justify-center text-ink-gray-7 group-hover:bg-surface-gray-3 transition-colors">
							<span :class="starter.icon" class="size-4" />
						</div>
						<div class="text-sm font-medium text-ink-gray-8">
							{{ starter.title }}
						</div>
						<p class="text-xs text-ink-gray-5 leading-relaxed">
							{{ starter.description }}
						</p>
					</button>
				</div>
			</div>
		</main>

		<!-- Spaces List / Grid -->
		<main
			v-else
			class="flex-1 w-full max-w-5xl mx-auto px-6 py-6 space-y-6"
		>
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
				<div>
					<h1 class="text-2xl font-semibold text-ink-gray-9">Spaces</h1>
					<p class="text-xs text-ink-gray-5">
						{{ spacesStore.spaces.length }}
						{{ spacesStore.spaces.length === 1 ? 'space' : 'spaces' }}
					</p>
				</div>
				<div class="w-full sm:w-64">
					<TextInput
						v-model="searchQuery"
						type="search"
						variant="outline"
						placeholder="Search spaces"
						@update:model-value="onSearchChange"
					>
						<template #prefix>
							<span class="lucide-search size-4 text-ink-gray-5" />
						</template>
					</TextInput>
				</div>
			</div>

			<div
				v-if="spacesStore.spaces.length > 0"
				class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"
			>
				<div
					v-for="space in spacesStore.spaces"
					:key="space.name"
					:ref="(el) => setSpaceCardRef(space.name, el)"
					class="group rounded-4 border border-outline-gray-1 bg-surface-sidebar hover:border-outline-gray-3 hover:shadow-sm transition-all cursor-pointer overflow-hidden flex flex-col"
					@click="openSpace(space)"
				>
					<!-- Actual Canvas Background Preview -->
					<div
						class="h-28 bg-surface-base border-b border-outline-gray-1 flex items-center justify-center text-ink-gray-4"
						:class="{ dark: space.canvas_meta?.theme === 'dark' }"
						:style="getCardCanvasBackground(space)"
					>
						<span class="lucide-workflow size-7 opacity-40 group-hover:opacity-70 transition-opacity" />
					</div>

					<div class="p-3.5 flex items-start justify-between gap-2">
						<div class="min-w-0 space-y-1">
							<div class="text-sm font-medium text-ink-gray-8 truncate">
								{{ space.title }}
							</div>
							<div class="flex items-center gap-2 text-xs text-ink-gray-5">
								<span>{{ formatUpdated(space.last_edited_at || space.modified) }}</span>
								<Badge
									:label="space.status"
									:theme="space.status === 'Published' ? 'green' : 'red'"
									size="sm"
									variant="subtle"
								/>
							</div>
						</div>
						<div @click.stop>
							<Dropdown :options="getSpaceActions(space)">
								<Button
									variant="ghost"
									theme="gray"
									size="sm"
									icon="lucide-more-horizontal"
									aria-label="Space options"
								/>
							</Dropdown>
						</div>
					</div>
				</div>
			</div>

			<div
				v-else
				class="py-16 text-center space-y-2"
			>
				<p class="text-sm text-ink-gray-6">No spaces match "{{ searchQuery }}"</p>
				<Button
					variant="subtle"
					theme="gray"
					size="sm"
					label="Clear search"
					@click="clearSearch"
				/>
			</div>
		</main>

		<!-- Create New Space Dialog -->
		<Dialog
			v-model:open="isCreateDialogOpen"
			title="Create New Space"
			size="sm"
			:actions="[
				{
					label: 'Create',
					variant: 'solid',
					theme: 'gray',
					loading: isCreating,
					onClick: confirmCreateSpace,
				},
			]"
		>
			<div class="space-y-3 py-1">
				<TextInput
					v-model="newSpaceTitle"
					label="Space Name"
					placeholder="e.g. Order Approval Flow"
					variant="outline"
					@keydown.enter="confirmCreateSpace"
				/>
				<div class="pt-1 flex items-center justify-between text-xs text-ink-gray-6">
					<span>Want a ready-made colorful flowchart?</span>
					<button
						type="button"
						class="text-ink-gray-8 font-medium underline underline-offset-2 hover:text-primary cursor-pointer"
						@click="openTemplatesFromCreateDialog"
					>
						New from Template
					</button>
				</div>
			</div>
		</Dialog>

		<!-- Rename Space Dialog -->
		<Dialog
			v-model:open="isRenameDialogOpen"
			title="Rename Space"
			size="sm"
			:actions="[
				{
					label: 'Save',
					variant: 'solid',
					theme: 'gray',
					loading: isRenaming,
					onClick: confirmRenameSpace,
				},
			]"
		>
			<div class="space-y-3 py-1">
				<TextInput
					v-model="renameTitle"
					label="Space Name"
					variant="outline"
					@keydown.enter="confirmRenameSpace"
				/>
			</div>
		</Dialog>

		<!-- Flowchart Templates Gallery -->
		<TemplatesDialog
			v-model:open="isTemplatesOpen"
			mode="create"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
	Avatar,
	Badge,
	Button,
	Dialog,
	Dropdown,
	LoadingIndicator,
	TextInput,
	toast,
	useColorScheme,
} from 'frappe-ui'
import defaultAvatar from '@/assets/people/amar-karthick-p.png'
import { getGridBackgroundStyle } from '@/canvas/camera'
import { buildStarterScene, type StarterId } from '@/canvas/starters'
import type { SceneDocument } from '@/canvas/types'
import TemplatesDialog from '@/components/TemplatesDialog.vue'
import { openSettings } from '@/composables/useSettingsDialog'
import { useSpaceTransition } from '@/composables/useSpaceTransition'
import { sessionStore } from '@/stores/session'
import { useSettingsStore } from '@/stores/settings'
import { useSpacesStore, type SpaceSummary } from '@/stores/spaces'
import { usersStore } from '@/stores/users'
import { adaptTemplateItemsForTheme } from '@/templates/helpers'

const router = useRouter()
const session = sessionStore()
const settingsStore = useSettingsStore()
const spacesStore = useSpacesStore()
const users = usersStore()
const spaceTransition = useSpaceTransition()
const { resolvedColorScheme } = useColorScheme()
const spaceCardRefs = new Map<string, HTMLElement>()

function setSpaceCardRef(name: string, el: unknown) {
	if (el instanceof HTMLElement) {
		spaceCardRefs.set(name, el)
	} else {
		spaceCardRefs.delete(name)
	}
}

const logoUrl = '/assets/scribble/images/arrow+text-horizontal.png'
const currentUser = computed(() => users.getUser('sessionUser'))
const currentUserAvatar = computed(
	() => currentUser.value.user_image || defaultAvatar,
)

const userMenuOptions = computed(() => [
	{
		label: 'Settings',
		icon: 'lucide-settings',
		onClick: () => openSettings('profile'),
	},
	{
		label: 'Templates',
		icon: 'lucide-layout-template',
		onClick: () => {
			isTemplatesOpen.value = true
		},
	},
	{
		label: 'Sign Out',
		icon: 'lucide-log-out',
		theme: 'red' as const,
		onClick: () => session.logout.submit(),
	},
])

const starters = computed<
	Array<{
		id: StarterId
		title: string
		defaultTitle: string
		description: string
		icon: string
	}>
>(() => [
	{
		id: 'blank',
		title: 'Blank Canvas',
		defaultTitle: settingsStore.settings.defaultSpaceTitle || 'Untitled',
		description: 'Start fresh with an empty infinite canvas.',
		icon: 'lucide-square',
	},
	{
		id: 'flowchart',
		title: 'Basic Flowchart',
		defaultTitle: 'Basic Flowchart',
		description: 'Start, process, decision, and connected output.',
		icon: 'lucide-git-branch',
	},
	{
		id: 'approval',
		title: 'Approval Flow',
		defaultTitle: 'Approval Flow',
		description: 'Framed request, review, approve, and revise paths.',
		icon: 'lucide-check-circle-2',
	},
])

const searchQuery = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

function onSearchChange(val: string | number) {
	const q = String(val ?? '')
	if (searchTimer) clearTimeout(searchTimer)
	searchTimer = setTimeout(() => {
		spacesStore.fetchSpaces(q)
	}, 200)
}

function clearSearch() {
	searchQuery.value = ''
	spacesStore.fetchSpaces()
}

// Create dialog & Templates gallery
const isCreateDialogOpen = ref(false)
const isTemplatesOpen = ref(false)
const newSpaceTitle = ref('')
const selectedStarter = ref<StarterId>('blank')
const isCreating = ref(false)

function openCreateDialog(starter: StarterId) {
	selectedStarter.value = starter
	newSpaceTitle.value = ''
	isCreateDialogOpen.value = true
}

function openTemplatesFromCreateDialog() {
	isCreateDialogOpen.value = false
	isTemplatesOpen.value = true
}

function buildConfiguredBlankScene(title: string): SceneDocument {
	const s = settingsStore.settings
	return {
		schemaVersion: 2,
		meta: {
			title,
			theme: resolvedColorScheme.value,
			grid: {
				visible: s.defaultGridVisible,
				snap: s.defaultSnapToGrid,
				size: s.defaultGridSize,
				style: s.defaultGridStyle,
			},
			snapToObjects: s.defaultSnapToObjects,
			renderMode: 'clean',
		},
		camera: { panX: 0, panY: 0, zoom: 1 },
		items: {},
		order: [],
	}
}

function buildConfiguredStarterScene(starter: StarterId, title: string): SceneDocument {
	if (starter === 'blank') {
		return buildConfiguredBlankScene(title)
	}
	const s = settingsStore.settings
	const raw = buildStarterScene(starter, title)
	const theme = resolvedColorScheme.value
	return {
		...raw,
		meta: {
			...raw.meta,
			title,
			theme,
			grid: {
				visible: s.defaultGridVisible,
				snap: s.defaultSnapToGrid,
				size: s.defaultGridSize,
				style: s.defaultGridStyle,
			},
			snapToObjects: s.defaultSnapToObjects,
		},
		items: adaptTemplateItemsForTheme(raw.items, theme),
	}
}

async function confirmCreateSpace() {
	if (isCreating.value || spaceTransition.state.phase !== 'idle') return
	isCreating.value = true
	try {
		const fallbackTitle = settingsStore.settings.defaultSpaceTitle || 'Untitled'
		const title = newSpaceTitle.value.trim() || fallbackTitle
		const scene = buildConfiguredStarterScene(selectedStarter.value, title)
		const created = await spacesStore.createSpace(title, scene)
		isCreateDialogOpen.value = false
		spaceTransition.startExpandFromCenter(
			created.name,
			created.title,
			() => {
				router.push({ name: 'Space', params: { name: created.name } })
			},
			created.canvas_meta ?? null,
		)
	} catch (err) {
		console.error(err)
		toast.error('Could not create space')
	} finally {
		isCreating.value = false
	}
}

async function createFromStarter(
	starter: StarterId,
	defaultTitle: string,
	event?: MouseEvent,
) {
	if (isCreating.value || spaceTransition.state.phase !== 'idle') return
	const sourceEl = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null
	isCreating.value = true
	try {
		const scene = buildConfiguredStarterScene(starter, defaultTitle)
		const created = await spacesStore.createSpace(defaultTitle, scene)
		if (sourceEl) {
			spaceTransition.startExpandFromElement(
				sourceEl,
				created.name,
				created.title,
				() => {
					router.push({ name: 'Space', params: { name: created.name } })
				},
				created.canvas_meta ?? null,
			)
		} else {
			spaceTransition.startExpandFromCenter(
				created.name,
				created.title,
				() => {
					router.push({ name: 'Space', params: { name: created.name } })
				},
				created.canvas_meta ?? null,
			)
		}
	} catch (err) {
		console.error(err)
		toast.error('Could not create space')
	} finally {
		isCreating.value = false
	}
}

// Rename dialog
const isRenameDialogOpen = ref(false)
const renamingSpaceId = ref<string | null>(null)
const renameTitle = ref('')
const isRenaming = ref(false)

function openRenameDialog(space: SpaceSummary) {
	renamingSpaceId.value = space.name
	renameTitle.value = space.title
	isRenameDialogOpen.value = true
}

async function confirmRenameSpace() {
	if (!renamingSpaceId.value || isRenaming.value) return
	const clean = renameTitle.value.trim()
	if (!clean) return
	isRenaming.value = true
	try {
		await spacesStore.renameSpace(renamingSpaceId.value, clean)
		isRenameDialogOpen.value = false
		toast.success('Space renamed')
	} catch (err) {
		console.error(err)
		toast.error('Could not rename space')
	} finally {
		isRenaming.value = false
	}
}

function getCardCanvasBackground(space: SpaceSummary) {
	const grid = space.canvas_meta?.grid ?? { visible: true, size: 20, style: 'dots' as const }
	return getGridBackgroundStyle({ panX: 0, panY: 0, zoom: 1 }, { ...grid, snap: false })
}

function openSpace(space: SpaceSummary) {
	if (spaceTransition.state.phase !== 'idle') return
	const cardEl = spaceCardRefs.get(space.name) ?? null
	spaceTransition.startExpandFromElement(
		cardEl,
		space.name,
		space.title,
		() => {
			router.push({ name: 'Space', params: { name: space.name } })
		},
		space.canvas_meta ?? null,
	)
}

function getSpaceActions(space: SpaceSummary) {
	return [
		{
			label: 'Open',
			icon: 'lucide-external-link',
			onClick: () => openSpace(space),
		},
		{
			label: 'Rename',
			icon: 'lucide-pencil',
			onClick: () => openRenameDialog(space),
		},
		{
			label: 'Duplicate',
			icon: 'lucide-copy',
			onClick: async () => {
				try {
					await spacesStore.duplicateSpace(space.name)
					toast.success('Space duplicated')
				} catch {
					toast.error('Could not duplicate space')
				}
			},
		},
		{
			label: 'Delete',
			icon: 'lucide-trash-2',
			theme: 'red' as const,
			onClick: async () => {
				try {
					await spacesStore.deleteSpace(space.name)
					toast.success('Space deleted')
				} catch {
					toast.error('Could not delete space')
				}
			},
		},
	]
}

function formatUpdated(iso: string | null): string {
	if (!iso) return 'Just now'
	const date = new Date(iso.replace(' ', 'T'))
	if (Number.isNaN(date.getTime())) return ''
	const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
	if (diffSec < 60) return 'Just now'
	if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
	if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
	return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

onMounted(() => {
	spacesStore.fetchSpaces().catch((err) => {
		console.error(err)
		toast.error('Could not load spaces')
	})
})
</script>
