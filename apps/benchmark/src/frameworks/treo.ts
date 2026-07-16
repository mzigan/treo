/**
 * Treo framework integration.
 * Renders benchmark rows using Treo's signal + render + each (keyed list).
 */
import { signal, render, h, type TreoNode } from 'treo'
import type { FrameworkImpl } from '../framework'
import {
  type BenchAction, type RowData,
  buildRows, updateAllLabels, swapRows, removeRow, selectRow, partialUpdate,
} from '../data'

export class TreoBenchmark implements FrameworkImpl {
  name = 'Treo'
  color = '#6c5ce7'

  private rows = signal<RowData[]>([])
  private container: HTMLElement | null = null

  init(container: HTMLElement): void {
    this.container = container
    const tree: TreoNode = h('div.bench-table',
      h('div.bench-rows', {
        each: this.rows,
        key: (r: RowData) => r.id,
        item: (rSig: any) => h('div.bench-row',
          {
            classStatic: 'bench-row',
            class: { selected: () => rSig().selected },
          },
          h('div.bench-col-id', { text: () => String(rSig().id) }),
          h('div.bench-col-label', { text: () => rSig().label }),
        ),
      } as any),
    )
    render(tree, container)
  }

  run(action: BenchAction, targetRowId?: number): void {
    const current = this.rows.peek()
    switch (action) {
      case 'create1000':
        this.rows.set(buildRows(1000))
        break
      case 'create5000':
        this.rows.set(buildRows(5000))
        break
      case 'create10000':
        this.rows.set(buildRows(10000))
        break
      case 'append1000':
        this.rows.set([...current, ...buildRows(1000)])
        break
      case 'updateAll':
        this.rows.set(updateAllLabels([...current]))
        break
      case 'partialUpdate':
        this.rows.set(partialUpdate(current))
        break
      case 'select': {
        const id = targetRowId ?? current[0]?.id ?? 1
        this.rows.set(selectRow(current, id))
        break
      }
      case 'swap':
        this.rows.set(swapRows(current))
        break
      case 'remove': {
        const id = targetRowId ?? current[0]?.id ?? 1
        this.rows.set(removeRow(current, id))
        break
      }
      case 'clear':
        this.rows.set([])
        break
    }
  }

  destroy(): void {
    this.rows.set([])
    if (this.container) {
      this.container.innerHTML = ''
      this.container = null
    }
  }

  getRowCount(): number {
    return this.rows.peek().length
  }
}