import { h } from '../h'
import type { TreoNode } from '../types'

export interface CardProps {
  title?: string
  subtitle?: string
  children: TreoNode[]
}

export function Card(props: CardProps): TreoNode {
  const kids: TreoNode[] = []
  if (props.title) kids.push(h('h3.card-title', props.title))
  if (props.subtitle) kids.push(h('p.card-subtitle', props.subtitle))
  for (const child of props.children) kids.push(child)

  return {
    tag: 'div',
    class: 'card',
    children: kids as any,
    scopedStyle: {
      '.card': 'background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; margin-bottom: 16px;',
      '.card-title': 'font-size: 18px; font-weight: 600; margin-bottom: 4px;',
      '.card-subtitle': 'color: #94a3b8; font-size: 14px; margin-bottom: 16px;',
    },
  }
}
