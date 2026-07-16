import { signal, type Signal } from '../reactivity'

export interface DisclosureAPI {
  open: Signal<boolean>
  show: () => void
  close: () => void
  toggle: () => void
}

export function createDisclosure(initialValue = false): DisclosureAPI {
  const open = signal(initialValue)

  return {
    open,
    show: () => open.set(true),
    close: () => open.set(false),
    toggle: () => open.update(v => !v),
  }
}
