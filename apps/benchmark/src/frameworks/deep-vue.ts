/**
 * Deep tree Vue benchmark.
 * 50×20 grid using reactive ref<string[]>.
 *
 * Vue uses VDOM — updating 1 cell requires rebuilding + diffing vnodes
 * for the entire grid. This should be slower than Treo/Solid on
 * single-cell updates.
 */
import { createApp, ref, h as vH, defineComponent } from 'vue'
import type { FrameworkImpl } from '../framework'
import type { BenchAction } from '../data'

const COLS = 100
const ROWS = 100
const TOTAL = ROWS * COLS  // 10000

function randomLabel(): string {
  return Math.random().toString(36).slice(2, 10)
}

function buildGrid(): string[] {
  const cells: string[] = []
  for (let i = 0; i < TOTAL; i++) {
    cells.push(randomLabel())
  }
  return cells
}

export class DeepVueBenchmark implements FrameworkImpl {
  name = 'Vue'
  color = '#42b883'

  private app: ReturnType<typeof createApp> | null = null
  private cellsRef: ReturnType<typeof ref<string[]>> | null = null
  private container: HTMLElement | null = null

  init(container: HTMLElement): void {
    this.container = container
    this.cellsRef = ref<string[]>([])
    const cells = this.cellsRef

    const Grid = defineComponent({
      render() {
        const data = cells.value ?? []
        return vH('div', { class: 'bench-tree' },
          Array.from({ length: ROWS }, (_, r) =>
            vH('div', { class: 'bench-tree-row' },
              Array.from({ length: COLS }, (_, c) =>
                vH('span', { class: 'bench-tree-cell' }, data[r * COLS + c] ?? ''),
              ),
            ),
          ),
        )
      },
    })

    this.app = createApp(Grid)
    this.app.mount(container)
  }

  run(action: BenchAction): void {
    if (!this.cellsRef) return
    switch (action) {
      case 'treeBuild':
        this.cellsRef.value = buildGrid()
        break
      case 'treeUpdateOne': {
        const arr = [...this.cellsRef.value!]
        arr[0] = randomLabel()
        this.cellsRef.value = arr
        break
      }
      case 'treeUpdateRow': {
        const arr = [...this.cellsRef.value!]
        for (let c = 0; c < COLS; c++) {
          arr[c] = randomLabel()
        }
        this.cellsRef.value = arr
        break
      }
      case 'treeUpdateAll': {
        const arr = [...this.cellsRef.value!]
        for (let i = 0; i < arr.length; i++) {
          arr[i] = randomLabel()
        }
        this.cellsRef.value = arr
        break
      }
      case 'clear':
        this.cellsRef.value = []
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
    this.cellsRef = null
  }

  getRowCount(): number {
    return TOTAL
  }
}