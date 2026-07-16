import { describe, it, expect, beforeEach } from 'vitest'
import { adopt, adoptEl, StateStore, signal } from '../index'

describe('adopt()', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  it('binds data-text', () => {
    container.innerHTML = '<span data-text="count">0</span>'
    const store = new StateStore({ count: 42 })
    adopt(container, { state: store })
    expect(container.querySelector('span')?.textContent).toBe('42')
  })

  it('binds data-action', () => {
    container.innerHTML = '<button data-action="inc">+</button>'
    const store = new StateStore({ count: 0 })
    adopt(container, {
      state: store,
      actions: {
        inc: (s) => s.set('count', s.peek('count') + 1),
      },
    })
    container.querySelector('button')!.click()
    expect(store.peek('count')).toBe(1)
  })

  it('binds data-show', () => {
    container.innerHTML = '<p data-show="visible">hi</p>'
    const store = new StateStore({ visible: true })
    adopt(container, { state: store })
    expect(container.querySelector('p')!.style.display).toBe('')
  })

  it('binds data-model two-way', () => {
    container.innerHTML = '<input data-model="name" type="text" />'
    const store = new StateStore({ name: 'initial' })
    adopt(container, { state: store })
    const input = container.querySelector('input')!
    expect(input.value).toBe('initial')
    input.value = 'changed'
    input.dispatchEvent(new Event('input'))
    expect(store.peek('name')).toBe('changed')
  })
})

describe('adoptEl()', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  it('binds text reactively', async () => {
    container.innerHTML = '<span id="counter">0</span>'
    const count = signal(10)
    adoptEl('#counter').text(() => String(count()))
    expect(container.querySelector('#counter')!.textContent).toBe('10')
    count.set(99);
    await new Promise(r => setTimeout(r, 0))
    expect(container.querySelector('#counter')!.textContent).toBe('99')
  })

  it('binds events', () => {
    container.innerHTML = '<button id="btn">Click</button>'
    let clicked = false
    adoptEl('#btn').on('click', () => { clicked = true })
    const btn = container.querySelector('#btn') as HTMLButtonElement
    btn.click()
    expect(clicked).toBe(true)
  })

  it('binds class reactively', async () => {
    container.innerHTML = '<div id="el"></div>'
    const active = signal(true)
    adoptEl('#el').class('on', () => active())
    expect(container.querySelector('#el')!.classList.contains('on')).toBe(true)
    active.set(false);
    await new Promise(r => setTimeout(r, 0))
    expect(container.querySelector('#el')!.classList.contains('on')).toBe(false)
  })
})
