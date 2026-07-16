import { signal, type Signal } from '../reactivity'
import { useFocusTrap } from '../primitives/use-focustrap'
import { useDismissable } from '../primitives/use-dismissable'
import { useScrollLock } from '../primitives/use-scroll-lock'
import { useId } from '../primitives/use-id'
import { defineComponent } from '../component'
import type { TreoNode } from '../types'

export interface DialogProps {
  /** Reactive signal controlling visibility */
  open: Signal<boolean>
  onClose: () => void
  title?: string
  children: TreoNode | TreoNode[]
}

/**
 * Modal Dialog component with full accessibility support.
 * - Focus trap (Tab/Shift+Tab stays inside)
 * - Scroll lock (body scroll disabled while open)
 * - Dismissable (Escape + click outside)
 * - ARIA attributes (role="dialog", aria-modal, aria-labelledby)
 * - Focus restore (returns focus to trigger on close)
 *
 * Must be used inside defineComponent (uses useEffect-based hooks).
 *
 * @example
 * const isOpen = signal(false)
 * const dialog = Dialog({
 *   open: isOpen,
 *   onClose: () => isOpen.set(false),
 *   title: 'Confirm',
 *   children: h('p', 'Are you sure?'),
 * })
 */
export const Dialog = defineComponent((props: DialogProps): TreoNode => {
  const titleId = useId('dialog-title')
  let panelEl: HTMLElement | null = null

  // Accessibility hooks — all use useEffect internally.
  // Each hook tracks the `open` signal and activates when true.
  useScrollLock(props.open)
  useDismissable(() => panelEl, { enabled: props.open, onDismiss: props.onClose })
  useFocusTrap(() => panelEl, props.open)

  return {
    tag: 'div',
    class: 'treo-dialog-overlay',
    show: props.open,
    scopedStyle: {
      '.treo-dialog-overlay': 'position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;',
      '.treo-dialog-panel': 'background: #1e293b; border: 1px solid #334155; border-radius: 12px; max-width: 500px; width: 90%; max-height: 80vh; overflow: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);',
      '.treo-dialog-header': 'display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #334155;',
      '.treo-dialog-title': 'font-size: 18px; font-weight: 600; color: #e2e8f0; margin: 0;',
      '.treo-dialog-close': 'background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 20px; padding: 4px 8px; border-radius: 4px;',
      '.treo-dialog-close:hover': 'background: #334155; color: #e2e8f0;',
      '.treo-dialog-body': 'padding: 20px; color: #94a3b8;',
    },
    events: {
      onclick: (e: MouseEvent) => {
        // Close on overlay click (but not panel click)
        if (e.target === e.currentTarget) props.onClose()
      },
    },
    children: [
      {
        tag: 'div',
        class: 'treo-dialog-panel',
        attrs: {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': props.title ? titleId : '',
        },
        ref: (el) => { panelEl = el as HTMLElement },
        children: [
          // Header with title + close button
          ...(props.title ? [{
            tag: 'div',
            class: 'treo-dialog-header',
            children: [
              {
                tag: 'h2',
                class: 'treo-dialog-title',
                attrs: { id: titleId },
                textStatic: props.title,
              },
              {
                tag: 'button',
                class: 'treo-dialog-close',
                attrs: { 'aria-label': 'Close' },
                events: { onclick: props.onClose },
                textStatic: '×',
              },
            ],
          }] : []),
          // Body
          {
            tag: 'div',
            class: 'treo-dialog-body',
            children: Array.isArray(props.children) ? props.children : [props.children],
          },
        ],
      },
    ],
  }
})