import type { ElementBuilder } from '../builder'
import type { Signal } from '../reactivity'

export function ariaExpanded(builder: ElementBuilder, stateSignal: Signal<boolean>) {
  return builder.attr('aria-expanded', () => String(stateSignal()))
}

export function ariaControls(builder: ElementBuilder, contentId: string) {
  return builder.attrStatic('aria-controls', contentId)
}
