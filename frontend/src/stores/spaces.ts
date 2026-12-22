import { defineStore } from 'pinia'
import { frappeRequest } from 'frappe-ui'
import { ref } from 'vue'
import type { GridSettings, SceneDocument, ThemeMode } from '@/canvas/types'

export interface SpaceCanvasMeta {
	theme: ThemeMode
	grid: Pick<GridSettings, 'visible' | 'size' | 'style'>
}

export interface SpaceSummary {
	name: string
	title: string
	status: 'Draft' | 'Published'
	folder?: string | null
	is_favorite?: 0 | 1
	published_version?: number
	node_count?: number
	schema_version: number
	is_public: 0 | 1
	owner: string
	last_edited_by: string | null
	last_edited_at: string | null
	creation: string
	modified: string
	canvas_meta?: SpaceCanvasMeta
}

export interface SpaceDetail extends SpaceSummary {
	share_token: string | null
	scene_json: string
}

export interface ScribbleFolder {
	name: string
	folder_name: string
	parent_folder: string | null
	color: string
	owner?: string
	modified?: string
}

export interface ScribbleShareEntry {
	name: string
	space: string
	share_type: 'User' | 'Role'
	user: string | null
	role: string | null
	permission: 'View' | 'Comment' | 'Edit'
	display_name?: string
	user_image?: string | null
	modified?: string
}

export interface ScribbleShareTarget {
	value: string
	label: string
	subtitle?: string
	image?: string | null
}

export interface ScribbleVersionEntry {
	name: string
	space: string
	version_number: number
	label: string
	is_auto: 0 | 1
	node_count: number
	created_by: string
	created_by_name?: string
	creation: string
}

export const useSpacesStore = defineStore('scribble-spaces', () => {
	const spaces = ref<SpaceSummary[]>([])
	const folders = ref<ScribbleFolder[]>([])
	const isLoading = ref(false)
	const hasLoaded = ref(false)

	async function fetchSpaces(
		search?: string,
		options?: { folder?: string | null; favoritesOnly?: boolean },
	): Promise<SpaceSummary[]> {
		isLoading.value = true
		try {
			const params: Record<string, string | number> = {}
			if (search?.trim()) params.search = search.trim()
			if (options?.folder) params.folder = options.folder
			if (options?.favoritesOnly) params.favorites_only = 1
			const data = await frappeRequest<SpaceSummary[]>({
				url: 'scribble.api.space.list_spaces',
				params,
			})
			spaces.value = Array.isArray(data) ? data : []
			hasLoaded.value = true
			return spaces.value
		} finally {
			isLoading.value = false
		}
	}

	async function fetchFolders(): Promise<ScribbleFolder[]> {
		const data = await frappeRequest<ScribbleFolder[]>({
			url: 'scribble.api.folder.list_folders',
		})
		folders.value = Array.isArray(data) ? data : []
		return folders.value
	}

	async function createFolder(
		folderName: string,
		parentFolder?: string | null,
		color = '#6b7280',
	): Promise<ScribbleFolder> {
		const created = await frappeRequest<ScribbleFolder>({
			url: 'scribble.api.folder.create_folder',
			method: 'POST',
			params: {
				folder_name: folderName.trim(),
				parent_folder: parentFolder || '',
				color,
			},
		})
		folders.value = [...folders.value, created].sort((a, b) =>
			a.folder_name.localeCompare(b.folder_name),
		)
		return created
	}

	async function renameFolder(name: string, folderName: string): Promise<ScribbleFolder> {
		const updated = await frappeRequest<ScribbleFolder>({
			url: 'scribble.api.folder.rename_folder',
			method: 'POST',
			params: { name, folder_name: folderName.trim() },
		})
		const idx = folders.value.findIndex((f) => f.name === name)
		if (idx !== -1) folders.value[idx] = { ...folders.value[idx], ...updated }
		return updated
	}

	async function deleteFolder(name: string): Promise<void> {
		await frappeRequest({
			url: 'scribble.api.folder.delete_folder',
			method: 'POST',
			params: { name },
		})
		folders.value = folders.value.filter((f) => f.name !== name)
		spaces.value = spaces.value.map((s) => (s.folder === name ? { ...s, folder: null } : s))
	}

	async function toggleFavorite(name: string, isFavorite: boolean): Promise<void> {
		const res = await frappeRequest<{ name: string; is_favorite: 0 | 1; modified: string }>({
			url: 'scribble.api.space.toggle_favorite',
			method: 'POST',
			params: { name, is_favorite: isFavorite ? 1 : 0 },
		})
		const idx = spaces.value.findIndex((s) => s.name === name)
		if (idx !== -1) {
			spaces.value[idx] = {
				...spaces.value[idx],
				is_favorite: res.is_favorite,
				modified: res.modified,
			}
		}
	}

	async function moveToFolder(name: string, folder: string | null): Promise<void> {
		const res = await frappeRequest<{ name: string; folder: string | null; modified: string }>({
			url: 'scribble.api.space.move_to_folder',
			method: 'POST',
			params: { name, folder: folder || '' },
		})
		const idx = spaces.value.findIndex((s) => s.name === name)
		if (idx !== -1) {
			spaces.value[idx] = {
				...spaces.value[idx],
				folder: res.folder,
				modified: res.modified,
			}
		}
	}

	async function listShares(space: string): Promise<ScribbleShareEntry[]> {
		const data = await frappeRequest<ScribbleShareEntry[]>({
			url: 'scribble.api.share.list_shares',
			params: { space },
		})
		return Array.isArray(data) ? data : []
	}

	async function addShare(payload: {
		space: string
		share_type: 'User' | 'Role'
		permission: 'View' | 'Comment' | 'Edit'
		user?: string
		role?: string
	}): Promise<ScribbleShareEntry> {
		return frappeRequest<ScribbleShareEntry>({
			url: 'scribble.api.share.add_share',
			method: 'POST',
			params: payload,
		})
	}

	async function updateShare(
		name: string,
		permission: 'View' | 'Comment' | 'Edit',
	): Promise<{ name: string; permission: 'View' | 'Comment' | 'Edit'; modified: string }> {
		return frappeRequest({
			url: 'scribble.api.share.update_share',
			method: 'POST',
			params: { name, permission },
		})
	}

	async function removeShare(name: string): Promise<void> {
		await frappeRequest({
			url: 'scribble.api.share.remove_share',
			method: 'POST',
			params: { name },
		})
	}

	async function searchShareTargets(
		shareType: 'User' | 'Role',
		query: string,
	): Promise<ScribbleShareTarget[]> {
		const data = await frappeRequest<ScribbleShareTarget[]>({
			url: 'scribble.api.share.search_share_targets',
			params: { share_type: shareType, query },
		})
		return Array.isArray(data) ? data : []
	}

	async function listVersions(space: string): Promise<ScribbleVersionEntry[]> {
		const data = await frappeRequest<ScribbleVersionEntry[]>({
			url: 'scribble.api.version.list_versions',
			params: { space },
		})
		return Array.isArray(data) ? data : []
	}

	async function createVersion(space: string, label?: string): Promise<ScribbleVersionEntry> {
		return frappeRequest<ScribbleVersionEntry>({
			url: 'scribble.api.version.create_version',
			method: 'POST',
			params: { space, label: label || '' },
		})
	}

	async function restoreVersion(name: string): Promise<{
		name: string
		title: string
		scene_json: string
		restored_version: number
		modified: string
	}> {
		return frappeRequest({
			url: 'scribble.api.version.restore_version',
			method: 'POST',
			params: { name },
		})
	}

	async function deleteVersion(name: string): Promise<void> {
		await frappeRequest({
			url: 'scribble.api.version.delete_version',
			method: 'POST',
			params: { name },
		})
	}

	async function getSpace(name: string): Promise<SpaceDetail> {
		return frappeRequest<SpaceDetail>({
			url: 'scribble.api.space.get_space',
			params: { name },
		})
	}

	async function createSpace(
		title: string,
		scene?: SceneDocument | null,
	): Promise<SpaceSummary> {
		const created = await frappeRequest<SpaceSummary>({
			url: 'scribble.api.space.create_space',
			method: 'POST',
			params: {
				title: title.trim() || 'Untitled',
				scene_json: scene ? JSON.stringify(scene) : '',
			},
		})
		spaces.value = [created, ...spaces.value]
		return created
	}

	async function saveSpace(
		name: string,
		scene: SceneDocument,
		title?: string,
	): Promise<void> {
		const result = await frappeRequest<{
			name: string
			title: string
			last_edited_by: string
			last_edited_at: string
			modified: string
		}>({
			url: 'scribble.api.space.save_space',
			method: 'POST',
			params: {
				name,
				title: title ?? scene.meta.title,
				scene_json: JSON.stringify(scene),
			},
		})
		const idx = spaces.value.findIndex((s) => s.name === name)
		if (idx !== -1) {
			spaces.value[idx] = {
				...spaces.value[idx],
				title: result.title,
				last_edited_by: result.last_edited_by,
				last_edited_at: result.last_edited_at,
				modified: result.modified,
				canvas_meta: {
					theme: scene.meta.theme,
					grid: {
						visible: scene.meta.grid.visible,
						size: scene.meta.grid.size,
						style: scene.meta.grid.style,
					},
				},
			}
		}
	}

	async function renameSpace(name: string, title: string): Promise<void> {
		const result = await frappeRequest<{
			name: string
			title: string
			modified: string
		}>({
			url: 'scribble.api.space.rename_space',
			method: 'POST',
			params: { name, title: title.trim() },
		})
		const idx = spaces.value.findIndex((s) => s.name === name)
		if (idx !== -1) {
			spaces.value[idx] = {
				...spaces.value[idx],
				title: result.title,
				modified: result.modified,
			}
		}
	}

	async function duplicateSpace(name: string): Promise<SpaceSummary> {
		const copy = await frappeRequest<SpaceSummary>({
			url: 'scribble.api.space.duplicate_space',
			method: 'POST',
			params: { name },
		})
		spaces.value = [copy, ...spaces.value]
		return copy
	}

	async function deleteSpace(name: string): Promise<void> {
		await frappeRequest({
			url: 'scribble.api.space.delete_space',
			method: 'POST',
			params: { name },
		})
		spaces.value = spaces.value.filter((s) => s.name !== name)
	}

	async function updateShareSettings(
		name: string,
		isPublic: boolean,
	): Promise<{
		name: string
		is_public: 0 | 1
		share_token: string
		status: 'Draft' | 'Published'
		modified: string
	}> {
		const result = await frappeRequest<{
			name: string
			is_public: 0 | 1
			share_token: string
			status: 'Draft' | 'Published'
			modified: string
		}>({
			url: 'scribble.api.space.update_share_settings',
			method: 'POST',
			params: { name, is_public: isPublic ? 1 : 0 },
		})
		const idx = spaces.value.findIndex((s) => s.name === name)
		if (idx !== -1) {
			spaces.value[idx] = {
				...spaces.value[idx],
				is_public: result.is_public,
				status: result.status,
				modified: result.modified,
			}
		}
		return result
	}

	async function regenerateShareToken(name: string): Promise<{
		name: string
		is_public: 0 | 1
		share_token: string
		modified: string
	}> {
		return frappeRequest<{
			name: string
			is_public: 0 | 1
			share_token: string
			modified: string
		}>({
			url: 'scribble.api.space.regenerate_share_token',
			method: 'POST',
			params: { name },
		})
	}

	async function publishSpace(
		name: string,
		status: 'Draft' | 'Published',
		isPublic?: boolean,
	): Promise<{
		name: string
		status: 'Draft' | 'Published'
		is_public: 0 | 1
		share_token: string
		modified: string
	}> {
		const params: Record<string, string | number> = { name, status }
		if (isPublic !== undefined) {
			params.is_public = isPublic ? 1 : 0
		}
		const result = await frappeRequest<{
			name: string
			status: 'Draft' | 'Published'
			is_public: 0 | 1
			share_token: string
			modified: string
		}>({
			url: 'scribble.api.space.publish_space',
			method: 'POST',
			params,
		})
		const idx = spaces.value.findIndex((s) => s.name === name)
		if (idx !== -1) {
			spaces.value[idx] = {
				...spaces.value[idx],
				status: result.status,
				is_public: result.is_public,
				modified: result.modified,
			}
		}
		return result
	}

	async function getPublicSpace(token: string): Promise<Omit<SpaceDetail, 'share_token'>> {
		return frappeRequest<Omit<SpaceDetail, 'share_token'>>({
			url: 'scribble.api.space.get_public_space',
			params: { token },
		})
	}

	return {
		spaces,
		folders,
		isLoading,
		hasLoaded,
		fetchSpaces,
		fetchFolders,
		createFolder,
		renameFolder,
		deleteFolder,
		toggleFavorite,
		moveToFolder,
		listShares,
		addShare,
		updateShare,
		removeShare,
		searchShareTargets,
		listVersions,
		createVersion,
		restoreVersion,
		deleteVersion,
		getSpace,
		createSpace,
		saveSpace,
		renameSpace,
		duplicateSpace,
		deleteSpace,
		updateShareSettings,
		regenerateShareToken,
		publishSpace,
		getPublicSpace,
	}
})
