<template>
	<v-row class='ma-0 pa-0 justify-center' density='compact'>
		<v-col class='ma-0 pa-0' cols='12' sm='8'>
			<v-data-table-virtual
				class='elevation-1 mt-4'
				density='compact'
				:headers
				height='220'
				:items='backup'
				:mobile='smAndDown'
				no-data-text='no backups found'
			>
				<template #item='{item}'>
					<tr>
						<td class='text-left cl' @click='downloadFile(item.file_name)'>
							<ButtonIcon :icon='mdiDownload' margin='mr-1' :size='mdAndDown?"x-small":""' />
							<span :class='smAndDown?"smalltext":"text-body-small"'>{{ item.file_name }}</span>
						</td>

						<td class='text-right'>
							<div :class='smAndDown?"smalltext":"text-body-small"'>{{ bytes_to_mb(Number(item.file_size)) }} mb</div>
						</td>

						<td class='text-right cl' @click='deleteFile(item.file_name)'>
							<ButtonIcon color='red' :icon='mdiCloseCircleOutline' />
						</td>
					</tr>
				</template>
			</v-data-table-virtual>
		</v-col>

		<v-col class='ma-0 pa-0' cols='12'>
			<v-row class='ma-0 pa-0 justify-space-around' density='compact'>
				<v-col class='ma-0 pa-0 text-center ' cols='auto'>
					<v-checkbox
						v-model='withPhotos'
						class=''
						color='primary'
						:disabled='localLoading'
						label='include photos'
					/>
				</v-col>

				<v-col class='ma-0 pa-0 mt-3' cols='auto'>
					<v-btn
						:block='smAndDown'
						:color='localLoading?"":"secondary"'
						:disabled='localLoading'
						rounded
						:variant='localLoading?"outlined":"flat"'
						@click='createBackup'
					>
						<ButtonIcon :icon='mdiFileStar' />
						Create new Backup
					</v-btn>
				</v-col>
			</v-row>
		</v-col>

	</v-row>
</template>

<script setup lang='ts'>
import type { PV, TBackup } from '@/types'
import {
	mdiCloseCircleOutline,
	mdiCloudCheck,
	mdiDeleteCircleOutline,
	mdiDownload,
	mdiFileStar,
} from '@mdi/js'
import { useDisplay } from 'vuetify'
import { fetch_admin } from '@/services/fetch'
import { snackSuccess } from '@/services/snack'
import { env } from '@/vanillaTS/env'
import { bytes_to_mb } from '@/vanillaTS/helpers'
const { mdAndDown, smAndDown } = useDisplay()

const backup = computed((): TBackup => adminModule().backup)

const loading = computed({
	get (): boolean {
		return loadingModule().loading
	},
	set (b: boolean): void {
		loadingModule().set_loading(b)
	},
})

const headers = [
	{
		title: 'name',
		align: 'start',
		sortable: true,
		key: 'file_name',
		width: '70%',
	},
	{
		title: 'size',
		align: 'end',
		sortable: true,
		key: 'file_size',
		width: '15%',
	},
	{
		title: 'delete',
		align: 'end',
		sortable: false,
		width: '15%',
	},
] as const
const localLoading = ref(false)
const withPhotos = ref(true)

// / Request to create new backup, use checkbox data to include photos or not, automatically refreshes backup file list
async function createBackup (): PV {
	loading.value = true
	localLoading.value = true
	const response = await fetch_admin.backup_post(withPhotos.value)
	if (response) {
		await fetch_admin.backup_get()
		snackSuccess({
			message: 'new backup created',
			icon: mdiCloudCheck,
		})
	}
	loading.value = false
	localLoading.value = false
}

/*
 * Request to delete selected backupfile, automatically refreshes backup file list
 *  @param {string} filename valid filename of format /^mealpedant_\d{4}-\d{2}-\d{2}_\d{2}\.\d{2}\.\d{2}_(PHOTOS_)?SQL_REDIS_LOGS_[0-9a-fA-F]{8}\.tar\.gpg$/
 */
async function deleteFile (fileName: string): PV {
	if (loading.value) return
	loading.value = true
	const response = await fetch_admin.backup_delete(fileName)
	if (response) {
		await fetch_admin.backup_get()
		snackSuccess({
			message: `deleted: ${fileName}`,
			icon: mdiDeleteCircleOutline,
		})
	}
	loading.value = false
}

/*
 * Add href to body of backup link, then click to download
 *  @param {string} filename valid filename of format /^mealpedant_\d{4}-\d{2}-\d{2}_\d{2}\.\d{2}\.\d{2}_(PHOTOS_)?SQL_REDIS_LOGS_[0-9a-fA-F]{8}\.tar\.gpg$/
 */
async function downloadFile (filename: string): PV {
	loading.value = true
	const downloadLink = document.createElement('a')
	downloadLink.setAttribute('href', `${env.domain_api}/admin/backup/${filename}`)
	downloadLink.setAttribute('download', filename)
	downloadLink.style.display = 'none'
	document.body.append(downloadLink)
	downloadLink.click()
	downloadLink.remove()
	loading.value = false
}
</script>
