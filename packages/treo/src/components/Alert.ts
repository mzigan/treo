import type { TreoNode } from '../types'

export interface AlertProps {
  text: string
  variant?: 'info' | 'success' | 'warning' | 'error'
}

export function Alert(props: AlertProps): TreoNode {
  const variant = props.variant ?? 'info'
  const icon = variant === 'error' ? '✕' : variant === 'success' ? '✓' : variant === 'warning' ? '⚠' : 'ℹ'
  return {
    tag: 'div',
    class: `alert alert-${variant}`,
    scopedStyle: {
      '.alert': 'display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 8px; margin-bottom: 8px; font-size: 14px;',
      '.alert-icon': 'font-size: 16px; font-weight: bold;',
      '.alert-info': 'background: #1e3a5f; color: #60a5fa;',
      '.alert-success': 'background: #064e3b; color: #34d399;',
      '.alert-warning': 'background: #78350f; color: #fbbf24;',
      '.alert-error': 'background: #7f1d1d; color: #f87171;',
    },
    children: [
      { tag: 'span', class: 'alert-icon', textStatic: icon },
      { tag: 'span', class: 'alert-text', textStatic: props.text },
    ],
  }
}