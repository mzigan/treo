// ─────────────────────────────────────────────────────────────────────────────
// h.ts — Hyperscript factory: compact tree construction
//
//   h('div.card', 'Hello')                    → { tag:'div', class:'card', text:'Hello' }
//   h('input', { type:'range', min:0 })       → { tag:'input', attrs:{...} }
//   h('ul', h('li', 'A'), h('li', 'B'))       → { tag:'ul', children:[...] }
// ─────────────────────────────────────────────────────────────────────────────

import type { TreoNode, ReactiveVal, Reactive, TreoEvents } from './types'

/** CSS-selector-like tag notation: 'div.card.active' → tag + classes */
function parseTag(notation: string): { tag: string; classes: string[] } {
  // Split by first '#' or '.'
  const hashIdx = notation.indexOf('#')
  const dotIdx = notation.indexOf('.')

  let tagEnd = notation.length
  if (hashIdx >= 0) tagEnd = Math.min(tagEnd, hashIdx)
  if (dotIdx >= 0) tagEnd = Math.min(tagEnd, dotIdx)

  const tag = notation.slice(0, tagEnd) || 'div'
  const rest = notation.slice(tagEnd)

  // Extract classes
  const classes: string[] = []
  for (const part of rest.split('.')) {
    if (part) classes.push(part)
  }

  return { tag, classes }
}

export interface HAttrs {
  class?: string | Record<string, boolean | Reactive<boolean>>
  /** Reactive text — getter or path binding */
  text?: Reactive<string | number>
  /** Static text — set once, never updates */
  textStatic?: string | number
  attrs?: Record<string, ReactiveVal<string | number | boolean>>
  style?: Record<string, ReactiveVal<string>>
  events?: TreoEvents
  /** Reactive visibility — getter or path binding */
  show?: Reactive<boolean>
  /** Static visibility */
  showStatic?: boolean
  ref?: (el: HTMLElement | SVGElement) => void
  data?: Record<string, ReactiveVal<string>>
  [key: string]: any
}

/**
 * Create a TreoNode using a compact function call.
 *
 * @param tag    CSS-selector notation: 'div', 'span.highlight', 'input[type=range]'
 * @param attrs  Optional attributes object (or null to skip)
 * @param children  Child nodes, strings, or reactive getters
 *
 * @example
 * h('div.card',
 *   h('h1', 'Title'),
 *   h('button', { events: { onclick: handler } }, 'Click me')
 * )
 */
/** Check if a value looks like a TreoNode (has tag property) */
function isTreoNode(v: any): v is TreoNode {
  return v !== null && typeof v === 'object' && 'tag' in v && typeof v.tag === 'string'
}

/** Second arg of h() can be attrs OR a child (TreoNode/string/number) */
type ChildOrAttrs = HAttrs | TreoNode | string | number | null | false | undefined

export function h(
  tag: string,
  second?: ChildOrAttrs,
  ...restChildren: (TreoNode | string | number | null | false | (() => string | number))[]
): TreoNode {
  // Separate attrs from children
  let attrs: HAttrs | null = null
  const children = [...restChildren]

  if (second !== null && second !== undefined && second !== false) {
    if (isTreoNode(second) || typeof second === 'string' || typeof second === 'number' || typeof second === 'function') {
      children.unshift(second as any)
    } else {
      attrs = second as HAttrs
    }
  }

  const { tag: tagName, classes } = parseTag(tag)

  const node: TreoNode = { tag: tagName }

  // Merge parsed classes with attrs.class
  if (classes.length > 0) {
    if (attrs?.class) {
      // Both selector classes and attrs.class → combine
      if (typeof attrs.class === 'string') {
        node.class = classes.join(' ') + ' ' + attrs.class
      } else {
        // Object class — add selector classes as always-true
        node.class = { ...attrs.class }
        for (const c of classes) (node.class as Record<string, boolean>)[c] = true
      }
    } else {
      node.class = classes.join(' ')
    }
  } else if (attrs?.class) {
    node.class = attrs.class
  }

  // Copy remaining attrs
  if (attrs) {
    if (attrs.text !== undefined) node.text = attrs.text
    if (attrs.textStatic !== undefined) node.textStatic = attrs.textStatic
    if (attrs.attrs) node.attrs = attrs.attrs
    if (attrs.style) node.style = attrs.style
    if (attrs.events) node.events = attrs.events
    if (attrs.show !== undefined) node.show = attrs.show
    if (attrs.showStatic !== undefined) node.showStatic = attrs.showStatic
    if (attrs.ref) node.ref = attrs.ref
    if (attrs.data) node.data = attrs.data

    // Custom props (each, key, item, etc.)
    if (attrs.each) node.each = attrs.each
    if (attrs.key) node.key = attrs.key
    if (attrs.item) node.item = attrs.item
  }

  // Attach children
  if (children.length === 1) {
    const child = children[0]!
    if (typeof child === 'string' || typeof child === 'number') {
      // Static string child → textStatic (prevents frozen-snapshot trap)
      node.textStatic = String(child)
    } else if (typeof child === 'function') {
      // Reactive getter child → text (reactive)
      node.text = child as () => string
    } else if (child !== null && child !== false) {
      node.children = [child]
    }
  } else if (children.length > 1) {
    node.children = children.filter(c => c !== null && c !== false) as any[]
  }

  return node
}