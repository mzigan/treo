import { describe, it, expect } from 'vitest'
import { html } from '../html'

describe('html()', () => {
  it('parses simple HTML', () => {
    const node = html`<div class="card">Hello</div>`
    expect(node.tag).toBe('div')
    expect(node.class).toBe('card')
  })

  it('parses nested elements', () => {
    const node = html`<div><span>Hi</span></div>`
    expect(node.tag).toBe('div')
    expect(node.children).toBeDefined()
    expect(node.children!.length).toBeGreaterThan(0)
  })

  it('interpolates reactive text', () => {
    const node = html`<span>${() => 'dynamic'}</span>`
    expect(node.children).toBeDefined()
  })

  it('interpolates static text', () => {
    const node = html`<span>${'static'}</span>`
    expect(node.children).toBeDefined()
  })

  it('handles void elements', () => {
    const node = html`<input type="text" placeholder="test" />`
    expect(node.tag).toBe('input')
  })

  it('handles attributes', () => {
    const node = html`<div id="main" data-test="123"></div>`
    expect(node.attrs).toBeDefined()
  })
})
