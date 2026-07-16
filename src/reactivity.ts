// ─────────────────────────────────────────────────────────────────────────────
// reactivity.ts
// Push-based signals, lazy computed, microtask-scheduled effects.
// ─────────────────────────────────────────────────────────────────────────────

type Subscriber = () => void
type Dep = Set<Subscriber>

// ─── Tracking context ────────────────────────────────────────────────────────
let activeEffect: ReactiveEffect | null = null

// ─── Scheduler ───────────────────────────────────────────────────────────────
const pendingEffects = new Set<ReactiveEffect>()
let flushScheduled = false
let batchDepth = 0
let isFlushing = false

function scheduleFlush(): void {
    if (batchDepth > 0) return
    // Already inside a flush loop — while (pendingEffects.size > 0) will pick
    // up newly scheduled effects, no need to queue another microtask.
    if (isFlushing) return
    // A microtask is already queued — nothing to do.
    if (flushScheduled) return

    flushScheduled = true
    queueMicrotask(flush)
}

function flush(): void {
    // Reset the queue flag first. If a signal changes during effect execution,
    // scheduleFlush sees flushScheduled = false but isFlushing = true and won't
    // queue a redundant task.
    flushScheduled = false
    isFlushing = true

    try {
        while (pendingEffects.size > 0) {
            const effectsToRun = [...pendingEffects]
            pendingEffects.clear()
            for (const effect of effectsToRun) {
                effect._run()
            }
        }
    } finally {
        isFlushing = false
    }
}

// ─── ReactiveEffect ──────────────────────────────────────────────────────────

class ReactiveEffect {
    private _fn: () => void
    private _onInvalidate: () => void
    private _onError?: (err: unknown) => void
    private _deps = new Set<Dep>()
    private _active = true

    constructor(
        fn: () => void,
        onInvalidate?: () => void,
        immediate = false,
        onError?: (err: unknown) => void,
    ) {
        this._fn = fn
        this._onInvalidate = onInvalidate || (() => {})
        this._onError = onError
        if (immediate) this._run()
    }

    /** Invoked by signals when a tracked dependency changes. */
    _schedule(): void {
        if (!this._active) return
        // Synchronously mark this effect as stale via the invalidate callback.
        this._onInvalidate()
        pendingEffects.add(this)
        scheduleFlush()
    }

    /** Actual effect execution. Re-subscribes to dependencies on each run. */
    _run(): void {
        if (!this._active) return

        pendingEffects.delete(this)
        this._cleanup()

        const prevEffect = activeEffect
        activeEffect = this
        try {
            this._fn()
        } catch (err) {
            // Always log to never silently swallow the problem.
            console.error('[Elestra] Error in reactive effect:', err)

            // Invoke the user-provided error handler if present.
            this._onError?.(err)

            // Note: the effect is NOT disposed here. It stays active but only
            // subscribed to dependencies read before the throw. Full recovery
            // is guaranteed only once the failing data (read before the throw)
            // is corrected.
        } finally {
            activeEffect = prevEffect
        }
    }

    track(dep: Dep): void {
        dep.add(this._boundSchedule)
        this._deps.add(dep)
    }

    private _cleanup(): void {
        for (const dep of this._deps) {
            dep.delete(this._boundSchedule)
        }
        this._deps.clear()
    }

    readonly _boundSchedule = () => this._schedule()

    dispose(): void {
        this._active = false
        this._cleanup()
        pendingEffects.delete(this)
    }
}

// ─── Signal ──────────────────────────────────────────────────────────────────

export interface Signal<T> {
    (): T
    set(value: T): void
    update(fn: (prev: T) => T): void
    peek(): T
}

export function signal<T>(initialValue: T): Signal<T> {
    let _value = initialValue
    const _subscribers: Dep = new Set()

    function notify(): void {
        if (_subscribers.size === 0) return
        // Direct iteration without spread — avoids O(n) allocation.
        // _boundSchedule is idempotent (adds to pendingEffects Set),
        // so double-visits during iteration are harmless.
        for (const sub of _subscribers) {
            sub()
        }
    }

    const sig = function (): T {
        if (activeEffect) {
            activeEffect.track(_subscribers)
        }
        return _value
    } as Signal<T>

    sig.set = (value: T): void => {
        if (Object.is(_value, value)) return
        _value = value
        notify()
    }

    sig.update = (fn: (prev: T) => T): void => {
        sig.set(fn(_value))
    }

    sig.peek = (): T => _value

    return sig
}

// ─── effect ──────────────────────────────────────────────────────────────────

export function effect(fn: () => void): () => void {
    const e = new ReactiveEffect(fn, undefined, true)
    return () => e.dispose()
}

// ─── computed ─────────────────────────────────────────────────────────────────

export interface Computed<T> {
    (): T
    dispose(): void
}

export function computed<T>(fn: () => T): Computed<T> {
    let _cachedValue!: T
    // Needed to avoid notifying subscribers during the initial graph build.
    let _hasValue = false
    let _dirty = true
    const _subscribers: Dep = new Set()

    const e = new ReactiveEffect(
        () => {
            const newValue = fn()
            // Notify only when the value actually changed and this is not the
            // initial computation.
            if (!_hasValue || !Object.is(newValue, _cachedValue)) {
                const isUpdate = _hasValue
                _hasValue = true
                _cachedValue = newValue

                if (isUpdate) {
                    for (const sub of _subscribers) sub()
                }
            }
            _dirty = false
        },
        () => {
            // Called synchronously by _schedule() to mark the cached value stale.
            _dirty = true
        },
        false,
    )

    const getter = function (): T {
        if (activeEffect) {
            activeEffect.track(_subscribers)
        }

        if (_dirty) {
            e._run()
        }

        return _cachedValue
    } as Computed<T>

    getter.dispose = () => e.dispose()

    return getter
}

// ─── watch ───────────────────────────────────────────────────────────────────

export interface WatchOptions {
    immediate?: boolean
}

export function watch<T>(
    source: () => T,
    callback: (newValue: T, oldValue: T | undefined) => void,
    options: WatchOptions = {},
): () => void {
    let oldValue: T | undefined = undefined
    let isFirst = true

    const e = new ReactiveEffect(() => {
        const newValue = source()
        if (isFirst) {
            if (options.immediate) callback(newValue, undefined)
            oldValue = newValue
            isFirst = false
            return
        }
        if (!Object.is(newValue, oldValue)) {
            const prev = oldValue
            oldValue = newValue
            callback(newValue, prev)
        }
    }, undefined, true)

    return () => e.dispose()
}

// ─── batch ───────────────────────────────────────────────────────────────────

export function batch(fn: () => void): void {
    batchDepth++
    try {
        fn()
    } finally {
        batchDepth--
        if (batchDepth === 0) {
            flush()
        }
    }
}

// ─── untrack ─────────────────────────────────────────────────────────────────

export function untrack<T>(fn: () => T): T {
    const prevEffect = activeEffect
    activeEffect = null
    try {
        return fn()
    } finally {
        activeEffect = prevEffect
    }
}