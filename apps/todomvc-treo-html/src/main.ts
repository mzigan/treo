import { h, html, render, effect, afterUpdate, type TreoNode, type Signal } from 'treo'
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
  return html`
    <header class="header">
      <h1>todos</h1>
      <input class="new-todo" type="text" placeholder="What needs to be done?" autofocus
        onkeypress=${(e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            const input = e.target as HTMLInputElement
            if (input.value.trim()) {
              state.addTodo(input.value.trim())
              input.value = ''
            }
          }
        }}
      />
    </header>
  `
}

// ─── ToggleAll ───────────────────────────────────────────────────────────────

function ToggleAll(): TreoNode {
  // Use h() because html`...` doesn't support `show`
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

  // Use h() because html`...` doesn't support reactive class objects or ref
  return h('li',
    { class: { 'completed': () => todoSig().completed, 'editing': () => state.editingId() === todoSig().id } },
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
  // Use h() because html`...` doesn't support `each`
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
  return html`
    <footer class="footer">
      <span class="todo-count">
        <strong>${() => String(state.activeCount())}</strong>
        <span>${() => ` ${state.activeCount() === 1 ? 'item' : 'items'} left`}</span>
      </span>
      <ul class="filters">
        <li>
          <a href="#/" class="${() => state.filter() === 'all' ? 'selected' : ''}">All</a>
        </li>
        <li>
          <a href="#/active" class="${() => state.filter() === 'active' ? 'selected' : ''}">Active</a>
        </li>
        <li>
          <a href="#/completed" class="${() => state.filter() === 'completed' ? 'selected' : ''}">Completed</a>
        </li>
      </ul>
    </footer>
  `
}

// ─── App ─────────────────────────────────────────────────────────────────────

// Footer visibility needs show, so wrap in h()
const footer = h('div', { show: () => state.allCount() > 0 }, Footer())

// Clear completed button — needs show
const clearBtn = h('button.clear-completed', {
  show: () => state.completedCount() > 0,
  textStatic: 'Clear completed',
  events: { onclick: () => state.clearCompleted() },
})

render(
  h('section.todoapp', Header(), Main(), footer, clearBtn),
  '#todoapp',
)