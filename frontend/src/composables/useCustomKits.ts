import { ref } from 'vue'
import type { CanvasItem, SceneDocument } from '@/canvas/types'

export interface CustomKit {
	id: string
	name: string
	itemCount: number
	createdAt: string
	scene: SceneDocument
}

const STORAGE_KEY = 'scribble:custom-kits:v1'

function loadKitsFromStorage(): CustomKit[] {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return []
		const parsed = JSON.parse(raw)
		return Array.isArray(parsed) ? parsed : []
	} catch {
		return []
	}
}

const kits = ref<CustomKit[]>(loadKitsFromStorage())

function persist() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(kits.value))
	} catch {
		// ignore quota errors
	}
}

export function useCustomKits() {
	function saveSelectionAsKit(
		name: string,
		itemsMap: Record<string, CanvasItem>,
		orderList: string[],
		selectedIds: string[],
	): CustomKit | null {
		const cleanName = name.trim()
		if (!cleanName || selectedIds.length === 0) return null
		const idSet = new Set(selectedIds)
		const pickedItems: Record<string, CanvasItem> = {}
		const pickedOrder: string[] = []
		for (const id of orderList) {
			if (!idSet.has(id)) continue
			const item = itemsMap[id]
			if (!item) continue
			pickedItems[id] = JSON.parse(JSON.stringify(item))
			pickedOrder.push(id)
		}
		if (pickedOrder.length === 0) return null

		const kit: CustomKit = {
			id: `kit-${Date.now().toString(36)}`,
			name: cleanName,
			itemCount: pickedOrder.length,
			createdAt: new Date().toISOString(),
			scene: {
				schemaVersion: 2,
				meta: {
					title: cleanName,
					theme: 'light',
					grid: { visible: true, snap: true, size: 20, style: 'dots' },
					snapToObjects: true,
					renderMode: 'clean',
				},
				camera: { panX: 0, panY: 0, zoom: 1 },
				items: pickedItems,
				order: pickedOrder,
			},
		}
		kits.value = [kit, ...kits.value]
		persist()
		return kit
	}

	function deleteKit(id: string) {
		kits.value = kits.value.filter((k) => k.id !== id)
		persist()
	}

	return {
		kits,
		saveSelectionAsKit,
		deleteKit,
	}
}
