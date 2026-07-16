/**
 * Each framework implements this interface.
 * The benchmark engine calls init() once, then run() for each action.
 */
import type { BenchAction, RowData } from './data'

export interface FrameworkImpl {
  name: string
  color: string
  /** Mount the framework into the given container element. */
  init(container: HTMLElement): void
  /** Execute a benchmark action and return when DOM is fully updated. */
  run(action: BenchAction, targetRowId?: number): void
  /** Clean up — remove all DOM and release resources. */
  destroy(): void
  /** Get current row count (for verification). */
  getRowCount(): number
}

export interface BenchResult {
  framework: string
  color: string
  action: BenchAction
  durationMs: number
  rowCount: number
}

export interface BenchConfig {
  iterations: number      // how many times to repeat each action
  warmupRuns: number      // discard first N runs to let JIT warm up
  gcBetween: boolean      // call gc() between actions (Chrome flag required)
}