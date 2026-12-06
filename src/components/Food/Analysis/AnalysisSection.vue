<template>
	<v-row class='ma-0 pa-0 mb-3 justify-center align-start'>
		<v-col class='ma-0 pa-0 pb-3 pb-md-0 pr-md-3' cols='12' :md='totals_cols'>
			<VariantsTable :density='density' />
		</v-col>

		<v-col class='ma-0 pa-0 align-start' cols='12' :md='categories_cols'>
			<CategoriesTable :density='density' />
		</v-col>
	</v-row>
</template>

<script setup lang='ts'>
import { useDisplay } from 'vuetify'

const { platform } = useDisplay()

const density = computed((): 'comfortable' | 'compact' => platform.value.firefox ? 'comfortable' : 'compact')
const authenticated = computed(() => userModule().authenticated)

const totals_cols = computed(() => authenticated.value ? '6' : '3')
const categories_cols = computed(() => authenticated.value ? '6' : '9')
</script>
