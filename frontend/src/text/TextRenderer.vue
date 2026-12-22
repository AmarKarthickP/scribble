<template>
	<div class="w-full truncate" :style="previewStyle">
		{{ preset.previewText }}
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { resolveFontFamily } from './fonts'
import type { TextDefinition, TextProperties } from './types'

const props = defineProps<{
	preset: TextDefinition
	properties?: Partial<TextProperties>
}>()

const resolvedProperties = computed<TextProperties>(() => ({
	...props.preset.defaultProperties,
	...props.properties,
}))

const previewStyle = computed(() => {
	const p = resolvedProperties.value
	return {
		fontFamily: resolveFontFamily(p.fontFamily),
		fontSize: `${p.fontSize}px`,
		fontWeight: p.fontWeight,
		fontStyle: p.fontStyle ?? 'normal',
		color: p.color,
		textAlign: p.textAlign,
		lineHeight: p.lineHeight,
		backgroundColor: p.backgroundColor,
		borderLeft: p.borderLeftColor ? `2px solid ${p.borderLeftColor}` : undefined,
		padding: p.padding,
		borderRadius: p.borderRadius,
	}
})
</script>
