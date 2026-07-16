// ─────────────────────────────────────────────────────────────────────────────
// app.ts — Lightweight App instance for Treo
//
// Optional sugar over render(). Provides global provide/inject and plugins.
// render() still works without createApp() — this is just convenience.
//
//   // Without app (always works):
//   render(tree, '#app', { state })
//
//   // With app (for larger applications):
//   createApp(tree)
//     .provide(STATE_KEY, state)
//     .use(router)
//     .mount('#app')
// ─────────────────────────────────────────────────────────────────────────────

import type { TreoNode } from './types'
import { render } from './render'
import { defineComponent, provide, inject, type InjectionKey } from './component'

/** Plugin interface — install function receives the app */
export interface Plugin {
  install(app: App): void
}

/** App instance — chainable config + mount */
export interface App {
  /** Provide a global value accessible via inject() in any component */
  provide<T>(key: InjectionKey<T> | string, value: T): App
  /** Register a plugin */
  use(plugin: Plugin): App
  /** Mount the app to a DOM element. Returns cleanup function. */
  mount(target: string | HTMLElement): () => void
  /** Inject a value provided at the app level */
  inject<T>(key: InjectionKey<T> | string): T | undefined
}

/**
 * Create a Treo application instance.
 *
 * @example
 * const app = createApp(() => RootComponent())
 *   .provide(STATE_KEY, state)
 *   .use(router)
 *   .mount('#app')
 *
 * // Or with plain TreoNode (no component context):
 * createApp(tree).mount('#app')
 */
export function createApp(
  root: TreoNode | (() => TreoNode),
): App {
  const provisions = new Map<string | symbol, any>()
  const plugins: Plugin[] = []

  const app: App = {
    provide(key, value) {
      provisions.set(key, value)
      return app
    },

    use(plugin) {
      plugins.push(plugin)
      return app
    },

    inject(key) {
      return provisions.get(key)
    },

    mount(target) {
      // Run plugin install functions
      for (const plugin of plugins) {
        plugin.install(app)
      }

      // If root is a function (component setup), wrap in defineComponent
      // to enable provide/inject context
      const tree = typeof root === 'function'
        ? defineComponent(() => {
            // Register all provisions in component context
            for (const [key, value] of provisions) {
              provide(key as any, value)
            }
            return (root as () => TreoNode)()
          })()
        : root

      return render(tree, target)
    },
  }

  return app
}