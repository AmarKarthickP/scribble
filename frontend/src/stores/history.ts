import type { CanvasItem } from '@/canvas/types'

export interface ScenePatch {
	beforeItems: Record<string, CanvasItem | null>
	afterItems: Record<string, CanvasItem | null>
	beforeOrder?: string[]
	afterOrder?: string[]
}

const MAX_HISTORY = 100

export function cloneItem<T extends CanvasItem>(item: T): T {
	return JSON.parse(JSON.stringify(item)) as T
}

export class HistoryManager {
	private undoStack: ScenePatch[] = []
	private redoStack: ScenePatch[] = []
	private activeBeforeItems: Record<string, CanvasItem | null> | null = null
	private activeBeforeOrder: string[] | null = null

	get canUndo(): boolean {
		return this.undoStack.length > 0
	}

	get canRedo(): boolean {
		return this.redoStack.length > 0
	}

	clear(): void {
		this.undoStack = []
		this.redoStack = []
		this.activeBeforeItems = null
		this.activeBeforeOrder = null
	}

	recordPatch(patch: ScenePatch): void {
		if (
			Object.keys(patch.beforeItems).length === 0 &&
			Object.keys(patch.afterItems).length === 0 &&
			!patch.beforeOrder
		) {
			return
		}
		this.undoStack.push(patch)
		if (this.undoStack.length > MAX_HISTORY) {
			this.undoStack.shift()
		}
		this.redoStack = []
	}

	beginTransaction(
		ids: string[],
		items: Record<string, CanvasItem>,
		order?: string[],
	): void {
		if (this.activeBeforeItems) return
		const snap: Record<string, CanvasItem | null> = {}
		for (const id of ids) {
			snap[id] = items[id] ? cloneItem(items[id]) : null
		}
		this.activeBeforeItems = snap
		this.activeBeforeOrder = order ? [...order] : null
	}

	captureInTransaction(id: string, items: Record<string, CanvasItem>): void {
		if (!this.activeBeforeItems || id in this.activeBeforeItems) return
		this.activeBeforeItems[id] = items[id] ? cloneItem(items[id]) : null
	}

	commitTransaction(
		items: Record<string, CanvasItem>,
		order?: string[],
	): boolean {
		if (!this.activeBeforeItems) return false
		const before = this.activeBeforeItems
		const beforeOrder = this.activeBeforeOrder
		this.activeBeforeItems = null
		this.activeBeforeOrder = null

		const changedBefore: Record<string, CanvasItem | null> = {}
		const changedAfter: Record<string, CanvasItem | null> = {}
		for (const id of Object.keys(before)) {
			const prev = before[id]
			const next = items[id] ? cloneItem(items[id]) : null
			if (JSON.stringify(prev) !== JSON.stringify(next)) {
				changedBefore[id] = prev
				changedAfter[id] = next
			}
		}

		const orderChanged =
			beforeOrder &&
			order &&
			JSON.stringify(beforeOrder) !== JSON.stringify(order)

		if (Object.keys(changedBefore).length === 0 && !orderChanged) {
			return false
		}

		this.recordPatch({
			beforeItems: changedBefore,
			afterItems: changedAfter,
			beforeOrder: orderChanged ? beforeOrder : undefined,
			afterOrder: orderChanged && order ? [...order] : undefined,
		})
		return true
	}

	cancelTransaction(): void {
		this.activeBeforeItems = null
		this.activeBeforeOrder = null
	}

	popUndo(): ScenePatch | null {
		return this.undoStack.pop() ?? null
	}

	pushRedo(patch: ScenePatch): void {
		this.redoStack.push(patch)
	}

	popRedo(): ScenePatch | null {
		return this.redoStack.pop() ?? null
	}

	pushUndo(patch: ScenePatch): void {
		this.undoStack.push(patch)
	}
}
