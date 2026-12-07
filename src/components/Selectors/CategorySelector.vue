<template>
	<v-select
		v-model='selected'
		chips
		clearable
		closable-chips
		:disabled
		:items='items'
		:label
		:menu-props='{ maxHeight: max_height }'
		multiple
		:prepend-inner-icon='mdiFormatListBulletedType'
		variant='underlined'
	/>
</template>

<script setup lang='ts'>
import { mdiFormatListBulletedType } from '@mdi/js'
import { useDisplay } from 'vuetify'
import { formatCategoryName } from '@/vanillaTS/helpers'
const { height } = useDisplay()

const mealStore = mealModule()

// Show the categories that the other filters still allow, plus any picked category,
// so a picked category never disappears from the list
const items = computed(() => {
	const ids = new Set(mealStore.get_categories_available)
	for (const id of mealStore.search_by.category_ids) {
		ids.add(id)
	}
	return Array.from(ids)
		.map(id => ({
			title: formatCategoryName(mealStore.get_category_by_id(id)),
			value: id,
		}))
		.toSorted((a, b) => a.title.localeCompare(b.title))
})

// Copy the array both ways, so the selector can never change the store state in place
const selected = computed({
	get: (): Array<number> => [...mealStore.search_by.category_ids],
	set: (x: Array<number> | null): void => mealStore.set_search_by_categories(x ?? []),
})

const disabled = computed(() => items.value.length === 0)
const label = computed(() => disabled.value ? 'no match' : 'categories')

const max_height = computed(() => `${height.value * 0.66}px`)

</script>
