// ─────────────────────────────────────────────────────────────────────────────
// router.ts — Client-side router for Treo
// Based on Elestra router, adapted for TreoNode.
//
// Features: hash & history mode · nested routes · guards · redirects
// ─────────────────────────────────────────────────────────────────────────────

import { signal, effect, type Signal } from './reactivity'
import { h } from './h'
import type { TreoNode } from './types'

// ─── Types ───────────────────────────────────────────────────────────────────

export type RouteParams = Record<string, string>
export type RouteQuery = Record<string, string>

export interface RouteLocation {
  path: string
  params: RouteParams
  query: RouteQuery
  hash: string
  matched: RouteRecord[]
  meta: RouteMeta
}

export type RouteMeta = Record<string, unknown>

export interface RouteRecord {
  path: string
  /** Component factory — receives params & returns a TreoNode */
  component?: (props?: any) => TreoNode
  children?: RouteRecord[]
  meta?: RouteMeta
  redirect?: string | ((to: RouteLocation) => string)
  beforeEnter?: NavigationGuard
  name?: string
}

export type NavigationGuard = (
  to: RouteLocation,
  from: RouteLocation | null,
) => boolean | string | void | Promise<boolean | string | void>

export type RawLocation =
  | string
  | { path: string; query?: RouteQuery; hash?: string }
  | { name: string; params?: RouteParams; query?: RouteQuery; hash?: string }

// ─── Path matching (from Elestra) ────────────────────────────────────────────

interface MatchResult {
  params: RouteParams
  matched: RouteRecord[]
}

function pathToRegex(pattern: string): {
  regex: RegExp
  prefix: RegExp
  keys: string[]
} {
  const keys: string[] = []
  const src = pattern
    .replace(/\//g, '\\/')
    .replace(/\\\/:(\w+)(\*)?(\?)?/g, (_, key, star, opt) => {
      keys.push(key)
      if (star) return '\\/(.*?)'
      if (opt) return '(?:\\/([^\\/]*))?'
      return '\\/([^\\/]+)'
    })
  return {
    regex: new RegExp(`^${src}\\/?$`),
    prefix:
      pattern === '/'
        ? new RegExp('^\\/[^/]')
        : new RegExp(`^${src}\\/`),
    keys,
  }
}

function matchRoute(
  path: string,
  routes: RouteRecord[],
  parent: RouteRecord[] = [],
): MatchResult | null {
  for (const route of routes) {
    const fullPattern =
      parent.length > 0
        ? joinPaths(parent.at(-1)!.path, route.path)
        : route.path

    const { regex, prefix, keys } = pathToRegex(fullPattern)
    const match = path.match(regex)
    const matched = [...parent, route]

    if (match) {
      if (route.children?.length) {
        const child = matchRoute(path, route.children, matched)
        if (child) return child
      }
      const params: RouteParams = {}
      keys.forEach((k, i) => {
        const value = match[i + 1]
        if (value !== undefined) params[k] = decodeURIComponent(value)
      })
      return { params, matched }
    }

    if (route.children?.length && prefix.test(path)) {
      const child = matchRoute(path, route.children, matched)
      if (child) return child
    }
  }
  return null
}

function joinPaths(a: string, b: string): string {
  return `${a.replace(/\/$/, '')}/${b.replace(/^\//, '')}`
}

// ─── URL helpers ──────────────────────────────────────────────────────────────

function parseSearch(search: string): RouteQuery {
  const q: RouteQuery = {}
  new URLSearchParams(search).forEach((v, k) => { q[k] = v })
  return q
}

function buildSearch(query: RouteQuery): string {
  const p = new URLSearchParams(query)
  const s = p.toString()
  return s ? `?${s}` : ''
}

function getCurrentPath(mode: 'hash' | 'history'): string {
  if (typeof window === 'undefined') return '/'
  if (mode === 'hash') {
    return decodeURIComponent(window.location.hash.slice(1) || '/')
  }
  return decodeURIComponent(window.location.pathname)
}

function getCurrentQuery(): RouteQuery {
  if (typeof window === 'undefined') return {}
  return parseSearch(window.location.search)
}

function getCurrentHash(): string {
  if (typeof window === 'undefined') return ''
  return window.location.hash
}

// ─── Router ───────────────────────────────────────────────────────────────────

export interface RouterOptions {
  routes: RouteRecord[]
  mode?: 'hash' | 'history'
  beforeEach?: NavigationGuard
  afterEach?: (to: RouteLocation, from: RouteLocation | null) => void
}

export interface Router {
  readonly current: Signal<RouteLocation>
  push(to: RawLocation): Promise<void>
  replace(to: RawLocation): Promise<void>
  go(delta: number): void
  back(): void
  forward(): void
  resolve(to: RawLocation): (RouteLocation & { href: string }) | null
  beforeEach(guard: NavigationGuard): () => void
  afterEach(hook: (to: RouteLocation, from: RouteLocation | null) => void): () => void
  destroy(): void
}

const NOT_FOUND_LOCATION: RouteLocation = {
  path: '/404',
  params: {},
  query: {},
  hash: '',
  matched: [],
  meta: {},
}

export function createRouter(options: RouterOptions): Router {
  const mode = options.mode ?? 'history'

  const beforeEachGuards: NavigationGuard[] = options.beforeEach ? [options.beforeEach] : []
  const afterEachHooks: Array<(to: RouteLocation, from: RouteLocation | null) => void> =
    options.afterEach ? [options.afterEach] : []

  // Build name map
  const nameMap = new Map<string, RouteRecord>()
  function indexRoutes(routes: RouteRecord[]) {
    for (const r of routes) {
      if (r.name) nameMap.set(r.name, r)
      if (r.children) indexRoutes(r.children)
    }
  }
  indexRoutes(options.routes)

  function buildHref(path: string, query: RouteQuery, hash: string): string {
    const search = buildSearch(query)
    if (mode === 'hash') {
      return `${window.location.pathname}${search}#${path}${hash}`
    }
    return `${path}${search}${hash}`
  }

  function rawToPath(to: RawLocation): { path: string; query: RouteQuery; hash: string } {
    if (typeof to === 'string') {
      if (to.startsWith('#')) {
        return { path: getCurrentPath(mode), query: getCurrentQuery(), hash: to }
      }
      const url = new URL(to, 'http://x')
      return { path: url.pathname, query: parseSearch(url.search), hash: url.hash }
    }
    if ('name' in to) {
      const record = nameMap.get(to.name)
      if (!record) throw new Error(`router: no route named "${to.name}"`)
      let path = record.path
      for (const [k, v] of Object.entries(to.params ?? {})) {
        path = path.replace(`:${k}`, encodeURIComponent(v))
      }
      return { path, query: to.query ?? {}, hash: to.hash ?? '' }
    }
    return { path: to.path, query: to.query ?? {}, hash: to.hash ?? '' }
  }

  function resolveLocation(path: string, query: RouteQuery, hash: string, redirectCount = 0): RouteLocation {
    if (redirectCount > 10) {
      console.error('Router: Infinite redirect detected')
      return { ...NOT_FOUND_LOCATION, path, query, hash }
    }

    const match = matchRoute(path, options.routes)
    if (!match) return { ...NOT_FOUND_LOCATION, path, query, hash }

    const record = match.matched.at(-1)!

    if (record.redirect) {
      const target =
        typeof record.redirect === 'function'
          ? record.redirect({ path, params: match.params, query, hash, matched: match.matched, meta: record.meta ?? {} })
          : record.redirect
      const next = rawToPath(target)
      const resolved = resolveLocation(next.path, next.query, next.hash, redirectCount + 1)
      ;(resolved as any).__redirect = true
      return resolved
    }

    return {
      path,
      params: match.params,
      query,
      hash,
      matched: match.matched,
      meta: record.meta ?? {},
    }
  }

  // Initial route
  const initialPath = getCurrentPath(mode)
  const initialQuery = getCurrentQuery()
  const initialHash = getCurrentHash()
  const initialRoute = resolveLocation(initialPath, initialQuery, initialHash)

  const current = signal<RouteLocation>(initialRoute)
  let fromRoute: RouteLocation | null = null

  // Navigation
  async function navigate(to: RawLocation, replace: boolean): Promise<void> {
    const { path, query, hash } = rawToPath(to)
    const resolved = resolveLocation(path, query, hash)

    const useReplace = replace || !!(resolved as any).__redirect

    // Run global guards
    for (const guard of beforeEachGuards) {
      const result = await guard(resolved, current.peek())
      if (result === false) return
      if (typeof result === 'string') return navigate(result, useReplace)
    }

    // Run route-level guard
    const record = resolved.matched.at(-1)
    if (record?.beforeEnter) {
      const result = await record.beforeEnter(resolved, current.peek())
      if (result === false) return
      if (typeof result === 'string') return navigate(result, useReplace)
    }

    fromRoute = current.peek()

    const url = buildHref(path, query, hash)

    if (useReplace) {
      window.history.replaceState({ path, query, hash }, '', url)
    } else {
      window.history.pushState({ path, query, hash }, '', url)
    }

    current.set(resolved)

    for (const hook of afterEachHooks) hook(resolved, fromRoute)
  }

  // DOM listeners
  const listenerCleanups: Array<() => void> = []

  const onPopState = (): void => {
    const path = getCurrentPath(mode)
    const query = getCurrentQuery()
    const hash = getCurrentHash()
    fromRoute = current.peek()
    current.set(resolveLocation(path, query, hash))
  }

  const onClick = (e: MouseEvent): void => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    const anchor = (e.target as Element).closest('a')
    if (!anchor) return
    const target = anchor.getAttribute('target')
    if (target && target !== '_self') return
    const href = anchor.getAttribute('href')
    if (!href || href.startsWith('http') || href.startsWith('//')) return
    e.preventDefault()
    navigate(href, false)
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', onPopState)
    listenerCleanups.push(() => window.removeEventListener('popstate', onPopState))

    if (mode === 'history') {
      document.addEventListener('click', onClick)
      listenerCleanups.push(() => document.removeEventListener('click', onClick))
    }
  }

  const router: Router = {
    current,
    push: (to) => navigate(to, false),
    replace: (to) => navigate(to, true),
    go: (delta) => window.history.go(delta),
    back: () => window.history.go(-1),
    forward: () => window.history.go(1),

    resolve(to) {
      try {
        const { path, query, hash } = rawToPath(to)
        const location = resolveLocation(path, query, hash)
        if (!location) return null
        return { ...location, href: buildHref(path, query, hash) }
      } catch {
        return null
      }
    },

    beforeEach(guard) {
      beforeEachGuards.push(guard)
      return () => {
        const i = beforeEachGuards.indexOf(guard)
        if (i !== -1) beforeEachGuards.splice(i, 1)
      }
    },

    afterEach(hook) {
      afterEachHooks.push(hook)
      return () => {
        const i = afterEachHooks.indexOf(hook)
        if (i !== -1) afterEachHooks.splice(i, 1)
      }
    },

    destroy() {
      for (const cleanup of listenerCleanups) cleanup()
      listenerCleanups.length = 0
    },
  }

  return router
}

// ─── RouterView — TreoNode version ────────────────────────────────────────────

/**
 * Renders the component matched by the current route.
 * Reactive — updates when route changes.
 *
 * Uses `each` with route.path as key: when route changes,
 * the old component is destroyed and the new one is created.
 *
 * @example
 * const router = createRouter({ routes })
 * render(
 *   h('div', RouterView({ router })),
 *   '#app',
 * )
 */
export function RouterView(props: { router: Router }): TreoNode {
  const { router } = props

  return {
    tag: 'div',
    class: 'router-view',
    // each with reactive getter — re-renders when route changes
    each: (() => {
      // Wrap current route in array; render.ts reads this inside effect
      const route = router.current()
      return [route]
    }) as any,
    // Use route.path as key — when path changes, component is recreated
    key: (item: RouteLocation) => item.path,
    item: (routeSig: any) => {
      const route = typeof routeSig === 'function' ? routeSig() : routeSig
      const record = route.matched.at(-1)

      if (!record?.component) {
        return { tag: 'div', textStatic: '404 — Not Found' }
      }

      return record.component({
        params: route.params,
        query: route.query,
        meta: route.meta,
      })
    },
  } as any
}

// ─── RouterLink — TreoNode version ────────────────────────────────────────────

export interface RouterLinkProps {
  to: RawLocation
  text: string
  router: Router
  class?: string
  activeClass?: string
}

/**
 * Declarative navigation link with reactive active class.
 *
 * @example
 * RouterLink({ to: '/about', text: 'About', router })
 */
export function RouterLink(props: RouterLinkProps): TreoNode {
  const { router } = props
  const activeClass = props.activeClass ?? 'router-link-active'

  // Resolve href
  const resolved = router.resolve(props.to)
  const href = resolved?.href ?? (typeof props.to === 'string' ? props.to : '/')

  return {
    tag: 'a',
    class: {
      [props.class ?? 'router-link']: true,
      [activeClass]: () => {
        const current = router.current()
        const targetRecord = resolved?.matched.at(-1)
        return targetRecord ? current.matched.some(r => r === targetRecord) : false
      },
    },
    attrs: { href },
    events: {
      onclick: (e: MouseEvent) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        router.push(props.to)
      },
    },
    textStatic: props.text,
  }
}