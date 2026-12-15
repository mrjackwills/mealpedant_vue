<template>
	<v-row class='ma-0 pa-0 justify-space-around'>
		<v-col class='ma-0 pa-0 mt-md-8' cols='5' md='3'>
			<v-text-field
				v-model='startDate'
				:clearable='false'
				density='comfortable'
				:hint='hintStartDate'
				label='start'
				persistent-hint
				:prepend-inner-icon='mdiCalendarStart'
				readonly
				variant='underlined'
				@click='showStartDate = !showStartDate'
			>
				<v-menu v-model='showStartDate' activator='parent' :close-on-content-click='false'>
					<v-date-picker
						v-model='startModel'
						first-day-of-week='1'
						:max='todayDateString()'
						:min='genesisDateString()'
					/>
				</v-menu>
			</v-text-field>
		</v-col>

		<v-col class='ma-0 pa-0 mt-md-8' cols='5' md='3'>
			<v-text-field
				v-model='endDate'
				:clearable='false'
				density='comfortable'
				:hint='hintEndDate'
				label='end'
				persistent-hint
				:prepend-inner-icon='mdiCalendarEnd'
				readonly
				variant='underlined'
				@click='showEndDate = !showEndDate'
			>
				<v-menu v-model='showEndDate' activator='parent' :close-on-content-click='false'>
					<v-date-picker
						v-model='endModel'
						first-day-of-week='1'
						:max='todayDateString()'
						:min='genesisDateString()'
					/>
				</v-menu>
			</v-text-field>
		</v-col>
	</v-row>
</template>

<script setup lang='ts'>
import type { u } from '@/types'
import { mdiCalendarEnd, mdiCalendarStart } from '@mdi/js'
import { snackError } from '@/services/snack'
import { convert_date, genesisDateString, todayDateString } from '@/vanillaTS/helpers'

const mealStore = mealModule()
function dateFromString (date: string): Date {
	const [year, month, day] = date.split('-').map(Number)
	return new Date(year, month - 1, day)
}
const startModel = ref(dateFromString(mealStore.search_by.start_date))
const showStartDate = ref(false)

const endModel = ref(dateFromString(mealStore.search_by.end_date))
const showEndDate = ref(false)

watch(startModel, (i: u<Date>) => {
	if (i) {
		if (endModel.value && i <= endModel.value) {
			const next = convert_date(i)
			startDate.value = next
			if (next !== mealStore.search_by.start_date) mealStore.set_search_by_start_date(next)
			showStartDate.value = false
		} else {
			showStartDate.value = false
			startModel.value = dateFromString(mealStore.search_by.start_date)
			snackError({ message: 'Invalid start date' })
		}
	}
})

watch(endModel, (i: u<Date>) => {
	if (i) {
		if (startModel.value && i >= startModel.value) {
			const next = convert_date(i)
			endDate.value = next
			if (next !== mealStore.search_by.end_date) mealStore.set_search_by_end_date(next)
			showEndDate.value = false
		} else {
			showEndDate.value = false
			endModel.value = dateFromString(mealStore.search_by.end_date)
			snackError({ message: 'Invalid end date' })
		}
	}
})

const startDate = ref(mealStore.search_by.start_date)
const endDate = ref(mealStore.search_by.end_date)

const is_filtered = computed(() => mealStore.is_filtered)
watch(is_filtered, (i: boolean) => {
	if (!i) {
		const start = genesisDateString()
		const end = todayDateString()
		startModel.value = dateFromString(start)
		endModel.value = dateFromString(end)
		startDate.value = start
		endDate.value = end
	}
})

const hintStartDate = computed(() => startDate.value === genesisDateString() ? 'Meal Pedant genesis' : '')
const hintEndDate = computed(() => endDate.value === todayDateString() ? 'Today' : '')

</script>
