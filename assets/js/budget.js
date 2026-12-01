(function () {
  const { $, el, money } = TN;
  const store = TN.store('budgets', 'budget_month');
  let expenses = [];
  const chart = new Chart($('#chart'), {
    type: 'doughnut',
    data: { labels: [], datasets: [{ data: [], backgroundColor: ['#9CAF88', '#E9B89A', '#8FB3C4', '#E6C675', '#B7A7CF', '#D98C8C', '#3F4A3C', '#C8C2B4'] }] },
    options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  });
  const income = () => Math.max(0, Number($('#income').value) || 0);
  const total = () => expenses.reduce((s, x) => s + x.amount, 0);

  function render() {
    $('#expenses').replaceChildren(...(expenses.length ? expenses.map((x, i) =>
      TN.row([el('strong', {}, x.name), ` · ${x.cat} · Rs ${money(x.amount)}`], () => { expenses.splice(i, 1); render(); })
    ) : [el('li', { class: 'empty' }, 'No expenses added yet.')]));
    const byCat = {};
    expenses.forEach(x => { byCat[x.cat] = (byCat[x.cat] || 0) + x.amount; });
    chart.data.labels = Object.keys(byCat);
    chart.data.datasets[0].data = Object.values(byCat);
    chart.update();
    const left = income() - total();
    $('#spent').textContent = 'Rs ' + money(total());
    $('#balance').textContent = (left < 0 ? 'Short by Rs ' : 'Left: Rs ') + money(Math.abs(left));
    $('#balance').style.color = left < 0 ? '#a14440' : '';
  }

  async function refresh() {
    const list = (await store.list()).slice().sort((a, b) => b.budget_month.localeCompare(a.budget_month));
    $('#saved').replaceChildren(...(list.length ? list.map(b => TN.row([
      el('strong', {}, b.budget_month), ` · Income Rs ${money(b.income)} · Expenses Rs ${money(b.total_expense)} `,
      el('button', { type: 'button', class: 'btn btn-link btn-sm p-0 align-baseline', onclick: () => {
        $('#month').value = b.budget_month; $('#income').value = Number(b.income);
        expenses = ((b.details || {}).expenses || []).slice(); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
      } }, 'Open')
    ], () => TN.run(async () => { await store.remove(b.id); await refresh(); }, 'Deleted'))) : [el('li', { class: 'empty' }, 'Nothing saved yet.')]));
  }

  $('#month').value = TN.date().slice(0, 7);
  $('#income').addEventListener('input', render);
  $('#exp-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#ename').value.trim(), amount = Number($('#eamt').value);
    if (!name || !(amount > 0)) return TN.toast('Enter a name and an amount.', true);
    if (expenses.length >= 150) return TN.toast('Maximum 150 expenses per month.', true);
    expenses.push({ name, cat: $('#ecat').value, amount });
    e.target.reset(); render(); $('#ename').focus();
  });
  $('#save').onclick = () => {
    if (!$('#month').value) return TN.toast('Choose a month.', true);
    if (!income() && !expenses.length) return TN.toast('Add income or expenses first.', true);
    TN.run(async () => {
      await store.save({ budget_month: $('#month').value, income: income(), total_expense: total(), details: { expenses } });
      await refresh();
    }, 'Budget saved');
  };
  render();
  TN.run(refresh);
})();
