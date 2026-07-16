import { h, render, effect, afterUpdate, type TreoNode, type Signal } from 'treo'
import { createTodosState, type Todo, type TodoState } from './state'

// ═══════════════════════════════════════════════════════════════════════════
// State
// ═══════════════════════════════════════════════════════════════════════════

const state = createTodosState()

// ═══════════════════════════════════════════════════════════════════════════
// Router — hash-based filter routing
// ═══════════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════════
// Components
// ═══════════════════════════════════════════════════════════════════════════

// ─── Header ────────────────────────────────────────────────────────────────────

function Header(): TreoNode {
  return {
    tag: 'header',
    class: 'header',
    children: [
      { tag: 'h1', textStatic: 'todos' },
      {
        tag: 'input',
        class: 'new-todo',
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
      },
    ],
  }
}

// ─── ToggleAll ─────────────────────────────────────────────────────────────────

function ToggleAll(): TreoNode {
  return {
    tag: 'div',
    class: 'toggle-all-container',
    show: () => state.allCount() > 0,
    children: [
      {
        tag: 'input',
        class: 'toggle-all',
        attrs: { type: 'checkbox', id: 'toggle-all' },
        events: {
          onclick: (e: MouseEvent) => state.toggleAll((e.target as HTMLInputElement).checked),
        },
      },
      {
        tag: 'label',
        class: 'toggle-all-label',
        attrs: { for: 'toggle-all' },
        textStatic: 'Toggle All Input',
      },
    ],
  }
}

// ─── TodoItem ──────────────────────────────────────────────────────────────────

function TodoItem(todoSig: Signal<Todo>): TreoNode {
  let editInput: HTMLInputElement | null = null

  // Auto-focus edit input when entering edit mode
  effect(() => {
    if (state.editingId() === todoSig().id && editInput) {
      afterUpdate(() => {
        editInput?.focus()
        const len = editInput!.value.length
        editInput!.setSelectionRange(len, len)
      })
    }
  })

  return {
    tag: 'li',
    class: {
      'completed': () => todoSig().completed,
      'editing': () => state.editingId() === todoSig().id,
    },
    children: [
      // ── View mode ──
      {
        tag: 'div',
        class: 'view',
        children: [
          {
            tag: 'input',
            class: 'toggle',
            attrs: {
              type: 'checkbox',
              checked: () => todoSig().completed,
            },
            events: {
              onclick: () => state.toggleTodo(todoSig().id),
            },
          },
          {
            tag: 'label',
            text: () => todoSig().text,
            events: {
              ondblclick: () => state.startEdit(todoSig().id),
            },
          },
          {
            tag: 'button',
            class: 'destroy',
            events: {
              onclick: () => state.deleteTodo(todoSig().id),
            },
          },
        ],
      },
      // ── Edit mode ──
      {
        tag: 'input',
        class: 'edit',
        attrs: {
          value: () => todoSig().text,
        },
        ref: (el: HTMLElement | SVGElement) => {
          editInput = el as HTMLInputElement
        },
        events: {
          onkeydown: (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
              state.saveEdit(todoSig().id, (e.target as HTMLInputElement).value)
            }
            if (e.key === 'Escape') {
              state.cancelEdit()
            }
          },
          onblur: (e: Event) => {
            if (state.editingId() === todoSig().id) {
              state.saveEdit(todoSig().id, (e.target as HTMLInputElement).value)
            }
          },
        },
      },
    ],
  }
}

// ─── TodoList ──────────────────────────────────────────────────────────────────

function TodoList(): TreoNode {
  return {
    tag: 'ul',
    class: 'todo-list',
    each: state.filteredTodos,
    key: (t: Todo) => t.id,
    item: (t: Signal<Todo>) => TodoItem(t),
  } as any
}

// ─── Main ──────────────────────────────────────────────────────────────────────

function Main(): TreoNode {
  return {
    tag: 'main',
    class: 'main',
    show: () => state.allCount() > 0,
    children: [
      ToggleAll(),
      TodoList(),
    ],
  }
}

// ─── Footer ────────────────────────────────────────────────────────────────────

function Footer(): TreoNode {
  return {
    tag: 'footer',
    class: 'footer',
    show: () => state.allCount() > 0,
    children: [
      // ── Item count ──
      {
        tag: 'span',
        class: 'todo-count',
        children: [
          { tag: 'strong', text: () => String(state.activeCount()) },
          { tag: 'span', text: () => ` ${state.activeCount() === 1 ? 'item' : 'items'} left` },
        ],
      },
      // ── Filters ──
      {
        tag: 'ul',
        class: 'filters',
        children: [
          {
            tag: 'li',
            children: [{
              tag: 'a',
              class: { selected: () => state.filter() === 'all' },
              attrs: { href: '#/' },
              textStatic: 'All',
            }],
          },
          {
            tag: 'li',
            children: [{
              tag: 'a',
              class: { selected: () => state.filter() === 'active' },
              attrs: { href: '#/active' },
              textStatic: 'Active',
            }],
          },
          {
            tag: 'li',
            children: [{
              tag: 'a',
              class: { selected: () => state.filter() === 'completed' },
              attrs: { href: '#/completed' },
              textStatic: 'Completed',
            }],
          },
        ],
      },
      // ── Clear completed ──
      {
        tag: 'button',
        class: 'clear-completed',
        show: () => state.completedCount() > 0,
        textStatic: 'Clear completed',
        events: { onclick: () => state.clearCompleted() },
      },
    ],
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// App
// ═══════════════════════════════════════════════════════════════════════════

const app: TreoNode = {
  tag: 'section',
  class: 'todoapp',
  children: [
    Header(),
    Main(),
    Footer(),
  ],
}

render(app, '#todoapp')