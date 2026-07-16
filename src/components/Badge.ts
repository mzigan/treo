import type { TreoNode } from '../types'

export interface BadgeProps {
  text: string
  variant?: 'success' | 'warning' | 'danger' | 'info'
}

export function Badge(props: BadgeProps): TreoNode {
  const variant = props.variant ?? 'info'
  return {
    tag: 'span',
    class: `badge badge-${variant}`,
    textStatic: props.text,
    scopedStyle: {
      '.badge': 'display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; margin-right: 6px;',
      '.badge-success': 'background: #064e3b; color: #34d399;',
      '.badge-warning': 'background: #78350f; color: #fbbf24;',
      '.badge-danger': 'background: #7f1d1d; color: #f87171;',
      '.badge-info': 'background: #1e3a5f; color: #60a5fa;',
    },
  }
}
