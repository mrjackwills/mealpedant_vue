/* eslint-disable unicorn/no-this-outside-of-class */
import type { c_MealInfo, c_search_by, DateMeal, MealCategoryMap, MealDescriptionMap, MealHistoryValue, MealInfo, search_by, TMealVariantVal, TPersonFood, TPersonVal } from '@/types'
import { defineStore } from 'pinia'
import router from '@/router'
import { snackError } from '@/services/snack'
import { TMealVariant, TPerson } from '@/types'
import { ModuleName } from '@/types/const_module'
import { genesisDateString, todayDateString } from '@/vanillaTS/helpers'

type BothTPersonFood = {
	Dave?: TPersonFood
	Jack?: TPersonFood
}

// Convert a yymmdd to yyyy-mm-dd
const uncompress_date = (input: string): string => `20${input.slice(0, 2)}-${input.slice(2, 4)}-${input.slice(4, 6)}`

// Convert a yyyy-mm-dd to yymmdd
const compress_date = (input: string): string => input.slice(2).replaceAll('-', '')

// Return the default, unfiltered search criteria, with some fields tuned to the current auth state
function default_search_by (authed: boolean): search_by {
	return {
		category_ids: [],
		end_date: todayDateString(),
		include_dave: authed,
		include_jack: true,
		only_photos: false,
		start_date: genesisDateString(),
		term: '',
		variants: [],
	}
}

// Convert the compressed response to one with more meaningful names, and create maps for the categories and descriptions
function uncompress_meals (input: c_MealInfo): MealInfo | undefined {
	try {
		const meal_descriptions = new Map<number, string>(Object.entries(input.d).map(([key, value]) => [Number(key), value]))

		const meal_categories = new Map<number, string>(Object.entries(input.c).map(([key, value]) => [Number(key), value]))

		const date_meals = []
		for (const i of input.m) {
			const entry: DateMeal = { date: uncompress_date(i.a) }
			if (i.j) {
				const jack: TPersonFood = {
					meal_description_id: i.j.m,
					meal_category_id: i.j.c,
				}

				if (i.j.r) {
					jack.restaurant = i.j.r
				}
				if (i.j.v) {
					jack.vegetarian = i.j.v
				}
				if (i.j.t) {
					jack.takeaway = i.j.t
				}
				if (i.j.p) {
					jack.photo = {
						original: i.j.p.o,
						converted: i.j.p.c,
					}
				}
				entry.Jack = jack
			}
			if (i.d) {
				const dave: TPersonFood = {
					meal_description_id: i.d.m,
					meal_category_id: i.d.c,
				}
				if (i.d.r) {
					dave.restaurant = i.d.r
				}
				if (i.d.v) {
					dave.vegetarian = i.d.v
				}
				if (i.d.t) {
					dave.takeaway = i.d.t
				}
				if (i.d.p) {
					dave.photo = {
						original: i.d.p.o,
						converted: i.d.p.c,
					}
				}
				entry.Dave = dave
			}
			date_meals.push(entry)
		}
		return {
			meal_categories,
			meal_descriptions,
			date_meals,
		}
	} catch (error) {
		snackError({ message: `${error}` })
	}
}

// Convert the compressed 1/0 flag into a boolean
const num_to_bool = (x: number): boolean => x === 1
// Convert a boolean into the compressed 1/0 flag
const bool_to_num = (x: boolean): number => x ? 1 : 0

// Read the category ids from a link value, which holds one number or a list. Old links hold one number.
const to_category_ids = (x: number | Array<number> | undefined): Array<number> => x === undefined ? [] : (Array.isArray(x) ? x : [x])

// Write the category ids as no value, one number, or a list, so a single pick keeps the old link format
function compress_category_ids (ids: Array<number>): number | Array<number> | undefined {
	if (ids.length === 0) {
		return undefined
	}
	if (ids.length === 1) {
		return ids[0]
	}
	return ids
}

// Convert text to UTF-8 before base64, so that btoa() accepts every character
const encode_filter = (x: string): string => btoa(Array.from(new TextEncoder().encode(x), i => String.fromCodePoint(i)).join(''))

// Convert a base64 filter value back to text from UTF-8
const decode_filter = (x: string): string => new TextDecoder().decode(Uint8Array.from(atob(x), i => i.codePointAt(0) ?? 0))

// Holds the pending debounced filter query-param update
let filterQueryTimeout: ReturnType<typeof setTimeout> | undefined

// Maximum entries kept in the search history & term match caches
const searchHistoryMax = 20
const termMatchCacheMax = 50

// Cache of search term -> matched category/description ids, cleared whenever the meal data changes
const termMatchCache = new Map<string, { categories: Set<number>, descriptions: Set<number> }>()

type SearchHistory = Map<string, MealHistoryValue>

export const mealModule = defineStore(ModuleName.Meal, {
	// Reactive state: the uncompressed meal dataset, the active search criteria, and the derived filtered view & caches
	state: () => ({
		hash: '',
		date_meals: [] as Array<DateMeal>,
		meal_descriptions: new Map() as MealDescriptionMap,
		meal_description_normalized: new Map() as MealDescriptionMap,
		meal_category_normalized: new Map() as MealCategoryMap,
		meal_categories: new Map() as MealCategoryMap,
		meal_types: [TMealVariant.RESTAURANT, TMealVariant.TAKEAWAY, TMealVariant.VEGETARIAN] as Array<TMealVariantVal>,

		default_search_by_stringified: JSON.stringify(default_search_by(userModule().authenticated)),

		search_by: default_search_by(userModule().authenticated),
		search_history: new Map() as SearchHistory,

		is_filtered: false,
		filter_b64: '',
		filtered_date_meals: [] as Array<DateMeal>,
		filtered_meal_categories: new Map() as MealCategoryMap,
		filtered_meal_descriptions: new Map() as MealDescriptionMap,
		filtered_categories_available: new Set() as Set<number>,
		filtered_variants_available: new Set() as Set<TMealVariantVal>,
	}),

	getters: {

		// Whether the current search includes Jack's meals
		show_jack (): boolean {
			return this.search_by.include_jack
		},
		// Whether the current search includes Dave's meals
		show_dave (): boolean {
			return this.search_by.include_dave
		},
		// Get a category name by id, or an empty string if unknown
		get_category_by_id: state => {
			return (id: number): string => state.meal_categories.get(id) ?? ''
		},
		// Category ids that the current criteria can still show. The category selection itself is ignored,
		// so a picked category never hides the other categories that also match.
		get_categories_available (): Array<number> {
			return this.is_filtered
				? Array.from(this.filtered_categories_available)
				: Array.from(this.meal_categories.keys())
		},
		// Variants that the current criteria can still show. The variant selection itself is ignored.
		get_variants_available (): Array<TMealVariantVal> {
			return this.is_filtered ? Array.from(this.filtered_variants_available) : this.meal_types
		},
		// return the categories by alphabetical order
		get_all_categories_sorted_alpha (): Array<[number, string]> {
			return Array.from(this.meal_categories).toSorted((a, b) => a[1].localeCompare(b[1]))
		},
		// Get a description name by id, or an empty string if unknown
		get_description_by_id: state => {
			return (id: number): string => state.meal_descriptions.get(id) ?? ''
		},
		// Get number of un-filtered meals
		meals_length (): number {
			return this.date_meals.length
		},

		// Return meals, if a filter is applied, return the filtered meals
		get_meals (): MealInfo {
			return this.is_filtered
				? {
					date_meals: this.filtered_date_meals,
					meal_categories: this.filtered_meal_categories,
					meal_descriptions: this.filtered_meal_descriptions,
				}
				: {
					date_meals: this.date_meals,
					meal_categories: this.meal_categories,
					meal_descriptions: this.meal_descriptions,
				}
		},
	},

	actions: {

		// convert a compressed_search_by to a search_by
		uncompress_search_by (x: c_search_by): search_by {
			const authenticated = userModule().authenticated
			const dsb = default_search_by(authenticated)
			// A present variant key means that the user picked that variant
			const variants = [] as Array<TMealVariantVal>
			if (num_to_bool(x.r ?? 0)) {
				variants.push(TMealVariant.RESTAURANT)
			}
			if (num_to_bool(x.t ?? 0)) {
				variants.push(TMealVariant.TAKEAWAY)
			}
			if (num_to_bool(x.v ?? 0)) {
				variants.push(TMealVariant.VEGETARIAN)
			}
			const result = {
				category_ids: to_category_ids(x.c),
				end_date: x.e === undefined ? dsb.end_date : uncompress_date(x.e),
				include_dave: x.d === undefined ? dsb.include_dave : num_to_bool(x.d),
				include_jack: x.j === undefined ? dsb.include_jack : num_to_bool(x.j),
				only_photos: x.p === undefined ? dsb.only_photos : num_to_bool(x.p),
				start_date: x.s === undefined ? dsb.start_date : uncompress_date(x.s),
				term: x.m ?? dsb.term,
				variants,
			}
			if (!authenticated) {
				result.include_dave = false
			}
			return result
		},

		// convert a search_by to a compress_search_by
		compress_search_by (x: search_by): c_search_by {
			const dsb = default_search_by(userModule().authenticated)
			return {
				c: compress_category_ids(x.category_ids),
				d: x.include_dave === dsb.include_dave ? undefined : bool_to_num(x.include_dave),
				e: x.end_date === dsb.end_date ? undefined : compress_date(x.end_date),
				j: x.include_jack === dsb.include_jack ? undefined : bool_to_num(x.include_jack),
				m: x.term === dsb.term ? undefined : x.term,
				p: x.only_photos === dsb.only_photos ? undefined : bool_to_num(x.only_photos),
				r: x.variants.includes(TMealVariant.RESTAURANT) ? 1 : undefined,
				s: x.start_date === dsb.start_date ? undefined : compress_date(x.start_date),
				t: x.variants.includes(TMealVariant.TAKEAWAY) ? 1 : undefined,
				v: x.variants.includes(TMealVariant.VEGETARIAN) ? 1 : undefined,
			}
		},

		// Replace the whole meal dataset from a (possibly cached) compressed response, and rebuild all derived state
		set (x: c_MealInfo): boolean {
			const meals = uncompress_meals(x)
			if (!meals) {
				return false
			}
			this.date_meals = meals.date_meals
			this.meal_descriptions = meals.meal_descriptions
			this.meal_categories = meals.meal_categories
			// Normalised copies (diacritics removed, uppercased) so term matching is case & diacritic insensitive
			this.meal_category_normalized = new Map<number, string>(
				[...meals.meal_categories.entries()].map(([key, value]) => [
					key,
					this.normalise_string(value),
				]),
			)
			this.meal_description_normalized = new Map<number, string>(
				[...meals.meal_descriptions.entries()].map(([key, value]) => [
					key,
					this.normalise_string(value),
				]),
			)

			// The underlying data changed, so cached term matches & filter results are stale
			this.clear_search_history()
			return true
		},

		// Store the data-source hash, used to detect when the server's meal data changes
		set_hash (x: string) {
			this.hash = x
		},

		// Drop all cached filter results, the term match cache, and any pending query-param update
		clear_search_history () {
			clearTimeout(filterQueryTimeout)
			termMatchCache.clear()
			this.search_history = new Map()
		},

		// Clear all the filters, will still keep search history in a map
		clear_all_filters () {
			clearTimeout(filterQueryTimeout)
			this.filtered_meal_descriptions = new Map()
			this.filtered_meal_categories = new Map()
			this.filtered_categories_available = new Set()
			this.filtered_variants_available = new Set()
			this.is_filtered = false
			this.filtered_date_meals = []
			this.search_by = default_search_by(userModule().authenticated)
			this.filter_b64 = ''
			if (router.currentRoute.value.query.filter !== undefined) {
				router.replace({ query: {} })
			}
		},

		// Set the variant selection, then search
		set_search_by_variants (selected: Array<TMealVariantVal>) {
			this.search_by.variants = [...selected]
			this.filter_by_search_by()
		},

		// Toggle person, then search
		set_search_by_person (person: TPersonVal) {
			if (person === TPerson.JACK) {
				this.search_by.include_jack = !this.search_by.include_jack
			} else {
				this.search_by.include_dave = !this.search_by.include_dave
			}
			this.filter_by_search_by()
		},

		// Toggle photo only, then search
		set_search_by_photo () {
			this.search_by.only_photos = !this.search_by.only_photos
			this.filter_by_search_by()
		},

		// Set a search term, then search
		set_search_by_term (x: string) {
			this.search_by.term = x
			this.filter_by_search_by()
		},

		// Set the enddate, then search
		set_search_by_end_date (x: string) {
			this.search_by.end_date = x
			this.filter_by_search_by()
		},

		// Set the startdate, then search
		set_search_by_start_date (x: string) {
			this.search_by.start_date = x
			this.filter_by_search_by()
		},

		// Set the category selection, then search
		set_search_by_categories (ids: Array<number>) {
			this.search_by.category_ids = [...ids]
			this.filter_by_search_by()
		},

		// Attempt to convert a base64 param to a search_by, and then run the search
		param_to_search (x: string) {
			try {
				this.search_by = this.uncompress_search_by(JSON.parse(decode_filter(x)))
				this.filter_by_search_by()
			} catch {
				snackError({ message: 'Invalid URL search params' })
				router.replace({
					path: router.currentRoute.value.path,
					query: {},
				})
			}
		},

		// Remove all diacritics from a string, and uppercase it
		normalise_string (i: string): string {
			return i.normalize('NFD').replaceAll(/\p{Diacritic}/gu, '').toUpperCase()
		},

		/*
		 * Recompute the filtered view from the full dataset using the current search_by criteria.
		 * Results are cached by the serialised search_by, so repeated or cycled searches are instant,
		 * and the shareable ?filter= URL is updated lazily on success.
		 */
		filter_by_search_by (): void {
			const { search_by } = this
			// Serialise the whole criteria as the cache key, so identical searches hit the cache
			const searchKey = JSON.stringify(search_by)

			// Default (unfiltered) search == just clear any applied filter, nothing else to compute
			if (searchKey === this.default_search_by_stringified) {
				this.clear_all_filters()
				return
			}

			// Record the shareable, compressed base64 form of the criteria, ignoring entries identical to the defaults
			this.filter_b64 = encode_filter(JSON.stringify(this.compress_search_by(search_by)))

			const cachedResult = this.search_history.get(searchKey)
			if (cachedResult) {
				// Cache hit: restore the exact previously computed view, no need to re-scan the dataset
				this.search_history.delete(searchKey)
				this.search_history.set(searchKey, cachedResult)
				this.filtered_meal_descriptions = cachedResult.filtered_meal_descriptions
				this.filtered_meal_categories = cachedResult.filtered_meal_categories
				this.filtered_categories_available = cachedResult.filtered_categories_available
				this.filtered_variants_available = cachedResult.filtered_variants_available
				this.filtered_date_meals = cachedResult.filtered_date_meals
				this.is_filtered = true
				this.update_filter_query()
				return
			}

			// Normalise the term once, so it compares correctly against the already-normalised descriptions
			const searchTerm = this.normalise_string(search_by.term || '')

			// Sets of category/description ids whose name contains the term, used to match meals fast later
			let matchedCategoryIds = new Set<number>()
			let matchedDescriptionIds = new Set<number>()

			if (searchTerm) {
				// Reuse the precomputed term matches when available, so re-searching a term is near-free
				let termMatches = termMatchCache.get(searchTerm)
				if (!termMatches) {
					const categories = new Set<number>()
					const descriptions = new Set<number>()
					// Brute-force scan for matching names — done once per new term, then cached
					for (const [id, name] of this.meal_category_normalized) {
						if (name.includes(searchTerm)) {
							categories.add(id)
						}
					}
					for (const [id, name] of this.meal_description_normalized) {
						if (name.includes(searchTerm)) {
							descriptions.add(id)
						}
					}
					termMatches = { categories, descriptions }
					termMatchCache.set(searchTerm, termMatches)

					// Evict the oldest entry when over the cap, keeping the cache memory bounded
					if (termMatchCache.size > termMatchCacheMax) {
						const oldest = termMatchCache.keys().next().value
						if (oldest !== undefined) {
							termMatchCache.delete(oldest)
						}
					}
				}
				matchedCategoryIds = termMatches.categories
				matchedDescriptionIds = termMatches.descriptions
			}

			// Which people this search should include, derived from the include_dave and include_jack flags
			const targetPeople = [] as Array<typeof TPerson.DAVE | typeof TPerson.JACK>
			if (search_by.include_dave) {
				targetPeople.push(TPerson.DAVE)
			}
			if (search_by.include_jack) {
				targetPeople.push(TPerson.JACK)
			}

			// Accumulators: ids of the categories/descriptions present in the results, and the matching days keyed by date
			const tmpCatId = new Set<number>()
			const tmpDescId = new Set<number>()
			const filteredDateMealsMap = new Map<string, BothTPersonFood>()

			// Ids that the other filters still allow, so that a selector can hide the rest
			const categoriesAvailable = new Set<number>()
			const variantsAvailable = new Set<TMealVariantVal>()

			// An empty selection means "any", so a non-empty selection must contain at least one of its entries
			const selectedCategories = search_by.category_ids
			const selectedVariants = search_by.variants

			/*
			 * Test one meal's people against every filter. The date, person, photo, and term tests are common.
			 * The category and the variant tests run apart, so each one can record the options that it allows.
			 */
			const process_meal = (meal: DateMeal): void => {
				for (const person of targetPeople) {
					const mealPerson = meal[person]
					if (!mealPerson) {
						continue // this person didn't eat on this date
					}
					if (search_by.only_photos && !mealPerson.photo) {
						continue // photos-only filter rejects meals without a photo
					}
					if (searchTerm && !matchedCategoryIds.has(mealPerson.meal_category_id) && !matchedDescriptionIds.has(mealPerson.meal_description_id)) {
						continue // term not found in this meal's category or description
					}

					const matchVariants = selectedVariants.length === 0 || selectedVariants.some(v => Boolean(mealPerson[v]))
					const matchCategory = selectedCategories.length === 0 || selectedCategories.includes(mealPerson.meal_category_id)

					if (matchVariants) {
						categoriesAvailable.add(mealPerson.meal_category_id)
					}
					if (matchCategory) {
						this.add_variant(variantsAvailable, mealPerson)
					}
					if (matchVariants && matchCategory) {
						this.add_entry(filteredDateMealsMap, tmpCatId, tmpDescId, meal, person, mealPerson)
					}
				}
			}

			/*
			 * Walk every meal and process only the ones inside the date range.
			 * The scan does not depend on the order of date_meals. The API returns newest first.
			 */
			for (const meal of this.date_meals) {
				if (meal.date >= search_by.start_date && meal.date <= search_by.end_date) {
					process_meal(meal)
				}
			}

			// Assemble the final view from the accumulated ids and the sorted day list
			this.filtered_meal_descriptions = this.get_filtered_map(tmpDescId, this.meal_descriptions)
			this.filtered_meal_categories = this.get_filtered_map(tmpCatId, this.meal_categories)
			this.filtered_date_meals = this.converted_map_to_array(filteredDateMealsMap)
			this.filtered_categories_available = categoriesAvailable
			this.filtered_variants_available = variantsAvailable

			// Store the computed view so the same search is instant next time
			this.search_history.set(searchKey, {
				filtered_meal_descriptions: this.filtered_meal_descriptions,
				filtered_meal_categories: this.filtered_meal_categories,
				filtered_categories_available: this.filtered_categories_available,
				filtered_variants_available: this.filtered_variants_available,
				filtered_date_meals: this.filtered_date_meals,
			})

			// Evict the oldest cached entry when over the cap (LRU), keeping cache memory bounded
			if (this.search_history.size > searchHistoryMax) {
				const oldest = this.search_history.keys().next().value
				if (oldest !== undefined) {
					this.search_history.delete(oldest)
				}
			}

			this.is_filtered = true
			this.update_filter_query()
		},

		/*
		 * Update the filter query param in the URL
		 * The query param is only read on mount, so it's safe to update lazily
		 */
		update_filter_query () {
			clearTimeout(filterQueryTimeout)
			if (router.currentRoute.value.query.filter === this.filter_b64) {
				return
			}
			filterQueryTimeout = setTimeout(() => {
				router.replace({ query: { filter: this.filter_b64 } })
			}, 300)
		},

		/*
		 * Get the total number of meals, not just meal_dates, most of the time it will be meal_dates *2, but you never know
		 * Will check if filtered or not
		 */
		get_total_meals_visible (): number {
			let total = 0
			if (this.is_filtered) {
				for (const x of this.filtered_date_meals.values()) {
					if (x.Dave) {
						total += 1
					}
					if (x.Jack) {
						total += 1
					}
				}
			} else {
				for (const x of this.date_meals.values()) {
					if (x.Dave) {
						total += 1
					}
					if (x.Jack) {
						total += 1
					}
				}
			}
			return total
		},

		// Get total number of meals, ignoring if filtered or not
		get_total_meals (): number {
			let total = 0
			for (const x of this.date_meals.values()) {
				if (x.Dave) {
					total += 1
				}
				if (x.Jack) {
					total += 1
				}
			}
			return total
		},

		// Add a matched meal/person to the filtered output, and record description/category ids
		add_entry (
			filtered_date_meals: Map<string, BothTPersonFood>,
			temp_category_id_set: Set<number>,
			temp_meal_description_id_set: Set<number>,
			meal: DateMeal,
			person: TPersonVal,
			meal_person: TPersonFood,
		) {
			this.add_description_category_id(temp_category_id_set, temp_meal_description_id_set, meal_person)

			// Merge into the existing day's entry, or create a new one for just this person
			const exists = filtered_date_meals.get(meal.date)
			if (exists) {
				exists[person] = meal_person
			} else if (person === TPerson.JACK) {
				filtered_date_meals.set(meal.date, { Jack: meal_person })
			} else {
				filtered_date_meals.set(meal.date, { Dave: meal_person })
			}
		},

		// Add the variants that a given person food has to the set
		add_variant (variants_available: Set<TMealVariantVal>, meal_person: TPersonFood) {
			if (meal_person.restaurant) {
				variants_available.add(TMealVariant.RESTAURANT)
			}
			if (meal_person.takeaway) {
				variants_available.add(TMealVariant.TAKEAWAY)
			}
			if (meal_person.vegetarian) {
				variants_available.add(TMealVariant.VEGETARIAN)
			}
		},

		// Add a given person food's description & category ids to the temp sets
		add_description_category_id (temp_category_id_set: Set<number>, temp_meal_description_id_set: Set<number>, meal_person: TPersonFood) {
			temp_category_id_set.add(meal_person.meal_category_id)
			temp_meal_description_id_set.add(meal_person.meal_description_id)
		},

		/*
		 * Convert from a BothTPersonFood map to an Array<DateMeal>
		 * Used so we don't have to use findIndex on huge arrays
		 */
		converted_map_to_array (filtered_date_meals: Map<string, BothTPersonFood>): Array<DateMeal> {
			const output = []
			for (const [key, value] of filtered_date_meals) {
				output.push({
					date: key,
					Jack: value.Jack,
					Dave: value.Dave,
				})
			}
			// ISO dates order identically under relational comparison, much faster than localeCompare
			output.sort((a, b) => (a.date < b.date ? 1 : (a.date > b.date ? -1 : 0)))
			return output
		},

		// Convert a set into a map, for descriptions & categories
		get_filtered_map<T>(ids: Set<number>, map: Map<number, T>): Map<number, T> {
			const filteredMap = new Map<number, T>()
			for (const id of ids) {
				const value = map.get(id)
				if (value) {
					filteredMap.set(id, value)
				}
			}
			return filteredMap
		},
	},
})
