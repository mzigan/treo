import type { TreoNode, Reactive } from '../types'

export interface ProgressBarProps {
  value: Reactive<number>
  label?: string
  variant?: 'default' | 'success' | 'warning' | 'danger'
}

export function ProgressBar(props: ProgressBarProps): TreoNode {
  const variant = props.variant ?? 'default'
  const children: TreoNode[] = []
  if (props.label) {
    children.push({ tag: 'span', class: 'progress-label', textStatic: props.label })
  }
  children.push({
    tag: 'div',
    class: 'progress-track',
    children: [{
      tag: 'div',
      class: `progress-bar progress-${variant}`,
      style: { width: () => `${(props.value as () => number)()}%` },
    }],
  })
  return {
    tag: 'div',
    class: 'progress-wrapper',
    children,
    scopedStyle: {
      '.progress-wrapper': 'margin-bottom: 12px;',
      '.progress-label': 'font-size: 13px; color: #94a3b8; margin-bottom: 4px; display: block;',
      '.progress-track': 'height: 8px; background: #334155; border-radius: 4px; overflow: hidden;',
      '.progress-bar': 'height: 100%; border-radius: 4px; transition: width 0.3s ease;',
      '.progress-default': 'background: #3b82f6;',
      '.progress-success': 'background: #34d399;',
      '.progress-warning': 'background: #fbbf24;',
      '.progress-danger': 'background: #ef4444;',
    },
  }
}
