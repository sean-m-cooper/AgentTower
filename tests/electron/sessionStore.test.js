// tests/electron/sessionStore.test.js
import { describe, it, expect, beforeEach } from 'vitest'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const store = require('../../electron/sessionStore.js')

beforeEach(() => {
  store.all().forEach(s => store.del(s.id))
})

describe('set / get / has / del', () => {
  it('stores and retrieves a session', () => {
    store.set('a', { id: 'a', status: 'running' })
    expect(store.get('a')).toMatchObject({ id: 'a', status: 'running' })
  })

  it('returns undefined for unknown id', () => {
    expect(store.get('nope')).toBeUndefined()
  })

  it('has() returns true after set', () => {
    store.set('b', { id: 'b' })
    expect(store.has('b')).toBe(true)
  })

  it('del() removes a session', () => {
    store.set('c', { id: 'c' })
    store.del('c')
    expect(store.has('c')).toBe(false)
  })
})

describe('all()', () => {
  it('returns all stored sessions', () => {
    store.set('x', { id: 'x' })
    store.set('y', { id: 'y' })
    expect(store.all()).toHaveLength(2)
  })
})
