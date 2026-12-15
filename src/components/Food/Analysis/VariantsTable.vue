<template>
	<v-data-table-virtual
		:density
		:headers
		height='100%'
		hide-default-footer
		hover
		item-value='variant'
		:items='tableData'
		no-data-text=''
	>

		<template #[`item.v`]='{ item }'>
			<v-row class='ma-0 pa-0 text-red-lighten-4 fill-height justify-start' :class='{ "smalltext": smAndDown }' style='min-height: 3rem;'>
				<v-col class='ma-0 pa-0' cols='auto'>
					{{ formatCategoryName(item.variant) }}
				</v-col>
			</v-row>
		</template>

		<template #[`item.q`]='{ item }'>

			<v-row class='ma-0 pa-0 fill-height' :class='[{ "smalltext": smAndDown }, justify]'>

				<v-col v-if='authenticated' class='ma-0 pa-0' :class='show_jack && show_dave? "text-mealtype" : show_jack &&!show_dave?"text-secondary":"text-primary"' cols='6'>
					<v-row class='ma-0 pa-0 justify-space-around'>
						<v-col class='ma-0 pa-0 font-weight-bold mono-num' cols='6'>
							{{ item.q.Dave + item.q.Jack }}
						</v-col>

						<v-col class='ma-0 pa-0 font-italic mono-num' cols='6'>
							<span v-tooltip:top='has_filter ? "% filtered meals" : "% all meals"'>
								{{ percentages(item.q.Dave + item.q.Jack, total_meals_visible) }}%
							</span>
						</v-col>
					</v-row>
				</v-col>

				<v-col class='ma-0 pa-0' :cols='authenticated? "6":"8"'>
					<v-row class='ma-0 pa-0 justify-center'>
						<v-col v-if='authenticated' class='ma-0 pa-0 text-primary' cols='12'>
							<v-row class='ma-0 pa-0 justify-space-around'>
								<v-col class='ma-0 pa-0 font-weight-bold text-right mono-num' :class='{ np: !show_dave }'>
									{{ item.q.Dave }}
								</v-col>

								<v-col
									v-tooltip:top='"% split"'
									class='ma-0 pa-0 font-italic mono-num'
									:class='{ np: !show_dave }'
								>
									{{ percentages(item.q.Dave, item.q.Dave + item.q.Jack) }}%
								</v-col>
							</v-row>
						</v-col>

						<v-col class='ma-0 pa-0 text-secondary' cols='12'>
							<v-row class='ma-0 pa-0 justify-space-around'>
								<v-col class='ma-0 pa-0 font-weight-bold text-right mono-num' :class='{ np: !show_jack }'>
									{{ item.q.Jack }}
								</v-col>

								<v-col
									v-tooltip:top='authenticated ? "% split" : "% all meals"'
									class='ma-0 pa-0 font-italic mono-num'
									:class='{ np: !show_jack }'
								>
									<span v-if='authenticated'>
										{{ percentages(item.q.Jack, item.q.Dave + item.q.Jack) }}%
									</span>

									<span v-else>
										{{ percentages(item.q.Jack, total_meals) }}%
									</span>
								</v-col>
							</v-row>
						</v-col>

					</v-row>
				</v-col>

			</v-row>
		</template>

	</v-data-table-virtual>
</template>

<script setup lang='ts'>
import { useDisplay } from 'vuetify'
import { type TCategoryTotals, TMealVariant, TPerson } from '@/types'
import { formatCategoryName, percentages } from '@/vanillaTS/helpers'

const { smAndDown } = useDisplay()
const mealStore = mealModule()
const authenticated = computed(() => userModule().authenticated)
const total_meals = computed(() => mealStore.get_total_meals())
const total_meals_visible = computed(() => mealStore.get_total_meals_visible())
defineProps<{ density: 'comfortable' | 'compact' }>()

const has_filter = computed(() => mealStore.is_filtered)

const justify = computed(() => {
	const suffix = authenticated.value ? 'start' : 'end'
	return `justify-${suffix}`
})

const headers = [
	{
		title: 'Variant',
		align: 'start',
		key: 'v',
		sortable: false,
		width: '20%',
	},
	{
		title: 'Quantity',
		key: 'q',
		align: 'end',
		sortable: false,
		width: '80%',
	},
] as const

function default_totals (): TCategoryTotals {
	return [
		{
			variant: TMealVariant.RESTAURANT,
			q: {
				Dave: 0,
				Jack: 0,
			},
		},
		{
			variant: TMealVariant.TAKEAWAY,
			q: {
				Dave: 0,
				Jack: 0,
			},
		},
		{
			variant: TMealVariant.VEGETARIAN,
			q: {
				Dave: 0,
				Jack: 0,
			},
		},
	]
}
const show_jack = computed(() => mealStore.show_jack)
const show_dave = computed(() => mealStore.show_dave)

const tableData = computed((): TCategoryTotals => {
	const totals = default_totals()
	for (const item of mealStore.get_meals.date_meals) {
		for (const person of [TPerson.DAVE, TPerson.JACK]) {
			for (const v of [TMealVariant.RESTAURANT, TMealVariant.TAKEAWAY, TMealVariant.VEGETARIAN]) {
				if (item?.[person]?.[v]) {
					const totalsIndex = totals.findIndex(i => i.variant.toLowerCase().startsWith(v))
					const item = totals[totalsIndex]
					if (item) item.q[person]++
				}
			}
		}
	}
	return mealStore.get_meals.date_meals.length === 0 ? [] : totals
})
</script>

<style>
.np {
	text-decoration: line-through;
}

</style>
