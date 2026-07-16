/**
 * Shared data model and operations — identical for all frameworks.
 * Modeled after the js-framework-benchmark "row" scenario.
 */

export interface RowData {
  id: number
  label: string
  selected: boolean
}

let _id = 1
function nextId(): number {
  return _id++
}

const adjectives = [
  'pretty', 'large', 'big', 'small', 'tall', 'short', 'long', 'handsome',
  'plain', 'quaint', 'clean', 'elegant', 'easy', 'angry', 'crazy', 'helpful',
  'mushy', 'odd', 'unsightly', 'elated', 'fancy', 'pliant', 'brave', 'fancy',
]
const colours = [
  'red', 'yellow', 'blue', 'green', 'pink', 'brown', 'purple', 'brown',
  'wet', 'dry', 'calm', 'odd', 'sweet', 'sour', 'shiny', 'blazing',
]
const nouns = [
  'table', 'chair', 'house', 'bbq', 'desk', 'car', 'pony', 'cookie',
  'sandwich', 'burger', 'pizza', 'mouse', 'keyboard', 'bag', 'bench',
  'card', 'laptop', 'phone', 'lamp', 'clock', 'vase', 'rug', 'mirror',
]

/** Build N rows with random labels, starting from existing count. */
export function buildRows(count: number, offset = 0): RowData[] {
  const rows: RowData[] = []
  for (let i = 0; i < count; i++) {
    const a = adjectives[Math.floor(Math.random() * adjectives.length)]
    const c = colours[Math.floor(Math.random() * colours.length)]
    const n = nouns[Math.floor(Math.random() * nouns.length)]
    rows.push({ id: nextId() + offset, label: `${a} ${c} ${n}`, selected: false })
  }
  return rows
}

/** Replace every label with a fresh random string. */
export function updateAllLabels(rows: RowData[]): RowData[] {
  for (let i = 0; i < rows.length; i++) {
    const a = adjectives[Math.floor(Math.random() * adjectives.length)]
    const c = colours[Math.floor(Math.random() * colours.length)]
    const n = nouns[Math.floor(Math.random() * nouns.length)]
    rows[i] = { ...rows[i], label: `${a} ${c} ${n}` }
  }
  return rows
}

/** Swap positions of two rows (if enough data). */
export function swapRows(rows: RowData[]): RowData[] {
  if (rows.length <= 998) return rows
  const copy = [...rows]
  const tmp = copy[1]
  copy[1] = copy[998]
  copy[998] = tmp
  return copy
}

/** Remove a row by id. */
export function removeRow(rows: RowData[], id: number): RowData[] {
  return rows.filter((r) => r.id !== id)
}

/** Toggle selection on a row by id. */
export function selectRow(rows: RowData[], id: number): RowData[] {
  return rows.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
}

/** Toggle selected on every 10th row. */
export function partialUpdate(rows: RowData[]): RowData[] {
  return rows.map((r, i) => (i % 10 === 0 ? { ...r, selected: !r.selected } : r))
}

/** Actions available in the benchmark. */
export type BenchAction =
  | 'create1000'
  | 'create5000'
  | 'create10000'
  | 'append1000'
  | 'updateAll'
  | 'partialUpdate'
  | 'select'
  | 'swap'
  | 'remove'
  | 'clear'
  | 'treeBuild'
  | 'treeUpdateOne'
  | 'treeUpdateRow'
  | 'treeUpdateAll'

export const ACTION_DEFS: { action: BenchAction; label: string }[] = [
  { action: 'create1000', label: 'Create 1,000 rows' },
  { action: 'create5000', label: 'Create 5,000 rows' },
  { action: 'create10000', label: 'Create 10,000 rows' },
  { action: 'append1000', label: 'Append 1,000 rows' },
  { action: 'updateAll', label: 'Update every row' },
  { action: 'partialUpdate', label: 'Update every 10th row' },
  { action: 'select', label: 'Select row' },
  { action: 'swap', label: 'Swap rows' },
  { action: 'remove', label: 'Remove row' },
  { action: 'clear', label: 'Clear' },
  { action: 'treeBuild', label: 'Tree: Build 10,000-cell grid' },
  { action: 'treeUpdateOne', label: 'Tree: Update 1 cell' },
  { action: 'treeUpdateRow', label: 'Tree: Update 1 row (100 cells)' },
  { action: 'treeUpdateAll', label: 'Tree: Update all cells' },
]

export function actionCount(a: BenchAction): number {
  switch (a) {
    case 'create1000': return 1000
    case 'create5000': return 5000
    case 'create10000': return 10000
    case 'append1000': return 1000
    default: return 1
  }
}