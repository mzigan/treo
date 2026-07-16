import { describe, it, expect } from 'vitest'
import { h } from '../h'

describe('h()', () => {
  it('creates simple element', () => {
    const node = h('div')
    expect(node.tag).toBe('div')
  })

  it('creates element with CSS selector classes', () => {
    const node = h('div.card.active')
    expect(node.tag).toBe('div')
    expect(node.class).toBe('card active')
  })

  it('creates element with text child', () => {
    const node = h('span', 'hello')
    expect(node.textStatic).toBe('hello')
  })

  it('creates element with number child', () => {
    const node = h('span', 42)
    expect(node.textStatic).toBe('42')
  })

  it('creates element with reactive getter child', () => {
    const node = h('span', null, () => 'dynamic')
    expect(typeof node.text).toBe('function')
  })

  it('creates element with attrs', () => {
    const node = h('input', { attrs: { type: 'text', placeholder: 'hi' } })
    expect(node.attrs).toEqual({ type: 'text', placeholder: 'hi' })
  })

  it('creates element with events', () => {
    const fn = () => {}
    const node = h('button', { events: { onclick: fn } })
    expect(node.events?.onclick).toBe(fn)
  })

  it('creates element with nested children', () => {
    const node = h('ul',
      h('li', 'A'),
      h('li', 'B'),
    )
    expect(node.children).toHaveLength(2)
    expect(node.children![0]).toEqual({ tag: 'li', textStatic: 'A' })
  })

  it('merges selector classes with attrs.class string', () => {
    const node = h('div.card', { class: 'extra' })
    expect(node.class).toBe('card extra')
  })

  it('handles null and false children', () => {
    const node = h('div', null, false, h('span', 'ok'))
    expect(node.children).toHaveLength(1)
  })
})
