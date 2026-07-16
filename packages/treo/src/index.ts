// ─────────────────────────────────────────────────────────────────────────────
// Treo — Object DSL reactive UI framework
// UI as serializable data. No compiler, no JSX, no VDOM.
// ─────────────────────────────────────────────────────────────────────────────

// Types
export type { TreoNode, PathBind, Reactive, ReactiveVal, TreoEvents, RenderContext } from './types'

// State
export { StateStore, getPath, setPath } from './state'

// Hyperscript factory
export { h } from './h'
export type { HAttrs } from './h'

// Tagged template literal
export { html, styledHtml } from './html'

// Chainable Builder (Elestra-style)
export { ElementBuilder, el, div, span, p, a, img, input, button, label, textarea, select, option, h1, h2, h3, h4, h5, h6, ul, ol, li, section, header, footer, main, nav, aside, article, form, fieldset, table, thead, tbody, tr, th, td } from './builder'

// Component system
export { defineComponent, onMount, onDestroy, useEffect, provide, inject, injectionKey, afterUpdate, nextTick } from './component'
export type { ComponentProps, SetupFn, InjectionKey } from './component'

// App instance (optional, for larger applications)
export { createApp } from './app'
export type { App, Plugin } from './app'

// Standard UI components
export { Button } from './components/Button'
export type { ButtonProps } from './components/Button'
export { Card } from './components/Card'
export type { CardProps } from './components/Card'
export { Input } from './components/Input'
export type { InputProps } from './components/Input'
export { Toggle } from './components/Toggle'
export type { ToggleProps } from './components/Toggle'
export { Badge } from './components/Badge'
export type { BadgeProps } from './components/Badge'
export { List } from './components/List'
export type { ListProps } from './components/List'
export { Alert } from './components/Alert'
export type { AlertProps } from './components/Alert'
export { ProgressBar } from './components/ProgressBar'
export type { ProgressBarProps } from './components/ProgressBar'
export { Spinner } from './components/Spinner'
export type { SpinnerProps } from './components/Spinner'
export { Tabs } from './components/Tabs'
export type { TabsProps, TabItem } from './components/Tabs'
export { Accordion } from './components/Accordion'
export type { AccordionProps, AccordionItem } from './components/Accordion'
export { Dropdown } from './components/Dropdown'
export type { DropdownProps, DropdownItem } from './components/Dropdown'
export { Dialog } from './components/Dialog'
export type { DialogProps } from './components/Dialog'

// Renderer
export { render } from './render'

// Progressive Enhancement (adopt existing HTML)
export { adopt, adoptEl, AdoptedElement } from './adopt'
export type { AdoptOptions } from './adopt'

// Primitives (accessibility)
export {
  useFocusTrap, useDismissable, useScrollLock,
  createDisclosure, useId, ariaExpanded, ariaControls,
} from './primitives'
export type { DisclosureAPI, SlottedProps } from './primitives'

// Router
export { createRouter, RouterView, RouterLink } from './router'
export type { Router, RouterOptions, RouteRecord, RouteLocation, RouteParams, RouteQuery, NavigationGuard, RawLocation, RouterLinkProps } from './router'

// Reactivity primitives
export { signal, computed, effect, batch, untrack } from './reactivity'
export type { Signal, Computed } from './reactivity'

// Version
export const VERSION = '0.1.0'