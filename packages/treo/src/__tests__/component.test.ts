import { describe, it, expect, vi } from 'vitest'
import { defineComponent, onMount, onDestroy, provide, inject, injectionKey, h, render, signal, afterUpdate } from '../index'
import { DESTROY_HOOK } from '../render'

describe('defineComponent', () => {
  it('creates component returning TreoNode', () => {
    const Counter = defineComponent(() => {
      return h('div', 'counter')
    })
    const node = Counter()
    expect(node.tag).toBe('div')
  })

  it('passes props to setup', () => {
    const Button = defineComponent((props: { label: string }) => {
      return h('button', props.label)
    })
    const node = Button({ label: 'Click' })
    expect(node.textStatic).toBe('Click')
  })

  it('calls onMount cleanup on destroy', () => {
    const cleanup = vi.fn()
    const Cmp = defineComponent(() => {
      onMount(() => cleanup)
      return h('div')
    })
    const node = Cmp() as any
    // DESTROY_HOOK is attached
    expect(typeof node[DESTROY_HOOK]).toBe('function')
    node[DESTROY_HOOK]()
    // onMount is deferred via queueMicrotask
    return new Promise(resolve => {
      queueMicrotask(() => {
        node[DESTROY_HOOK]()
        expect(cleanup).toHaveBeenCalled()
        resolve(undefined)
      })
    })
  })
})

describe('provide/inject', () => {
  it('provides and injects values', () => {
    const KEY = injectionKey<string>('test-key')
    const Parent = defineComponent(() => {
      provide(KEY, 'injected-value')
      return Child()
    })
    const Child = defineComponent(() => {
      const val = inject(KEY)
      return h('span', val)
    })
    const node = Parent()
    expect(node.textStatic).toBe('injected-value')
  })

  it('inject falls back to default', () => {
    const KEY = injectionKey<string>('missing')
    const Cmp = defineComponent(() => {
      const val = inject(KEY, 'default')
      return h('span', val)
    })
    const node = Cmp()
    expect(node.textStatic).toBe('default')
  })
})

describe('afterUpdate', () => {
  it('defers callback to microtask', () => {
    let called = false
    afterUpdate(() => { called = true })
    expect(called).toBe(false)
    return new Promise(resolve => {
      queueMicrotask(() => {
        expect(called).toBe(true)
        resolve(undefined)
      })
    })
  })
})
