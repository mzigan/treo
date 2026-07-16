import { signal, type Signal } from '../reactivity'
import { useDismissable } from '../primitives/use-dismissable'
import type { TreoNode } from '../types'

export interface DropdownItem {
  text: string
  onclick?: () => void
}

export interface DropdownProps {
  trigger: TreoNode
  items: DropdownItem[]
}

/**
 * Dropdown component — menu that opens on click, closes on Escape/outside click.
 * Uses useDismissable primitive for accessibility.
 *
 * @example
 * Dropdown({
 *   trigger: Button({ text: 'Menu' }),
 *   items: [
 *     { text: 'Edit', onclick: () => ... },
 *     { text: 'Delete', onclick: () => ... },
 *   ],
 * })
 */
export function Dropdown(props: DropdownProps): TreoNode {
  const open = signal(false)
  let menuEl: HTMLElement | null = null

  // useDismissable требует component context — оборачиваем в эффект
  useDismissable(
    () => menuEl,
    { enabled: open, onDismiss: () => open.set(false) },
  )

  return {
    tag: 'div',
    class: 'treo-dropdown',
    scopedStyle: {
      '.treo-dropdown': 'position: relative; display: inline-block;',
      '.treo-dropdown-trigger': 'cursor: pointer;',
      '.treo-dropdown-menu': 'position: absolute; top: 100%; left: 0; margin-top: 4px; min-width: 160px; background: #1e293b; border: 1px solid #334155; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); z-index: 100; padding: 4px 0;',
      '.treo-dropdown-item': 'padding: 8px 16px; cursor: pointer; color: #e2e8f0; font-size: 14px; transition: background 0.1s;',
      '.treo-dropdown-item:hover': 'background: #334155;',
    },
    children: [
      {
        tag: 'div',
        class: 'treo-dropdown-trigger',
        events: { onclick: () => open.update(v => !v) },
        children: [props.trigger],
      },
      {
        tag: 'div',
        class: 'treo-dropdown-menu',
        show: () => open(),
        ref: (el) => { menuEl = el as HTMLElement },
        children: props.items.map((item) => ({
          tag: 'div',
          class: 'treo-dropdown-item',
          events: {
            onclick: () => {
              item.onclick?.()
              open.set(false)
            },
          },
          textStatic: item.text,
        })),
      },
    ],
  }
}