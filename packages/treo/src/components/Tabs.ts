import { signal } from '../reactivity'
import type { TreoNode } from '../types'

export interface TabItem {
  label: string
  content: TreoNode
}

export interface TabsProps {
  tabs: TabItem[]
  active?: number
}

const tabsStyle = {
  '.tabs': 'margin-bottom: 8px;',
  '.tab-bar': 'display: flex; border-bottom: 2px solid #334155; margin-bottom: 12px;',
  '.tab-label': 'background: none; border: none; padding: 8px 16px; color: #94a3b8; cursor: pointer; font-size: 14px; border-bottom: 2px solid transparent; margin-bottom: -2px;',
  '.tab-label:hover': 'color: #e2e8f0;',
  '.tab-active': 'color: #3b82f6; border-bottom-color: #3b82f6;',
  '.tab-content': 'padding: 8px 0;',
}

export function Tabs(props: TabsProps): TreoNode {
  const activeIdx = signal(props.active ?? 0)

  const labelNodes: TreoNode[] = props.tabs.map((tab, i) => ({
    tag: 'button',
    class: {
      'tab-label': true,
      'tab-active': () => activeIdx() === i,
    },
    events: { onclick: () => activeIdx.set(i) },
    textStatic: tab.label,
  }))

  // Each tab content wrapped in a div with reactive show
  const contentNodes: TreoNode[] = props.tabs.map((tab, i) => ({
    tag: 'div',
    show: () => activeIdx() === i,
    children: [tab.content],
  }))

  return {
    tag: 'div',
    class: 'tabs',
    scopedStyle: tabsStyle,
    children: [
      { tag: 'div', class: 'tab-bar', children: labelNodes },
      { tag: 'div', class: 'tab-content', children: contentNodes },
    ],
  }
}
