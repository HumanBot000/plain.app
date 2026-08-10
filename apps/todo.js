plain.install({
  id: 'todo',
  label: '[todo]',
  render(el, store) {
    const todos = store.get('list', []);

    el.innerHTML = `
      <style>
        .todo-wrap { display: flex; flex-direction: column; height: 100%; font-family: monospace; }
        .todo-input { background: transparent; border: none; border-bottom: 1px solid #333; color: #00FF99; padding: 1rem 0; font-family: monospace; font-size: 16px; outline: none; margin-bottom: 2rem; }
        .todo-list { list-style: none; overflow-y: auto; flex: 1; }
        .todo-item { display: flex; align-items: center; gap: 1rem; padding: 0.5rem 0; cursor: pointer; color: #aaa; }
        .todo-item.done { text-decoration: line-through; color: #444; }
        .todo-item:hover { color: #fff; }
        .todo-check { color: #00FF99; }
      </style>
      <div class="todo-wrap">
        <input type="text" class="todo-input" placeholder="Add task..." autofocus>
        <ul class="todo-list">
          ${todos.map((t, i) => `
            <li class="todo-item ${t.done ? 'done' : ''}" data-index="${i}">
              <span class="todo-check">${t.done ? '[x]' : '[ ]'}</span>
              <span class="todo-text">${t.text}</span>
            </li>
          `).join('')}
        </ul>
      </div>
    `;

    const input = el.querySelector('.todo-input');
    const list = el.querySelector('.todo-list');

    const save = () => store.set('list', todos);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && input.value.trim()) {
        todos.unshift({ text: input.value.trim(), done: false });
        input.value = '';
        save();
        this.render(el, store);
      }
    });

    list.addEventListener('click', (e) => {
      const item = e.target.closest('.todo-item');
      if (item) {
        const index = item.dataset.index;
        todos[index].done = !todos[index].done;
        save();
        this.render(el, store);
      }
    });
  }
});
