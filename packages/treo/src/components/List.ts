import { h } from '../h'
import type { TreoNode, Reactive } from '../types'

export interface ListProps<T> {
  each: Reactive<T[]>
  key: (item: T, index: number) => string | number
  item: (item: T, index: number) => TreoNode
}

export function List<T>(props: ListProps<T>): TreoNode {
  return h('div.list', {
    each: props.each as any,
    key: props.key as any,
    item: props.item as any,
  })
}
