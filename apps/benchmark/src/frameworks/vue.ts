/**
 * Vue 3 framework integration.
 * Renders benchmark rows using a Vue app with ref + v-for keyed list.
 */
import { createApp, ref, h as vH, defineComponent } from 'vue'
import type { FrameworkImpl } from '../framework'
import {
  type BenchAction, type RowData,
  buildRows, updateAllLabels, swapRows, removeRow, selectRow, partialUpdate,
} from '../data'

export class VueBenchmark implements FrameworkImpl {
  name = 'Vue'
  color = '#42b883'

  private app: ReturnType<typeof createApp> | null = null
  private rowsRef: ReturnType<typeof ref<RowData[]>> | null = null
  private container: HTMLElement | null = null

  init(container: HTMLElement): void {
    this.container = container
    this.rowsRef = ref<RowData[]>([])
    const rows = this.rowsRef

    const BenchRoot = defineComponent({
      render() {
        return vH('div', { class: 'bench-table' }, [
          vH('div', { class: 'bench-rows' }, [
            rows.value?.map((row: RowData) =>
              vH('div', {
                key: row.id,
                class: ['bench-row', { selected: row.selected }],
              }, [
                vH('div', { class: 'bench-col-id' }, String(row.id)),
                vH('div', { class: 'bench-col-label' }, row.label),
              ]),
            ),
          ]),
        ])
      },
    })

    this.app = createApp(BenchRoot)
    this.app.mount(container)
  }

  run(action: BenchAction, targetRowId?: number): void {
    if (!this.rowsRef) return
    const current = this.rowsRef.value
    switch (action) {
      case 'create1000':
        this.rowsRef.value = buildRows(1000)
        break
      case 'create5000':
        this.rowsRef.value = buildRows(5000)
        break
      case 'create10000':
        this.rowsRef.value = buildRows(10000)
        break
      case 'append1000':
        this.rowsRef.value = [...current!, ...buildRows(1000)]
        break
      case 'updateAll':
        this.rowsRef.value = updateAllLabels([...current!])
        break
      case 'partialUpdate':
        this.rowsRef.value = partialUpdate(current!)
        break
      case 'select': {
        const id = targetRowId ?? current![0]?.id ?? 1
        this.rowsRef.value = selectRow(current!, id)
        break
      }
      case 'swap':
        this.rowsRef.value = swapRows(current!)
        break
      case 'remove': {
        const id = targetRowId ?? current![0]?.id ?? 1
        this.rowsRef.value = removeRow(current!, id)
        break
      }
      case 'clear':
        this.rowsRef.value = []
        break
    }
  }

  destroy(): void {
    if (this.app) {
      this.app.unmount()
      this.app = null
    }
    if (this.container) {
      this.container.innerHTML = ''
      this.container = null
    }
    this.rowsRef = null
  }

  getRowCount(): number {
    return this.rowsRef ? this.rowsRef.value!.length : 0
  }
}