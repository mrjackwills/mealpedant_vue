import { genesisDate } from './globalConst'

// Convert bytes to x.xx in megabytes
export const bytes_to_mb = (x: number): string => (x / (1024 * 1024)).toFixed(2)

// Work out percentages, fixes NaN errors
export const percentages = (part: number, whole: number): string => whole === 0 ? '0.00' : (100 / whole * part).toFixed(2)

/*
 * Convert a Date to format yyyy-mm-dd
 * e,g, Sat May 09 2015 01:00:00 GMT+0100 (British Summer Time) -> 2015-05-09
 */
export const convert_date = (x: Date): string => `${x.getFullYear()}-${zeroPad(x.getMonth() + 1)}-${zeroPad(x.getDate())}`

// Uppercase the first letter of every word in a string
export function formatCategoryName (categoryName: string): string {
	return categoryName
		.split(' ')
		.map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
		.join(' ')
}

// zeropad numbers, 00-99
export const zeroPad = (unit: number): string => String(unit).padStart(2, '0')

// Convert seconds to a human readable format
export function secondsToText (s: number, short = true): string {
	const second = zeroPad(Math.trunc(s % 60))
	const minute = zeroPad(Math.floor(s / 60 % 60))
	const hour = Math.floor(s / 60 / 60 % 24)
	const day = Math.floor(s / 60 / 60 / 24)

	const seconds_s = Math.trunc(s % 60) > 1 ? 's' : ''

	let result = ''

	if (day > 0) {
		result += short ? `${day}d, ` : `${day} day${day === 1 ? '' : 's'}, `
	}
	if (hour > 0) {
		result += short ? `${hour}h, ` : `${hour} hour${hour === 1 ? '' : 's'}, `
	}

	result += short
		? `${minute}m, ${second}${seconds_s}`
		: `${minute} minute${minute === '01' ? '' : 's'}, ${second} second${seconds_s}`
	return result
}

// Todays date as string yyyy-mm-dd
export function todayDateString (): string {
	return new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

// Genesis date as string yyyy-mm-dd
export function genesisDateString (): string {
	return new Date(genesisDate).toISOString().slice(0, 10)
}
