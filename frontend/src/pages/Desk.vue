<template>
	<div class="bg-surface-base">
		<!-- Navbar -->
		<div class="p-4 flex items-center justify-between">
			<div class="flex items-center gap-5">
				<img src="../../../scribble/public/images/arrow+text-horizontal.png" alt="" class="h-10" />
				<div>
					<Breadcrumbs :items="[
						{ label: 'Space' },
						{ label: 'Untitled' },
					]" />
				</div>
			</div>
			<div class="flex gap-3 items-center">
				<Button v-if="!isSaved" variant="outline" theme="gray" size="sm" icon="lucide-save" @click="toggleSave" />
				<Button v-else variant="outline" theme="gray" size="sm" icon="lucide-save-check" @click="toggleSave" />
				<Button variant="outline" theme="gray" size="sm" icon="lucide-undo-2" />
				<Button variant="outline" theme="gray" size="sm" icon="lucide-redo-2" />
				<Button variant="subtle" theme="gray" size="sm" label="Share" icon-left="lucide-share-2" />
				<Button variant="solid" theme="gray" size="sm" label="Publish" icon-left="lucide-upload" />
			</div>
		</div>

		<div class="grid grid-cols-12 h-[90vh] px-4 pb-4">
			<!-- Primary Sidebar -->
			<div class="col-span-1 flex justify-between flex-col gap-4 items-start">
				<div class="flex justify-between flex-col gap-3 items-center pt-10">
					<Button variant="subtle" theme="gray" size="md" icon="lucide-layout-template" tooltip="Templates" />
					<Button variant="subtle" theme="gray" size="md" icon="lucide-frame" tooltip="Frames" />
					<Button variant="subtle" theme="gray" size="md" icon="lucide-shapes" tooltip="Elements" />
					<Button variant="subtle" theme="gray" size="md" icon="lucide-a-large-small" tooltip="Text" />
					<Button variant="subtle" theme="gray" size="md" icon="lucide-arrow-right" tooltip="Connector" />
					<Button variant="subtle" theme="gray" size="md" icon="lucide-cloud-upload" tooltip="Upload" />
					<Button variant="subtle" theme="gray" size="md" icon="lucide-code-xml" tooltip="Embed" />
				</div>
				<div class="flex justify-between flex-col gap-3 items-center">
					<Button variant="subtle" theme="gray" size="md" icon="lucide-settings" />
					<Avatar src="../assets/people/amar-karthick-p.png" label="Amar Karthick P" size="xl" theme="blue" />
				</div>
			</div>

			<!-- Scribble -->
			<div class="col-span-9">
				<RouterView />
				<div class="absolute bottom-5 left-15 w-[77.5vw]">
					<div class="flex justify-between items-center">
						<div class="flex gap-3 items-center">
							<Button variant="subtle" theme="gray" size="md" icon="lucide-maximize" tooltip="Full Screen" />
							<div class="w-32 bg-surface-gray-3 rounded-4 p-2">
								<Slider :min="0" :max="100" value="100" tooltip="Zoom" />
							</div>
							<Button variant="subtle" theme="gray" size="md" icon="lucide-map" tooltip="Mini Map" />
						</div>
						<div>
							<TabButtons v-model="activeCavasToolBarTab" :options="cavasToolBarTab" variant="subtle" />
						</div>
						<div class="flex gap-3">
							<Button variant="subtle" theme="gray" size="md" icon="lucide-layers" tooltip="Layers" />
							<Button variant="subtle" theme="gray" size="md" icon="lucide-focus" tooltip="Zen Mode" />
						</div>
					</div>
				</div>
			</div>

			<!-- Properties -->
			<div class="col-span-2 rounded-4 bg-surface-sidebar px-4 py-2 space-y-1">
				<div class="flex justify-between items-center ">
					<h1 class="text-ink-gray-5 text-md font-medium">Properties</h1>
					<div class="flex gap-1">
						<Button variant="ghost" theme="gray" size="sm" icon="lucide-lock-keyhole-open" tooltip="Lock"
							class="!text-ink-gray-6" />
						<Button variant="ghost" theme="gray" size="sm" icon="lucide-panel-right-close" tooltip="Hide"
							class="!text-ink-gray-6" />
					</div>
				</div>
				<div class="flex items-center justify-center">
					<TabButtons v-model="activePropertyTab" :options="propertyTabOptions" variant="underline" />
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Button, Avatar, Breadcrumbs, TabButtons, toast, Slider } from 'frappe-ui';

// Property Tabs
const activePropertyTab = ref('shape')
const propertyTabOptions = [
	{ label: 'Shape', value: 'shape' },
	{ label: 'Text', value: 'text' },
	{ label: 'Arrange', value: 'arrange' },
]

// Canvas Tool Tabs
const activeCavasToolBarTab = ref('select')
const cavasToolBarTab = [
	{ label: 'Select', value: 'select', icon: 'lucide-mouse-pointer-2' },
	{ label: 'Hand', value: 'hand', icon: 'lucide-hand' },
	{ label: 'Pen', value: 'pen', icon: 'lucide-pen' },
]

// Auto Save
const isSaved = ref(false)
function toggleSave() {
	isSaved.value = !isSaved.value

	if (isSaved.value) {
		toast.success('Changes saved successfully')
	} else {
		toast.info('Changes marked as unsaved')
	}
}
</script>