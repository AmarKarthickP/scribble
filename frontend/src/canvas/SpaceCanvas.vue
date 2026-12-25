<template>
	<div
		ref="canvasRef"
		class="absolute inset-0 overflow-hidden select-none"
		:class="canvasCursorClass"
		:style="gridStyle"
		@pointerdown="onCanvasPointerDown"
		@pointermove="onPointerMove"
		@pointerup="onPointerUp"
		@pointercancel="onPointerUp"
		@wheel.prevent="onWheel"
	>
		<!-- Pan/Zoom GPU stage -->
		<div
			class="absolute top-0 left-0 origin-top-left will-change-transform"
			:style="stageTransformStyle"
		>
			<!-- Layer 1: Frames & Box Items (Shapes, Text, Groups) -->
			<template v-for="item in visibleBoxItems" :key="item.id">
				<!-- Group Bounding Box -->
				<div
					v-if="item.kind === 'group'"
					class="absolute pointer-events-auto"
					:class="isSelected(item.id) ? 'outline outline-1 outline-dashed outline-primary-400' : ''"
					:style="boxContainerStyle(item)"
					@pointerdown.stop="onItemPointerDown($event, item)"
				/>

				<!-- Frame -->
				<div
					v-else-if="item.kind === 'frame'"
					class="absolute group"
					:class="{ 'pointer-events-none': tool === 'connector' }"
					:style="boxContainerStyle(item)"
					@pointerdown.stop="onItemPointerDown($event, item)"
				>
					<!-- Editable Frame Title -->
					<input
						v-if="store.editingId === item.id && store.editingKind === 'frame'"
						:ref="bindEditInput"
						:value="item.label"
						class="absolute -top-6 left-0 text-[11px] font-medium bg-surface-base border border-primary rounded-1 px-1.5 py-0.5 text-ink-gray-8 outline-none min-w-[80px] select-text"
						@pointerdown.stop
						@input="store.setFrameLabel(item.id, ($event.target as HTMLInputElement).value)"
						@blur="finishEditing"
						@keydown.enter.stop="finishEditing"
						@keydown.escape.stop="finishEditing"
					/>
					<span
						v-else
						class="absolute -top-5 left-0 text-[11px] font-medium text-ink-gray-5 truncate max-w-full cursor-text hover:text-ink-gray-8"
						@dblclick.stop="startEditFrame(item)"
					>
						{{ item.label }}
					</span>
					<div
						class="w-full h-full"
						:class="item.clipContent ? 'overflow-hidden' : ''"
						:style="frameBoxStyle(item)"
					/>
				</div>

				<!-- Shape -->
				<div
					v-else-if="item.kind === 'shape'"
					class="absolute"
					:style="boxContainerStyle(item)"
					@pointerdown.stop="onItemPointerDown($event, item)"
					@dblclick.stop="startEditShape(item)"
					@pointerenter="hoveredItemId = item.id"
					@pointerleave="onItemPointerLeave(item.id)"
				>
					<ShapeRenderer
						v-if="getShapeByType(item.shapeType)"
						:shape="getShapeByType(item.shapeType)!"
						:width="item.width"
						:height="item.height"
						:properties="item.properties"
					/>

					<!-- Inline Shape Text -->
					<div
						class="absolute inset-0 flex"
						:class="[
							shapeTextVerticalClass(item),
							store.editingId === item.id && store.editingKind === 'shape'
								? 'pointer-events-auto overflow-visible'
								: 'pointer-events-none overflow-hidden',
						]"
						:style="shapeTextPaddingStyle(item)"
						@pointerdown="store.editingId === item.id && store.editingKind === 'shape' ? $event.stopPropagation() : undefined"
					>
						<TextInput
							v-if="store.editingId === item.id && store.editingKind === 'shape'"
							:ref="bindEditInput"
							:model-value="item.text?.content ?? ''"
							type="text"
							size="sm"
							variant="outline"
							placeholder="Type..."
							class="shape-inline-input w-full select-text"
							:style="shapeInlineInputStyle(item)"
							@pointerdown.stop
							@update:model-value="store.setShapeTextContent(item.id, String($event ?? ''))"
							@blur="finishEditing"
							@keydown.enter.stop="finishEditing"
							@keydown.escape.stop="finishEditing"
						/>
						<div
							v-else-if="item.text?.content"
							class="w-full whitespace-pre-wrap break-words"
							:style="shapeTextStyle(item)"
						>
							{{ item.text.content }}
						</div>
					</div>
				</div>

				<!-- Standalone Text -->
				<div
					v-else-if="item.kind === 'text'"
					class="absolute"
					:style="boxContainerStyle(item)"
					@pointerdown.stop="onTextPointerDown($event, item)"
					@dblclick.stop="startEditText(item)"
					@pointerenter="hoveredItemId = item.id"
					@pointerleave="onItemPointerLeave(item.id)"
				>
					<textarea
						v-if="store.editingId === item.id && store.editingKind === 'text'"
						:ref="bindEditInput"
						v-model="item.content"
						rows="1"
						class="w-full h-full bg-transparent resize-none outline-none overflow-hidden select-text"
						:style="textStyle(item.properties)"
						@pointerdown.stop
						@input="autoSizeTextItem(item, $event)"
						@blur="finishEditing"
						@keydown.escape.stop="finishEditing"
					/>
					<div
						v-else
						class="w-full h-full whitespace-pre-wrap break-words"
						:style="textStyle(item.properties)"
					>
						{{ item.content || 'Type something...' }}
					</div>
				</div>

				<!-- Sticky Note -->
				<div
					v-else-if="item.kind === 'sticky'"
					class="absolute rounded-3 shadow-md p-3 flex flex-col border border-black/10"
					:style="{
						...boxContainerStyle(item),
						backgroundColor: item.color,
						color: item.textColor,
					}"
					@pointerdown.stop="onItemPointerDown($event, item)"
					@dblclick.stop="startEditSticky(item)"
				>
					<textarea
						v-if="store.editingId === item.id && store.editingKind === 'sticky'"
						:ref="bindEditInput"
						:value="item.content"
						placeholder="Write a note..."
						class="w-full h-full bg-transparent resize-none outline-none select-text leading-relaxed"
						:style="{ fontSize: `${item.fontSize}px`, color: item.textColor }"
						@pointerdown.stop
						@input="store.setStickyContent(item.id, ($event.target as HTMLTextAreaElement).value)"
						@blur="finishEditing"
						@keydown.escape.stop="finishEditing"
					/>
					<div
						v-else
						class="w-full h-full whitespace-pre-wrap break-words leading-relaxed overflow-hidden"
						:style="{ fontSize: `${item.fontSize}px`, color: item.textColor }"
					>
						{{ item.content || 'Double-click to edit note…' }}
					</div>
					<!-- Quick note color dots when selected -->
					<div
						v-if="isSelected(item.id) && store.selectedIds.length === 1"
						class="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-surface-base/95 border border-outline-gray-1 px-1.5 py-1 shadow-sm"
						@pointerdown.stop
					>
						<button
							v-for="swatch in STICKY_COLORS"
							:key="swatch"
							type="button"
							class="size-3.5 rounded-full border border-black/15 hover:scale-110 transition-transform"
							:style="{ backgroundColor: swatch }"
							@click="store.setStickyColor(item.id, swatch)"
						/>
					</div>
				</div>

				<!-- LaTeX Equation -->
				<div
					v-else-if="item.kind === 'latex'"
					class="absolute flex items-center justify-center rounded-3 p-2"
					:style="boxContainerStyle(item)"
					@pointerdown.stop="onItemPointerDown($event, item)"
					@dblclick.stop="startEditLatex(item)"
				>
					<textarea
						v-if="store.editingId === item.id && store.editingKind === 'latex'"
						:ref="bindEditInput"
						:value="item.expression"
						placeholder="E = mc^2"
						class="w-full h-full bg-surface-base border border-primary rounded-2 p-2 text-xs font-mono text-ink-gray-9 outline-none resize-none select-text"
						@pointerdown.stop
						@input="store.setLatexExpression(item.id, ($event.target as HTMLTextAreaElement).value)"
						@blur="finishEditing"
						@keydown.escape.stop="finishEditing"
					/>
					<!-- eslint-disable-next-line vue/no-v-html -->
					<div
						v-else
						class="w-full h-full flex items-center justify-center overflow-hidden pointer-events-none"
						:style="{ color: item.color, fontSize: `${item.fontSize}px` }"
						v-html="renderLatexHtml(item.expression)"
					/>
				</div>

				<!-- Freehand Ink Stroke -->
				<div
					v-else-if="item.kind === 'freehand'"
					class="absolute"
					:style="{
						...boxContainerStyle(item),
						pointerEvents: tool === 'pen' ? 'none' : 'auto',
					}"
					@pointerdown.stop="onItemPointerDown($event, item)"
				>
					<svg
						:viewBox="`0 0 ${item.width} ${item.height}`"
						width="100%"
						height="100%"
						class="overflow-visible"
					>
						<path
							:d="getInkPath(item)"
							:fill="item.stroke"
						/>
					</svg>
				</div>

				<!-- Image Item -->
				<div
					v-else-if="item.kind === 'image'"
					class="absolute rounded-3 overflow-hidden border border-outline-gray-1 bg-surface-base"
					:style="boxContainerStyle(item)"
					@pointerdown.stop="onItemPointerDown($event, item)"
				>
					<img
						:src="item.src"
						:alt="item.alt || 'Image'"
						class="w-full h-full object-contain pointer-events-none select-none"
						draggable="false"
					/>
				</div>

				<!-- Clickable Note Badge (Vexlio-style popup notes!) -->
				<button
					v-if="
						item.kind !== 'group' &&
						item.kind !== 'freehand' &&
						item.note &&
						(item.note.markdown?.trim() || item.note.code?.trim() || item.note.subSpaceId) &&
						!(
							singleSelectedBox?.id === item.id &&
							item.kind === 'shape' &&
							!item.locked &&
							tool === 'select' &&
							store.editingKind !== 'shape'
						)
					"
					type="button"
					title="Open attached note"
					class="absolute z-10 size-6 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 shadow flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
					:style="{
						transform: `translate3d(${item.x + item.width - 10}px, ${item.y - 10}px, 0)`,
					}"
					@pointerdown.stop
					@click.stop="emit('open-note', item.id)"
				>
					<span class="lucide-sticky-note size-3.5" />
				</button>
			</template>

			<!-- Quick-add hover ghost shape preview -->
			<div
				v-if="quickAddPreview"
				data-ghost="true"
				class="absolute pointer-events-none opacity-45"
				:style="{
					left: `${quickAddPreview.x}px`,
					top: `${quickAddPreview.y}px`,
					width: `${quickAddPreview.width}px`,
					height: `${quickAddPreview.height}px`,
				}"
			>
				<ShapeRenderer
					v-if="getShapeByType(quickAddPreview.shapeType)"
					:shape="getShapeByType(quickAddPreview.shapeType)!"
					:width="quickAddPreview.width"
					:height="quickAddPreview.height"
					:properties="quickAddPreview.properties"
				/>
				<div
					v-if="quickAddPreview.text"
					class="absolute inset-0 flex overflow-hidden pointer-events-none"
					:class="shapeTextVerticalClass(quickAddPreview.source)"
					:style="shapeTextPaddingStyle(quickAddPreview.source)"
				>
					<div
						class="w-full whitespace-pre-wrap break-words opacity-75"
						:style="shapeTextStyle(quickAddPreview.source)"
					>
						{{ quickAddPreview.text }}
					</div>
				</div>
			</div>

			<!-- Live Freehand Ink Preview Stroke -->
			<svg
				v-if="liveInkPath"
				class="absolute top-0 left-0 overflow-visible pointer-events-none z-30"
				width="1"
				height="1"
			>
				<path
					:d="liveInkPath"
					:fill="penMode === 'highlighter' ? penColor : penColor"
					:opacity="penMode === 'highlighter' ? 0.45 : 1"
				/>
			</svg>

			<!-- Layer 2: Unified SVG Connector Layer (stroke-only hit testing!) -->
			<svg
				class="absolute top-0 left-0 overflow-visible pointer-events-none"
				width="1"
				height="1"
				xmlns="http://www.w3.org/2000/svg"
			>
				<defs>
					<marker
						id="sm-ghost-arrow"
						viewBox="0 0 10 10"
						refX="8"
						refY="5"
						markerWidth="6.5"
						markerHeight="6.5"
						orient="auto-start-reverse"
						markerUnits="strokeWidth"
					>
						<path
							d="M2 1.5L8.5 5L2 8.5"
							fill="none"
							stroke="var(--scribble-ghost-stroke, #9ca3af)"
							stroke-width="1.5"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</marker>
					<template v-for="m in markerDefs" :key="m.id">
						<marker
							v-if="m.type === 'arrow'"
							:id="m.id"
							viewBox="0 0 10 10"
							refX="8"
							refY="5"
							markerWidth="6.5"
							markerHeight="6.5"
							orient="auto-start-reverse"
							markerUnits="strokeWidth"
						>
							<path
								d="M2 1.5L8.5 5L2 8.5"
								fill="none"
								:stroke="m.color"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</marker>
						<marker
							v-else-if="m.type === 'filled-arrow'"
							:id="m.id"
							viewBox="0 0 10 10"
							refX="8"
							refY="5"
							markerWidth="6.5"
							markerHeight="6.5"
							orient="auto-start-reverse"
							markerUnits="strokeWidth"
						>
							<path d="M1.5 1.5L8.5 5L1.5 8.5Z" :fill="m.color" />
						</marker>
						<marker
							v-else-if="m.type === 'circle'"
							:id="m.id"
							viewBox="0 0 10 10"
							refX="5"
							refY="5"
							markerWidth="5.5"
							markerHeight="5.5"
							orient="auto"
							markerUnits="strokeWidth"
						>
							<circle
								cx="5"
								cy="5"
								r="3.2"
								fill="var(--scribble-marker-fill, #ffffff)"
								:stroke="m.color"
								stroke-width="1.5"
							/>
						</marker>
						<marker
							v-else-if="m.type === 'diamond'"
							:id="m.id"
							viewBox="0 0 12 10"
							refX="6"
							refY="5"
							markerWidth="6.5"
							markerHeight="5.5"
							orient="auto"
							markerUnits="strokeWidth"
						>
							<path
								d="M1 5L6 1.5L11 5L6 8.5Z"
								fill="var(--scribble-marker-fill, #ffffff)"
								:stroke="m.color"
								stroke-width="1.5"
								stroke-linejoin="round"
							/>
						</marker>
					</template>
				</defs>

				<g
					v-for="entry in routedConnectors"
					:key="entry.item.id"
					:opacity="entry.item.opacity ?? 1"
				>
					<!-- Selection highlight halo -->
					<path
						v-if="isSelected(entry.item.id)"
						:d="entry.route.d"
						fill="none"
						stroke="var(--scribble-primary)"
						:stroke-width="entry.item.properties.strokeWidth + 6"
						stroke-opacity="0.22"
						stroke-linecap="round"
						stroke-linejoin="round"
						class="pointer-events-none"
					/>
					<!-- Visible stroke -->
					<path
						:d="entry.route.d"
						fill="none"
						:stroke="entry.item.properties.stroke"
						:stroke-width="entry.item.properties.strokeWidth"
						:stroke-dasharray="connectorDashArray(entry.item.properties.dash)"
						stroke-linecap="round"
						stroke-linejoin="round"
						:marker-start="markerUrl(entry.item.properties.startMarker, entry.item.properties.stroke)"
						:marker-end="markerUrl(entry.item.properties.endMarker, entry.item.properties.stroke)"
						class="pointer-events-none"
					/>
					<!-- Invisible wide stroke-only hit path -->
					<path
						:d="entry.route.d"
						fill="none"
						stroke="transparent"
						stroke-width="14"
						stroke-linecap="round"
						stroke-linejoin="round"
						style="pointer-events: stroke"
						class="cursor-pointer"
						@pointerdown.stop="onConnectorPointerDown($event, entry.item)"
						@dblclick.stop="startEditConnectorLabel(entry.item)"
					/>
				</g>

				<!-- Live connector drag preview -->
				<path
					v-if="liveConnectorPath"
					:d="liveConnectorPath"
					fill="none"
					stroke="var(--scribble-primary)"
					stroke-width="2"
					stroke-dasharray="5 4"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="pointer-events-none"
				/>
				<!-- Quick-add hover ghost connector preview -->
				<path
					v-if="quickAddPreview"
					data-ghost="true"
					:d="quickAddPreview.connectorD"
					fill="none"
					stroke="var(--scribble-ghost-stroke, #9ca3af)"
					:stroke-width="settingsStore.settings.defaultStrokeWidth"
					stroke-linecap="round"
					stroke-linejoin="round"
					marker-end="url(#sm-ghost-arrow)"
					opacity="0.65"
					class="pointer-events-none"
				/>
			</svg>

			<!-- Layer 2b: Connector Inline Labels -->
			<template v-for="entry in routedConnectors" :key="`lbl-${entry.item.id}`">
				<div
					v-if="
						(entry.item.label && entry.item.label.text) ||
						(store.editingId === entry.item.id && store.editingKind === 'connector-label')
					"
					class="absolute -translate-x-1/2 -translate-y-1/2 z-10"
					:style="{
						left: `${entry.labelPos.x}px`,
						top: `${entry.labelPos.y}px`,
					}"
					@pointerdown.stop="onConnectorPointerDown($event, entry.item)"
					@dblclick.stop="startEditConnectorLabel(entry.item)"
				>
					<input
						v-if="store.editingId === entry.item.id && store.editingKind === 'connector-label'"
						:ref="bindEditInput"
						:value="entry.item.label?.text ?? ''"
						placeholder="Label..."
						class="px-2 py-0.5 text-xs font-medium rounded-1 border border-primary bg-surface-base text-ink-gray-8 outline-none text-center min-w-[60px] shadow-sm select-text"
						@pointerdown.stop
						@input="
							store.setConnectorLabelText(entry.item.id, ($event.target as HTMLInputElement).value)
						"
						@blur="finishConnectorLabelEdit(entry.item)"
						@keydown.enter.stop="finishConnectorLabelEdit(entry.item)"
						@keydown.escape.stop="finishConnectorLabelEdit(entry.item)"
					/>
					<span
						v-else
						class="px-1.5 py-0.5 rounded-1 bg-surface-base border border-outline-gray-1 text-[11px] font-medium text-ink-gray-7 shadow-sm whitespace-nowrap cursor-pointer"
						:style="connectorLabelStyle(entry.item)"
					>
						{{ entry.item.label?.text }}
					</span>
				</div>
			</template>

			<!-- Layer 3: Snap Anchor Ports (visible while connecting) -->
			<template v-if="showAnchorPorts">
				<div
					v-for="port in visiblePorts"
					:key="port.key"
					class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-transform"
					:class="
						isSnappedPort(port)
							? 'w-3.5 h-3.5 bg-primary border-2 border-white scale-125 shadow'
							: 'w-2.5 h-2.5 bg-white border-2 border-primary/80'
					"
					:style="{
						left: `${port.point.x}px`,
						top: `${port.point.y}px`,
					}"
				/>
			</template>
			<!-- Dynamic snapped edge indicator -->
			<div
				v-if="snapIndicator && !snapIndicator.isPort"
				class="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary border-2 border-white shadow pointer-events-none"
				:style="{
					left: `${snapIndicator.point.x}px`,
					top: `${snapIndicator.point.y}px`,
				}"
			/>

			<!-- Layer 4: Padded Selection Box, Resize/Rotate/Radius Handles & Quick-Add Arrows -->
			<!-- Single Box Item Selection -->
			<div
				v-if="singleSelectedBox && store.editingKind !== 'shape' && store.editingKind !== 'frame'"
				class="absolute pointer-events-none z-20"
				:style="selectionBoxStyle(singleSelectedBox)"
			>
				<div
					class="absolute inset-0 border-[1.5px] border-primary"
					:class="singleSelectedBox.locked ? 'border-amber-500 border-dashed' : ''"
					:style="
						singleSelectedBox.kind === 'frame'
							? { borderRadius: `${singleSelectedBox.properties.cornerRadius ?? 8}px` }
							: undefined
					"
				/>

				<template v-if="!singleSelectedBox.locked && tool === 'select'">
					<!-- Corner rotation handle (top-right, clear of top quick-add arrow & toolbar) -->
					<button
						type="button"
						title="Drag to rotate (Shift snaps 15°)"
						aria-label="Rotate shape"
						class="absolute -top-7 -right-7 w-6 h-6 rounded-full text-primary hover:bg-primary/10 flex items-center justify-center cursor-grab active:cursor-grabbing pointer-events-auto transition-colors"
						:style="handleScaleStyle"
						@pointerdown.stop="startRotate($event, singleSelectedBox)"
					>
						<svg
							viewBox="0 0 20 20"
							class="w-4 h-4"
							fill="none"
							stroke="currentColor"
							stroke-width="1.7"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M5.5 5.5A7.5 7.5 0 0 1 14.5 14.5" />
							<path d="M8.5 5.2 5.2 5.2 5.2 8.5" />
							<path d="M11.5 14.8 14.8 14.8 14.8 11.5" />
						</svg>
					</button>

					<!-- 8 Crisp Square Resize Handles -->
					<span
						v-for="handle in resizeHandles"
						:key="handle.id"
						class="absolute bg-surface-base border-[1.5px] border-primary rounded-[1px] pointer-events-auto hover:scale-125 transition-transform shadow-sm"
						:class="handle.className"
						:style="handleScaleStyle"
						@pointerdown.stop="startResize($event, singleSelectedBox, handle.id)"
					/>

					<!-- Interactive Corner Radius Handle (top-right inner corner) -->
					<button
						v-if="showCornerRadiusHandle && singleSelectedBox.kind === 'shape'"
						type="button"
						title="Drag to adjust corner radius"
						aria-label="Adjust corner radius"
						class="absolute w-3 h-3 rounded-full bg-surface-base border-2 border-primary shadow-sm pointer-events-auto cursor-nwse-resize hover:scale-125 transition-transform"
						:style="cornerRadiusHandleStyle(singleSelectedBox)"
						@pointerdown.stop="startCornerRadiusDrag($event, singleSelectedBox)"
					/>

					<!-- Directional Quick-Add Arrow Handles on shapes -->
					<template v-if="singleSelectedBox.kind === 'shape' && settingsStore.settings.showQuickAddHandles">
						<button
							v-for="q in quickAddHandles"
							:key="q.side"
							type="button"
							:title="`Click to add connected shape (${q.side}) or drag to connect`"
							:aria-label="`Add connected shape ${q.side}`"
							class="absolute w-7 h-7 flex items-center justify-center pointer-events-auto cursor-pointer transition-all hover:scale-110"
							:class="[
								q.className,
								hoveredQuickAddSide === q.side
									? 'text-primary scale-110'
									: 'text-ink-gray-5 hover:text-primary',
							]"
							@pointerenter="hoveredQuickAddSide = q.side"
							@pointerleave="onQuickAddPointerLeave(q.side)"
							@pointerdown.stop="onQuickAddPointerDown($event, singleSelectedBox, q.side)"
						>
							<svg
								viewBox="0 0 20 20"
								class="w-[18px] h-[18px] drop-shadow-sm"
								:style="{ transform: `rotate(${q.angle}deg)` }"
								fill="currentColor"
								aria-hidden="true"
							>
								<path d="M2.5 7.2H10.5V3.4L18 10L10.5 16.6V12.8H2.5Z" />
							</svg>
						</button>
					</template>
				</template>

				<!-- Live dimension / angle / radius badge during drag/resize/rotate -->
				<div
					v-if="statusPill"
					class="absolute left-1/2 -bottom-7 -translate-x-1/2 px-1.5 py-0.5 rounded-1 bg-primary text-white text-[10px] font-semibold tabular-nums whitespace-nowrap shadow"
				>
					{{ statusPill }}
				</div>
			</div>

			<!-- Multi-Selection Bounding Box -->
			<div
				v-if="store.selectedItems.length > 1 && store.selectionBounds"
				class="absolute border border-dashed border-primary bg-primary/5 pointer-events-none z-20"
				:style="{
					left: `${store.selectionBounds.x - 4}px`,
					top: `${store.selectionBounds.y - 4}px`,
					width: `${store.selectionBounds.width + 8}px`,
					height: `${store.selectionBounds.height + 8}px`,
				}"
			/>

			<!-- Single Connector Handles (Endpoints + Bend Waypoints) -->
			<template v-if="singleSelectedConnectorRoute && !singleSelectedConnectorRoute.item.locked">
				<!-- Endpoint handles -->
				<span
					class="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary cursor-crosshair pointer-events-auto z-20 shadow-sm hover:scale-125 transition-transform"
					:class="singleSelectedConnectorRoute.item.start.binding ? 'bg-primary' : 'bg-white'"
					:style="{
						left: `${singleSelectedConnectorRoute.resolved.start.x}px`,
						top: `${singleSelectedConnectorRoute.resolved.start.y}px`,
					}"
					title="Drag to reconnect start"
					@pointerdown.stop="startDragEndpoint($event, singleSelectedConnectorRoute.item, 'start')"
				/>
				<span
					class="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary cursor-crosshair pointer-events-auto z-20 shadow-sm hover:scale-125 transition-transform"
					:class="singleSelectedConnectorRoute.item.end.binding ? 'bg-primary' : 'bg-white'"
					:style="{
						left: `${singleSelectedConnectorRoute.resolved.end.x}px`,
						top: `${singleSelectedConnectorRoute.resolved.end.y}px`,
					}"
					title="Drag to reconnect end"
					@pointerdown.stop="startDragEndpoint($event, singleSelectedConnectorRoute.item, 'end')"
				/>
				<!-- Orthogonal Bend Midpoint Handles -->
				<span
					v-for="bh in singleSelectedConnectorRoute.route.bendHandles"
					:key="`bend-${bh.index}`"
					class="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border-2 border-primary-400 pointer-events-auto z-20 shadow-sm hover:bg-primary-100"
					:class="bh.orientation === 'horizontal' ? 'cursor-ns-resize' : 'cursor-ew-resize'"
					:style="{
						left: `${bh.point.x}px`,
						top: `${bh.point.y}px`,
					}"
					title="Drag to adjust bend"
					@pointerdown.stop="
						startDragBend($event, singleSelectedConnectorRoute.item, bh.index, bh.orientation, singleSelectedConnectorRoute.route.points)
					"
				/>
			</template>
		</div>

		<!-- Screen-Space Smart Alignment & Spacing Guides -->
		<GuidesOverlay :guides="activeGuides" :camera="store.camera" />

		<!-- Screen-Space Contextual Shape Quick-Action Toolbar -->
		<SelectionToolbar
			v-if="selectedShapeForToolbar && selectionToolbarAnchor"
			:item="selectedShapeForToolbar"
			:anchor="selectionToolbarAnchor"
			:dimmed="hoveredQuickAddSide !== null"
			@edit-text="startEditShape(selectedShapeForToolbar)"
			@open-note="emit('open-note', selectedShapeForToolbar.id)"
			@open-format="(tab) => emit('open-format', tab)"
		/>

		<!-- Floating Pen / Highlighter Sub-Toolbar -->
		<div
			v-if="tool === 'pen'"
			class="fixed bottom-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border border-outline-gray-1 bg-surface-base/95 backdrop-blur px-3 py-1.5 shadow-lg"
			@pointerdown.stop
		>
			<TabButtons
				v-model="penMode"
				:options="penModeOptions"
				variant="subtle"
				size="sm"
			/>
			<div class="w-px h-4 bg-outline-gray-2" />
			<button
				v-for="c in PEN_COLORS"
				:key="c"
				type="button"
				class="size-4 rounded-full border transition-transform hover:scale-110"
				:class="penColor === c ? 'ring-2 ring-primary ring-offset-1 border-white' : 'border-black/15'"
				:style="{ backgroundColor: c }"
				@click="penColor = c"
			/>
			<div class="w-px h-4 bg-outline-gray-2" />
			<input
				v-model.number="penSize"
				type="range"
				min="2"
				max="12"
				step="1"
				class="w-16 accent-primary"
				title="Stroke width"
			/>
		</div>

		<!-- Screen-Space Marquee Selection Box -->
		<div
			v-if="marqueeRect"
			class="absolute border border-primary bg-primary/10 pointer-events-none z-30"
			:style="{
				left: `${marqueeRect.x}px`,
				top: `${marqueeRect.y}px`,
				width: `${marqueeRect.width}px`,
				height: `${marqueeRect.height}px`,
			}"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { TabButtons, TextInput } from 'frappe-ui'
import {
	getGridBackgroundStyle,
	getViewportWorldRect,
	isRectInViewport,
	screenToWorld,
	zoomAtPoint,
} from '@/canvas/camera'
import {
	clamp,
	computeQuickAddPlacement,
	findNearestAnchor,
	getCardinalPorts,
	getDefaultCornerRadiusForShape,
	getItemAnchorWorld,
	getItemBounds,
	getRectCenter,
	getShapeTextInset,
	normalizeAngle,
	oppositeSide,
	rectsIntersect,
	resolveConnectorPoints,
	snapAngle,
	supportsCornerRadiusShape,
	unionRects,
	unrotatePoint,
	type SnapAnchorResult,
} from '@/canvas/geometry'
import {
	extractSegments,
	getPointAlongPolyline,
	routeConnector,
	type RouteResult,
	type Segment,
} from '@/canvas/router'
import { computeMoveSnap, snapToGrid, type GuideLine } from '@/canvas/snapping'
import katex from 'katex'
import { pointsToSvgPath } from '@/canvas/ink'
import {
	isBoxItem,
	isConnectorItem,
	type AnchorBinding,
	type AnchorSide,
	type BoxCanvasItem,
	type ConnectorCanvasItem,
	type FrameCanvasItem,
	type FreehandCanvasItem,
	type LatexCanvasItem,
	type Point,
	type Rect,
	type ShapeCanvasItem,
	type StickyCanvasItem,
	type TextCanvasItem,
	type ToolId,
} from '@/canvas/types'
import type { ConnectorDash, ConnectorMarker } from '@/connectors/types'
import { ShapeRenderer, getShapeByType } from '@/shapes/registry'
import { useCanvasStore } from '@/stores/canvas'
import { useSettingsStore } from '@/stores/settings'
import { resolveFontFamily } from '@/text/fonts'
import { textPresets } from '@/text/registry'
import type { TextProperties } from '@/text/types'
import GuidesOverlay from './GuidesOverlay.vue'
import SelectionToolbar, { type SelectionToolbarAnchor } from './SelectionToolbar.vue'

type HandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

const props = defineProps<{
	tool: ToolId
}>()

const emit = defineEmits<{
	'update:tool': [tool: ToolId]
	'open-command-palette': []
	'open-shortcuts': []
	'exit-zen': []
	'open-note': [itemId: string]
	'open-format': [tab: 'style' | 'text' | 'arrange']
}>()

const STICKY_COLORS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa', '#e9d5ff']
const PEN_COLORS = ['#171717', '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#facc15']
const penMode = ref<'pen' | 'highlighter'>('pen')
const penModeOptions = [
	{ label: 'Pen', value: 'pen', icon: 'lucide-pen-tool' },
	{ label: 'Highlighter', value: 'highlighter', icon: 'lucide-highlighter' },
]
const penColor = ref('#171717')
const penSize = ref(4)
const liveInkPoints = ref<Array<[number, number, number]>>([])
let isDrawingInk = false

const liveInkPath = computed(() =>
	liveInkPoints.value.length > 1
		? pointsToSvgPath(liveInkPoints.value, {
				size: penSize.value,
				isHighlighter: penMode.value === 'highlighter',
			})
		: '',
)

function getInkPath(item: FreehandCanvasItem): string {
	return pointsToSvgPath(item.points, {
		size: item.size,
		isHighlighter: item.isHighlighter,
	})
}

function renderLatexHtml(expression: string): string {
	try {
		return katex.renderToString(expression || 'x', {
			throwOnError: false,
			displayMode: true,
		})
	} catch {
		return expression
	}
}

function startEditSticky(item: StickyCanvasItem) {
	if (item.locked) return
	store.selectItem(item.id)
	store.startEditing(item.id, 'sticky')
}

function startEditLatex(item: LatexCanvasItem) {
	if (item.locked) return
	store.selectItem(item.id)
	store.startEditing(item.id, 'latex')
}

const store = useCanvasStore()
const settingsStore = useSettingsStore()
const canvasRef = ref<HTMLElement | null>(null)
const { width: viewportW, height: viewportH } = useElementSize(canvasRef)

const isSpacePressed = ref(false)
const hoveredItemId = ref<string | null>(null)
const hoveredQuickAddSide = ref<AnchorSide | null>(null)
const activeGuides = ref<GuideLine[]>([])
const snapIndicator = ref<SnapAnchorResult | null>(null)
const marqueeRect = ref<Rect | null>(null)
const statusPill = ref<string | null>(null)

const liveConnector = ref<{
	start: Point
	startBinding: AnchorBinding | null
	end: Point
	endBinding: AnchorBinding | null
} | null>(null)

// Track which editingId was already auto-focused so re-renders never reset selection
let focusedEditId: string | null = null
let lastShapeTap: { id: string; time: number; x: number; y: number } | null = null
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_DIST = 12

function bindEditInput(el: unknown) {
	const inputEl =
		el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement
			? el
			: el &&
				  typeof el === 'object' &&
				  'inputElement' in el &&
				  el.inputElement instanceof HTMLInputElement
				? el.inputElement
				: null
	if (inputEl) {
		if (focusedEditId !== store.editingId) {
			focusedEditId = store.editingId
			nextTick(() => {
				inputEl.focus()
				inputEl.select()
			})
		}
	} else if (el && typeof el === 'object' && 'focus' in el && typeof el.focus === 'function') {
		if (focusedEditId !== store.editingId) {
			focusedEditId = store.editingId
			nextTick(() => {
				;(el as { focus: () => void }).focus()
			})
		}
	}
}

const SELECTION_PAD = 8

function selectionPad(item: BoxCanvasItem): number {
	return item.kind === 'frame' ? 0 : SELECTION_PAD
}

const resizeHandles: { id: HandleId; className: string }[] = [
	{ id: 'nw', className: 'w-2 h-2 -top-1 -left-1 cursor-nwse-resize' },
	{ id: 'n', className: 'w-2 h-2 -top-1 left-1/2 -ml-1 cursor-ns-resize' },
	{ id: 'ne', className: 'w-2 h-2 -top-1 -right-1 cursor-nesw-resize' },
	{ id: 'e', className: 'w-2 h-2 top-1/2 -mt-1 -right-1 cursor-ew-resize' },
	{ id: 'se', className: 'w-2 h-2 -bottom-1 -right-1 cursor-nwse-resize' },
	{ id: 's', className: 'w-2 h-2 -bottom-1 left-1/2 -ml-1 cursor-ns-resize' },
	{ id: 'sw', className: 'w-2 h-2 -bottom-1 -left-1 cursor-nesw-resize' },
	{ id: 'w', className: 'w-2 h-2 top-1/2 -mt-1 -left-1 cursor-ew-resize' },
]

const quickAddHandles: { side: AnchorSide; className: string; angle: number }[] = [
	{ side: 'top', className: '-top-[34px] left-1/2 -ml-3.5', angle: -90 },
	{ side: 'right', className: 'top-1/2 -mt-3.5 -right-[34px]', angle: 0 },
	{ side: 'bottom', className: '-bottom-[34px] left-1/2 -ml-3.5', angle: 90 },
	{ side: 'left', className: 'top-1/2 -mt-3.5 -left-[34px]', angle: 180 },
]

const canvasCursorClass = computed(() => {
	if (isSpacePressed.value || props.tool === 'hand') return 'cursor-grab active:cursor-grabbing'
	if (props.tool === 'connector' || props.tool === 'pen') return 'cursor-crosshair'
	if (props.tool === 'text') return 'cursor-text'
	return 'cursor-default'
})

const gridStyle = computed(() => getGridBackgroundStyle(store.camera, store.meta.grid))

const stageTransformStyle = computed(() => ({
	transform: `translate3d(${store.camera.panX}px, ${store.camera.panY}px, 0) scale(${store.camera.zoom})`,
}))

const handleScaleStyle = computed(() => {
	const inv = Math.min(1.6, Math.max(0.75, 1 / Math.sqrt(store.camera.zoom)))
	return { transform: `scale(${inv})` }
})

const viewportWorld = computed(() =>
	getViewportWorldRect(
		store.camera,
		viewportW.value || window.innerWidth,
		viewportH.value || window.innerHeight,
		220,
	),
)

const visibleBoxItems = computed<BoxCanvasItem[]>(() => {
	const selSet = new Set(store.selectedIds)
	return store.orderedItems.filter((item): item is BoxCanvasItem => {
		if (!isBoxItem(item) || item.hidden) return false
		if (selSet.has(item.id) || store.editingId === item.id) return true
		return isRectInViewport(getItemBounds(item, store.items), viewportWorld.value)
	})
})

const singleSelectedBox = computed<BoxCanvasItem | null>(() => {
	const item = store.selectedItem
	return item && isBoxItem(item) ? item : null
})

watch(
	() => singleSelectedBox.value?.id,
	() => {
		hoveredQuickAddSide.value = null
	},
)

function maxCornerRadius(item: ShapeCanvasItem): number {
	return Math.max(0, Math.min(32, Math.floor(Math.min(item.width, item.height) / 2)))
}

function currentCornerRadius(item: ShapeCanvasItem): number {
	const raw = item.properties.cornerRadius ?? getDefaultCornerRadiusForShape(item.shapeType)
	return clamp(raw, 0, maxCornerRadius(item))
}

const showCornerRadiusHandle = computed(() => {
	const item = singleSelectedBox.value
	if (!item || item.kind !== 'shape') return false
	return supportsCornerRadiusShape(item.shapeType) && item.width >= 44 && item.height >= 36
})

function cornerRadiusHandleStyle(item: ShapeCanvasItem) {
	const pad = selectionPad(item)
	const maxR = maxCornerRadius(item)
	const inset = Math.max(10, Math.min(maxR, currentCornerRadius(item)))
	return {
		top: `${pad + inset - 6}px`,
		right: `${pad + inset - 6}px`,
		...handleScaleStyle.value,
	}
}

const selectedShapeForToolbar = computed<ShapeCanvasItem | null>(() => {
	const item = singleSelectedBox.value
	if (
		!item ||
		item.kind !== 'shape' ||
		item.locked ||
		props.tool !== 'select' ||
		store.editingKind === 'shape' ||
		dragMode.value !== null
	) {
		return null
	}
	return item
})

const selectionToolbarAnchor = computed<SelectionToolbarAnchor | null>(() => {
	const item = selectedShapeForToolbar.value
	if (!item) return null
	const bounds = getItemBounds(item, store.items)
	const clearanceWorld = SELECTION_PAD + (settingsStore.settings.showQuickAddHandles ? 38 : 16)
	return {
		centerX: (bounds.x + bounds.width / 2) * store.camera.zoom + store.camera.panX,
		topY: (bounds.y - clearanceWorld) * store.camera.zoom + store.camera.panY,
		bottomY: (bounds.y + bounds.height + clearanceWorld) * store.camera.zoom + store.camera.panY,
		containerWidth: viewportW.value || window.innerWidth,
		containerHeight: viewportH.value || window.innerHeight,
	}
})

const quickAddPreview = computed(() => {
	const side = hoveredQuickAddSide.value
	const source = singleSelectedBox.value
	if (
		!side ||
		!source ||
		source.kind !== 'shape' ||
		source.locked ||
		props.tool !== 'select' ||
		store.editingKind === 'shape' ||
		dragMode.value !== null ||
		!settingsStore.settings.showQuickAddHandles
	) {
		return null
	}

	const pos = computeQuickAddPlacement(source, side, source.width, source.height)
	const targetSide = oppositeSide(side)
	const startPt = getItemAnchorWorld(source, { itemId: source.id, side, offset: 0.5 })
	const endPt: Point =
		targetSide === 'left'
			? { x: pos.x, y: pos.y + source.height / 2 }
			: targetSide === 'right'
				? { x: pos.x + source.width, y: pos.y + source.height / 2 }
				: targetSide === 'top'
					? { x: pos.x + source.width / 2, y: pos.y }
					: { x: pos.x + source.width / 2, y: pos.y + source.height }

	const route = routeConnector({
		routing: settingsStore.settings.defaultConnectorRouting,
		start: startPt,
		end: endPt,
		startSide: side,
		endSide: targetSide,
		startRotation: source.rotation,
		cornerRadius: settingsStore.settings.defaultCornerRadius,
	})

	return {
		source,
		shapeType: source.shapeType,
		x: pos.x,
		y: pos.y,
		width: source.width,
		height: source.height,
		properties: {
			...source.properties,
			stroke: 'var(--scribble-ghost-stroke, #9ca3af)',
		},
		text: source.text?.content?.trim() ? source.text.content : '',
		connectorD: route.d,
	}
})

function onQuickAddPointerLeave(side: AnchorSide) {
	if (hoveredQuickAddSide.value === side) hoveredQuickAddSide.value = null
}

// ---- Unified SVG Connectors & Routing ----

interface RoutedConnectorEntry {
	item: ConnectorCanvasItem
	resolved: ReturnType<typeof resolveConnectorPoints>
	route: RouteResult
	labelPos: Point
}

const routedConnectors = computed<RoutedConnectorEntry[]>(() => {
	const allBoxes = store.orderedItems.filter(
		(i): i is BoxCanvasItem =>
			isBoxItem(i) && !i.hidden && i.kind !== 'frame' && i.kind !== 'group',
	)
	const selSet = new Set(store.selectedIds)
	const priorSegments: Segment[] = []
	const out: RoutedConnectorEntry[] = []

	for (const item of store.orderedItems) {
		if (!isConnectorItem(item) || item.hidden) continue
		const resolved = resolveConnectorPoints(item, store.items)
		const srcItem = item.start.binding ? store.items[item.start.binding.itemId] : undefined
		const dstItem = item.end.binding ? store.items[item.end.binding.itemId] : undefined

		const sourceRect = srcItem && isBoxItem(srcItem) ? getItemBounds(srcItem, store.items) : null
		const targetRect = dstItem && isBoxItem(dstItem) ? getItemBounds(dstItem, store.items) : null

		const obstacles =
			item.routing === 'elbow'
				? allBoxes
						.filter((b) => b.id !== srcItem?.id && b.id !== dstItem?.id)
						.map((b) => getItemBounds(b, store.items))
				: []

		const route = routeConnector({
			routing: item.routing,
			start: resolved.start,
			end: resolved.end,
			startSide: resolved.startSide,
			endSide: resolved.endSide,
			startRotation: srcItem && isBoxItem(srcItem) ? srcItem.rotation : 0,
			endRotation: dstItem && isBoxItem(dstItem) ? dstItem.rotation : 0,
			waypoints: item.waypoints,
			sourceRect,
			targetRect,
			obstacles,
			cornerRadius: item.properties.cornerRadius ?? 8,
			jumpOverSegments: item.properties.jumpOver ? priorSegments : [],
		})

		if (item.routing === 'elbow') {
			priorSegments.push(...extractSegments(route.points))
		}

		const bounds = getItemBounds(item, store.items)
		const visible =
			selSet.has(item.id) ||
			store.editingId === item.id ||
			isRectInViewport(
				{
					x: bounds.x - 40,
					y: bounds.y - 40,
					width: bounds.width + 80,
					height: bounds.height + 80,
				},
				viewportWorld.value,
			)

		if (visible) {
			out.push({
				item,
				resolved,
				route,
				labelPos: getPointAlongPolyline(route.points, item.label?.position ?? 0.5),
			})
		}
	}

	return out
})

const singleSelectedConnectorRoute = computed<RoutedConnectorEntry | null>(() => {
	const id = store.selectedId
	if (!id) return null
	return routedConnectors.value.find((e) => e.item.id === id) ?? null
})

function markerKey(type: ConnectorMarker, color: string): string {
	const safeColor = color.replace(/[^a-zA-Z0-9]/g, '')
	return `sm-${type}-${safeColor}`
}

const markerDefs = computed(() => {
	const map = new Map<string, { id: string; type: ConnectorMarker; color: string }>()
	for (const entry of routedConnectors.value) {
		const p = entry.item.properties
		for (const type of [p.startMarker, p.endMarker]) {
			if (type === 'none') continue
			const id = markerKey(type, p.stroke)
			if (!map.has(id)) map.set(id, { id, type, color: p.stroke })
		}
	}
	return [...map.values()]
})

function markerUrl(type: ConnectorMarker, color: string): string | undefined {
	if (type === 'none') return undefined
	return `url(#${markerKey(type, color)})`
}

function connectorDashArray(dash: ConnectorDash): string | undefined {
	if (dash === 'dashed') return '6 4'
	if (dash === 'dotted') return '1.5 4.5'
	return undefined
}

const liveConnectorPath = computed<string | null>(() => {
	if (!liveConnector.value) return null
	const { start, startBinding, end, endBinding } = liveConnector.value
	return routeConnector({
		routing: settingsStore.settings.defaultConnectorRouting,
		start,
		end,
		startSide: startBinding?.side ?? null,
		endSide: endBinding?.side ?? null,
		cornerRadius: settingsStore.settings.defaultCornerRadius,
	}).d
})

const showAnchorPorts = computed(
	() => props.tool === 'connector' || dragMode.value === 'endpoint' || dragMode.value === 'connect',
)

const visiblePorts = computed(() => {
	if (!showAnchorPorts.value) return []
	const ports: Array<{ key: string; itemId: string; side: AnchorSide; point: Point }> = []
	for (const item of visibleBoxItems.value) {
		if (item.kind === 'frame' || item.kind === 'group') continue
		// Show ports for hovered item, snapped item, or all visible shapes in connector tool
		const shouldShow =
			item.id === hoveredItemId.value ||
			item.id === snapIndicator.value?.itemId ||
			(props.tool === 'connector' && visibleBoxItems.value.length <= 40)
		if (!shouldShow) continue
		for (const p of getCardinalPorts(item)) {
			ports.push({
				key: `${item.id}-${p.side}`,
				itemId: item.id,
				side: p.side,
				point: p.point,
			})
		}
	}
	return ports
})

function isSnappedPort(port: { itemId: string; side: AnchorSide }): boolean {
	const s = snapIndicator.value
	return Boolean(s && s.isPort && s.itemId === port.itemId && s.binding.side === port.side)
}

// ---- Drag State Machine ----

type DragState =
	| { mode: 'pan'; startScreen: Point; origPanX: number; origPanY: number }
	| {
			mode: 'marquee'
			startScreen: Point
			startWorld: Point
			additive: boolean
			initialSelection: string[]
	  }
	| {
			mode: 'move'
			ids: string[]
			startWorld: Point
			origPositions: Map<string, { x: number; y: number }>
			origUnion: Rect
			origConnectorPts: Map<string, { start: Point; end: Point; waypoints: Point[] }>
			moved: boolean
	  }
	| {
			mode: 'resize'
			item: BoxCanvasItem
			handle: HandleId
			startWorld: Point
			origX: number
			origY: number
			origW: number
			origH: number
			moved: boolean
	  }
	| {
			mode: 'rotate'
			item: BoxCanvasItem
			center: Point
			startAngle: number
			origRotation: number
			moved: boolean
	  }
	| {
			mode: 'corner-radius'
			item: ShapeCanvasItem
			center: Point
			origRadius: number
			moved: boolean
	  }
	| {
			mode: 'endpoint'
			item: ConnectorCanvasItem
			which: 'start' | 'end'
			moved: boolean
	  }
	| {
			mode: 'bend'
			item: ConnectorCanvasItem
			segIndex: number
			orientation: 'horizontal' | 'vertical'
			basePoints: Point[]
			moved: boolean
	  }
	| {
			mode: 'connect'
			sourceId: string | null
			sourceSide: AnchorSide | null
			startPoint: Point
			startBinding: AnchorBinding | null
			moved: boolean
			fromQuickAdd: boolean
	  }

let drag: DragState | null = null
const dragMode = ref<DragState['mode'] | null>(null)

function getContainerRect(): DOMRect | undefined {
	return canvasRef.value?.getBoundingClientRect()
}

function capturePointer(event: PointerEvent) {
	canvasRef.value?.setPointerCapture?.(event.pointerId)
}

function setDrag(next: DragState | null) {
	drag = next
	dragMode.value = next?.mode ?? null
	if (next !== null) hoveredQuickAddSide.value = null
}

function isSelected(id: string): boolean {
	return store.selectedIds.includes(id)
}

function onItemPointerLeave(id: string) {
	if (hoveredItemId.value === id) hoveredItemId.value = null
}

function onCanvasPointerDown(event: PointerEvent) {
	lastShapeTap = null
	if (event.button === 1 || isSpacePressed.value || props.tool === 'hand') {
		setDrag({
			mode: 'pan',
			startScreen: { x: event.clientX, y: event.clientY },
			origPanX: store.camera.panX,
			origPanY: store.camera.panY,
		})
		capturePointer(event)
		return
	}

	const rect = getContainerRect()
	const world = screenToWorld({ x: event.clientX, y: event.clientY }, store.camera, rect)

	if (props.tool === 'pen') {
		isDrawingInk = true
		liveInkPoints.value = [[world.x, world.y, event.pressure || 0.5]]
		capturePointer(event)
		return
	}

	if (props.tool === 'text') {
		const preset = textPresets.find((t) => t.type === 'text-body') ?? textPresets[0]
		if (preset) store.addText(preset, undefined, world)
		emit('update:tool', 'select')
		return
	}

	if (props.tool === 'connector') {
		const hit = findNearestAnchor(world, store.items, store.order, {
			portRadius: 28,
			edgeRadius: 22,
		})
		const startPt = hit ? hit.point : world
		const startBinding = hit ? hit.binding : null
		liveConnector.value = {
			start: startPt,
			startBinding,
			end: startPt,
			endBinding: null,
		}
		setDrag({
			mode: 'connect',
			sourceId: hit?.itemId ?? null,
			sourceSide: hit?.binding.side ?? null,
			startPoint: startPt,
			startBinding,
			moved: false,
			fromQuickAdd: false,
		})
		capturePointer(event)
		return
	}

	// Marquee box select
	if (!event.shiftKey) {
		store.clearSelection()
	}
	setDrag({
		mode: 'marquee',
		startScreen: { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) },
		startWorld: world,
		additive: event.shiftKey,
		initialSelection: [...store.selectedIds],
	})
	capturePointer(event)
}

function onItemPointerDown(event: PointerEvent, item: BoxCanvasItem) {
	if (event.button === 1 || isSpacePressed.value || props.tool === 'hand') {
		onCanvasPointerDown(event)
		return
	}

	const rect = getContainerRect()
	const world = screenToWorld({ x: event.clientX, y: event.clientY }, store.camera, rect)

	if (props.tool === 'connector') {
		const hit = findNearestAnchor(world, store.items, store.order, {
			portRadius: 36,
			edgeRadius: 36,
		})
		const startPt = hit ? hit.point : getRectCenter(item)
		const startBinding = hit ? hit.binding : null
		liveConnector.value = {
			start: startPt,
			startBinding,
			end: startPt,
			endBinding: null,
		}
		setDrag({
			mode: 'connect',
			sourceId: item.id,
			sourceSide: hit?.binding.side ?? null,
			startPoint: startPt,
			startBinding,
			moved: false,
			fromQuickAdd: false,
		})
		capturePointer(event)
		return
	}

	// Detect double-tap / double-click on shapes reliably across mouse, trackpad, and touch
	if (
		item.kind === 'shape' &&
		!item.locked &&
		props.tool === 'select' &&
		event.button === 0 &&
		!event.shiftKey &&
		!event.altKey
	) {
		const now = Date.now()
		if (
			lastShapeTap &&
			lastShapeTap.id === item.id &&
			now - lastShapeTap.time <= DOUBLE_TAP_MS &&
			Math.hypot(event.clientX - lastShapeTap.x, event.clientY - lastShapeTap.y) <= DOUBLE_TAP_DIST
		) {
			lastShapeTap = null
			startEditShape(item)
			return
		}
		lastShapeTap = { id: item.id, time: now, x: event.clientX, y: event.clientY }
	} else {
		lastShapeTap = null
	}

	// Walk up to group root if item belongs to a group
	let targetId = item.id
	const parent = item.parentId ? store.items[item.parentId] : undefined
	if (parent?.kind === 'group') {
		targetId = parent.id
	}

	if (event.shiftKey) {
		store.toggleSelection(targetId)
	} else if (!store.selectedIds.includes(targetId)) {
		store.selectItems([targetId])
	}

	// Alt + Drag duplicates immediately
	if (event.altKey && !store.items[targetId]?.locked) {
		store.duplicateSelected(0, 0)
	}

	const movableIds = store.selectedIds.filter((id) => store.items[id] && !store.items[id].locked)
	if (movableIds.length === 0) return

	const expanded = store.expandWithDescendants(movableIds)
	const origPositions = new Map<string, { x: number; y: number }>()
	const origConnectorPts = new Map<string, { start: Point; end: Point; waypoints: Point[] }>()
	const selectedRects: Rect[] = []

	for (const id of expanded) {
		const it = store.items[id]
		if (!it) continue
		if (isBoxItem(it)) {
			origPositions.set(id, { x: it.x, y: it.y })
			if (movableIds.includes(id)) selectedRects.push(getItemBounds(it, store.items))
		} else {
			origConnectorPts.set(id, {
				start: { x: it.start.x, y: it.start.y },
				end: { x: it.end.x, y: it.end.y },
				waypoints: it.waypoints.map((w) => ({ ...w })),
			})
		}
	}

	const origUnion = unionRects(selectedRects) ?? { x: item.x, y: item.y, width: item.width, height: item.height }

	setDrag({
		mode: 'move',
		ids: expanded,
		startWorld: world,
		origPositions,
		origUnion,
		origConnectorPts,
		moved: false,
	})
	capturePointer(event)
}

function onTextPointerDown(event: PointerEvent, item: TextCanvasItem) {
	if (store.editingId === item.id) return
	onItemPointerDown(event, item)
}

function onConnectorPointerDown(event: PointerEvent, item: ConnectorCanvasItem) {
	if (event.button === 1 || isSpacePressed.value || props.tool === 'hand') {
		onCanvasPointerDown(event)
		return
	}
	if (event.shiftKey) {
		store.toggleSelection(item.id)
		return
	}
	store.selectItems([item.id])
	if (item.locked) return

	const world = screenToWorld({ x: event.clientX, y: event.clientY }, store.camera, getContainerRect())
	const origConnectorPts = new Map<string, { start: Point; end: Point; waypoints: Point[] }>()
	origConnectorPts.set(item.id, {
		start: { x: item.start.x, y: item.start.y },
		end: { x: item.end.x, y: item.end.y },
		waypoints: item.waypoints.map((w) => ({ ...w })),
	})
	setDrag({
		mode: 'move',
		ids: [item.id],
		startWorld: world,
		origPositions: new Map(),
		origUnion: getItemBounds(item, store.items),
		origConnectorPts,
		moved: false,
	})
	capturePointer(event)
}

function startResize(event: PointerEvent, item: BoxCanvasItem, handle: HandleId) {
	if (item.locked) return
	const world = screenToWorld({ x: event.clientX, y: event.clientY }, store.camera, getContainerRect())
	setDrag({
		mode: 'resize',
		item,
		handle,
		startWorld: world,
		origX: item.x,
		origY: item.y,
		origW: item.width,
		origH: item.height,
		moved: false,
	})
	capturePointer(event)
}

function startRotate(event: PointerEvent, item: BoxCanvasItem) {
	if (item.locked) return
	const world = screenToWorld({ x: event.clientX, y: event.clientY }, store.camera, getContainerRect())
	const center = getRectCenter(item)
	const startAngle = (Math.atan2(world.y - center.y, world.x - center.x) * 180) / Math.PI
	setDrag({
		mode: 'rotate',
		item,
		center,
		startAngle,
		origRotation: item.rotation,
		moved: false,
	})
	capturePointer(event)
}

function startCornerRadiusDrag(event: PointerEvent, item: ShapeCanvasItem) {
	if (item.locked) return
	setDrag({
		mode: 'corner-radius',
		item,
		center: getRectCenter(item),
		origRadius: currentCornerRadius(item),
		moved: false,
	})
	capturePointer(event)
}

function startDragEndpoint(event: PointerEvent, item: ConnectorCanvasItem, which: 'start' | 'end') {
	if (item.locked) return
	setDrag({ mode: 'endpoint', item, which, moved: false })
	capturePointer(event)
}

function startDragBend(
	event: PointerEvent,
	item: ConnectorCanvasItem,
	segIndex: number,
	orientation: 'horizontal' | 'vertical',
	basePoints: Point[],
) {
	if (item.locked) return
	setDrag({
		mode: 'bend',
		item,
		segIndex,
		orientation,
		basePoints: basePoints.map((p) => ({ ...p })),
		moved: false,
	})
	capturePointer(event)
}

function onQuickAddPointerDown(event: PointerEvent, item: ShapeCanvasItem, side: AnchorSide) {
	const startBinding: AnchorBinding = { itemId: item.id, side, offset: 0.5 }
	const startPoint = getItemAnchorWorld(item, startBinding)
	liveConnector.value = {
		start: startPoint,
		startBinding,
		end: startPoint,
		endBinding: null,
	}
	setDrag({
		mode: 'connect',
		sourceId: item.id,
		sourceSide: side,
		startPoint,
		startBinding,
		moved: false,
		fromQuickAdd: true,
	})
	capturePointer(event)
}

// ---- Pointer Move ----

function onPointerMove(event: PointerEvent) {
	const rect = getContainerRect()
	const world = screenToWorld({ x: event.clientX, y: event.clientY }, store.camera, rect)

	if (isDrawingInk) {
		liveInkPoints.value = [
			...liveInkPoints.value,
			[world.x, world.y, event.pressure || 0.5],
		]
		return
	}

	// Show snap anchor preview while hovering in Connector tool
	if (!drag && props.tool === 'connector') {
		snapIndicator.value = findNearestAnchor(world, store.items, store.order, {
			portRadius: 24,
			edgeRadius: 18,
		})
		return
	}

	if (!drag) return

	if (drag.mode === 'pan') {
		store.camera.panX = drag.origPanX + (event.clientX - drag.startScreen.x)
		store.camera.panY = drag.origPanY + (event.clientY - drag.startScreen.y)
		return
	}

	if (drag.mode === 'marquee') {
		const curScreenX = event.clientX - (rect?.left ?? 0)
		const curScreenY = event.clientY - (rect?.top ?? 0)
		marqueeRect.value = {
			x: Math.min(drag.startScreen.x, curScreenX),
			y: Math.min(drag.startScreen.y, curScreenY),
			width: Math.abs(curScreenX - drag.startScreen.x),
			height: Math.abs(curScreenY - drag.startScreen.y),
		}
		const selWorld: Rect = {
			x: Math.min(drag.startWorld.x, world.x),
			y: Math.min(drag.startWorld.y, world.y),
			width: Math.abs(world.x - drag.startWorld.x),
			height: Math.abs(world.y - drag.startWorld.y),
		}
		const hits = store.order.filter((id) => {
			const it = store.items[id]
			if (!it || it.hidden || it.locked) return false
			// Don't sweep empty parent frames unless fully contained
			if (it.kind === 'frame') {
				const b = getItemBounds(it, store.items)
				return (
					b.x >= selWorld.x &&
					b.y >= selWorld.y &&
					b.x + b.width <= selWorld.x + selWorld.width &&
					b.y + b.height <= selWorld.y + selWorld.height
				)
			}
			return rectsIntersect(selWorld, getItemBounds(it, store.items))
		})
		store.selectItems(drag.additive ? [...drag.initialSelection, ...hits] : hits)
		return
	}

	if (drag.mode === 'connect') {
		const d = Math.hypot(world.x - drag.startPoint.x, world.y - drag.startPoint.y)
		if (d > 5) drag.moved = true
		const exclude = drag.sourceId ? new Set([drag.sourceId]) : new Set<string>()
		const snap = findNearestAnchor(world, store.items, store.order, {
			excludeIds: exclude,
			portRadius: 28,
			edgeRadius: 20,
		})
		snapIndicator.value = snap
		liveConnector.value = {
			start: drag.startPoint,
			startBinding: drag.startBinding,
			end: snap ? snap.point : world,
			endBinding: snap ? snap.binding : null,
		}
		return
	}

	if (drag.mode === 'move') {
		let dx = world.x - drag.startWorld.x
		let dy = world.y - drag.startWorld.y
		if (!drag.moved && Math.hypot(dx, dy) > 1.5) {
			lastShapeTap = null
			store.beginTransaction(drag.ids)
			drag.moved = true
		}
		if (!drag.moved) return

		// Shift axis-lock
		if (event.shiftKey) {
			if (Math.abs(dx) >= Math.abs(dy)) dy = 0
			else dx = 0
		}

		// Smart guides + grid snap (Alt bypasses!)
		const movingRect: Rect = {
			x: drag.origUnion.x + dx,
			y: drag.origUnion.y + dy,
			width: drag.origUnion.width,
			height: drag.origUnion.height,
		}
		if (!event.altKey && drag.origPositions.size > 0) {
			const dragSet = new Set(drag.ids)
			const candidateRects = store.orderedItems
				.filter(
					(i): i is BoxCanvasItem =>
						isBoxItem(i) && !i.hidden && !dragSet.has(i.id) && i.kind !== 'frame' && i.kind !== 'group',
				)
				.map((i) => getItemBounds(i, store.items))

			const snap = computeMoveSnap(movingRect, candidateRects, {
				gridEnabled: store.meta.grid.snap,
				gridSize: store.meta.grid.size,
				snapToObjects: store.meta.snapToObjects,
				threshold: 6 / store.camera.zoom,
			})
			dx += snap.dx
			dy += snap.dy
			activeGuides.value = snap.guides
		} else {
			activeGuides.value = []
		}

		dx = Math.round(dx)
		dy = Math.round(dy)

		for (const [id, orig] of drag.origPositions.entries()) {
			const item = store.items[id]
			if (item && isBoxItem(item)) {
				item.x = orig.x + dx
				item.y = orig.y + dy
			}
		}
		const dragSet = new Set(drag.ids)
		for (const [id, orig] of drag.origConnectorPts.entries()) {
			const conn = store.items[id]
			if (conn && isConnectorItem(conn)) {
				const startMoving = Boolean(conn.start.binding && dragSet.has(conn.start.binding.itemId))
				const endMoving = Boolean(conn.end.binding && dragSet.has(conn.end.binding.itemId))
				if (!conn.start.binding) {
					conn.start.x = orig.start.x + dx
					conn.start.y = orig.start.y + dy
				}
				if (!conn.end.binding) {
					conn.end.x = orig.end.x + dx
					conn.end.y = orig.end.y + dy
				}
				if (
					(!conn.start.binding || startMoving) &&
					(!conn.end.binding || endMoving) &&
					orig.waypoints.length > 0
				) {
					conn.waypoints = orig.waypoints.map((wp) => ({ x: wp.x + dx, y: wp.y + dy }))
				}
			}
		}
		store.syncGroupBounds()
		if (drag.origPositions.size === 1) {
			statusPill.value = `${Math.round(drag.origUnion.x + dx)}, ${Math.round(drag.origUnion.y + dy)}`
		}
		return
	}

	if (drag.mode === 'resize') {
		const dx = world.x - drag.startWorld.x
		const dy = world.y - drag.startWorld.y
		if (!drag.moved && Math.hypot(dx, dy) > 1.5) {
			store.beginTransaction([drag.item.id])
			drag.moved = true
		}
		if (!drag.moved) return

		const MIN_SIZE = 24
		let nextX = drag.origX
		let nextY = drag.origY
		let nextW = drag.origW
		let nextH = drag.origH

		if (drag.handle.includes('e')) nextW = Math.max(MIN_SIZE, drag.origW + dx)
		if (drag.handle.includes('s')) nextH = Math.max(MIN_SIZE, drag.origH + dy)
		if (drag.handle.includes('w')) {
			const clamped = Math.max(MIN_SIZE, drag.origW - dx)
			nextX = drag.origX + (drag.origW - clamped)
			nextW = clamped
		}
		if (drag.handle.includes('n')) {
			const clamped = Math.max(MIN_SIZE, drag.origH - dy)
			nextY = drag.origY + (drag.origH - clamped)
			nextH = clamped
		}

		if (event.shiftKey && drag.origH > 0) {
			const ratio = drag.origW / drag.origH
			if (Math.abs(dx) >= Math.abs(dy)) {
				nextH = Math.max(MIN_SIZE, nextW / ratio)
			} else {
				nextW = Math.max(MIN_SIZE, nextH * ratio)
			}
		}

		if (store.meta.grid.snap && !event.altKey) {
			const g = store.meta.grid.size
			if (drag.handle.includes('w')) {
				const snappedX = snapToGrid(nextX, g)
				nextW += nextX - snappedX
				nextX = snappedX
			} else if (drag.handle.includes('e')) {
				nextW = Math.max(MIN_SIZE, snapToGrid(nextX + nextW, g) - nextX)
			}
			if (drag.handle.includes('n')) {
				const snappedY = snapToGrid(nextY, g)
				nextH += nextY - snappedY
				nextY = snappedY
			} else if (drag.handle.includes('s')) {
				nextH = Math.max(MIN_SIZE, snapToGrid(nextY + nextH, g) - nextY)
			}
		}

		drag.item.x = Math.round(nextX)
		drag.item.y = Math.round(nextY)
		drag.item.width = Math.round(nextW)
		drag.item.height = Math.round(nextH)
		statusPill.value = `${drag.item.width} × ${drag.item.height}`
		return
	}

	if (drag.mode === 'rotate') {
		const angleNow = (Math.atan2(world.y - drag.center.y, world.x - drag.center.x) * 180) / Math.PI
		const delta = angleNow - drag.startAngle
		if (!drag.moved && Math.abs(delta) > 0.5) {
			store.beginTransaction([drag.item.id])
			drag.moved = true
		}
		if (!drag.moved) return
		let next = drag.origRotation + delta
		if (event.shiftKey) next = snapAngle(next, 15)
		drag.item.rotation = normalizeAngle(Math.round(next))
		statusPill.value = `${drag.item.rotation}°`
		return
	}

	if (drag.mode === 'corner-radius') {
		const local = unrotatePoint(world, drag.center, drag.item.rotation)
		const dxFromRight = drag.item.x + drag.item.width - local.x
		const dyFromTop = local.y - drag.item.y
		const maxR = maxCornerRadius(drag.item)
		const next =
			dxFromRight <= 2 && dyFromTop <= 2
				? 0
				: Math.round(clamp((dxFromRight + dyFromTop) / 2, 0, maxR))
		if (!drag.moved && next !== drag.origRadius) {
			store.beginTransaction([drag.item.id])
			drag.moved = true
		}
		if (!drag.moved) return
		drag.item.properties = { ...drag.item.properties, cornerRadius: next }
		statusPill.value = `Radius ${next}px`
		return
	}

	if (drag.mode === 'endpoint') {
		if (!drag.moved) {
			store.beginTransaction([drag.item.id])
			drag.moved = true
		}
		const snap = findNearestAnchor(world, store.items, store.order, {
			portRadius: 28,
			edgeRadius: 20,
		})
		snapIndicator.value = snap
		if (snap) {
			store.updateConnectorEndpoint(drag.item.id, drag.which, snap.point, snap.binding)
		} else {
			const pt =
				store.meta.grid.snap && !event.altKey
					? { x: snapToGrid(world.x, store.meta.grid.size), y: snapToGrid(world.y, store.meta.grid.size) }
					: world
			store.updateConnectorEndpoint(drag.item.id, drag.which, pt, null)
		}
		return
	}

	if (drag.mode === 'bend') {
		if (!drag.moved) {
			store.beginTransaction([drag.item.id])
			drag.moved = true
		}
		const nextPts = drag.basePoints.map((p) => ({ ...p }))
		const i = drag.segIndex
		if (i > 0 && i < nextPts.length - 1) {
			if (drag.orientation === 'horizontal') {
				const ny = store.meta.grid.snap && !event.altKey ? snapToGrid(world.y, store.meta.grid.size) : Math.round(world.y)
				nextPts[i].y = ny
				nextPts[i + 1].y = ny
			} else {
				const nx = store.meta.grid.snap && !event.altKey ? snapToGrid(world.x, store.meta.grid.size) : Math.round(world.x)
				nextPts[i].x = nx
				nextPts[i + 1].x = nx
			}
			// Keep interior points as explicit waypoints
			drag.item.waypoints = nextPts.slice(1, -1)
		}
	}
}

function onPointerUp(event: PointerEvent) {
	if (isDrawingInk) {
		isDrawingInk = false
		if (canvasRef.value?.hasPointerCapture?.(event.pointerId)) {
			canvasRef.value.releasePointerCapture(event.pointerId)
		}
		if (liveInkPoints.value.length > 1) {
			store.addFreehandStroke(liveInkPoints.value, {
				stroke: penColor.value,
				size: penSize.value,
				isHighlighter: penMode.value === 'highlighter',
			})
		}
		liveInkPoints.value = []
		return
	}

	if (!drag) return
	if (canvasRef.value?.hasPointerCapture?.(event.pointerId)) {
		canvasRef.value.releasePointerCapture(event.pointerId)
	}

	const finished = drag
	setDrag(null)
	activeGuides.value = []
	marqueeRect.value = null
	statusPill.value = null

	if (finished.mode === 'connect') {
		const live = liveConnector.value
		liveConnector.value = null
		const endSnap = snapIndicator.value
		snapIndicator.value = null

		if (finished.fromQuickAdd && !finished.moved && finished.sourceId && finished.sourceSide) {
			store.quickAddConnectedShape(finished.sourceId, finished.sourceSide)
		} else if (live && finished.moved) {
			store.createBoundConnector(
				{ x: live.start.x, y: live.start.y, binding: live.startBinding },
				{
					x: endSnap ? endSnap.point.x : live.end.x,
					y: endSnap ? endSnap.point.y : live.end.y,
					binding: endSnap ? endSnap.binding : null,
				},
			)
			if (!finished.fromQuickAdd) emit('update:tool', 'select')
		}
		return
	}

	if (finished.mode === 'endpoint') {
		snapIndicator.value = null
	}

	if (
		finished.mode === 'move' ||
		finished.mode === 'resize' ||
		finished.mode === 'rotate' ||
		finished.mode === 'corner-radius' ||
		finished.mode === 'endpoint' ||
		finished.mode === 'bend'
	) {
		if (finished.moved) {
			store.commitTransaction()
		} else {
			store.cancelTransaction()
		}
	}
}

// ---- Wheel Pan & Zoom-to-Cursor ----

function onWheel(event: WheelEvent) {
	if (event.ctrlKey || event.metaKey) {
		const rect = getContainerRect()
		const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12
		const next = zoomAtPoint(
			store.camera,
			{ x: event.clientX, y: event.clientY },
			store.camera.zoom * factor,
			rect,
		)
		store.camera.panX = next.panX
		store.camera.panY = next.panY
		store.camera.zoom = next.zoom
	} else {
		store.camera.panX -= event.deltaX
		store.camera.panY -= event.deltaY
	}
}

// ---- Editing Triggers ----

function startEditText(item: TextCanvasItem) {
	focusedEditId = null
	store.beginTransaction([item.id])
	store.startEditing(item.id, 'text')
}

function startEditShape(item: ShapeCanvasItem) {
	if (item.locked) return
	if (store.editingId === item.id && store.editingKind === 'shape') return
	focusedEditId = null
	store.beginTransaction([item.id])
	store.startEditing(item.id, 'shape')
}

function startEditFrame(item: FrameCanvasItem) {
	if (item.locked) return
	focusedEditId = null
	store.beginTransaction([item.id])
	store.startEditing(item.id, 'frame')
}

function startEditConnectorLabel(item: ConnectorCanvasItem) {
	if (item.locked) return
	focusedEditId = null
	store.beginTransaction([item.id])
	store.ensureConnectorLabel(item.id)
	store.startEditing(item.id, 'connector-label')
}

function finishEditing() {
	focusedEditId = null
	if (!store.editingId) return
	store.stopEditing()
	store.commitTransaction()
}

function finishConnectorLabelEdit(item: ConnectorCanvasItem) {
	focusedEditId = null
	if (item.label && !item.label.text.trim()) {
		item.label = null
	}
	store.stopEditing()
	store.commitTransaction()
}

function autoSizeTextItem(item: TextCanvasItem, event: Event) {
	const el = event.target as HTMLTextAreaElement
	el.style.height = 'auto'
	item.height = Math.max(24, Math.round(el.scrollHeight))
}

// ---- Style Helpers ----

function boxContainerStyle(item: BoxCanvasItem) {
	return {
		left: `${item.x}px`,
		top: `${item.y}px`,
		width: `${item.width}px`,
		height: item.kind === 'text' ? undefined : `${item.height}px`,
		minHeight: item.kind === 'text' ? `${item.height}px` : undefined,
		transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
		opacity: item.opacity ?? 1,
	}
}

function selectionBoxStyle(item: BoxCanvasItem) {
	const pad = selectionPad(item)
	return {
		left: `${item.x - pad}px`,
		top: `${item.y - pad}px`,
		width: `${item.width + pad * 2}px`,
		height: `${item.height + pad * 2}px`,
		transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
		transformOrigin: 'center center',
	}
}

function frameBoxStyle(item: FrameCanvasItem) {
	const p = item.properties
	return {
		backgroundColor: p.fill,
		border: `${p.strokeWidth}px ${p.dashed ? 'dashed' : 'solid'} ${p.stroke}`,
		borderRadius: `${p.cornerRadius ?? 8}px`,
	}
}

function textStyle(p: TextProperties) {
	return {
		fontFamily: resolveFontFamily(p.fontFamily),
		fontSize: `${p.fontSize}px`,
		fontWeight: p.fontWeight,
		fontStyle: p.fontStyle ?? 'normal',
		textDecoration: p.textDecoration ?? 'none',
		color: p.color,
		textAlign: p.textAlign,
		lineHeight: p.lineHeight,
		backgroundColor: p.backgroundColor,
		borderLeft: p.borderLeftColor ? `2px solid ${p.borderLeftColor}` : undefined,
		padding: p.padding,
		borderRadius: p.borderRadius,
	}
}

function shapeTextVerticalClass(item: ShapeCanvasItem): string {
	const v = item.text?.verticalAlign ?? 'center'
	if (v === 'top') return 'items-start'
	if (v === 'bottom') return 'items-end'
	return 'items-center'
}

function shapeTextPaddingStyle(item: ShapeCanvasItem) {
	const inset = getShapeTextInset(item.shapeType, item.width, item.height)
	return {
		padding: `${inset.py}px ${inset.px}px`,
	}
}

function shapeTextStyle(item: ShapeCanvasItem) {
	const p = item.text?.properties
	if (!p) return {}
	return {
		fontFamily: resolveFontFamily(p.fontFamily),
		fontSize: `${p.fontSize}px`,
		fontWeight: p.fontWeight,
		fontStyle: p.fontStyle ?? 'normal',
		textDecoration: p.textDecoration ?? 'none',
		color: p.color,
		textAlign: p.textAlign,
		lineHeight: p.lineHeight,
	}
}

function shapeInlineInputStyle(item: ShapeCanvasItem) {
	const p = item.text?.properties
	if (!p) return {}
	return {
		fontFamily: resolveFontFamily(p.fontFamily),
		fontSize: `${p.fontSize}px`,
		fontWeight: p.fontWeight,
		fontStyle: p.fontStyle ?? 'normal',
		textDecoration: p.textDecoration ?? 'none',
		textAlign: p.textAlign,
		lineHeight: p.lineHeight,
	}
}

function connectorLabelStyle(item: ConnectorCanvasItem) {
	const s = item.label?.style
	if (!s) return undefined
	return {
		fontFamily: s.fontFamily ? resolveFontFamily(s.fontFamily) : undefined,
		fontSize: s.fontSize ? `${s.fontSize}px` : undefined,
		fontWeight: s.fontWeight,
		fontStyle: s.fontStyle,
		color: s.color,
	}
}

// ---- Keyboard Shortcuts ----

function onKeyDown(event: KeyboardEvent) {
	if (
		typeof document !== 'undefined' &&
		document.querySelector('[role="dialog"], [aria-modal="true"]')
	) {
		return
	}

	const target = event.target as HTMLElement | null
	const isTyping =
		target?.tagName === 'INPUT' ||
		target?.tagName === 'TEXTAREA' ||
		target?.isContentEditable

	const mod = event.metaKey || event.ctrlKey
	const key = event.key.toLowerCase()

	// Command palette works everywhere
	if (mod && key === 'k') {
		event.preventDefault()
		emit('open-command-palette')
		return
	}

	if (isTyping) return

	if (event.code === 'Space') {
		event.preventDefault()
		isSpacePressed.value = true
		return
	}

	// Undo / Redo
	if (mod && key === 'z') {
		event.preventDefault()
		if (event.shiftKey) store.redo()
		else store.undo()
		return
	}
	if (mod && key === 'y') {
		event.preventDefault()
		store.redo()
		return
	}

	// Clipboard & Selection
	if (mod && key === 'a') {
		event.preventDefault()
		store.selectAll()
		return
	}
	if (mod && key === 'c') {
		event.preventDefault()
		store.copySelected()
		return
	}
	if (mod && key === 'x') {
		event.preventDefault()
		store.cutSelected()
		return
	}
	if (mod && key === 'v') {
		event.preventDefault()
		store.pasteClipboard()
		return
	}
	if (mod && key === 'd') {
		event.preventDefault()
		store.duplicateSelected()
		return
	}
	if (mod && key === 'g') {
		event.preventDefault()
		if (event.shiftKey) store.ungroupSelected()
		else store.groupSelected()
		return
	}
	if (mod && key === '0') {
		event.preventDefault()
		store.resetZoom()
		return
	}
	if (mod && key === '=') {
		event.preventDefault()
		store.zoomStep('in')
		return
	}
	if (mod && key === '-') {
		event.preventDefault()
		store.zoomStep('out')
		return
	}
	if (event.altKey && key === 'c') {
		event.preventDefault()
		store.copyStyle()
		return
	}
	if (event.altKey && key === 'v') {
		event.preventDefault()
		store.pasteStyle()
		return
	}
	if (event.shiftKey && event.key === '!') {
		event.preventDefault()
		store.fitToScreen()
		return
	}

	// Tool single-key shortcuts
	if (!mod && !event.altKey) {
		if (key === 'v') {
			emit('update:tool', 'select')
			return
		}
		if (key === 'h') {
			emit('update:tool', 'hand')
			return
		}
		if (key === 'c') {
			emit('update:tool', 'connector')
			return
		}
		if (key === 't') {
			emit('update:tool', 'text')
			return
		}
		if (event.key === '?') {
			event.preventDefault()
			emit('open-shortcuts')
			return
		}
		if (event.key === 'Tab' && singleSelectedBox.value?.kind === 'shape') {
			event.preventDefault()
			store.quickAddConnectedShape(singleSelectedBox.value.id, 'right')
			return
		}
		if (event.key === 'Enter' && singleSelectedBox.value?.kind === 'shape') {
			event.preventDefault()
			startEditShape(singleSelectedBox.value)
			return
		}
	}

	// Delete / Escape / Nudge
	if (event.key === 'Delete' || event.key === 'Backspace') {
		if (store.selectedIds.length > 0) {
			event.preventDefault()
			store.deleteSelected()
		}
	} else if (event.key === 'Escape') {
		if (props.tool !== 'select') {
			emit('update:tool', 'select')
		} else if (store.selectedIds.length > 0) {
			store.clearSelection()
		} else {
			emit('exit-zen')
		}
	} else if (event.key.startsWith('Arrow') && store.selectedIds.length > 0) {
		event.preventDefault()
		const step = event.shiftKey ? 10 : 1
		if (event.key === 'ArrowLeft') store.nudgeSelected(-step, 0)
		if (event.key === 'ArrowRight') store.nudgeSelected(step, 0)
		if (event.key === 'ArrowUp') store.nudgeSelected(0, -step)
		if (event.key === 'ArrowDown') store.nudgeSelected(0, step)
	}
}

function onKeyUp(event: KeyboardEvent) {
	if (event.code === 'Space') {
		isSpacePressed.value = false
	}
}

onMounted(() => {
	window.addEventListener('keydown', onKeyDown)
	window.addEventListener('keyup', onKeyUp)
})

onBeforeUnmount(() => {
	window.removeEventListener('keydown', onKeyDown)
	window.removeEventListener('keyup', onKeyUp)
})
</script>

<style scoped>
.shape-inline-input :deep([data-slot='control']) {
	font-family: inherit;
	font-size: inherit;
	font-weight: inherit;
	font-style: inherit;
	text-decoration: inherit;
	text-align: inherit;
	line-height: inherit;
}
</style>
