import type { WritableComputedRef } from 'vue'
import { computed } from 'vue'
import { loadingModule } from '@/store/loading'

// Writable computed for the global loading state
export function useLoading (): WritableComputedRef<boolean> {
	return computed({
		get (): boolean {
			return loadingModule().loading
		},
		set (b: boolean): void {
			loadingModule().set_loading(b)
		},
	})
}
