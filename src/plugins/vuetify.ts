import { createVuetify, type ThemeDefinition } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

import 'vuetify/styles'
import '@/scss/variables.scss'

const customDarkTheme: ThemeDefinition = {
	dark: true,
	colors: {
		primary: '#f5e487',
		secondary: '#6e95c5',
		error: '#6C0505',
		mealtype: '#eda3e4',
		infobar: '#c58f6e',
		offwhite: '#ffeecb',
		dark: '#1e1e1e',
		navmenu: '#363636',
		appbar: '#272727',
	},
}

export default createVuetify({
	defaults: {
		VRow: {
			density: 'compact',
		},
	},
	display: {
		// One mobile breakpoint for the whole app: below 840px
		mobileBreakpoint: 'md',
	},
	icons: {
		defaultSet: 'mdi',
		aliases,
		sets: { mdi },
	},

	theme: {
		defaultTheme: 'customDarkTheme',
		themes: { customDarkTheme },
	},
})
