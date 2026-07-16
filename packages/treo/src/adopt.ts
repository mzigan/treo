// ─────────────────────────────────────────────────────────────────────────────
// adopt.ts — Progressive Enhancement: make existing HTML reactive
//
//   <!-- Server-rendered HTML: -->
//   <div id="app">
//     <span data-text="count">0</span>
//     <button data-action="increment">+</button>
//     <button data-action="decrement">−</button>
//     <input data-model="name" type="text" />
//     <p>Hello, <span data-text="name"></span>!</p>
//   </div>
//
//   <script>
//   treo.adopt('#app', {
//     state: new StateStore({ count: 0, name: 'World' }),
//     actions: {
//       increment: (state) => state.set('count', state.peek('count') + 1),
//       decrement: (state) => state.set('count', state.peek('count') - 1),
//     },
//   })
//   </script>
//
// No DOM recreation — existing elements become reactive via data-* attributes.
// ─────────────────────────────────────────────────────────────────────────────

import { effect } from './reactivity'
import type { StateStore } from './state'

export interface AdoptOptions {
  /** State store for data-text, data-model bindings */
  state?: StateStore<any>
  /** Action handlers for data-action attributes */
  actions?: Record<string, (state: StateStore<any>, el: Element, e: Event) => void>
}

// ─── Adopt ───────────────────────────────────────────────────────────────────

/**
 * Make existing server-rendered HTML reactive.
 * Scans for data-* attributes and binds them to state/actions.
 *
 * Supported attributes:
 *   data-text="path"     — reactive text content (StateStore path binding)
 *   data-model="path"    — two-way binding for input/textarea
 *   data-show="path"     — reactive visibility (truthy = visible)
 *   data-class="path:className" — toggle class based on state
 *   data-action="name"   — event handler from actions map
 *   data-attr="name:path" — reactive attribute
 *
 * @example
 * adopt('#app', {
 *   state: new StateStore({ count: 0 }),
 *   actions: { increment: (s) => s.set('count', s.peek('count') + 1) },
 * })
 */
export function adopt(
  selector: string | HTMLElement,
  options: AdoptOptions,
): () => void {
  const root = typeof selector === 'string'
    ? document.querySelector<HTMLElement>(selector)
    : selector

  if (!root) throw new Error(`Treo adopt: element "${selector}" not found`)

  const { state, actions } = options
  const cleanups: Array<() => void> = []

  // Find all elements with data-* attributes
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>('[data-text],[data-model],[data-show],[data-class],[data-action],[data-attr]'))]

  for (const el of elements) {
    // ─── data-text — reactive text ─────────────────────────────────────────
    const textPath = el.dataset.text
    if (textPath && state) {
      const cleanup = effect(() => {
        el.textContent = String(state.read(textPath))
      })
      cleanups.push(cleanup)
    }

    // ─── data-model — two-way input binding ─────────────────────────────────
    const modelPath = el.dataset.model
    if (modelPath && state) {
      const input = el as HTMLInputElement
      // state → input
      const cleanup1 = effect(() => {
        const val = state.read(modelPath)
        if (input.value !== String(val)) input.value = String(val)
      })
      cleanups.push(cleanup1)
      // input → state
      const handler = () => state.setPath(modelPath, input.value)
      input.addEventListener('input', handler)
      cleanups.push(() => input.removeEventListener('input', handler))
    }

    // ─── data-show — reactive visibility ────────────────────────────────────
    const showPath = el.dataset.show
    if (showPath && state) {
      const cleanup = effect(() => {
        el.style.display = state.read(showPath) ? '' : 'none'
      })
      cleanups.push(cleanup)
    }

    // ─── data-class="path:className" — toggle class ─────────────────────────
    const classBinding = el.dataset.class
    if (classBinding && state) {
      const [path, className] = classBinding.split(':')
      if (path && className) {
        const cleanup = effect(() => {
          el.classList.toggle(className, Boolean(state.read(path)))
        })
        cleanups.push(cleanup)
      }
    }

    // ─── data-action — event handler ────────────────────────────────────────
    const actionName = el.dataset.action
    if (actionName && actions) {
      const handler = actions[actionName]
      if (handler) {
        const listener = (e: Event) => handler(state!, el, e)
        el.addEventListener('click', listener)
        cleanups.push(() => el.removeEventListener('click', listener))
      }
    }

    // ─── data-attr="name:path" — reactive attribute ─────────────────────────
    const attrBinding = el.dataset.attr
    if (attrBinding && state) {
      // Support multiple: "disabled:isDisabled,href:url"
      for (const part of attrBinding.split(',')) {
        const [attrName, path] = part.trim().split(':')
        if (attrName && path) {
          const cleanup = effect(() => {
            const val = state.read(path)
            if (val === false || val === null || val === undefined) {
              el.removeAttribute(attrName)
            } else {
              el.setAttribute(attrName, String(val))
            }
          })
          cleanups.push(cleanup)
        }
      }
    }
  }

  // Return cleanup function
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}

// ─── adoptEl — точечный adopt одного элемента ────────────────────────────────

/**
 * Adopt a single existing DOM element for targeted reactive binding.
 * Returns a chainable API similar to Elestra's adopt().
 *
 * @example
 * adoptEl('#counter')
 *   .text(() => String(count()))
 *   .show(() => count() > 0)
 *
 * adoptEl('#name-input')
 *   .model(name)         // two-way binding with signal
 *   .attr('placeholder', () => name() ? '' : 'Enter name')
 */
export function adoptEl(selectorOrNode: string | HTMLElement): AdoptedElement {
  const el = typeof selectorOrNode === 'string'
    ? document.querySelector<HTMLElement>(selectorOrNode)
    : selectorOrNode

  if (!el) throw new Error(`Treo adoptEl: element "${selectorOrNode}" not found`)

  return new AdoptedElement(el)
}

/** Chainable wrapper for a single adopted DOM element */
export class AdoptedElement {
  private cleanups: Array<() => void> = []

  constructor(private el: HTMLElement) {}

  /** Reactive text content */
  text(getter: () => string | number): this {
    const cleanup = effect(() => {
      this.el.textContent = String(getter())
    })
    this.cleanups.push(cleanup)
    return this
  }

  /** Reactive visibility */
  show(getter: () => boolean): this {
    const cleanup = effect(() => {
      this.el.style.display = getter() ? '' : 'none'
    })
    this.cleanups.push(cleanup)
    return this
  }

  /** Toggle a class reactively */
  class(className: string, getter: () => boolean): this {
    const cleanup = effect(() => {
      this.el.classList.toggle(className, getter())
    })
    this.cleanups.push(cleanup)
    return this
  }

  /** Set a static class */
  classStatic(className: string): this {
    this.el.classList.add(className)
    return this
  }

  /** Reactive attribute */
  attr(name: string, getter: () => string | number | boolean): this {
    const cleanup = effect(() => {
      const val = getter()
      if (val === false || val === null || val === undefined) {
        this.el.removeAttribute(name)
      } else if (val === true) {
        this.el.setAttribute(name, '')
      } else {
        this.el.setAttribute(name, String(val))
      }
    })
    this.cleanups.push(cleanup)
    return this
  }

  /** Two-way binding with a signal */
  model(sig: { (): string; set: (v: string) => void }): this {
    const input = this.el as HTMLInputElement
    const cleanup1 = effect(() => {
      const val = sig()
      if (input.value !== val) input.value = val
    })
    this.cleanups.push(cleanup1)
    const handler = () => sig.set(input.value)
    input.addEventListener('input', handler)
    this.cleanups.push(() => input.removeEventListener('input', handler))
    return this
  }

  /** Event listener */
  on(event: string, handler: (e: Event) => void): this {
    this.el.addEventListener(event, handler)
    this.cleanups.push(() => this.el.removeEventListener(event, handler))
    return this
  }

  /** Cleanup all bindings */
  destroy(): void {
    for (const cleanup of this.cleanups) cleanup()
    this.cleanups = []
  }
}
