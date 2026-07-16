// ─────────────────────────────────────────────────────────────────────────────
// component.ts — Lightweight component system for Treo
//
//   const Counter = defineComponent((props) => {
//     const count = signal(props.start)
//     onMount(() => console.log('Counter mounted'))
//     onDestroy(() => console.log('Counter destroyed'))
//     return h('button', { events: { onclick: () => count.set(count.peek() + 1) } }, () => `Clicks: ${count()}`)
//   })
//
//   // Usage: pass to h() as a child or use directly
//   render(h('div', Counter({ start: 0 })), '#app')
// ─────────────────────────────────────────────────────────────────────────────

import { effect } from './reactivity'
import type { TreoNode } from './types'
import { DESTROY_HOOK } from './render'

// ─── Component context ─────────────────────────────────────────────────────

interface ComponentContext {
  cleanups: Array<() => void>
  provisions: Map<string | symbol, any>
}

const contextStack: ComponentContext[] = []

function getCurrentContext(): ComponentContext | null {
  return contextStack.at(-1) ?? null
}

// ─── Lifecycle hooks ────────────────────────────────────────────────────────

/**
 * Register a cleanup callback (runs when component is destroyed).
 * Also returned cleanup from the callback is registered.
 *
 * @example
 * onMount(() => {
 *   const id = setInterval(tick, 1000)
 *   return () => clearInterval(id)  // auto-cleanup
 * })
 */
export function onMount(fn: () => void | (() => void)): void {
  const ctx = getCurrentContext()
  if (!ctx) {
    // No component context — run immediately
    const cleanup = fn()
    return
  }
  // Defer to next microtask so DOM is ready
  queueMicrotask(() => {
    const cleanup = fn()
    if (typeof cleanup === 'function') {
      ctx.cleanups.push(cleanup)
    }
  })
}

/**
 * Register a cleanup callback that runs when the component is destroyed.
 *
 * @example
 * onDestroy(() => socket.close())
 */
export function onDestroy(fn: () => void): void {
  const ctx = getCurrentContext()
  if (!ctx) return
  ctx.cleanups.push(fn)
}

/**
 * Register a scoped reactive effect. Auto-disposed on destroy.
 *
 * @example
 * useEffect(() => {
 *   document.title = `Count: ${count()}`
 * })
 */
export function useEffect(fn: () => void): void {
  const ctx = getCurrentContext()
  if (!ctx) {
    effect(fn)
    return
  }
  const cleanup = effect(fn)
  ctx.cleanups.push(cleanup)
}

// ─── Dependency Injection ───────────────────────────────────────────────────

export type InjectionKey<T> = symbol & { __type: T }

export function injectionKey<T>(description?: string): InjectionKey<T> {
  return Symbol(description) as InjectionKey<T>
}

/**
 * Provide a value to descendant components.
 *
 * @example
 * provide(THEME_KEY, 'dark')
 */
export function provide<T>(key: InjectionKey<T> | string, value: T): void {
  const ctx = getCurrentContext()
  if (!ctx) throw new Error('[Treo] provide() must be called inside defineComponent')
  ctx.provisions.set(key, value)
}

/**
 * Inject a value provided by an ancestor component.
 *
 * @example
 * const theme = inject(THEME_KEY, 'light')
 */
export function inject<T>(key: InjectionKey<T> | string): T
export function inject<T>(key: InjectionKey<T> | string, fallback: T): T
export function inject<T>(key: InjectionKey<T> | string, fallback?: T): T {
  for (let i = contextStack.length - 1; i >= 0; i--) {
    const ctx = contextStack[i]!
    if (ctx.provisions.has(key)) return ctx.provisions.get(key)
  }
  if (fallback !== undefined) return fallback
  throw new Error(`[Treo] inject: no value provided for key "${String(key)}"`)
}

// ─── Scheduler (post-flush effects) ──────────────────────────────────────────

/**
 * Schedule a callback to run after all synchronous effects have flushed.
 * Use for DOM-dependent side effects like focus(), scrollIntoView(), etc.
 *
 * @example
 * effect(() => {
 *   if (isOpen()) {
 *     afterUpdate(() => modalInput.focus())  // DOM already updated
 *   }
 * })
 */
export function afterUpdate(fn: () => void): void {
  queueMicrotask(fn)
}

/**
 * Returns a promise that resolves after the current batch of effects completes.
 *
 * @example
 * state.set('count', 5)
 * await nextTick()  // wait for DOM to update
 * console.log(el.textContent)  // '5'
 */
export function nextTick(): Promise<void> {
  return Promise.resolve()
}

// ─── defineComponent ────────────────────────────────────────────────────────

export type ComponentProps = Record<string, any>
export type SetupFn<P> = (props: P) => TreoNode

/**
 * Define a reusable component with lifecycle hooks.
 *
 * Returns a function that creates a TreoNode with a component context.
 * The context provides onMount, onDestroy, useEffect, provide, inject.
 *
 * @example
 * const Counter = defineComponent((props: { start: number }) => {
 *   const count = signal(props.start)
 *
 *   onMount(() => console.log('mounted'))
 *   onDestroy(() => console.log('destroyed'))
 *
 *   return h('button',
 *     { events: { onclick: () => count.set(count.peek() + 1) } },
 *     () => `Count: ${count()}`,
 *   )
 * })
 *
 * // Usage — call like a function, returns TreoNode:
 * render(h('div', Counter({ start: 0 })), '#app')
 */
export function defineComponent<P extends ComponentProps = {}>(
  setup: SetupFn<P>,
): (props?: P) => TreoNode {
  return function createComponent(props?: P): TreoNode {
    const ctx: ComponentContext = {
      cleanups: [],
      provisions: new Map(),
    }

    // Run setup with context active
    contextStack.push(ctx)
    let node: TreoNode
    try {
      node = setup(props ?? ({} as P))
    } finally {
      contextStack.pop()
    }

    // Attach cleanups to the node via a Symbol property
    // render() will call DESTROY_HOOK when the node is removed from each
    const treoNode = node as TreoNode & { [DESTROY_HOOK]?: () => void }
    treoNode[DESTROY_HOOK] = () => {
      for (const cleanup of ctx.cleanups) {
        try { cleanup() } catch (e) { console.error('[Treo] cleanup error:', e) }
      }
      ctx.cleanups.length = 0
      ctx.provisions.clear()
    }

    return treoNode
  }
}