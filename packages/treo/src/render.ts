// ─────────────────────────────────────────────────────────────────────────────
// render.ts — Walk TreoNode tree → create DOM with reactive bindings
//
// Supports three binding modes:
//   1. Static: textStatic: 'Hello'
//   2. Reactive getter: text: () => count()
//   3. Path binding: text: { bind: 'count' }
// ─────────────────────────────────────────────────────────────────────────────

import { effect, signal, type Signal } from './reactivity'
import type { TreoNode, RenderContext, ReactiveVal, PathBind } from './types'

/** Symbol key for component destroy hook on DOM nodes */
export const DESTROY_HOOK = Symbol('treo-destroy')

/** SVG namespace for createElementNS */
const SVG_NS = 'http://www.w3.org/2000/svg'

/** Set of SVG element tags that require createElementNS */
const SVG_TAGS = new Set([
  'svg', 'path', 'circle', 'rect', 'ellipse', 'line', 'polyline',
  'polygon', 'g', 'defs', 'use', 'image', 'text', 'tspan', 'textPath',
  'linearGradient', 'radialGradient', 'stop', 'pattern', 'clipPath',
  'mask', 'filter', 'feGaussianBlur', 'feOffset', 'feBlend', 'feColorMatrix',
  'feComposite', 'feFlood', 'feMerge', 'feMergeNode', 'feTile', 'feTurbulence',
  'foreignObject', 'marker', 'symbol', 'title', 'desc', 'metadata',
  'animate', 'animateMotion', 'animateTransform', 'set',
])

/** Check if a tag is an SVG element */
function isSVGTag(tag: string): boolean {
  return SVG_TAGS.has(tag)
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Check if a value is a PathBind object */
function isPathBind(v: any): v is PathBind {
  return v !== null && typeof v === 'object' && 'bind' in v
}

/** Resolve a ReactiveVal: static, getter, or path binding */
function resolve(val: ReactiveVal<any>, ctx?: RenderContext): any {
  if (val === undefined || val === null) return undefined
  if (typeof val === 'function') return val()
  if (isPathBind(val)) {
    if (!ctx?.state) {
      console.warn('[Treo] Path binding used but no state provided to render()')
      return undefined
    }
    return ctx.state.read(val.bind)
  }
  return val
}

/** Check if a ReactiveVal is dynamic (needs an effect) */
function isReactive(val: ReactiveVal<any>): boolean {
  return typeof val === 'function' || isPathBind(val)
}

/**
 * Bind a reactive value to a DOM update function with value-diffing.
 * Only calls `apply()` when the resolved value actually changes.
 * Returns a cleanup function.
 */
function bindReactive<T>(
  val: ReactiveVal<T>,
  ctx: RenderContext | undefined,
  apply: (value: T | undefined) => void,
): () => void {
  let initialized = false
  let previous: T | undefined

  return effect(() => {
    const current = resolve(val, ctx) as T | undefined
    if (!initialized || !Object.is(current, previous)) {
      initialized = true
      previous = current
      apply(current)
    }
  })
}

// ─── Boolean attributes that use true/false as presence/absence ───────────────
// For all other attributes (aria-*, contenteditable, spellcheck, etc.),
// false is serialized as the string "false".
const BOOLEAN_ATTRS = new Set([
  'disabled', 'checked', 'readonly', 'required', 'hidden',
  'multiple', 'selected', 'autofocus', 'controls',
  'loop', 'muted', 'novalidate', 'reversed', 'open', 'scoped',
])

// ─── Numeric hash (djb2) for scoped CSS — unicode-safe ────────────────────────
function hashString(str: string): string {
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0
  }
  return (hash >>> 0).toString(36)
}

// ─── Injected scopes cache — per-document dedup with reference counting ──────
// Uses WeakMap<Document, Map<scopeId, {count, el}>> so styles are tracked
// per-document AND reference-counted. When the last component using a scope
// is destroyed, the <style> element is removed from <head>.
const scopeCache = new WeakMap<Document, Map<string, { count: number; el: HTMLStyleElement }>>()

function getScopeMap(doc: Document): Map<string, { count: number; el: HTMLStyleElement }> {
  let map = scopeCache.get(doc)
  if (!map) {
    map = new Map()
    scopeCache.set(doc, map)
  }
  return map
}

/** Increment ref count, inject style if first use. Returns css for the scope. */
function acquireScope(doc: Document, scopeId: string, css: string): void {
  const map = getScopeMap(doc)
  const entry = map.get(scopeId)
  if (entry) {
    entry.count++
  } else {
    const styleEl = doc.createElement('style')
    styleEl.setAttribute('data-scope', scopeId)
    styleEl.textContent = css
    doc.head.appendChild(styleEl)
    map.set(scopeId, { count: 1, el: styleEl })
  }
}

/** Decrement ref count, remove <style> when it reaches 0 */
function releaseScope(doc: Document, scopeId: string): void {
  const map = getScopeMap(doc)
  const entry = map.get(scopeId)
  if (entry) {
    entry.count--
    if (entry.count <= 0) {
      entry.el.remove()
      map.delete(scopeId)
    }
  }
}

// ─── Render ──────────────────────────────────────────────────────────────────

export function render(
  tree: TreoNode | { build(): TreoNode },
  target: string | HTMLElement,
  ctx?: RenderContext,
): () => void {
  const container = typeof target === 'string'
    ? document.querySelector<HTMLElement>(target)
    : target

  if (!container) throw new Error(`Treo render: target "${target}" not found`)

  // Use ownerDocument for iframe/Shadow DOM support
  const doc = container.ownerDocument || document

  const cleanups: Array<() => void> = []

  // Accept ElementBuilder — call build() to get TreoNode
  const node = typeof (tree as any).build === 'function'
    ? (tree as any).build()
    : tree

  const el = createNode(node, ctx, cleanups, doc)
  container.appendChild(el)

  return () => {
    for (const cleanup of cleanups) cleanup()
    if (el.parentNode) el.parentNode.removeChild(el)
  }
}

/** Recursively create a DOM node from a TreoNode */
function createNode(
  node: TreoNode,
  ctx: RenderContext | undefined,
  cleanups: Array<() => void>,
  doc: Document = document,
  isSVG = false,
): HTMLElement | SVGElement {
  // SVG elements need createElementNS, otherwise they become HTMLUnknownElement
  const svg = isSVG || isSVGTag(node.tag)
  const el = svg
    ? doc.createElementNS(SVG_NS, node.tag)
    : doc.createElement(node.tag)

  // ─── Class ──────────────────────────────────────────────────────────────

  // Helper: set className for both HTML and SVG elements
  const setClassName = (value: string) => {
    if (svg) {
      el.setAttribute('class', value)
    } else {
      ;(el as HTMLElement).className = value
    }
  }

  if (node.class) {
    if (typeof node.class === 'string') {
      setClassName(node.class)
    } else if (typeof node.class === 'function' || isPathBind(node.class)) {
      cleanups.push(bindReactive(
        node.class as ReactiveVal<string>,
        ctx,
        value => { setClassName(String(value ?? '')) },
      ))
    } else {
      // Object class: { 'active': true/() => bool/{ bind: 'x' } }
      for (const [cls, condition] of Object.entries(node.class as Record<string, any>)) {
        if (typeof condition === 'boolean') {
          el.classList.toggle(cls, condition)
        } else if (isReactive(condition)) {
          cleanups.push(bindReactive(
            condition,
            ctx,
            value => { el.classList.toggle(cls, Boolean(value)) },
          ))
        }
      }
    }
  }

  // ─── Text ───────────────────────────────────────────────────────────────

  if (node.textStatic !== undefined) {
    const textNode = doc.createTextNode(String(node.textStatic))
    el.appendChild(textNode)
  } else if (node.text !== undefined) {
    const textNode = doc.createTextNode('')
    el.appendChild(textNode)
    cleanups.push(bindReactive(
      node.text,
      ctx,
      value => { textNode.textContent = String(value ?? '') },
    ))
  }

  // ─── Attributes ─────────────────────────────────────────────────────────

  if (node.attrs) {
    for (const [name, val] of Object.entries(node.attrs)) {
      if (isReactive(val)) {
        cleanups.push(bindReactive(
          val,
          ctx,
          value => { applyAttr(el, name, value) },
        ))
      } else {
        applyAttr(el, name, val)
      }
    }
  }

  // ─── Style ──────────────────────────────────────────────────────────────

  // Remember inline display value for show/hide restoration
  let savedDisplay: string | undefined

  if (node.style) {
    for (const [prop, val] of Object.entries(node.style)) {
      // Capture 'display' value so show/hide can restore it
      if (prop === 'display' && !isReactive(val)) {
        savedDisplay = String(val)
      }

      if (isReactive(val)) {
        cleanups.push(bindReactive(
          val,
          ctx,
          value => {
            if (prop === 'display') savedDisplay = String(value ?? '')
            applyStyle(el, prop, value)
          },
        ))
      } else {
        applyStyle(el, prop, val)
      }
    }
  }

  // ─── Data ───────────────────────────────────────────────────────────────

  if (node.data) {
    for (const [key, val] of Object.entries(node.data)) {
      if (isReactive(val)) {
        cleanups.push(bindReactive(
          val,
          ctx,
          value => {
            if (value === null || value === undefined) {
              el.removeAttribute(`data-${key}`)
            } else {
              el.setAttribute(`data-${key}`, String(value))
            }
          },
        ))
      } else {
        if (val !== null && val !== undefined) {
          el.setAttribute(`data-${key}`, String(val))
        }
      }
    }
  }

  // ─── Events ─────────────────────────────────────────────────────────────

  if (node.events) {
    for (const [eventName, handler] of Object.entries(node.events)) {
      const domEvent = eventName.slice(2) // onclick → click
      el.addEventListener(domEvent, handler as EventListener)
      cleanups.push(() => el.removeEventListener(domEvent, handler as EventListener))
    }
  }

  // ─── Scoped CSS ────────────────────────────────────────────────────────

  if (node.scopedStyle) {
    const cssContent = Object.entries(node.scopedStyle).map(([s, r]) => s + r).join('')
    const scopeId = 'treo-scope-' + hashString(cssContent)

    el.classList.add(scopeId)

    let css = ''
    for (const [selector, rules] of Object.entries(node.scopedStyle)) {
      if (selector.startsWith('@keyframes')) {
        css += `${selector} { ${rules} }\n`
      } else {
        css += `.${scopeId}${selector}, .${scopeId} ${selector} { ${rules} }\n`
      }
    }
    acquireScope(doc, scopeId, css)
    // Release the scope when the node is destroyed
    cleanups.push(() => releaseScope(doc, scopeId))
  }

  // ─── Conditional rendering (show) ───────────────────────────────────────
  // Uses savedDisplay to restore inline display value.
  //
  // NOTE: Do not combine reactive `show` with reactive `style: { display: ... }`.
  // Both write to el.style.display as independent effects — the show effect
  // depends only on node.show, so it won't re-run when display changes.
  // If you need both visibility toggle AND reactive display, use a wrapper
  // element: outer div with show, inner div with style.display.

  if (node.showStatic !== undefined) {
    el.style.display = node.showStatic ? (savedDisplay ?? '') : 'none'
  } else if (node.show !== undefined) {
    const cleanup = effect(() => {
      const visible = resolve(node.show, ctx)
      if (visible) {
        // Restore the inline display value if it was set via style
        el.style.display = savedDisplay ?? ''
      } else {
        el.style.display = 'none'
      }
    })
    cleanups.push(cleanup)
  }

  // ─── List rendering (each) with per-item signals ─────────────────────────
  //
  // NOTE: The index `i` passed to renderItem(itemSignal, i) is fixed at
  // creation time and does NOT update on reorder/insert/delete. If you need
  // a reactive index (e.g. row number, aria-posinset), include it in the
  // item data itself rather than relying on the renderItem index parameter.
  //
  // __treo_destroy__ is a hook set by defineComponent() on the TreoNode.
  // When a component-created node is removed from a list, its cleanup
  // callbacks (onMount return, onDestroy, effects) are called via this hook.

  if (node.each && node.item) {
    const keyFn = node.key ?? ((item: any, i: number) => item.id ?? i)
    const anchor = doc.createComment('each')
    el.appendChild(anchor)

    const renderItem: any = node.item

    type Entry = {
      node: HTMLElement | SVGElement
      cleanup: () => void
      sig: Signal<any>
      destroy?: () => void
    }
    const entries = new Map<string | number, Entry>()

    let lastKeys: Array<string | number> = []
    let lastList: any[] = []

    let lastListRef: any[] | null = null

    const cleanup = effect(() => {
      const list = resolve(node.each, ctx) as any[] ?? []

      // ── Identity check: same array reference → skip ──────────────────
      if (list === lastListRef) return
      lastListRef = list

      // ── Fast path: empty list (clear) ────────────────────────────────
      if (list.length === 0 && entries.size > 0) {
        for (const [, entry] of entries) {
          entry.node.remove()
          entry.cleanup()
          entry.destroy?.()
        }
        entries.clear()
        lastKeys = []
        lastList = []
        return
      }

      const newKeys = list.map((item, i) => keyFn(item, i))
      const newKeySet = new Set(newKeys)

      // ── Fast path: O(1) swap detection ────────────────────────────────
      if (lastKeys.length === newKeys.length && newKeys.length >= 2) {
        let diffA = -1, diffB = -1, diffCount = 0
        for (let i = 0; i < newKeys.length; i++) {
          if (newKeys[i] !== lastKeys[i]) {
            diffCount++
            if (diffCount === 1) diffA = i
            else if (diffCount === 2) diffB = i
            else break
          }
        }
        if (diffCount === 2 &&
          newKeys[diffA] === lastKeys[diffB] &&
          newKeys[diffB] === lastKeys[diffA]) {
          const entryA = entries.get(newKeys[diffA])!
          const entryB = entries.get(newKeys[diffB])!
          entryA.sig.set(list[diffA])
          entryB.sig.set(list[diffB])
          const parent = anchor.parentNode
          if (parent) {
            const nextB = entryB.node.nextSibling
            parent.insertBefore(entryB.node, entryA.node)
            parent.insertBefore(entryA.node, nextB)
          }
          lastKeys = newKeys
          lastList = list  // ← FIX: update lastList in swap path too
          return
        }
      }

      // ── Remove stale entries ──────────────────────────────────────────
      for (const [k, entry] of entries) {
        if (!newKeySet.has(k)) {
          entry.node.parentNode?.removeChild(entry.node)
          entry.cleanup()
          entry.destroy?.()
          entries.delete(k)
        }
      }

      // ── Move existing / create new / update data ─────────────────────

      let cursor: Node = anchor
      for (let i = 0; i < list.length; i++) {
        const item = list[i]!
        const k = newKeys[i]!
        let entry = entries.get(k)

        if (entry) {
          if (lastList.length > 0 && item !== lastList[i]) {
            entry.sig.set(item)
          }
          if (entry.node.previousSibling !== cursor) {
            ;(cursor as ChildNode).after(entry.node)
          }
        } else {
          const itemSignal = signal(item)
          const childCleanups: Array<() => void> = []
          const childNode = createNode(renderItem(itemSignal, i), ctx, childCleanups, doc, isSVG)
          entry = {
            node: childNode,
            cleanup: () => childCleanups.forEach(fn => fn()),
            sig: itemSignal,
            // Wire up component destroy hook from the rendered node
            destroy: (childNode as any)[DESTROY_HOOK],
          }
          entries.set(k, entry)
          ;(cursor as ChildNode).after(childNode)
        }
        cursor = entry.node
      }

      lastKeys = newKeys
      lastList = list
    })
    cleanups.push(cleanup)
  }

  // ─── Static children ────────────────────────────────────────────────────

  if (node.children && !node.each) {
    for (const child of node.children) {
      if (child === null || child === false) continue

      if (typeof child === 'string' || typeof child === 'number') {
        el.appendChild(doc.createTextNode(String(child)))
      } else if (typeof child === 'function') {
        const textNode = doc.createTextNode('')
        el.appendChild(textNode)
        cleanups.push(bindReactive(
          child as ReactiveVal<any>,
          ctx,
          value => { textNode.textContent = String(value ?? '') },
        ))
      } else {
        const childEl = createNode(child, ctx, cleanups, doc, svg)
        el.appendChild(childEl)
      }
    }
  }

  // ─── Ref — called AFTER children are populated ──────────────────────────

  if (node.ref) {
    node.ref(el)
  }

  return el
}

// ─── Attribute helper ────────────────────────────────────────────────────────

function applyAttr(el: HTMLElement | SVGElement, name: string, value: any): void {
  // Special handling for form elements
  if (name === 'checked' && el instanceof HTMLInputElement) {
    el.checked = Boolean(value)
    return
  }
  if (name === 'value' && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
    el.value = value === undefined ? '' : String(value)
    return
  }

  // Boolean attributes: false/null/undefined removes the attribute
  if (BOOLEAN_ATTRS.has(name)) {
    if (value === null || value === false || value === undefined) {
      el.removeAttribute(name)
    } else if (value === true) {
      el.setAttribute(name, '')
    } else {
      el.setAttribute(name, String(value))
    }
    return
  }

  // Non-boolean attributes: both true and false are serialized as strings
  // (important for aria-expanded="true"/"false", contenteditable, spellcheck, etc.)
  if (value === null || value === undefined) {
    el.removeAttribute(name)
  } else {
    // true → "true", false → "false", everything else → String(value)
    el.setAttribute(name, String(value))
  }
}

// ─── Style helper ────────────────────────────────────────────────────────────

function applyStyle(el: HTMLElement | SVGElement, prop: string, value: any): void {
  if (value === null || value === undefined || value === false) {
    ;(el as HTMLElement).style.removeProperty(prop)
    return
  }
  if (prop.startsWith('--')) {
    ;(el as HTMLElement).style.setProperty(prop, String(value))
  } else {
    ;(el.style as any)[prop] = String(value)
  }
}