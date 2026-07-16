import type { TreoNode } from '../types'

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  label?: string
}

export function Spinner(props: SpinnerProps): TreoNode {
  const size = props.size ?? 'md'
  const children: TreoNode[] = [
    { tag: 'div', class: `spinner spinner-${size}` },
  ]
  if (props.label) {
    children.push({ tag: 'span', class: 'spinner-label', textStatic: props.label })
  }
  return {
    tag: 'div',
    class: 'spinner-wrapper',
    children,
    scopedStyle: {
      '.spinner-wrapper': 'display: inline-flex; align-items: center; gap: 8px; margin-right: 16px;',
      '.spinner': 'border: 2px solid #334155; border-top-color: #3b82f6; border-radius: 50%; animation: treo-spin 0.8s linear infinite;',
      '.spinner-sm': 'width: 16px; height: 16px;',
      '.spinner-md': 'width: 24px; height: 24px;',
      '.spinner-lg': 'width: 36px; height: 36px;',
      '.spinner-label': 'font-size: 14px; color: #94a3b8;',
      '@keyframes treo-spin': 'to { transform: rotate(360deg); }',
    },
  }
}
