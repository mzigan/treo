# Treo

**Object DSL reactive UI framework. UI as serializable data. No compiler, no JSX, no VDOM.**

## Features

- ⚡ **Fast** — 4-7× faster than Elestra, competitive with SolidJS
- 📦 **Tiny** — ~8 KB core (gzip ~3 KB), 0 runtime dependencies
- 🎯 **4 ways to build UI** — Pure DSL, `h()`, `html\`\``, and chainable Builder
- 🔥 **Fine-grained reactivity** — signals, effects, computed (automatic dependency tracking)
- 🧩 **13 UI components** — Button, Card, Input, Dialog, Accordion, Dropdown, etc.
- ♿ **Accessibility primitives** — useFocusTrap, useDismissable, useScrollLock, useId
- 🎨 **Scoped CSS** — per-component styles with reference counting
- 🖼️ **SVG support** — createElementNS for proper SVG rendering
- 📱 **Router** — hash/history mode, guards, redirects, nested routes
- 🔌 **adopt()** — progressive enhancement for server-rendered HTML
- 📦 **Standalone** — 0 external dependencies

## Quick Start

```bash
pnpm add treo
```

```ts
import { signal, h, render } from 'treo'

const count = signal(0)

render(
  h('button',
    { events: { onclick: () => count.set(count.peek() + 1) } },
    () => `Clicks: ${count()}`,
  ),
  '#app',
)
```

## 4 Ways to Build UI

### 1. Pure DSL (serializable)
```ts
{ tag: 'div', class: 'card', children: [
  { tag: 'h1', textStatic: 'Title' },
]}
```

### 2. h() (compact)
```ts
h('div.card', h('h1', 'Title'))
```

### 3. html`` (HTML-like)
```ts
html`<div class="card"><h1>Title</h1></div>`
```

### 4. Builder (chainable, Elestra-style)
```ts
div().classStatic('card').children(
  h1().textStatic('Title'),
)
```

## Monorepo Structure

```
packages/treo/           — Treo framework
apps/treo-poc/           — Component demo (all features)
apps/todomvc-treo/       — TodoMVC (Pure DSL)
apps/todomvc-treo-h/     — TodoMVC (h())
apps/todomvc-treo-html/  — TodoMVC (html``)
apps/todomvc-treo-builder/ — TodoMVC (Builder)
```

## Development

```bash
pnpm install
pnpm test
pnpm build
```

## License

MIT