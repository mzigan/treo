import { useEffect } from '../component'
import type { Signal } from '../reactivity'

let lockCount = 0
let prevOverflow = ''
let prevPaddingRight = ''

export function useScrollLock(enabled: Signal<boolean>) {
  useEffect(() => {
    if (!enabled()) return

    if (lockCount === 0) {
      prevOverflow = document.body.style.overflow
      prevPaddingRight = document.body.style.paddingRight
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
      document.body.style.overflow = 'hidden'
      document.body.style.paddingRight = `${scrollbarWidth}px`
    }

    lockCount++

    return () => {
      lockCount--
      if (lockCount === 0) {
        document.body.style.overflow = prevOverflow
        document.body.style.paddingRight = prevPaddingRight
      }
    }
  })
}
