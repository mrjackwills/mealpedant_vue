<template>
	<div class='text-center text-error font-weight-medium ' :class='pSize'>
		<span class='text-uppercase'>This password is unsafe</span>
		<br>It appears in a database of leaked passwords. Try using a password which is a complex combination of
		letters, numbers, and symbols, and ideally utilise a password manager.
		<br>

		<a
			class='text-body-small text-white'
			href='https://haveibeenpwned.com/Passwords'
			rel='noopener noreferrer'
			target='_blank'
		>
			(password checking powered by HIBP
			<v-icon :icon='mdiOpenInNew' size='x-small' />)
		</a>
	</div>
</template>

<script setup lang='ts'>
import { mdiOpenInNew } from '@mdi/js'
import { useDisplay } from 'vuetify'
const { mdAndDown } = useDisplay()

const pSize = computed(() => mdAndDown.value ? 'text-body-small' : 'text-body-medium')
</script>
