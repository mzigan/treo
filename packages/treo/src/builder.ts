// ─────────────────────────────────────────────────────────────────────────────
// builder.ts — Chainable Element Builder for Treo
//
// Elestra-style API that produces the same TreoNode as h()/DSL/html().
// render() works identically with builder output.
//
//   el('section').classStatic('todoapp').children(
//     el('header').classStatic('header').children(
//       el('h1').textStatic('todos'),
//       el('input').classStatic('new-todo').attrStatic('placeholder', 'What needs to be done?'),
//     ),
//   )
// ─────────────────────────────────────────────────────────────────────────────

import type { TreoNode, Reactive, ReactiveVal, TreoEvents } from './types'

/**
 * Chainable builder for constructing TreoNode trees.
 *
 * Each method returns `this` for chaining. Call `.build()` to get the final TreoNode.
 * The builder is also "thenable" — render() accepts it directly (it calls build()).
 */
export class ElementBuilder {
  protected _node: TreoNode

  constructor(tag: string) {
    this._node = { tag }
  }

  // ─── Class ────────────────────────────────────────────────────────────

  /** Set a static class string. Can be called multiple times to add classes. */
  classStatic(cls: string): this {
    if (typeof this._node.class === 'string' && this._node.class) {
      this._node.class = this._node.class + ' ' + cls
    } else if (typeof this._node.class === 'string') {
      this._node.class = cls
    } else {
      this._node.class = cls
    }
    return this
  }

  /** Conditionally add a class based on a reactive boolean. */
  classIf(cls: string, cond: Reactive<boolean>): this {
    if (typeof this._node.class === 'string') {
      // Convert string class to object form
      const existing = this._node.class
      this._node.class = {}
      for (const c of existing.split(/\s+/).filter(Boolean)) {
        ;(this._node.class as Record<string, any>)[c] = true
      }
    } else if (!this._node.class) {
      this._node.class = {}
    }
    ;(this._node.class as Record<string, any>)[cls] = cond
    return this
  }

  /** Set reactive class string (getter or path binding). */
  classReactive(cls: Reactive<string>): this {
    this._node.class = cls
    return this
  }

  // ─── Text ─────────────────────────────────────────────────────────────

  /** Set reactive text content (getter or path binding). */
  text(getter: Reactive<string | number>): this {
    this._node.text = getter
    return this
  }

  /** Set static text content (never updates). */
  textStatic(text: string | number): this {
    this._node.textStatic = text
    return this
  }

  // ─── Attributes ───────────────────────────────────────────────────────

  /** Set a reactive attribute (getter or path binding). */
  attr(name: string, value: ReactiveVal<string | number | boolean>): this {
    if (!this._node.attrs) this._node.attrs = {}
    this._node.attrs[name] = value
    return this
  }

  /** Set a static attribute. */
  attrStatic(name: string, value: string | number | boolean): this {
    if (!this._node.attrs) this._node.attrs = {}
    this._node.attrs[name] = value
    return this
  }

  // ─── Style ────────────────────────────────────────────────────────────

  /** Set a reactive inline style property. */
  style(prop: string, value: ReactiveVal<string>): this {
    if (!this._node.style) this._node.style = {}
    this._node.style[prop] = value
    return this
  }

  // ─── Data attributes ──────────────────────────────────────────────────

  /** Set a reactive data-* attribute. */
  data(key: string, value: ReactiveVal<string>): this {
    if (!this._node.data) this._node.data = {}
    this._node.data[key] = value
    return this
  }

  // ─── Events ───────────────────────────────────────────────────────────

  /** Register an event handler. */
  on<K extends keyof TreoEvents>(event: K, handler: TreoEvents[K]): this {
    if (!this._node.events) this._node.events = {}
    this._node.events[event] = handler
    return this
  }

  // ─── Conditional rendering ────────────────────────────────────────────

  /** Set reactive visibility (getter or path binding). */
  show(getter: Reactive<boolean>): this {
    this._node.show = getter
    return this
  }

  /** Set static visibility. */
  showStatic(visible: boolean): this {
    this._node.showStatic = visible
    return this
  }

  // ─── Children ─────────────────────────────────────────────────────────

  /** Set child nodes. Accepts TreoNode, Builder, string, number, or getter. */
  children(...kids: (TreoNode | ElementBuilder | string | number | null | false | (() => string | number))[]): this {
    this._node.children = kids.map(k => {
      if (k instanceof ElementBuilder) return k.build()
      return k as any
    })
    return this
  }

  // ─── List rendering ───────────────────────────────────────────────────

  /** Set up list rendering with each/key/item. */
  each(
    items: Reactive<any[]>,
    keyFn: (item: any, index: number) => string | number,
    itemRenderer: (item: any, index: number) => TreoNode | ElementBuilder,
  ): this {
    this._node.each = items
    this._node.key = keyFn
    this._node.item = (item: any, index: number) => {
      const result = itemRenderer(item, index)
      return result instanceof ElementBuilder ? result.build() : result
    }
    return this
  }

  // ─── Form shortcuts ────────────────────────────────────────────────────

  /** Shortcut for checked attribute on input elements */
  checked(value: ReactiveVal<boolean>): this {
    return this.attr('checked', value)
  }

  /** Shortcut for value attribute on input/textarea elements */
  value(value: ReactiveVal<string | number>): this {
    return this.attr('value', value)
  }

  // ─── Ref ──────────────────────────────────────────────────────────────

  /** Set a ref callback — called with the DOM element after creation. */
  ref(fn: (el: HTMLElement | SVGElement) => void): this {
    this._node.ref = fn
    return this
  }

  // ─── Scoped CSS ───────────────────────────────────────────────────────

  /** Set scoped styles (object of selector → CSS rules). */
  scopedStyle(styles: Record<string, string>): this {
    this._node.scopedStyle = styles
    return this
  }

  // ─── Build ────────────────────────────────────────────────────────────

  /** Get the final TreoNode. */
  build(): TreoNode {
    return this._node
  }
}

// ─── Factory functions ───────────────────────────────────────────────────────

/**
 * Create an ElementBuilder for the given tag.
 *
 * @example
 * const header = el('header')
 *   .classStatic('header')
 *   .children(el('h1').textStatic('todos'))
 */
export function el(tag: string): ElementBuilder {
  return new ElementBuilder(tag)
}

// ─── HTML element factories ──────────────────────────────────────────────────

export const div = () => new ElementBuilder('div')
export const span = () => new ElementBuilder('span')
export const p = () => new ElementBuilder('p')
export const a = () => new ElementBuilder('a')
export const img = () => new ElementBuilder('img')
export const input = () => new ElementBuilder('input')
export const button = () => new ElementBuilder('button')
export const label = () => new ElementBuilder('label')
export const textarea = () => new ElementBuilder('textarea')
export const select = () => new ElementBuilder('select')
export const option = () => new ElementBuilder('option')

export const h1 = () => new ElementBuilder('h1')
export const h2 = () => new ElementBuilder('h2')
export const h3 = () => new ElementBuilder('h3')
export const h4 = () => new ElementBuilder('h4')
export const h5 = () => new ElementBuilder('h5')
export const h6 = () => new ElementBuilder('h6')

export const ul = () => new ElementBuilder('ul')
export const ol = () => new ElementBuilder('ol')
export const li = () => new ElementBuilder('li')

export const section = () => new ElementBuilder('section')
export const header = () => new ElementBuilder('header')
export const footer = () => new ElementBuilder('footer')
export const main = () => new ElementBuilder('main')
export const nav = () => new ElementBuilder('nav')
export const aside = () => new ElementBuilder('aside')
export const article = () => new ElementBuilder('article')

export const form = () => new ElementBuilder('form')
export const fieldset = () => new ElementBuilder('fieldset')
export const table = () => new ElementBuilder('table')
export const thead = () => new ElementBuilder('thead')
export const tbody = () => new ElementBuilder('tbody')
export const tr = () => new ElementBuilder('tr')
export const th = () => new ElementBuilder('th')
export const td = () => new ElementBuilder('td')