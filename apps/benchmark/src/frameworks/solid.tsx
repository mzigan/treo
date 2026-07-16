/**
 * SolidJS framework integration.
 * Renders benchmark rows using Solid's <For> + createSignal.
 */
import { createSignal } from 'solid-js'
import { For, render } from 'solid-js/web'
import type { JSX } from 'solid-js'
import type { FrameworkImpl } from '../framework'
import {
  type BenchAction, type RowData,
  buildRows, updateAllLabels, swapRows, removeRow, selectRow, partialUpdate,
} from '../data'

export class SolidBenchmark implements FrameworkImpl {
  name = 'SolidJS'
  color = '#2c4f7c'

  private dispose: (() => void) | null = null
  private getRows: (() => RowData[]) | null = null
  private setRows: ((rows: RowData[]) => void) | null = null

  init(container: HTMLElement): void {
    const [rows, setRows] = createSignal<RowData[]>([])
    this.getRows = rows
    this.setRows = setRows

    const Row = (props: { row: RowData }): JSX.Element => (
      <div class="bench-row" classList={{ selected: props.row.selected }}>
        <div class="bench-col-id">{props.row.id}</div>
        <div class="bench-col-label">{props.row.label}</div>
      </div>
    )

    this.dispose = render(() => (
      <div class="bench-table">
        <div class="bench-rows">
          <For each={rows()}>
            {(row) => <Row row={row} />}
          </For>
        </div>
      </div>
    ), container)
  }

  run(action: BenchAction, targetRowId?: number): void {
    if (!this.getRows || !this.setRows) return
    const current = this.getRows()
    switch (action) {
      case 'create1000':
        this.setRows(buildRows(1000))
        break
      case 'create5000':
        this.setRows(buildRows(5000))
        break
      case 'create10000':
        this.setRows(buildRows(10000))
        break
      case 'append1000':
        this.setRows([...current, ...buildRows(1000)])
        break
      case 'updateAll':
        this.setRows(updateAllLabels([...current]))
        break
      case 'partialUpdate':
        this.setRows(partialUpdate(current))
        break
      case 'select': {
        const id = targetRowId ?? current[0]?.id ?? 1
        this.setRows(selectRow(current, id))
        break
      }
      case 'swap':
        this.setRows(swapRows(current))
        break
      case 'remove': {
        const id = targetRowId ?? current[0]?.id ?? 1
        this.setRows(removeRow(current, id))
        break
      }
      case 'clear':
        this.setRows([])
        break
    }
  }

  destroy(): void {
    if (this.dispose) {
      this.dispose()
      this.dispose = null
    }
    this.getRows = null
    this.setRows = null
  }

  getRowCount(): number {
    return this.getRows ? this.getRows().length : 0
  }
}