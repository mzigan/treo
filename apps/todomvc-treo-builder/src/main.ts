import {
  el, section, header, main, footer, h1, input, ul, li, div,
  span, a, button, label,
  render, signal, effect, afterUpdate,
  type Signal,
} from 'treo'
import { createTodosState, type Todo } from './state'

// ═══════════════════════════════════════════════════════════════════════════
// State
// ═══════════════════════════════════════════════════════════════════════════

const state = createTodosState()

// ─── Router — hash-based filter routing ──────────────────────────────────────

if (typeof window !== 'undefined') {
  const applyFilter = () => {
    const hash = window.location.hash
    if (hash === '#/active') state.setFilter('active')
    else if (hash === '#/completed') state.setFilter('completed')
    else state.setFilter('all')
  }
  applyFilter()
  window.addEventListener('hashchange', applyFilter)
}

// ═══════════════════════════════════════════════════════════════════════════
// Components (Builder API)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Header ──────────────────────────────────────────────────────────────────

const Header = () =>
  header().classStatic('header').children(
    h1().textStatic('todos'),
    input()
      .classStatic('new-todo')
      .attrStatic('type', 'text')
      .attrStatic('placeholder', 'What needs to be done?')
      .attrStatic('autofocus', true)
      .on('onkeypress', (e: KeyboardEvent) => {
        if (e.key === 'Enter') {
          const inputEl = e.target as HTMLInputElement
          if (inputEl.value.trim()) {
            state.addTodo(inputEl.value.trim())
            inputEl.value = ''
          }
        }
      }),
  )

// ─── ToggleAll ───────────────────────────────────────────────────────────────

const ToggleAll = () =>
  div().classStatic('toggle-all-container').show(() => state.allCount() > 0).children(
    input()
      .classStatic('toggle-all')
      .attrStatic('type', 'checkbox')
      .attrStatic('id', 'toggle-all')
      .on('onclick', (e: MouseEvent) => state.toggleAll((e.target as HTMLInputElement).checked)),
    label()
      .classStatic('toggle-all-label')
      .attrStatic('for', 'toggle-all')
      .textStatic('Toggle All Input'),
  )

// ─── TodoItem ────────────────────────────────────────────────────────────────

function TodoItem(todoSig: Signal<Todo>) {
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

  return li()
    .classIf('completed', () => todoSig().completed)
    .classIf('editing', () => state.editingId() === todoSig().id)
    .children(
      // View mode
      div().classStatic('view').children(
        input()
          .classStatic('toggle')
          .attrStatic('type', 'checkbox')
          .attr('checked', () => todoSig().completed)
          .on('onclick', () => state.toggleTodo(todoSig().id)),
        label()
          .text(() => todoSig().text)
          .on('ondblclick', () => state.startEdit(todoSig().id)),
        button()
          .classStatic('destroy')
          .on('onclick', () => state.deleteTodo(todoSig().id)),
      ),
      // Edit mode
      input()
        .classStatic('edit')
        .attr('value', () => todoSig().text)
        .ref((el: HTMLElement | SVGElement) => { editInput = el as HTMLInputElement })
        .on('onkeydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter') state.saveEdit(todoSig().id, (e.target as HTMLInputElement).value)
          if (e.key === 'Escape') state.cancelEdit()
        })
        .on('onblur', (e: Event) => {
          if (state.editingId() === todoSig().id) {
            state.saveEdit(todoSig().id, (e.target as HTMLInputElement).value)
          }
        }),
    )
}

// ─── TodoList ─────────────────────────════════════════════════════════════†

const TodoList = () =>
  ul().classStatic('todo-list').each(
    state.filteredTodos,
    (t: Todo) => t.id,
    (t: Signal<Todo>) => TodoItem(t),
  )

// ─── Main ────────────────────────────────────────────────────────────────────

const MainSection = () =>
  main().classStatic('main').show(() => state.allCount() > 0).children(
    ToggleAll(),
    TodoList(),
  )

// ─── Footer ──────────────────────────────────────────────────────────────────

const FooterEl = () =>
  footer().classStatic('footer').show(() => state.allCount() > 0).children(
    span().classStatic('todo-count').children(
      el('strong').text(() => String(state.activeCount())),
      el('span').text(() => ` ${state.activeCount() === 1 ? 'item' : 'items'} left`),
    ),
    ul().classStatic('filters').children(
      li().children(
        a()
          .classIf('selected', () => state.filter() === 'all')
          .attrStatic('href', '#/')
          .textStatic('All'),
      ),
      li().children(
        a()
          .classIf('selected', () => state.filter() === 'active')
          .attrStatic('href', '#/active')
          .textStatic('Active'),
      ),
      li().children(
        a()
          .classIf('selected', () => state.filter() === 'completed')
          .attrStatic('href', '#/completed')
          .textStatic('Completed'),
      ),
    ),
    button()
      .classStatic('clear-completed')
      .show(() => state.completedCount() > 0)
      .textStatic('Clear completed')
      .on('onclick', () => state.clearCompleted()),
  )

// ═══════════════════════════════════════════════════════════════════════════
// App
// ═══════════════════════════════════════════════════════════════════════════

const app = section()
  .classStatic('todoapp')
  .children(Header(), MainSection(), FooterEl())

render(app, '#todoapp')