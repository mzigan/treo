// ─────────────────────────────────────────────────────────────────────────────
// types.ts — Treo node definition
//
// A TreoNode is a plain object describing a DOM element.
// It is fully serializable (JSON.stringify works) when no functions are used.
//
// API convention (prevents "frozen snapshot" bug):
//   text: () => count()           — reactive getter (subscribes to signals)
//   text: { bind: 'count' }       — path binding (serializable reactivity)
//   textStatic: 'Hello'           — static (set once, never updates)
//
// Passing a plain value to `text` is a TYPE ERROR.
// This prevents the bug where state().name is used without a getter wrapper
// and silently never updates.
// ─────────────────────────────────────────────────────────────────────────────

import type { StateStore } from './state'

/** A path binding — serializable reactive reference */
export interface PathBind {
  /** Dot-notation path into the state object, e.g. 'user.name' or 'todos.0.text' */
  bind: string
}

/** Reactive value: getter function or path binding (NO plain values!) */
export type Reactive<T = string> = (() => T) | PathBind

/** Event handler map */
export type TreoEvents = {
  onclick?: (e: MouseEvent) => void
  oninput?: (e: InputEvent) => void
  onchange?: (e: Event) => void
  onsubmit?: (e: SubmitEvent) => void
  onkeydown?: (e: KeyboardEvent) => void
  onkeyup?: (e: KeyboardEvent) => void
  onkeypress?: (e: KeyboardEvent) => void
  onmousedown?: (e: MouseEvent) => void
  onmouseup?: (e: MouseEvent) => void
  onmousemove?: (e: MouseEvent) => void
  onmouseenter?: (e: MouseEvent) => void
  onmouseleave?: (e: MouseEvent) => void
  ondblclick?: (e: MouseEvent) => void
  onfocus?: (e: FocusEvent) => void
  onblur?: (e: FocusEvent) => void
  onscroll?: (e: Event) => void
  onwheel?: (e: WheelEvent) => void
  onpointerdown?: (e: PointerEvent) => void
  onpointermove?: (e: PointerEvent) => void
  onpointerup?: (e: PointerEvent) => void
  ondragstart?: (e: DragEvent) => void
  ondrag?: (e: DragEvent) => void
  ondragend?: (e: DragEvent) => void
  ondrop?: (e: DragEvent) => void
  oncontextmenu?: (e: MouseEvent) => void
}

/** A Treo tree node — describes one DOM element */
export interface TreoNode {
  /** HTML tag name: 'div', 'span', 'input', etc. */
  tag: string

  // ─── Text ─────────────────────────────────────────────────────────────
  /** Reactive text — getter or path binding. Use textStatic for plain values. */
  text?: Reactive<string | number>
  /** Static text — set once, never updates. */
  textStatic?: string | number

  // ─── Class ────────────────────────────────────────────────────────────
  /** Reactive class string — getter or path binding. */
  class?: string | Reactive<string> | Record<string, boolean | Reactive<boolean>>

  // ─── Attributes ───────────────────────────────────────────────────────
  attrs?: Record<string, ReactiveVal<string | number | boolean>>

  // ─── Inline styles ────────────────────────────────────────────────────
  style?: Record<string, ReactiveVal<string>>

  // ─── Event handlers ───────────────────────────────────────────────────
  events?: TreoEvents

  // ─── Children ─────────────────────────────────────────────────────────
  children?: (TreoNode | string | number | null | false | (() => string | number))[]

  // ─── List rendering ───────────────────────────────────────────────────
  each?: Reactive<any[]>
  key?: (item: any, index: number) => string | number
  item?: any

  // ─── Conditional rendering ────────────────────────────────────────────
  show?: Reactive<boolean>
  showStatic?: boolean

  // ─── Reference ────────────────────────────────────────────────────────
  ref?: (el: HTMLElement | SVGElement) => void

  // ─── data-* attributes ────────────────────────────────────────────────
  data?: Record<string, ReactiveVal<string>>

  // ─── Scoped CSS ───────────────────────────────────────────────────────
  /** Scoped CSS styles — selectors are prefixed with a unique class for isolation */
  scopedStyle?: Record<string, string>
}

/** Per-field reactive or static value */
export type ReactiveVal<T = string> = T | Reactive<T>

/** @deprecated Use Reactive<T> instead. */
export type MaybeReactive<T = string> = ReactiveVal<T>

/** Render context — passed to render() */
export interface RenderContext {
  state?: StateStore<any>
  actions?: Record<string, (...args: any[]) => void>
}