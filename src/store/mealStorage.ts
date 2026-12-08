import type { c_MealInfo } from '@/types'
import { fetch_authenticatedFood, fetch_incognito } from '@/services/fetch'

class MealStorage {
	readonly #hash_name = 'hash'

	readonly #meal_name = 'meal'

	// Delete hash and meals from the browser localStorage
	delete (): void {
		window.localStorage.removeItem(this.#hash_name)
		window.localStorage.removeItem(this.#meal_name)
	}

	// Retrieve the all meals hash from local storage
	hash_get (): string | null {
		return window.localStorage.getItem(this.#hash_name)
	}

	// Storage the all meals hash into local storage
	hash_set (latest_hash: string): void {
		if (latest_hash.length > 0) {
			mealModule().set_hash(latest_hash)
			window.localStorage.setItem(this.#hash_name, latest_hash)
		}
	}

	/*
	 * Attempt to retrieve jack meals from local storage
	 * Need to store as compressed, as maps don't stringify
	 */
	meals_get (): c_MealInfo | undefined {
		const meals = window.localStorage.getItem(this.#meal_name)
		if (meals) {
			try {
				const output = JSON.parse(meals)
				return output
			} catch {
				window.localStorage.removeItem(this.#meal_name)
				return undefined
			}
		}
	}

	/*
	 * Stringify jack meals and store in localstorage
	 * Need to store as compressed, as maps don't stringify
	 */
	meals_set (input: c_MealInfo): void {
		const input_json = JSON.stringify(input)
		try {
			window.localStorage.setItem(this.#meal_name, input_json)
		} catch {
			// A full or blocked localStorage must not stop the meals view
			this.delete()
		}
	}

	// Check hash and get meals, save to storage, else return and insert into pinia
	async seed_meal_pinia (): Promise<void> {
		try {
			loadingModule().set_loading(true)
			const authenticated = userModule().authenticated
			const latest_hash = authenticated ? await fetch_authenticatedFood.mealhash_get() : await fetch_incognito.mealhash_get()

			const hash = this.hash_get()
			if (hash && hash === latest_hash) {
				const cached = this.meals_get()
				// A broken cache must not stop the fresh fetch below
				if (cached && this.#use_meals(cached)) {
					return
				}
			}

			const fetched = authenticated ? await fetch_authenticatedFood.all_get() : await fetch_incognito.meals_get()
			const applied = fetched ? this.#use_meals(fetched) : false
			// Only persist the hash once its matching meals are applied,
			// else stale meals get served as fresh on the next load
			if (applied && latest_hash) {
				this.hash_set(latest_hash)
			}
		} catch {
			const cached = this.meals_get()
			if (cached) {
				this.#use_meals(cached)
			}
		} finally {
			loadingModule().set_loading(false)
		}
	}

	// Write meals to pinia and localStorage, and report whether the data was applied
	#use_meals (meals: c_MealInfo): boolean {
		if (!mealModule().set(meals)) {
			return false
		}
		this.meals_set(meals)
		return true
	}
}

export const mealStorage = new MealStorage()
