import { computed, reactive } from 'vue'
import { readStoredValue, writeStoredValue } from '../Composables/browserStorage.ts'

export const layoutPages = ['nodes', 'subscriptions', 'routing', 'dns', 'templates'] as const
type Page = typeof layoutPages[number]
type Layout = { mode: 'list' | 'grid' | 'custom'; pages: Page[] }
const key = 'v2rayn-web-layout'

export function parseLayout(raw: string | null): Layout {
  const fallback: Layout = { mode: 'list', pages: [] }
  if (!raw) return fallback
  try {
    const { mode, pages } = JSON.parse(raw)
    if (mode !== 'list' && mode !== 'grid' && mode !== 'custom') return fallback
    return { mode, pages: layoutPages.filter(page => Array.isArray(pages) && pages.includes(page)) }
  } catch { return fallback }
}

export const layout = reactive(parseLayout(readStoredValue(key)))

export function setLayout(mode: string) {
  if (mode !== 'list' && mode !== 'grid' && mode !== 'custom') return
  layout.mode = mode
  writeStoredValue(key, JSON.stringify(layout))
}

export function toggleGrid(page: Page) {
  layout.pages = layout.pages.includes(page) ? layout.pages.filter(id => id !== page) : [...layout.pages, page]
  setLayout('custom')
}

export function useGridView(page: Page) {
  return computed(() => layout.mode === 'grid' || (layout.mode === 'custom' && layout.pages.includes(page)))
}
