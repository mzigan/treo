import './styles.css'
import { signal, computed, h, render, type TreoNode, type Signal } from 'treo'
import { ACTION_DEFS, type BenchAction } from './data'
import { runBenchmarks, type ProgressUpdate } from './engine'
import type { BenchResult, FrameworkImpl } from './framework'
import { TreoBenchmark } from './frameworks/treo'
import { TreoStaticBenchmark } from './frameworks/treo-static'
import { SolidBenchmark } from './frameworks/solid'
import { VueBenchmark } from './frameworks/vue'
import { DeepTreoBenchmark } from './frameworks/deep-treo'
import { DeepSolidBenchmark } from './frameworks/deep-solid'
import { DeepVueBenchmark } from './frameworks/deep-vue'

// ─── Reactive State ─────────────────────────────────────────────────────────

const selectedActions = signal<Set<BenchAction>>(new Set([
  'create1000', 'create5000', 'create10000', 'updateAll', 'partialUpdate',
  'select', 'swap', 'remove', 'clear',
  'treeBuild', 'treeUpdateOne', 'treeUpdateRow', 'treeUpdateAll',
]))
const iterations = signal(5)
const isRunning = signal(false)
const progress = signal<string>('')
const results = signal<BenchResult[]>([])

// ─── Derived Data ───────────────────────────────────────────────────────────

/** Group results by action for chart rendering. */
const resultsByAction = computed(() => {
  const r = results()
  const map = new Map<BenchAction, BenchResult[]>()
  for (const item of r) {
    const list = map.get(item.action) ?? []
    list.push(item)
    map.set(item.action, list)
  }
  // Sort each group by duration (fastest first)
  for (const [, list] of map) {
    list.sort((a, b) => a.durationMs - b.durationMs)
  }
  return map
})

/** Find the fastest framework for a given action. */
function fastestFor(action: BenchAction): string | null {
  const group = resultsByAction().get(action)
  if (!group || group.length === 0) return null
  return group[0].framework
}

/** Get max duration within an action group (for bar scaling). */
function maxDurationFor(action: BenchAction): number {
  const group = resultsByAction().get(action)
  if (!group || group.length === 0) return 1
  return Math.max(...group.map((r) => r.durationMs), 0.1)
}

// ─── Action Selection ───────────────────────────────────────────────────────

function toggleAction(a: BenchAction): void {
  const current = new Set(selectedActions.peek())
  if (current.has(a)) {
    current.delete(a)
  } else {
    current.add(a)
  }
  selectedActions.set(current)
}

// ─── Run Benchmarks ─────────────────────────────────────────────────────────

async function runAll(): Promise<void> {
  if (isRunning()) return
  const actions = [...selectedActions()]
  if (actions.length === 0) return

  isRunning.set(true)
  results.set([])
  progress.set('Initializing…')

  // Split actions into row-based and tree-based
  const treeActions: BenchAction[] = ['treeBuild', 'treeUpdateOne', 'treeUpdateRow', 'treeUpdateAll']
  const selectedArr = [...selectedActions()]
  const rowActions = selectedArr.filter((a) => !treeActions.includes(a))
  const treeSel = selectedArr.filter((a) => treeActions.includes(a))

  // Row-based frameworks (Treo, Treo Static, SolidJS, Vue)
  const rowFrameworks: FrameworkImpl[] = [
    new TreoBenchmark(),
    new TreoStaticBenchmark(),
    new SolidBenchmark(),
    new VueBenchmark(),
  ]
  const rowContainers: Record<string, HTMLElement> = {
    Treo: document.getElementById('arena-treo')!,
    'Treo Static': document.getElementById('arena-treo-static')!,
    SolidJS: document.getElementById('arena-solid')!,
    Vue: document.getElementById('arena-vue')!,
  }

  // Tree-based frameworks (Treo, SolidJS, Vue — no "Static" variant)
  const treeFrameworks: FrameworkImpl[] = [
    new DeepTreoBenchmark(),
    new DeepSolidBenchmark(),
    new DeepVueBenchmark(),
  ]
  const treeContainers: Record<string, HTMLElement> = {
    Treo: document.getElementById('arena-deep-treo')!,
    SolidJS: document.getElementById('arena-deep-solid')!,
    Vue: document.getElementById('arena-deep-vue')!,
  }

  const onProgress = (update: ProgressUpdate) => {
    progress.set(
      `${update.framework} → ${update.action} (${update.iteration}/${update.totalIterations}) → ${update.partialResult?.toFixed(2) ?? '…'} ms`
    )
  }

  try {
    const allResults: BenchResult[] = []

    // Run row benchmarks
    if (rowActions.length > 0) {
      const res = await runBenchmarks({
        frameworks: rowFrameworks,
        actions: rowActions,
        config: { iterations: iterations() },
        containers: rowContainers,
        onProgress,
      })
      allResults.push(...res)
    }

    // Run tree benchmarks
    if (treeSel.length > 0) {
      const res = await runBenchmarks({
        frameworks: treeFrameworks,
        actions: treeSel,
        config: { iterations: iterations() },
        containers: treeContainers,
        onProgress,
      })
      allResults.push(...res)
    }

    results.set(allResults)
    progress.set(`Done! ${allResults.length} measurements.`)
  } catch (err) {
    progress.set(`Error: ${err instanceof Error ? err.message : String(err)}`)
  } finally {
    isRunning.set(false)
  }
}

// ─── UI Components ──────────────────────────────────────────────────────────

function ActionChip(a: BenchAction, label: string): TreoNode {
  return h('div.chip', {
    class: { active: () => selectedActions().has(a) },
    textStatic: label,
    onclick: () => toggleAction(a),
  })
}

function Controls(): TreoNode {
  // Split ACTION_DEFS into row-based and tree-based groups with a divider
  const rowDefs = ACTION_DEFS.filter((d) => !d.action.startsWith('tree'))
  const treeDefs = ACTION_DEFS.filter((d) => d.action.startsWith('tree'))

  return h('div.controls',
    h('div.control-group',
      h('label.control-label', { textStatic: 'Select Benchmarks' }),
      h('div.action-chips',
        ...rowDefs.map((d) => ActionChip(d.action, d.label)),
        h('div.chip-divider'),
        ...treeDefs.map((d) => ActionChip(d.action, d.label)),
      ),
    ),
    h('div.control-group',
      h('label.control-label', { textStatic: 'Iterations (per action)' }),
      h('div.iter-control',
        h('input.iter-input', {
          attrs: { type: 'number', min: '1', max: '50', value: () => String(iterations()) },
          events: {
            oninput: (e: Event) => {
              const v = parseInt((e.target as HTMLInputElement).value, 10)
              if (v > 0) iterations.set(v)
            },
          },
        }),
        h('span', { textStatic: 'runs (median is reported)' }),
      ),
    ),
    h('button.btn-run', {
      textStatic: 'Run Benchmarks',
      attrs: { disabled: () => isRunning() ? '' : undefined },
      events: { onclick: () => runAll() },
    } as any),
    // Progress bar
    h('div.progress-bar', {
      style: { display: () => progress() ? 'block' : 'none' },
      text: () => progress(),
    }),
  )
}

function ResultsTable(): TreoNode {
  return h('div.results-section',
    h('h2', { textStatic: 'Results Table' }),
    h('table.results-table',
      h('thead',
        h('tr',
          h('th', { textStatic: 'Framework' }),
          h('th', { textStatic: 'Action' }),
          h('th', { textStatic: 'Median (ms)' }),
          h('th', { textStatic: 'Verdict' }),
        ),
      ),
      h('tbody', {
        each: results,
        key: (r: BenchResult) => `${r.framework}-${r.action}`,
        item: (rSig: Signal<BenchResult>) => {
          const isFastest = computed(() => {
            const r = rSig()
            return fastestFor(r.action) === r.framework
          })
          return h('tr',
            h('td',
              h('span.fw-badge', {
                style: { background: () => rSig().color },
                text: () => rSig().framework,
              }),
            ),
            h('td', { text: () => rSig().action }),
            h('td.time-cell', {
              text: () => rSig().durationMs.toFixed(2),
              class: {
                fastest: () => isFastest(),
                slowest: () => !isFastest(),
              },
            }),
            h('td', { text: () => isFastest() ? '🏆 Fastest' : '' }),
          )
        },
      } as any),
    ),
  )
}

function BarChart(action: BenchAction, label: string): TreoNode {
  const groupSignal = computed(() => resultsByAction().get(action) ?? [])
  const maxSignal = computed(() => maxDurationFor(action))

  return h('div.chart-group',
    h('div.chart-title', { textStatic: label }),
    h('div.chart-bars', {
      each: groupSignal,
      key: (r: BenchResult) => r.framework,
      item: (rSig: Signal<BenchResult>) => h('div.bar-row',
        h('div.bar-label', { text: () => rSig().framework }),
        h('div.bar-track',
          h('div.bar-fill', {
            style: {
              width: () => `${Math.max(3, (rSig().durationMs / maxSignal()) * 100)}%`,
              background: () => rSig().color,
            },
            text: () => `${rSig().durationMs.toFixed(1)} ms`,
          }),
        ),
        h('div.bar-value', {
          text: () => `${rSig().durationMs.toFixed(2)}`,
          class: {
            fastest: () => fastestFor(action) === rSig().framework,
          },
        }),
      ),
    } as any),
  )
}

function ChartsSection(): TreoNode {
  return h('div.results-section',
    h('h2', { textStatic: 'Visual Comparison' }),
    ...ACTION_DEFS
      .filter((d) => selectedActions().has(d.action))
      .map((d) => BarChart(d.action, d.label)),
  )
}

// ─── Main App ───────────────────────────────────────────────────────────────

const app: TreoNode = h('div.app',
  h('div.header',
    h('h1', { textStatic: 'Treo Benchmark' }),
    h('p', { textStatic: 'Comparing Treo vs SolidJS vs Vue — DOM rendering performance' }),
  ),
  Controls(),
  h('div', {
    style: { display: () => results().length > 0 ? 'block' : 'none' },
  },
    ResultsTable(),
    ChartsSection(),
  ),
  h('div.empty', {
    style: { display: () => results().length === 0 && !isRunning() ? 'block' : 'none' },
    textStatic: 'Select benchmarks and click "Run Benchmarks" to start.',
  }),
)

render(app, '#app')