/**
 * Benchmark engine.
 *
 * Measures how long each framework takes to complete a DOM mutation action.
 * Uses requestAnimationFrame to wait until the browser has painted the result.
 *
 * Strategy (per action, per framework):
 *   1. warmupRuns:   run + rAF — discard timing (JIT warmup)
 *   2. iterations:   run + rAF — measure each, take median
 *
 * Between frameworks we destroy + re-init to avoid cross-contamination.
 */
import type { FrameworkImpl, BenchResult, BenchConfig } from './framework'
import type { BenchAction } from './data'
import { actionCount } from './data'

export const DEFAULT_CONFIG: BenchConfig = {
  iterations: 10,
  warmupRuns: 2,
  gcBetween: false,
}

/** Wait for two animation frames (ensures layout + paint completed). */
function waitForPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}

function maybeGc(): void {
  // @ts-expect-error -- gc is exposed via --js-flags='--expose-gc'
  if (typeof gc === 'function') gc()
}

/** Time a single action including paint. */
async function timeAction(
  fw: FrameworkImpl,
  action: BenchAction,
  targetId?: number,
): Promise<number> {
  const start = performance.now()
  fw.run(action, targetId)
  await waitForPaint()
  return performance.now() - start
}

/** Run a full benchmark sequence for one framework + action. */
async function benchOne(
  fw: FrameworkImpl,
  action: BenchAction,
  config: BenchConfig,
): Promise<number[]> {
  const times: number[] = []

  // Warmup
  for (let i = 0; i < config.warmupRuns; i++) {
    fw.run(action)
    await waitForPaint()
  }
  // Reset to clean state after warmup
  fw.run('clear')
  await waitForPaint()

  if (config.gcBetween) maybeGc()

  // Row-based actions that need pre-existing data
  const rowNeedsPreload = ['select', 'remove', 'swap', 'updateAll', 'partialUpdate']
  const treeUpdateActions = ['treeUpdateOne', 'treeUpdateRow', 'treeUpdateAll']

  for (let i = 0; i < config.iterations; i++) {
    if (rowNeedsPreload.includes(action)) {
      fw.run('create1000')
      await waitForPaint()
    } else if (treeUpdateActions.includes(action)) {
      fw.run('treeBuild')
      await waitForPaint()
    }

    const t = await timeAction(fw, action)
    times.push(t)

    // Clean up between iterations for create/append/treeBuild
    if (action.startsWith('create') || action === 'append1000' || action === 'treeBuild') {
      fw.run('clear')
      await waitForPaint()
    }
  }

  return times
}

/** Calculate median of an array. */
export function median(arr: number[]): number {
  if (arr.length === 0) return 0
  const sorted = [...arr].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2
}

export interface ProgressUpdate {
  framework: string
  action: BenchAction
  iteration: number
  totalIterations: number
  partialResult?: number  // median so far
}

export interface RunOptions {
  frameworks: FrameworkImpl[]
  actions: BenchAction[]
  config?: Partial<BenchConfig>
  containers: Record<string, HTMLElement>  // keyed by fw.name
  onProgress?: (update: ProgressUpdate) => void
}

/** Run the full benchmark matrix and return results grouped by action. */
export async function runBenchmarks(opts: RunOptions): Promise<BenchResult[]> {
  const config = { ...DEFAULT_CONFIG, ...opts.config }
  const results: BenchResult[] = []

  for (const fw of opts.frameworks) {
    const container = opts.containers[fw.name]
    if (!container) {
      console.warn(`No container for framework ${fw.name}, skipping.`)
      continue
    }

    for (const action of opts.actions) {
      // Fresh init for each action to avoid state carryover
      container.innerHTML = ''
      fw.init(container)

      try {
        const times = await benchOne(fw, action, config)
        const med = median(times)

        opts.onProgress?.({
          framework: fw.name,
          action,
          iteration: config.iterations,
          totalIterations: config.iterations,
          partialResult: med,
        })

        results.push({
          framework: fw.name,
          color: fw.color,
          action,
          durationMs: med,
          rowCount: fw.getRowCount(),
        })
      } finally {
        fw.destroy()
        container.innerHTML = ''
      }
    }
  }

  return results
}