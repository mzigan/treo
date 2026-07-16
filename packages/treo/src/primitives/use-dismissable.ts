import { useEffect } from '../component'
import type { Signal } from '../reactivity'

interface UseDismissableOptions {
  enabled: Signal<boolean>
  onDismiss: () => void
}

export function useDismissable(
  getElement: () => HTMLElement | null,
  opts: UseDismissableOptions
) {
  useEffect(() => {
    if (!opts.enabled()) return

    const onPointerDown = (e: PointerEvent) => {
      const el = getElement()
      if (el && !el.contains(e.target as Node)) {
        opts.onDismiss()
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        opts.onDismiss()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  })
}
