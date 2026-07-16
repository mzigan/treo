/**
 * Deep tree Treo benchmark.
 *
 * Builds a 100×100 grid (10,000 cells), each with its own reactive binding.
 * Tests fine-grained updates: change 1 cell, 1 row (100 cells), or all cells.
 *
 * This is where fine-grained reactivity (Treo/Solid) should shine
 * vs VDOM (Vue) — updating 1 cell should be O(1), not O(n) diff.
 */
import { signal, render, h, type TreoNode, type Signal } from 'treo'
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

export class DeepTreoBenchmark implements FrameworkImpl {
  name = 'Treo'
  color = '#6c5ce7'

  private cells = signal<string[]>([])
  private container: HTMLElement | null = null

  init(container: HTMLElement): void {
    this.container = container
    const tree: TreoNode = h('div.bench-tree',
      ...Array.from({ length: ROWS }, (_, r) =>
        h('div.bench-tree-row',
          ...Array.from({ length: COLS }, (_, c) => {
            const idx = r * COLS + c
            return h('span.bench-tree-cell', {
              text: () => this.cells()[idx] ?? '',
            })
          }),
        ),
      ),
    )
    render(tree, container)
  }

  run(action: BenchAction): void {
    switch (action) {
      case 'treeBuild':
        this.cells.set(buildGrid())
        break
      case 'treeUpdateOne': {
        const arr = [...this.cells.peek()]
        arr[0] = randomLabel()
        this.cells.set(arr)
        break
      }
      case 'treeUpdateRow': {
        const arr = [...this.cells.peek()]
        // Update first row (indices 0..99)
        for (let c = 0; c < COLS; c++) {
          arr[c] = randomLabel()
        }
        this.cells.set(arr)
        break
      }
      case 'treeUpdateAll': {
        const arr = [...this.cells.peek()]
        for (let i = 0; i < arr.length; i++) {
          arr[i] = randomLabel()
        }
        this.cells.set(arr)
        break
      }
      case 'clear':
        this.cells.set([])
        break
    }
  }

  destroy(): void {
    this.cells.set([])
    if (this.container) {
      this.container.innerHTML = ''
      this.container = null
    }
  }

  getRowCount(): number {
    return this.cells.peek().length
  }
}