import { useEffect } from '../component'
import type { Signal } from '../reactivity'

let previouslyFocused: HTMLElement | null = null

const FOCUSABLE_SELECTORS = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'textarea',
  'input',
  'select',
  'details > summary:first-of-type',
  '[tabindex]:not([tabindex="-1"])',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',')

function isActuallyVisible(el: HTMLElement): boolean {
  if (el.offsetParent === null && el.getClientRects().length === 0) {
    const style = getComputedStyle(el)
    if (style.position !== 'fixed') return false
    if (style.display === 'none' || style.visibility === 'hidden') return false
  }
  const style = getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return false
  if (Number(style.width) === 0 && Number(style.height) === 0) return false
  return true
}

export function useFocusTrap(
  getElement: () => HTMLElement | null,
  enabled: Signal<boolean>
) {
  useEffect(() => {
    if (!enabled()) return

    const el = getElement()
    if (!el) return

    previouslyFocused = document.activeElement as HTMLElement

    const getFocusableElements = (): HTMLElement[] => {
      const candidates = el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS)
      return [...candidates].filter(isActuallyVisible)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      const focusable = getFocusableElements()
      if (focusable.length === 0) return

      const first = focusable[0]!
      const last = focusable[focusable.length - 1]!

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    const focusable = getFocusableElements()
    if (focusable.length > 0) {
      focusable[0]!.focus()
    } else {
      if (el.tabIndex < 0) {
        el.tabIndex = -1
      }
      el.focus()
    }

    el.addEventListener('keydown', handleKeyDown)

    return () => {
      el.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  })
}
