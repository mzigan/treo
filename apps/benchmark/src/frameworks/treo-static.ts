/**
 * Treo "Static" framework integration.
 *
 * Same DSL → DOM pipeline as treo.ts, but uses textStatic / classStatic
 * everywhere — NO per-item signals, NO effects.
 *
 * Every mutation re-renders the entire list from scratch.
 * This isolates the pure cost of "DSL object → DOM elements" without
 * the reactive overhead (signals + effects + value-diffing).
 *
 * Comparing Treo Reactive vs Treo Static shows exactly how much the
 * reactive system costs at scale.
 */
import { render, h, type TreoNode } from 'treo'
import type { FrameworkImpl } from '../framework'
import {
  type BenchAction, type RowData,
  buildRows, updateAllLabels, swapRows, removeRow, selectRow, partialUpdate,
} from '../data'

export class TreoStaticBenchmark implements FrameworkImpl {
  name = 'Treo Static'
  color = '#a29bfe'

  private rows: RowData[] = []
  private dispose: (() => void) | null = null
  private container: HTMLElement | null = null

  init(container: HTMLElement): void {
    this.container = container
    this.renderAll()
  }

  /** Full re-render: destroy old tree, create new one with textStatic. */
  private renderAll(): void {
    if (this.dispose) {
      this.dispose()
      this.dispose = null
    }
    if (!this.container) return

    const tree: TreoNode = h('div.bench-table',
      h('div.bench-rows',
        ...this.rows.map((row) =>
          h('div.bench-row',
            {
              classStatic: row.selected ? 'bench-row selected' : 'bench-row',
            },
            h('div.bench-col-id', { textStatic: String(row.id) }),
            h('div.bench-col-label', { textStatic: row.label }),
          ),
        ),
      ),
    )
    this.dispose = render(tree, this.container)
  }

  run(action: BenchAction, targetRowId?: number): void {
    switch (action) {
      case 'create1000':
        this.rows = buildRows(1000)
        break
      case 'create5000':
        this.rows = buildRows(5000)
        break
      case 'create10000':
        this.rows = buildRows(10000)
        break
      case 'append1000':
        this.rows = [...this.rows, ...buildRows(1000)]
        break
      case 'updateAll':
        this.rows = updateAllLabels([...this.rows])
        break
      case 'partialUpdate':
        this.rows = partialUpdate(this.rows)
        break
      case 'select': {
        const id = targetRowId ?? this.rows[0]?.id ?? 1
        this.rows = selectRow(this.rows, id)
        break
      }
      case 'swap':
        this.rows = swapRows(this.rows)
        break
      case 'remove': {
        const id = targetRowId ?? this.rows[0]?.id ?? 1
        this.rows = removeRow(this.rows, id)
        break
      }
      case 'clear':
        this.rows = []
        break
    }
    // Always re-render from scratch — no reactive updates
    this.renderAll()
  }

  destroy(): void {
    if (this.dispose) {
      this.dispose()
      this.dispose = null
    }
    this.container = null
    this.rows = []
  }

  getRowCount(): number {
    return this.rows.length
  }
}