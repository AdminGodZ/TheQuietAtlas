import type { Builder } from '../../game/types'

// Still to be built. Its rules are ready in rules.ts.
export const load = (): Promise<Builder> => Promise.reject(new Error('This island is not built yet.'))
