import { signal, computed, effect, batch, type Signal, type Computed } from 'treo'

export interface Todo {
  id: number
  text: string
  completed: boolean
}

export type Filter = 'all' | 'active' | 'completed'

// ─── storageSignal — persist to localStorage ─────────────────────────────────

function storageSignal<T>(key: string, initialValue: T): Signal<T> {
  let storedValue: T
  try {
    const raw = localStorage.getItem(key)
    storedValue = raw !== null ? JSON.parse(raw) : initialValue
  } catch {
    storedValue = initialValue
  }

  const sig = signal(storedValue)

  effect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(sig()))
    } catch { /* ignore */ }
  })

  return sig
}

// ─── State ───────────────────────────────────────────────────────────────────

export interface TodoState {
  filter: Signal<Filter>
  todos: Signal<Todo[]>
  filteredTodos: Computed<Todo[]>
  allCount: Computed<number>
  activeCount: Computed<number>
  completedCount: Computed<number>
  editingId: Signal<number | null>

  addTodo: (text: string) => void
  deleteTodo: (id: number) => void
  clearCompleted: () => void
  toggleTodo: (id: number) => void
  toggleAll: (checked: boolean) => void
  setFilter: (f: Filter) => void
  startEdit: (id: number) => void
  cancelEdit: () => void
  saveEdit: (id: number, text: string) => void
}

export function createTodosState(): TodoState {
  const todos = storageSignal<Todo[]>('treo-todos', [])
  const filter = signal<Filter>('all')
  const editingId = signal<number | null>(null)

  const allCount = computed(() => todos().length)
  const activeCount = computed(() => todos().filter(t => !t.completed).length)
  const completedCount = computed(() => todos().filter(t => t.completed).length)

  const filteredTodos = computed(() => {
    const all = todos()
    switch (filter()) {
      case 'active': return all.filter(t => !t.completed)
      case 'completed': return all.filter(t => t.completed)
      default: return all
    }
  })

  let nextId = allCount() + 1

  function addTodo(text: string) {
    todos.update(list => [...list, { id: nextId++, text, completed: false }])
  }

  function deleteTodo(id: number) {
    todos.update(list => list.filter(t => t.id !== id))
  }

  function clearCompleted() {
    todos.update(list => list.filter(t => !t.completed))
  }

  function toggleTodo(id: number) {
    todos.update(list => list.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  }

  function toggleAll(checked: boolean) {
    todos.update(list => list.map(t => ({ ...t, completed: checked })))
  }

  function setFilter(f: Filter) { filter.set(f) }
  function startEdit(id: number) { editingId.set(id) }
  function cancelEdit() { editingId.set(null) }

  function saveEdit(id: number, text: string) {
    const trimmed = text.trim()
    if (trimmed === '') {
      deleteTodo(id)
    } else {
      todos.update(list => list.map(t => t.id === id ? { ...t, text: trimmed } : t))
    }
    editingId.set(null)
  }

  return {
    filter, todos, filteredTodos, allCount, activeCount, completedCount, editingId,
    addTodo, deleteTodo, clearCompleted, toggleTodo, toggleAll,
    setFilter, startEdit, cancelEdit, saveEdit,
  }
}