/**
 * Deep tree SolidJS benchmark.
 * 50×20 grid using createSignal per-cell for fine-grained updates.
 */
import { createSignal } from 'solid-js'
import { render } from 'solid-js/web'
import type { JSX } from 'solid-js'
import type { FrameworkImpl } from '../framework'
import type { BenchAction } from '../data'

const COLS = 100
const ROWS = 100
const TOTAL = ROWS * COLS  // 10000

function randomLabel(): string {
  return Math.random().toString(36).slice(2, 10)
}

export class DeepSolidBenchmark implements FrameworkImpl {
  name = 'SolidJS'
  color = '#2c4f7c'

  private dispose: (() => void) | null = null
  private cellSignals: (() => string)[][] = []
  private setters: ((v: string) => void)[][] = []

  init(container: HTMLElement): void {
    this.cellSignals = []
    this.setters = []

    for (let r = 0; r < ROWS; r++) {
      const rowGetters: (() => string)[] = []
      const rowSetters: ((v: string) => void)[] = []
      for (let c = 0; c < COLS; c++) {
        const [getter, setter] = createSignal('')
        rowGetters.push(getter)
        rowSetters.push(setter)
      }
      this.cellSignals.push(rowGetters)
      this.setters.push(rowSetters)
    }

    const Grid = (): JSX.Element => (
      <div class="bench-tree">
        {Array.from({ length: ROWS }, (_, r) => (
          <div class="bench-tree-row">
            {Array.from({ length: COLS }, (_, c) => (
              <span class="bench-tree-cell">{this.cellSignals[r]![c]()}</span>
            ))}
          </div>
        ))}
      </div>
    )

    this.dispose = render(() => <Grid />, container)
  }

  run(action: BenchAction): void {
    switch (action) {
      case 'treeBuild':
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            this.setters[r]![c]!(randomLabel())
          }
        }
        break
      case 'treeUpdateOne':
        this.setters[0]![0]!(randomLabel())
        break
      case 'treeUpdateRow':
        for (let c = 0; c < COLS; c++) {
          this.setters[0]![c]!(randomLabel())
        }
        break
      case 'treeUpdateAll':
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            this.setters[r]![c]!(randomLabel())
          }
        }
        break
      case 'clear':
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            this.setters[r]![c]!('')
          }
        }
        break
    }
  }

  destroy(): void {
    if (this.dispose) {
      this.dispose()
      this.dispose = null
    }
    this.cellSignals = []
    this.setters = []
  }

  getRowCount(): number {
    return TOTAL
  }
}