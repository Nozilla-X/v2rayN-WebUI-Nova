import test from 'node:test'
import assert from 'node:assert/strict'
import { createSourceHarness } from './helpers/loadSource.ts'

test('background reads retry once without publishing a second page error or replaying writes', async t => {
  const harness = createSourceHarness()
  const previous = globalThis.fetch
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} })
  t.after(async () => {
    globalThis.fetch = previous
    await harness.dispose()
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  })
  const { useApi } = harness.loadSource('Src/Composables/useApi.ts')
  const { useUiRequests } = harness.loadSource('Src/UI/useUiRequests.ts')
  const ui = useUiRequests(async () => true)
  const api = ui.decorate(useApi({ getToken: () => 'test', onUnauthorized() {}, translateKey: String }))
  let calls = 0
  globalThis.fetch = async () => {
    calls++
    if (calls === 2) return Response.json({ success: true, data: [] })
    throw new TypeError('Failed to fetch')
  }
  const state = ui.state('nodes')
  state.error = 'foreground'
  const path = '/api/profiles?subscriptionId=example'
  await api.data(path, { managedRefresh: true })
  assert.equal(calls, 2)
  await assert.rejects(api.data(path, { managedRefresh: true }), { refreshTarget: 'refresh.nodes' })
  assert.equal(calls, 4)
  assert.equal(state.error, 'foreground')
  await assert.rejects(api.request('/api/profiles', { method: 'POST', managedRefresh: true }))
  assert.equal(calls, 5)
  assert.notEqual(state.error, 'foreground')
  await assert.rejects(api.data(path))
  assert.equal(calls, 6)
  assert.ok(state.error)
})

test('a successful save satisfies pending SSE refresh and polling, but newer events still load', async t => {
  const harness = createSourceHarness()
  t.after(() => harness.dispose())
  const { useProfiles } = harness.loadSource('Src/Composables/useProfiles.ts')
  let reads = 0
  let writes = 0
  const profiles = useProfiles({
    t: String, operationMessage: () => 'saved', showNotice() {}, showError: assert.fail,
    data: async () => { reads++; return [] },
    request: async () => { writes++; return {} },
    loadStatus: async () => {},
  })
  const event = performance.now()
  profiles.profileModalState.profileForm = { configType: 'Socks', remarks: 'test', address: 'example.invalid', port: 1080 }
  await profiles.profileModalActions.saveProfile()
  assert.equal(writes, 1)
  assert.equal(reads, 2)
  await profiles.loadGroups(true, event)
  await profiles.loadProfiles(true, event)
  await profiles.loadProfiles(true, performance.now() - 8000)
  assert.equal(reads, 2)
  await profiles.loadProfiles(true, performance.now() + 1)
  assert.equal(reads, 3)
  profiles.nodesPageState.filter = 'different'
  await profiles.loadProfiles(true, event)
  assert.equal(reads, 4)
})

test('late background failure cannot replace a newer success; current failures are not cached', async t => {
  const harness = createSourceHarness()
  t.after(() => harness.dispose())
  const { createRefreshWindow } = harness.loadSource('Src/Composables/eventRefresh.ts')
  const reads = createRefreshWindow()
  const old = reads.run('a', undefined, async () => { throw new Error('obsolete') })
  const fresh = reads.run('a', undefined, async () => {})
  assert.equal(reads.run('a', 0, assert.fail), fresh)
  await Promise.all([old, fresh])
  await assert.rejects(reads.run('a', undefined, async () => { throw new Error('offline') }), /offline/)
  let count = 0
  await reads.run('a', 0, async () => { count++ })
  reads.clear()
  await reads.run('a', 0, async () => { count++ })
  assert.equal(count, 2)
})
