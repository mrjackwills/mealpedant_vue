/* eslint-disable unicorn/no-this-outside-of-class */
import { defineStore } from 'pinia'
import router from '@/router'
import { fetch_authenticatedUser } from '@/services/fetch'
import { ModuleName } from '@/types/const_module'
import { FrontEndRoutes } from '@/types/const_routes'

export const userModule = defineStore(ModuleName.User, {
	state: () => ({
		authenticated: false,
		admin: false,
		email: '',
	}),

	actions: {

		set_authenticated (b: boolean): void {
			this.authenticated = b
			mealStorage.delete()
			mealViewModule().$reset()
			mealModule().clear_search_history()
			mealModule().$reset()
		},

		set_admin (b: boolean): void {
			this.admin = b
		},

		set_email (s: string): void {
			this.email = s
		},

		clear_email_admin () {
			this.email = ''
			this.admin = false
		},

		clientSideSignout (): void {
			fetch_authenticatedUser.signout_post()
			loadingModule().set_loading(true)
			this.authenticated = false
			adminModule().$reset()
			snackbarModule().$reset()
			dialogModule().$reset()
			drawerModule().$reset()
			resetPasswordModule().$reset()
			this.clear_email_admin()
			infobarModule().$reset()
			mealViewModule().$reset()
			mealModule().clear_search_history()
			mealModule().$reset()
			twoFAModule().$reset()
			mealStorage.delete()
			loadingModule().$reset()
			router.push(FrontEndRoutes.BASE)
		},
	},

	persist: {
		storage: localStorage,
		pick: ['authenticated'],
	},

})
