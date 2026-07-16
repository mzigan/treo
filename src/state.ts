// ─────────────────────────────────────────────────────────────────────────────
// state.ts — StateStore: fine-grained reactive state with path bindings
//
// Built on top of elestra/reactivity (signal, effect, batch).
// Each top-level key gets its own signal → fine-grained updates.
// ─────────────────────────────────────────────────────────────────────────────

import { signal, type Signal } from './reactivity'

/**
 * Get a value at a dot-notation path.
 *   getPath({ a: { b: 1 } }, 'a.b') → 1
 *   getPath({ arr: [{ x: 5 }] }, 'arr.0.x') → 5
 */
export function getPath(obj: any, path: string): any {
  const parts = path.split('.')
  let current = obj
  for (const part of parts) {
    if (current == null) return undefined
    current = current[part]
  }
  return current
}

/**
 * Set a value at a dot-notation path (immutable update).
 *   setPath({ a: { b: 1 } }, 'a.b', 2) → { a: { b: 2 } }
 */
export function setPath<T extends object>(obj: T, path: string, value: any): T {
  const parts = path.split('.')
  if (parts.length === 1) {
    return { ...obj, [parts[0]!]: value }
  }
  const head = parts[0]!
  const rest = parts.slice(1).join('.')
  const current = (obj as any)[head]
  return {
    ...obj,
    [head]: setPath(current ?? {}, rest, value),
  }
}

/**
 * Reactive state store with fine-grained path bindings.
 *
 * Each top-level property gets its own signal, so changing one property
 * only triggers effects that read that specific property.
 *
 * @example
 * const state = new StateStore({ count: 0, name: 'World' })
 *
 * // Read reactively (inside an effect)
 * state.get('count')()  // → 0, subscribes to 'count' signal only
 *
 * // Write — only 'count' effects re-run
 * state.set('count', 5)
 *
 * // Serialize for server transfer
 * state.toJSON()  // → { count: 5, name: 'World' }
 */
export class StateStore<T extends Record<string, any>> {
  private _root: Signal<T>
  private _fields = new Map<string, Signal<any>>()

  constructor(initial: T) {
    this._root = signal(initial)

    // Create a signal for each top-level key → fine-grained updates
    for (const key of Object.keys(initial)) {
      this._fields.set(key, signal(initial[key]))
    }
  }

  /** Read the root signal (subscribes to ALL changes) */
  root(): Signal<T> {
    return this._root
  }

  /** Read a top-level field as a signal (fine-grained subscription) */
  get<K extends keyof T>(key: K): Signal<T[K]> {
    const sig = this._fields.get(key as string)
    if (!sig) throw new Error(`StateStore: key "${String(key)}" not found`)
    return sig as Signal<T[K]>
  }

  /**
   * Read a value at a dot-notation path (reactive).
   * Uses the root signal — subscribes to all changes.
   */
  read(path: string): any {
    return getPath(this._root(), path)
  }

  /**
   * Read a value at a dot-notation path (non-reactive peek).
   */
  peek(path: string): any {
    return getPath(this._root.peek(), path)
  }

  /**
   * Set a top-level field. Updates both the field signal and the root.
   * Only the field's subscribers are notified (fine-grained).
   */
  set<K extends keyof T>(key: K, value: T[K]): void {
    this._fields.get(key as string)?.set(value)
    this._root.update((s: T) => ({ ...s, [key]: value }))
  }

  /**
   * Update a top-level field via a function.
   */
  update<K extends keyof T>(key: K, fn: (prev: T[K]) => T[K]): void {
    const sig = this._fields.get(key as string)
    if (!sig) throw new Error(`StateStore: key "${String(key)}" not found`)
    sig.update(fn)
    this._root.update((s: T) => ({ ...s, [key]: sig.peek() }))
  }

  /**
   * Set a value at a dot-notation path.
   * Uses the root signal — triggers all subscribers.
   */
  setPath(path: string, value: any): void {
    const next = setPath(this._root.peek(), path, value)
    this._root.set(next)
  }

  /** Serialize to plain object for JSON transfer */
  toJSON(): T {
    return this._root.peek()
  }
}