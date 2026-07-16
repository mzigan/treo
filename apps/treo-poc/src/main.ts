import {
  h, render, signal, adopt, adoptEl, StateStore,
  Button, Card, Input, Toggle, Badge,
  Alert, ProgressBar, Spinner, Tabs, Dialog,
  type TreoNode, type Signal,
} from 'treo'

const count = signal(0)
const name = signal('World')
const darkMode = signal(true)
const progress = signal(45)

interface Task { id: number; text: string; done: boolean }
const tasks = signal<Task[]>([
  { id: 1, text: 'Learn Treo', done: true },
  { id: 2, text: 'Build components', done: false },
  { id: 3, text: 'Ship to production', done: false },
])
let nextTaskId = 4

const app: TreoNode = h('div.demo',
  Card({
    title: 'Buttons',
    subtitle: 'Button component with variants and sizes',
    children: [
      h('div.btn-row',
        Button({ text: 'Primary', variant: 'primary' }),
        Button({ text: 'Secondary', variant: 'secondary' }),
        Button({ text: 'Ghost', variant: 'ghost' }),
        Button({ text: 'Danger', variant: 'danger' }),
      ),
      h('div.btn-row',
        Button({ text: '−', variant: 'secondary', size: 'sm', onclick: () => count.set(count.peek() - 1) }),
        h('span.count-value', { text: () => String(count()) }),
        Button({ text: '+', variant: 'primary', size: 'sm', onclick: () => count.set(count.peek() + 1) }),
        Button({ text: 'Reset', variant: 'ghost', size: 'sm', onclick: () => count.set(0) }),
      ),
    ],
  }),
  Card({
    title: 'Input & Badge',
    subtitle: 'Two-way binding with Input component',
    children: [
      h('p', { text: () => `Hello, ${name()}!` }),
      Input({
        placeholder: 'Enter your name',
        value: () => name(),
        oninput: (e: InputEvent) => name.set((e.target as HTMLInputElement).value),
      }),
      h('div.badge-row',
        Badge({ text: 'New', variant: 'success' }),
        Badge({ text: 'Beta', variant: 'warning' }),
        Badge({ text: 'Treo v0.1', variant: 'info' }),
      ),
    ],
  }),
  Card({
    title: 'Toggle',
    subtitle: 'Switch component with label',
    children: [
      h('div.toggle-row',
        Toggle({
          label: 'Dark mode',
          checked: () => darkMode(),
          onchange: () => darkMode.set(!darkMode.peek()),
        }),
        h('span', { text: () => darkMode() ? '🟢 ON' : '🔴 OFF' }),
      ),
    ],
  }),
  Card({
    title: 'Alert, Progress & Spinner',
    subtitle: 'Components built with Pure DSL and scoped styles',
    children: [
      Alert({ text: 'Operation completed successfully!', variant: 'success' }),
      Alert({ text: 'Warning: storage almost full', variant: 'warning' }),
      Alert({ text: 'Failed to connect', variant: 'error' }),
      ProgressBar({ value: () => progress(), label: 'Upload progress' }),
      h('div.btn-row',
        Button({ text: '−25%', variant: 'ghost', size: 'sm', onclick: () => progress.set(Math.max(0, progress.peek() - 25)) }),
        Button({ text: '+25%', variant: 'ghost', size: 'sm', onclick: () => progress.set(Math.min(100, progress.peek() + 25)) }),
      ),
      h('div.spinner-row',
        Spinner({ size: 'sm' }),
        Spinner({ size: 'md', label: 'Loading...' }),
        Spinner({ size: 'lg' }),
      ),
    ],
  }),
  // ── Tabs ────────────────────────────────────────────────────────────────────
  Card({
    title: 'Tabs',
    subtitle: 'Component built with html`...` + styledHtml',
    children: [
      Tabs({
        active: 0,
        tabs: [
          { label: 'Overview', content: h('p', { textStatic: 'Overview tab content — general information here.' }) },
          { label: 'Settings', content: h('p', { textStatic: 'Settings tab — configure your preferences.' }) },
          { label: 'About', content: h('p', { textStatic: 'About Treo v0.1 — UI as serializable data.' }) },
        ],
      }),
    ],
  }),

  // ── Dialog ──────────────────────────────────────────────────────────────────
  Card({
    title: 'Dialog (Modal)',
    subtitle: 'Accessibility: focus trap + scroll lock + dismissable',
    children: [
      Button({
        text: 'Open Dialog',
        variant: 'primary',
        onclick: () => dialogOpen.set(true),
      }),
    ],
  }),

  // ── Task List ──────────────────────────────────────────────────────────────
  Card({
    title: 'Task List',
    subtitle: 'Reactive list with per-item signals',
    children: [
      h('p.task-count', { text: () => `${tasks().filter(t => !t.done).length} tasks left` }),
      h('div.task-list', {
        each: tasks,
        key: (t: Task) => t.id,
        item: (t: Signal<Task>) => h('div.task-item',
          { class: { 'task-done': () => t().done } },
          h('input', {
            attrs: { type: 'checkbox', checked: () => t().done },
            events: {
              onchange: (e: Event) => {
                const checked = (e.target as HTMLInputElement).checked
                tasks.update(list => list.map(x => x.id === t().id ? { ...x, done: checked } : x))
              },
            },
          }),
          h('span.task-text', { text: () => t().text }),
          Button({ text: '×', variant: 'ghost', size: 'sm', onclick: () => tasks.update(list => list.filter(x => x.id !== t().id)) }),
        ),
      } as any),
      Input({
        placeholder: 'Add task and press Enter...',
        onkeypress: (e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            const input = e.target as HTMLInputElement
            if (input.value.trim()) {
              tasks.update(list => [...list, { id: nextTaskId++, text: input.value.trim(), done: false }])
              input.value = ''
            }
          }
        },
      }),
    ],
  }),
)

// Dialog overlay (rendered separately, position:fixed)
const dialogOpen = signal(false)
const dialogNode = Dialog({
  open: dialogOpen,
  onClose: () => dialogOpen.set(false),
  title: 'Confirm Action',
  children: [
    h('p', { textStatic: 'Are you sure you want to proceed? This action cannot be undone.' }),
    h('div.btn-row',
      Button({ text: 'Cancel', variant: 'ghost', onclick: () => dialogOpen.set(false) }),
      Button({ text: 'Confirm', variant: 'danger', onclick: () => { alert('Confirmed!'); dialogOpen.set(false) } }),
    ),
  ],
})

render(app, '#app')
render(dialogNode, document.body)

// ═══════════════════════════════════════════════════════════════════════════
// adopt() — Progressive Enhancement
// Makes server-rendered HTML (#adopt-demo) reactive without recreating DOM
// ═══════════════════════════════════════════════════════════════════════════

const adoptState = new StateStore({ count: 0, name: '' })

adopt('#adopt-demo', {
  state: adoptState,
  actions: {
    increment: (s) => s.set('count', s.peek('count') + 1),
    decrement: (s) => s.set('count', s.peek('count') - 1),
  },
})

// ═══════════════════════════════════════════════════════════════════════════
// adoptEl() — Single element chaining
// ═══════════════════════════════════════════════════════════════════════════

const elCount = signal(0)

adoptEl('#el-count')
  .text(() => String(elCount()))

adoptEl('#el-status')
  .text(() => {
    const v = elCount()
    if (v === 0) return 'Zero'
    return v > 0 ? `Positive (${v})` : `Negative (${v})`
  })

adoptEl('#el-inc').on('click', () => elCount.set(elCount.peek() + 1))
adoptEl('#el-dec').on('click', () => elCount.set(elCount.peek() - 1))
