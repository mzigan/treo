import { describe, it, expect, beforeEach } from 'vitest'
import { render, h, signal } from '../index'

describe('render()', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  it('renders simple element', () => {
    render(h('div', 'hello'), container)
    expect(container.querySelector('div')?.textContent).toBe('hello')
  })

  it('renders nested elements', () => {
    render(h('ul', h('li', 'A'), h('li', 'B')), container)
    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(2)
    expect(items[0]?.textContent).toBe('A')
    expect(items[1]?.textContent).toBe('B')
  })

  it('renders reactive text', async () => {
    const count = signal(0)
    render(h('span', { text: () => String(count()) }), container)
    expect(container.querySelector('span')?.textContent).toBe('0')
    count.set(42);
    await new Promise(r => setTimeout(r, 0))
    expect(container.querySelector('span')?.textContent).toBe('42')
  })

  it('renders attributes', () => {
    render(h('input', { attrs: { type: 'text', placeholder: 'hi' } }), container)
    const input = container.querySelector('input')!
    expect(input.type).toBe('text')
    expect(input.placeholder).toBe('hi')
  })

  it('renders events', () => {
    let clicked = false
    render(h('button', { events: { onclick: () => { clicked = true } } }, 'Click'), container)
    container.querySelector('button')!.click()
    expect(clicked).toBe(true)
  })

  it('renders show/hide', async () => {
    const visible = signal(true)
    render(h('div', { show: () => visible() }, 'content'), container)
    const el = container.querySelector('div')!
    expect(el.style.display).toBe('')
    visible.set(false);
    await new Promise(r => setTimeout(r, 0))
    expect(el.style.display).toBe('none')
  })

  it('renders class object', () => {
    const active = signal(true)
    render(h('div', { class: { 'active': () => active(), 'hidden': false } }), container)
    const el = container.querySelector('div')!
    expect(el.classList.contains('active')).toBe(true)
    expect(el.classList.contains('hidden')).toBe(false)
  })

  it('renders each list', () => {
    const items = signal([{ id: 1, text: 'A' }, { id: 2, text: 'B' }])
    render(h('ul', {
      each: items,
      key: (item: any) => item.id,
      item: (item: any) => h('li', item().text),
    } as any), container)
    const lis = container.querySelectorAll('li')
    expect(lis).toHaveLength(2)
  })

  it('scoped styles inject into head', () => {
    render({
      tag: 'div',
      class: 'test-scope',
      scopedStyle: { '.test-scope': 'color: red;' },
      textStatic: 'scoped',
    }, container)
    const styles = document.head.querySelectorAll('style[data-scope]')
    expect(styles.length).toBeGreaterThan(0)
  })
})
