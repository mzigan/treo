// ─────────────────────────────────────────────────────────────────────────────
// html.ts — Tagged template literal: HTML syntax → TreoNode tree
//
//   const tree = html`<div class="card"><h1>Hello, ${name}!</h1></div>`
//
// Interpolations ${expr}:
//   string/number → static text node
//   function      → reactive getter (re-runs on signal change)
//   TreoNode      → nested child
//   Signal        → reactive getter (auto-called)
//
// The HTML string is parsed ONCE (cached per template literal).
// Result is a standard TreoNode — fully compatible with render().
// ─────────────────────────────────────────────────────────────────────────────

import type { TreoNode, TreoEvents } from './types'

/** A parsed interpolation slot */
type Slot =
  | { type: 'text'; index: number }
  | { type: 'attr'; name: string; index: number }
  | { type: 'event'; name: string; index: number }

interface ParsedTemplate {
  /** HTML string with placeholders replaced by markers */
  html: string
  /** Interpolation metadata */
  slots: Slot[]
}

// ─── Template cache ──────────────────────────────────────────────────────────

const templateCache = new Map<string, ParsedTemplate>()

/**
 * Parse a tagged template into HTML string + slot metadata.
 * Interpolations are replaced by sentinel markers in the HTML.
 */
function parseTemplate(
  strings: TemplateStringsArray,
  values: readonly unknown[],
): ParsedTemplate {
  const cacheKey = strings.join('\u0000')
  const cached = templateCache.get(cacheKey)
  if (cached) return cached

  let html = ''
  const slots: Slot[] = []

  for (let i = 0; i < strings.length; i++) {
    html += strings[i]

    if (i < values.length) {
      const before = html.trimEnd()
      // Check if we're inside a tag (after < but before >)
      const lastOpen = before.lastIndexOf('<')
      const lastClose = before.lastIndexOf('>')

      if (lastOpen > lastClose) {
        // Inside a tag — this is an attribute value
        const attrMatch = before.match(/([a-zA-Z-]+)=$/)
        if (attrMatch) {
          const attrName = attrMatch[1]!
          if (attrName.startsWith('on')) {
            // Event handler
            slots.push({ type: 'event', name: attrName, index: i })
            html += '__EVENT_' + i + '__'
          } else {
            // Regular attribute
            slots.push({ type: 'attr', name: attrName, index: i })
            html += '__ATTR_' + i + '__'
          }
        } else {
          // Unquoted attribute or something else — treat as text
          slots.push({ type: 'text', index: i })
          html += '__TEXT_' + i + '__'
        }
      } else {
        // Text content
        slots.push({ type: 'text', index: i })
        html += '<!--__TEXT_' + i + '__-->'
      }
    }
  }

  const parsed = { html, slots }
  templateCache.set(cacheKey, parsed)
  return parsed
}

// ─── DOM parser (uses browser's native parser) ───────────────────────────────

function parseHTML(html: string): HTMLElement {
  const template = document.createElement('template')
  template.innerHTML = html.trim()
  return template.content.firstElementChild as HTMLElement
}

// ─── Walk parsed DOM → TreoNode ──────────────────────────────────────────────

function domToTreo(
  el: Element,
  values: readonly unknown[],
  slots: Slot[],
): TreoNode {
  const node: TreoNode = { tag: el.tagName.toLowerCase() }

  // ─── Classes ───────────────────────────────────────────────────────────
  if (el.className) {
    node.class = el.className
  }

  // ─── Attributes ────────────────────────────────────────────────────────
  const attrs: Record<string, any> = {}
  const events: TreoEvents = {}
  let hasAttrs = false
  let hasEvents = false

  for (const attr of Array.from(el.attributes)) {
    const name = attr.name
    const value = attr.value

    // Check for placeholders
    const attrMatch = value.match(/^__ATTR_(\d+)__$/)
    if (attrMatch) {
      const slotIdx = parseInt(attrMatch[1]!)
      const slot = slots[slotIdx]!
      const val = values[slot.index]!
      if (typeof val === 'function') {
        attrs[name] = val as () => any
      } else {
        attrs[name] = val
      }
      hasAttrs = true
      continue
    }

    const eventMatch = name.match(/^on([a-zA-Z]+)$/)
    const eventValueMatch = value.match(/^__EVENT_(\d+)__$/)
    if (eventMatch && eventValueMatch) {
      const slotIdx = parseInt(eventValueMatch[1]!)
      const slot = slots[slotIdx]!
      const handler = values[slot.index] as any
      const eventName = 'on' + eventMatch[1]!.toLowerCase()
      ;(events as any)[eventName] = handler
      hasEvents = true
      continue
    }

    // Regular static attribute
    if (name === 'class') continue // already handled
    if (name === 'style') {
      // Parse style string into object
      const styles: Record<string, string> = {}
      for (const decl of value.split(';')) {
        const [prop, val] = decl.split(':').map(s => s.trim())
        if (prop && val) {
          // Convert kebab-case to camelCase
          const camelProp = prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
          styles[camelProp] = val
        }
      }
      node.style = styles
      continue
    }
    attrs[name] = value
    hasAttrs = true
  }

  if (hasAttrs) node.attrs = attrs
  if (hasEvents) node.events = events

  // ─── Children ──────────────────────────────────────────────────────────
  const children: TreoNode['children'] = []

  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      children!.push(domToTreo(child as Element, values, slots))
    } else if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent
      if (text && text.trim()) {
        children!.push(text.trim())
      }
    } else if (child.nodeType === Node.COMMENT_NODE) {
      const comment = child.textContent || ''
      const textMatch = comment.match(/^__TEXT_(\d+)__$/)
      if (textMatch) {
        const slotIdx = parseInt(textMatch[1]!)
        const slot = slots[slotIdx]!
        const val = values[slot.index]
        if (val !== null && val !== undefined && val !== false) {
          if (typeof val === 'function') {
            children!.push(val as () => string | number)
          } else if (typeof val === 'object' && 'tag' in (val as any)) {
            children!.push(val as TreoNode)
          } else {
            children!.push(String(val))
          }
        }
      }
    }
  }

  if (children && children.length > 0) {
    node.children = children
  }

  return node
}

// ─── Tagged template function ────────────────────────────────────────────────

/**
 * Create a TreoNode tree from an HTML template literal.
 *
 * @example
 * const name = signal('World')
 * const tree = html`<div class="card"><h1>Hello, ${() => name()}!</h1></div>`
 *
 * @example
 * const tree = html`
 *   <button onclick=${() => count.set(count.peek() + 1)}>
 *     Clicked ${() => count()} times
 *   </button>
 * `
 */
export function html(
  strings: TemplateStringsArray,
  ...values: unknown[]
): TreoNode {
  const { html: htmlStr, slots } = parseTemplate(strings, values)
  const parsed = parseHTML(htmlStr)
  if (!parsed) {
    throw new Error('[Treo html] Failed to parse template: ' + htmlStr)
  }
  return domToTreo(parsed, values, slots)
}
// ─── styledHtml helper ───────────────────────────────────────────────────────

/**
 * Tagged template literal with scoped styles.
 *
 * @example
 * const card = styledHtml(
 *   { '.card': '...', '.card h2': '...' },
 * )`<div class="card"><h2>Title</h2></div>`
 */
export function styledHtml(
  styles: Record<string, string>,
) {
  return (strings: TemplateStringsArray, ...values: unknown[]): TreoNode => {
    const node = html(strings, ...values)
    node.scopedStyle = styles
    return node
  }
}
