import { h, render, effect, afterUpdate, type TreoNode, type Signal } from 'treo'
import { createTodosState, type Todo } from './state'

const state = createTodosState()

// ─── Router ─────────────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
  function applyFilter() {
    const hash = window.location.hash
    if (hash === '#/active') state.setFilter('active')
    else if (hash === '#/completed') state.setFilter('completed')
    else state.setFilter('all')
  }
  applyFilter()
  window.addEventListener('hashchange', applyFilter)
}

// ─── Header ──────────────────────────────────────────────────────────────────

function Header(): TreoNode {
  return h('header.header',
    h('h1', 'todos'),
    h('input.new-todo', {
      attrs: { type: 'text', placeholder: 'What needs to be done?', autofocus: true },
      events: {
        onkeypress: (e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            const input = e.target as HTMLInputElement
            if (input.value.trim()) {
              state.addTodo(input.value.trim())
              input.value = ''
            }
          }
        },
      },
    }),
  )
}

// ─── ToggleAll ───────────────────────────────────────────────────────────────

function ToggleAll(): TreoNode {
  return h('div.toggle-all-container',
    { show: () => state.allCount() > 0 },
    h('input.toggle-all', {
      attrs: { type: 'checkbox', id: 'toggle-all' },
      events: { onclick: (e: MouseEvent) => state.toggleAll((e.target as HTMLInputElement).checked) },
    }),
    h('label.toggle-all-label',
      { attrs: { for: 'toggle-all' } },
      'Toggle All Input',
    ),
  )
}

// ─── TodoItem ────────────────────────────────────────────────────────────────

function TodoItem(todoSig: Signal<Todo>): TreoNode {
  let editInput: HTMLInputElement | null = null

  effect(() => {
    if (state.editingId() === todoSig().id && editInput) {
      afterUpdate(() => {
        editInput?.focus()
        const len = editInput!.value.length
        editInput!.setSelectionRange(len, len)
      })
    }
  })

  return h('li',
    { class: { 'completed': () => todoSig().completed, 'editing': () => state.editingId() === todoSig().id } },
    // ── View mode ──
    h('div.view',
      h('input.toggle', {
        attrs: { type: 'checkbox', checked: () => todoSig().completed },
        events: { onclick: () => state.toggleTodo(todoSig().id) },
      }),
      h('label', {
        text: () => todoSig().text,
        events: { ondblclick: () => state.startEdit(todoSig().id) },
      }),
      h('button.destroy', {
        events: { onclick: () => state.deleteTodo(todoSig().id) },
      }),
    ),
    // ── Edit mode ──
    h('input.edit', {
      attrs: { value: () => todoSig().text },
      ref: (el: HTMLElement | SVGElement) => { editInput = el as HTMLInputElement },
      events: {
        onkeydown: (e: KeyboardEvent) => {
          if (e.key === 'Enter') state.saveEdit(todoSig().id, (e.target as HTMLInputElement).value)
          if (e.key === 'Escape') state.cancelEdit()
        },
        onblur: (e: Event) => {
          if (state.editingId() === todoSig().id) {
            state.saveEdit(todoSig().id, (e.target as HTMLInputElement).value)
          }
        },
      },
    }),
  )
}

// ─── TodoList ────────────────────────────────────────────────────────────────

function TodoList(): TreoNode {
  return h('ul.todo-list', {
    each: state.filteredTodos,
    key: (t: Todo) => t.id,
    item: (t: Signal<Todo>) => TodoItem(t),
  } as any)
}

// ─── Main ────────────────────────────────────────────────────────────────────

function Main(): TreoNode {
  return h('main.main',
    { show: () => state.allCount() > 0 },
    ToggleAll(),
    TodoList(),
  )
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer(): TreoNode {
  return h('footer.footer',
    { show: () => state.allCount() > 0 },
    // Item count
    h('span.todo-count',
      h('strong', { text: () => String(state.activeCount()) }),
      h('span', { text: () => ` ${state.activeCount() === 1 ? 'item' : 'items'} left` }),
    ),
    // Filters
    h('ul.filters',
      h('li', h('a', {
        class: { selected: () => state.filter() === 'all' },
        attrs: { href: '#/' },
      }, 'All')),
      h('li', h('a', {
        class: { selected: () => state.filter() === 'active' },
        attrs: { href: '#/active' },
      }, 'Active')),
      h('li', h('a', {
        class: { selected: () => state.filter() === 'completed' },
        attrs: { href: '#/completed' },
      }, 'Completed')),
    ),
    // Clear completed
    h('button.clear-completed', {
      show: () => state.completedCount() > 0,
      textStatic: 'Clear completed',
      events: { onclick: () => state.clearCompleted() },
    }),
  )
}

// ─── App ─────────────────────────────────────────────────────────────────────

render(h('section.todoapp', Header(), Main(), Footer()), '#todoapp')