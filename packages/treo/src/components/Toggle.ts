import { h } from '../h'
import type { TreoNode } from '../types'

export interface ToggleProps {
  checked: () => boolean
  onchange?: (e: Event) => void
  label?: string
}

export function Toggle(props: ToggleProps): TreoNode {
  const events: Record<string, any> = {}
  if (props.onchange) events.onchange = props.onchange

  const kids: any[] = [
    h('input.toggle-checkbox', {
      attrs: { type: 'checkbox', checked: props.checked() },
      events,
    }),
    h('span.toggle-switch'),
  ]
  if (props.label) {
    kids.push(h('span.toggle-label', props.label))
  }

  return {
    tag: 'label',
    class: 'toggle',
    children: kids as any,
    scopedStyle: {
      '.toggle': 'display: inline-flex; align-items: center; gap: 8px; cursor: pointer;',
      '.toggle-checkbox': 'appearance: none; width: 40px; height: 22px; background: #334155; border-radius: 999px; position: relative; cursor: pointer; transition: background 0.2s; margin: 0;',
      '.toggle-checkbox:checked': 'background: #3b82f6;',
      '.toggle-switch': 'position: absolute; width: 18px; height: 18px; background: white; border-radius: 50%; margin-left: 2px; margin-top: 2px; transition: transform 0.2s; pointer-events: none;',
      '.toggle-checkbox:checked + .toggle-switch': 'transform: translateX(18px);',
      '.toggle-label': 'font-size: 14px;',
    },
  }
}
