// Reuse a read only if it began after the event or polling cutoff. Explicit
// reloads (including the one after saving) always supersede previous reads.
export function createRefreshWindow() {
  let latest: { key: string; started: number; task: Promise<void> } | undefined
  function run(key: string, since: number | undefined, read: (current: () => boolean) => Promise<void>) {
    if (since !== undefined && latest?.key === key && latest.started >= since) return latest.task
    const entry = { key, started: performance.now(), task: Promise.resolve() }
    latest = entry
    entry.task = read(() => latest === entry).catch(error => {
      if (latest !== entry) return
      latest = undefined
      throw error
    })
    return entry.task
  }
  return { run, clear() { latest = undefined } }
}

export function createEventRefresh(refresh: () => Promise<void>, delayMs = 500): { request: () => void; clear: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending = false
  let running = false
  let generation = 0

  function schedule() {
    if (!pending || running || timer !== undefined) return
    const current = generation
    timer = setTimeout(() => {
      timer = undefined
      if (current !== generation || !pending) return
      pending = false
      running = true
      void Promise.resolve().then(() => {
        if (current === generation) return refresh()
      }).catch(() => {}).finally(() => {
        if (current !== generation) return
        running = false
        schedule()
      })
    }, delayMs)
  }

  function request() {
    pending = true
    schedule()
  }

  function clear() {
    generation += 1
    clearTimeout(timer)
    timer = undefined
    pending = false
    running = false
  }

  return { request, clear }
}
