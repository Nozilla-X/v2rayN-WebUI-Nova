import test from 'node:test'
import assert from 'node:assert/strict'
import { layout, parseLayout, setLayout, toggleGrid, useGridView } from '../Src/UI/useViewMode.ts'

test('layout defaults to list and ignores invalid stored pages', () => {
  for (const raw of [null, '{', 'null', '{"mode":"unknown"}']) {
    assert.deepEqual(parseLayout(raw), { mode: 'list', pages: [] })
  }
  assert.deepEqual(parseLayout('{"mode":"custom","pages":["nodes","unknown","nodes"]}').pages, ['nodes'])
})

test('custom grid choices are reactive and survive switching global modes', () => {
  const nodes = useGridView('nodes')
  const dns = useGridView('dns')
  layout.pages = []
  toggleGrid('nodes')
  assert.equal(nodes.value, true)
  assert.equal(dns.value, false)
  setLayout('grid')
  assert.equal(dns.value, true)
  setLayout('list')
  assert.equal(nodes.value, false)
  setLayout('custom')
  assert.equal(nodes.value, true)
  assert.equal(dns.value, false)
  toggleGrid('nodes')
  assert.equal(nodes.value, false)
})
