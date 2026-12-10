/* eslint-disable unicorn/no-this-outside-of-class */
import type { su } from '@/types'
import { defineStore } from 'pinia'
import { ModuleName } from '@/types/const_module'

export const resetPasswordModule = defineStore(ModuleName.ResetPassword, {

	state: () => ({
		id: undefined as su,
		two_fa_active: false,
		two_fa_backup: false,
	}),

	actions: {
		set_id (x: su) {
			this.id = x
		},
		set_two_fa_active (x: boolean) {
			this.two_fa_active = x
		},
		set_two_fa_backup (x: boolean) {
			this.two_fa_backup = x
		},
	},
})
