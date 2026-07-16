import type { TreoNode } from '../types'

export interface InputProps {
  placeholder?: string
  value?: () => string
  type?: string
  oninput?: (e: InputEvent) => void
  onkeypress?: (e: KeyboardEvent) => void
  onkeydown?: (e: KeyboardEvent) => void
}

export function Input(props: InputProps): TreoNode {
  const attrs: Record<string, any> = {}
  if (props.type) attrs.type = props.type
  if (props.placeholder) attrs.placeholder = props.placeholder
  if (props.value) attrs.value = props.value

  const events: Record<string, any> = {}
  if (props.oninput) events.oninput = props.oninput
  if (props.onkeypress) events.onkeypress = props.onkeypress
  if (props.onkeydown) events.onkeydown = props.onkeydown

  return {
    tag: 'input',
    class: 'treo-input',
    attrs,
    events,
    scopedStyle: {
      '.treo-input': 'padding: 8px 12px; border: 1px solid #334155; border-radius: 8px; background: #0f172a; color: #e2e8f0; font-size: 14px; width: 100%; margin-bottom: 12px; box-sizing: border-box;',
      '.treo-input:focus': 'outline: none; border-color: #3b82f6;',
    },
  }
}
