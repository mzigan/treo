import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createApp, defineComponent, inject, h, injectionKey, render } from '../index'

describe('createApp', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  it('mounts plain TreoNode', () => {
    const cleanup = createApp(h('div', 'hello')).mount(container)
    expect(container.querySelector('div')?.textContent).toBe('hello')
    cleanup()
  })

  it('mounts component function', () => {
    const Root = () => h('div', 'from component')
    const cleanup = createApp(Root).mount(container)
    expect(container.querySelector('div')?.textContent).toBe('from component')
    cleanup()
  })

  it('provides values to components', () => {
    const KEY = injectionKey<string>('test')
    const Child = defineComponent(() => {
      const val = inject(KEY)
      return h('span', val!)
    })
    const Root = defineComponent(() => Child())

    const cleanup = createApp(Root)
      .provide(KEY, 'injected!')
      .mount(container)

    expect(container.querySelector('span')?.textContent).toBe('injected!')
    cleanup()
  })

  it('supports plugins', () => {
    const plugin = { install: vi.fn() }
    const cleanup = createApp(h('div'))
      .use(plugin)
      .mount(container)

    expect(plugin.install).toHaveBeenCalledTimes(1)
    cleanup()
  })

  it('chainable provide/use', () => {
    const KEY1 = injectionKey<string>('a')
    const KEY2 = injectionKey<string>('b')
    const plugin = { install: vi.fn() }

    const app = createApp(h('div'))
      .provide(KEY1, 'value1')
      .provide(KEY2, 'value2')
      .use(plugin)

    expect(app.inject(KEY1)).toBe('value1')
    expect(app.inject(KEY2)).toBe('value2')
  })

  it('cleanup unmounts', () => {
    const cleanup = createApp(h('div', 'temp')).mount(container)
    expect(container.querySelector('div')).toBeTruthy()
    cleanup()
    expect(container.querySelector('div')).toBeNull()
  })

  it('works without app (render still works)', () => {
    render(h('div', 'no app'), container)
    expect(container.querySelector('div')?.textContent).toBe('no app')
  })
})