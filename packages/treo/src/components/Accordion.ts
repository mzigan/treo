import { h } from '../h'
import { signal, type Signal } from '../reactivity'
import type { TreoNode } from '../types'

export interface AccordionItem {
  title: string
  content: TreoNode
}

export interface AccordionProps {
  items: AccordionItem[]
  multiple?: boolean
}

/**
 * Accordion component — collapsible sections.
 * Uses createDisclosure pattern internally.
 *
 * @example
 * Accordion({
 *   items: [
 *     { title: 'Section 1', content: h('p', 'Content 1') },
 *     { title: 'Section 2', content: h('p', 'Content 2') },
 *   ],
 * })
 */
export function Accordion(props: AccordionProps): TreoNode {
  const openStates = props.items.map(() => signal(false))

  function toggle(i: number) {
    if (props.multiple) {
      openStates[i]!.update(v => !v)
    } else {
      const wasOpen = openStates[i]!.peek()
      openStates.forEach((s, idx) => s.set(idx === i ? !wasOpen : false))
    }
  }

  return {
    tag: 'div',
    class: 'treo-accordion',
    scopedStyle: {
      '.treo-accordion': 'border: 1px solid #334155; border-radius: 8px; overflow: hidden;',
      '.treo-accordion-item': 'border-bottom: 1px solid #334155;',
      '.treo-accordion-item:last-child': 'border-bottom: none;',
      '.treo-accordion-header': 'display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; cursor: pointer; background: #1e293b; color: #e2e8f0; font-size: 14px; user-select: none;',
      '.treo-accordion-header:hover': 'background: #334155;',
      '.treo-accordion-icon': 'transition: transform 0.2s; font-size: 12px;',
      '.treo-accordion-icon-open': 'transform: rotate(90deg);',
      '.treo-accordion-content': 'padding: 12px 16px; background: #0f172a; color: #94a3b8;',
    },
    children: props.items.map((item, i) => ({
      tag: 'div',
      class: 'treo-accordion-item',
      children: [
        {
          tag: 'div',
          class: 'treo-accordion-header',
          events: { onclick: () => toggle(i) },
          children: [
            { tag: 'span', textStatic: item.title },
            {
              tag: 'span',
              class: {
                'treo-accordion-icon': true,
                'treo-accordion-icon-open': () => openStates[i]!(),
              },
              textStatic: '▶',
            },
          ],
        },
        {
          tag: 'div',
          class: 'treo-accordion-content',
          show: () => openStates[i]!(),
          children: [item.content],
        },
      ],
    })),
  }
}