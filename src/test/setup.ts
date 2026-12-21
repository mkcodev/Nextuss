// Polyfills IndexedDB for tests that touch the real Dexie `db` (e.g. backup.test.ts's round trip).
import { afterEach } from 'vitest'
import 'fake-indexeddb/auto'

// Sin `globals: true`, Testing Library no registra su desmontaje automático: un árbol que sigue
// montado puede renderizar cuando happy-dom ya se ha cerrado (`window is not defined`).
if (typeof document !== 'undefined') {
  const { cleanup } = await import('@testing-library/react')
  afterEach(cleanup)
}
