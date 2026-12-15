<template>
	<v-row class='ma-0 pa-0 mb-3 justify-center align-start'>
		<v-col class='ma-0 pa-0 pb-3 pb-md-0 pr-md-3' cols='12' md='6'>
			<VariantsTable :density='density' />
		</v-col>

		<v-col class='ma-0 pa-0 align-start' cols='12' md='6'>
			<CategoriesTable :density='density' />
		</v-col>
	</v-row>
</template>

<script setup lang='ts'>
import { useDisplay } from 'vuetify'

const { platform } = useDisplay()

const density = computed((): 'comfortable' | 'compact' => platform.value.firefox ? 'comfortable' : 'compact')
</script>
