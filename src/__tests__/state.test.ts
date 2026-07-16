import { describe, it, expect } from 'vitest'
import { StateStore } from '../state'

describe('StateStore', () => {
  it('creates with initial state', () => {
    const store = new StateStore({ count: 0, name: 'test' })
    expect(store.read('count')).toBe(0)
    expect(store.read('name')).toBe('test')
  })

  it('sets and reads values', () => {
    const store = new StateStore({ count: 0 })
    store.set('count', 42)
    expect(store.read('count')).toBe(42)
  })

  it('peeks without subscribing', () => {
    const store = new StateStore({ count: 10 })
    expect(store.peek('count')).toBe(10)
  })

  it('supports nested paths', () => {
    const store = new StateStore({ user: { name: 'Alice', age: 30 } })
    expect(store.read('user.name')).toBe('Alice')
    expect(store.read('user.age')).toBe(30)
  })

  it('sets nested paths', () => {
    const store = new StateStore({ user: { name: 'Bob' } })
    store.setPath('user.name', 'Charlie')
    expect(store.read('user.name')).toBe('Charlie')
  })

  it('serializes to JSON', () => {
    const store = new StateStore({ count: 5, name: 'test' })
    const json = JSON.stringify(store)
    const parsed = JSON.parse(json)
    expect(parsed.count).toBe(5)
    expect(parsed.name).toBe('test')
  })
})
