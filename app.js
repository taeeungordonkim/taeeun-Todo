import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getDatabase, ref, push, onChildAdded } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDf6-f-ytTjOQyinTHBXstgyucJenbz18o",
  authDomain: "taeeun-todo-backend.firebaseapp.com",
  projectId: "taeeun-todo-backend",
  storageBucket: "taeeun-todo-backend.firebasestorage.app",
  messagingSenderId: "1047953698119",
  appId: "1:1047953698119:web:0d24c64802586b78743062",
  databaseURL: "https://taeeun-todo-backend-default-rtdb.firebaseio.com"
};

export const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);
const todosRef = ref(db, 'todos');

(() => {
  const STORAGE_KEY = 'todos-v1';

  /** @type {HTMLFormElement} */
  const form = document.getElementById('todo-form');
  /** @type {HTMLInputElement} */
  const input = document.getElementById('todo-input');
  /** @type {HTMLUListElement} */
  const list = document.getElementById('todo-list');
  /** @type {HTMLButtonElement} */
  const clearCompletedBtn = document.getElementById('clear-completed');
  /** @type {Node} */
  const template = document.getElementById('todo-item-template');

  /** @typedef {{ id: string; text: string; completed: boolean; createdAt: number }} Todo */
  /** @type {Todo[]} */
  let todos = [];
  /** @type {'all'|'active'|'completed'} */
  let filter = 'all';

  // Initial render
  render();

  // Realtime: 서버에서 추가된 항목 수신
  onChildAdded(todosRef, (snapshot) => {
    const v = snapshot.val();
    const todo = /** @type {Todo} */ ({ id: snapshot.key, text: v.text, completed: !!v.completed, createdAt: v.createdAt || 0 });
    // 중복 방지
    if (todos.some(t => t.id === todo.id)) return;
    todos.unshift(todo);
    render();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const payload = { text, completed: false, createdAt: Date.now() };
    push(todosRef, payload);
    input.value = '';
  });

  clearCompletedBtn.addEventListener('click', () => {
    todos = todos.filter(t => !t.completed);
    saveToStorage();
    render();
  });

  document.querySelectorAll('.filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      filter = /** @type any */ (btn.getAttribute('data-filter'));
      render();
    });
  });

  list.addEventListener('click', (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    const item = target.closest('li.todo');
    if (!item) return;
    const id = item.getAttribute('data-id');
    if (!id) return;

    if (target.classList.contains('delete')) {
      todos = todos.filter(t => t.id !== id);
      saveAndRender();
      return;
    }

    if (target.classList.contains('edit')) {
      startEdit(item, id);
      return;
    }
  });

  list.addEventListener('change', (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    if (target.classList.contains('todo__checkbox')) {
      const item = target.closest('li.todo');
      if (!item) return;
      const id = item.getAttribute('data-id');
      if (!id) return;
      const todo = todos.find(t => t.id === id);
      if (!todo) return;
      todo.completed = !todo.completed;
      saveAndRender();
    }
  });

  function render() {
    list.innerHTML = '';
    const fragment = document.createDocumentFragment();
    getFilteredTodos().forEach((todo) => {
      const node = /** @type {HTMLElement} */ (template.content.firstElementChild.cloneNode(true));
      node.setAttribute('data-id', todo.id);
      if (todo.completed) node.classList.add('completed');
      const checkbox = /** @type {HTMLInputElement} */ (node.querySelector('.todo__checkbox'));
      const textSpan = /** @type {HTMLSpanElement} */ (node.querySelector('.todo__text'));
      checkbox.checked = todo.completed;
      textSpan.textContent = todo.text;
      fragment.appendChild(node);
    });
    list.appendChild(fragment);
  }

  function startEdit(item, id) {
    const span = /** @type {HTMLSpanElement} */ (item.querySelector('.todo__text'));
    const original = span.textContent || '';
    const input = document.createElement('input');
    input.type = 'text';
    input.value = original;
    input.className = 'inline-edit';
    input.setAttribute('aria-label', '내용 편집');
    span.replaceWith(input);
    input.focus();
    input.select();

    const finish = (commit) => {
      const todo = todos.find(t => t.id === id);
      if (!todo) return;
      if (commit) {
        const next = input.value.trim();
        if (next) todo.text = next; else todos = todos.filter(t => t.id !== id);
      }
      saveAndRender();
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') finish(true);
      if (e.key === 'Escape') finish(false);
    });
    input.addEventListener('blur', () => finish(true));
  }

  function getFilteredTodos() {
    if (filter === 'active') return todos.filter(t => !t.completed);
    if (filter === 'completed') return todos.filter(t => t.completed);
    return todos;
  }

  function saveAndRender() { saveToStorage(); render(); }

  function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(Boolean);
    } catch {
      return [];
    }
  }
})();


