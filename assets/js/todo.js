(function () {
  const { $, $$, el } = TN;
  let tasks = TN.local.get('todo'), filter = 'all';
  const keep = () => { TN.local.set('todo', tasks); render(); };

  function render() {
    const shown = tasks.filter(t => filter === 'all' || (filter === 'done') === t.done)
      .sort((a, b) => a.done - b.done || (a.due || '9999').localeCompare(b.due || '9999'));
    $('#list').replaceChildren(...(shown.length ? shown.map(t => {
      const box = el('input', { type: 'checkbox', class: 'form-check-input me-2', 'aria-label': 'Done: ' + t.text, onchange: () => { t.done = box.checked; keep(); } });
      box.checked = t.done;
      const late = !t.done && t.due && t.due < TN.date();
      return TN.row([box, el('span', { class: t.done ? 'done-task' : '' }, t.text),
        t.due ? el('div', { class: 'small ' + (late ? 'text-danger' : 'text-muted') }, `Due ${TN.niceDate(t.due)}${late ? ' (overdue)' : ''}`) : null],
        () => { tasks = tasks.filter(x => x.id !== t.id); keep(); });
    }) : [el('li', { class: 'empty' }, 'Nothing here.')]));
    $('#count').textContent = `${tasks.filter(t => !t.done).length} left`;
  }

  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('#task').value.trim();
    if (!text) return;
    tasks.push({ id: Date.now(), text, due: $('#due').value, done: false });
    e.target.reset(); keep();
  });
  $$('#filters [data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; $$('#filters [data-f]').forEach(x => x.classList.toggle('active', x === b)); render(); });
  render();
})();
