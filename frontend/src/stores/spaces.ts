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

export const useSpacesStore = defineStore('scribble-spaces', () => {
	const spaces = ref<SpaceSummary[]>([])
	const isLoading = ref(false)
	const hasLoaded = ref(false)

	async function fetchSpaces(search?: string): Promise<SpaceSummary[]> {
		isLoading.value = true
		try {
			const data = await frappeRequest<SpaceSummary[]>({
				url: 'scribble.api.space.list_spaces',
				params: search?.trim() ? { search: search.trim() } : {},
			})
			spaces.value = Array.isArray(data) ? data : []
			hasLoaded.value = true
			return spaces.value
		} finally {
			isLoading.value = false
		}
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

	return {
		spaces,
		isLoading,
		hasLoaded,
		fetchSpaces,
		getSpace,
		createSpace,
		saveSpace,
		renameSpace,
		duplicateSpace,
		deleteSpace,
	}
})
