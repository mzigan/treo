import { describe, it, expect, beforeEach } from 'vitest'
import { el, div, span, button, h1, ul, li, ElementBuilder } from '../builder'
import { render, signal } from '../index'

describe('ElementBuilder', () => {
  it('creates simple element', () => {
    const node = el('div').build()
    expect(node.tag).toBe('div')
  })

  it('sets static class', () => {
    const node = el('div').classStatic('card').build()
    expect(node.class).toBe('card')
  })

  it('appends multiple classStatic', () => {
    const node = el('div').classStatic('card').classStatic('active').build()
    expect(node.class).toBe('card active')
  })

  it('sets conditional class', () => {
    const node = el('div').classIf('active', () => true).build()
    expect(typeof node.class).toBe('object')
    expect((node.class as any).active).toBeDefined()
  })

  it('converts string class to object on classIf', () => {
    const node = el('div').classStatic('base').classIf('active', () => true).build()
    expect(typeof node.class).toBe('object')
    expect((node.class as any).base).toBe(true)
    expect((node.class as any).active).toBeDefined()
  })

  it('sets text', () => {
    const node = el('span').textStatic('hello').build()
    expect(node.textStatic).toBe('hello')
  })

  it('sets reactive text', () => {
    const node = el('span').text(() => 'dynamic').build()
    expect(typeof node.text).toBe('function')
  })

  it('sets static attribute', () => {
    const node = el('input').attrStatic('type', 'text').build()
    expect(node.attrs?.type).toBe('text')
  })

  it('sets reactive attribute', () => {
    const node = el('input').attr('value', () => 'hello').build()
    expect(typeof node.attrs?.value).toBe('function')
  })

  it('sets event handler', () => {
    const fn = () => {}
    const node = el('button').on('onclick', fn).build()
    expect(node.events?.onclick).toBe(fn)
  })

  it('sets children', () => {
    const node = el('ul')
      .children(el('li').textStatic('A'), el('li').textStatic('B'))
      .build()
    expect(node.children).toHaveLength(2)
    expect(node.children![0]).toEqual({ tag: 'li', textStatic: 'A' })
  })

  it('nests builders', () => {
    const node = el('div')
      .children(
        el('span').children(
          el('b').textStatic('bold')
        )
      )
      .build()
    const child0 = node.children![0] as any
    expect(child0.tag).toBe('span')
    expect(child0.children[0].tag).toBe('b')
  })

  it('sets show', () => {
    const node = el('div').show(() => true).build()
    expect(typeof node.show).toBe('function')
  })

  it('sets ref', () => {
    const fn = () => {}
    const node = el('div').ref(fn).build()
    expect(node.ref).toBe(fn)
  })

  it('sets scopedStyle', () => {
    const styles = { '.card': 'background: red;' }
    const node = el('div').scopedStyle(styles).build()
    expect(node.scopedStyle).toBe(styles)
  })

  it('factory functions create correct tags', () => {
    expect(div().build().tag).toBe('div')
    expect(span().build().tag).toBe('span')
    expect(button().build().tag).toBe('button')
    expect(h1().build().tag).toBe('h1')
    expect(ul().build().tag).toBe('ul')
    expect(li().build().tag).toBe('li')
  })
})

describe('render() with ElementBuilder', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  it('renders ElementBuilder directly', () => {
    const tree = el('div').classStatic('card').children(
      el('h1').textStatic('Title'),
    )
    render(tree, container)
    expect(container.querySelector('.card')).toBeTruthy()
    expect(container.querySelector('h1')?.textContent).toBe('Title')
  })

  it('renders reactive text from builder', async () => {
    const count = signal(0)
    const tree = el('span').text(() => String(count()))
    render(tree, container)
    expect(container.querySelector('span')?.textContent).toBe('0')
    count.set(42)
    await new Promise(r => setTimeout(r, 0))
    expect(container.querySelector('span')?.textContent).toBe('42')
  })

  it('renders events from builder', () => {
    let clicked = false
    const tree = el('button').on('onclick', () => { clicked = true })
    render(tree, container)
    container.querySelector('button')!.click()
    expect(clicked).toBe(true)
  })

  it('renders nested builders', () => {
    const tree = ul().children(
      li().textStatic('A'),
      li().textStatic('B'),
    )
    render(tree, container)
    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(2)
    expect(items[0]?.textContent).toBe('A')
    expect(items[1]?.textContent).toBe('B')
  })
})