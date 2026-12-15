<template>
	<v-select
		v-model='selected'
		chips
		clearable
		closable-chips
		:disabled
		:items
		:label
		:menu-props='{ maxHeight: "400" }'
		multiple
		no-data-text='hide-no-date'
		:prepend-inner-icon='mdiStarThreePointsOutline'
		variant='underlined'
	/>
</template>

<script setup lang='ts'>
import type { TMealVariantVal } from '@/types'
import { mdiStarThreePointsOutline } from '@mdi/js'
import { formatCategoryName } from '@/vanillaTS/helpers'

const mealStore = mealModule()

// Show the variants that the other filters still allow, plus any picked variant,
// so a picked variant never disappears from the list
const items = computed(() => {
	const variants = new Set(mealStore.get_variants_available)
	for (const variant of mealStore.search_by.variants) {
		variants.add(variant)
	}
	return Array.from(variants)
		.map(variant => ({
			title: formatCategoryName(variant),
			value: variant,
		}))
		.toSorted((a, b) => a.title.localeCompare(b.title))
})

// Copy the array both ways, so the selector can never change the store state in place
const selected = computed({
	get: (): Array<TMealVariantVal> => [...mealStore.search_by.variants],
	set: (x: Array<TMealVariantVal> | null): void => mealStore.set_search_by_variants(x ?? []),
})

const disabled = computed(() => items.value.length === 0)
const label = computed(() => disabled.value ? 'no match' : 'variants')

</script>
