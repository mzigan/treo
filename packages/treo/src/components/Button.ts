import { h } from '../h'
import type { TreoNode, TreoEvents } from '../types'

export interface ButtonProps {
  text: string
  onclick?: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}

export function Button(props: ButtonProps): TreoNode {
  const variant = props.variant ?? 'primary'
  const size = props.size ?? 'md'
  const events: TreoEvents = {}
  if (props.onclick && !props.disabled) {
    events.onclick = props.onclick
  }

  return {
    tag: 'button',
    class: `btn btn-${variant} btn-${size}`,
    events,
    attrs: props.disabled ? { disabled: true } : undefined,
    textStatic: props.text,
    scopedStyle: {
      '.btn': 'padding: 8px 16px; border: 1px solid transparent; border-radius: 8px; cursor: pointer; font-size: 14px; margin: 4px 4px 4px 0; transition: opacity 0.15s;',
      '.btn:hover': 'opacity: 0.85;',
      '.btn-sm': 'padding: 4px 10px; font-size: 13px;',
      '.btn-lg': 'padding: 12px 24px; font-size: 16px;',
      '.btn-primary': 'background: #3b82f6; color: white;',
      '.btn-secondary': 'background: #475569; color: #e2e8f0;',
      '.btn-ghost': 'background: transparent; border-color: #334155; color: #94a3b8;',
      '.btn-danger': 'background: #ef4444; color: white;',
    },
  }
}