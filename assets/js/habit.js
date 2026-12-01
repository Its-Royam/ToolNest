(function () {
  const { $, el } = TN;
  const store = TN.store('habits', 'entry_date');
  const goals = { water: ['water', 8], walk: ['walk_minutes', 30], sleep: ['sleep_hours', 7] };
  const colors = { water: '#8FB3C4', walk: '#9CAF88', sleep: '#B7A7CF' };
  let entries = [];
  const chart = new Chart($('#chart'), {
    type: 'bar', data: { labels: [], datasets: [] },
    options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100, ticks: { callback: v => v + '%' } } }, plugins: { legend: { position: 'bottom' } } }
  });

  // days in a row (ending today or yesterday) that reached the goal
  function streak([field, goal]) {
    const done = new Set(entries.filter(e => Number(e[field]) >= goal).map(e => e.entry_date));
    let i = done.has(TN.daysAgo(0)) ? 0 : 1, n = 0;
    while (done.has(TN.daysAgo(i))) { n++; i++; }
    return n;
  }

  async function refresh() {
    entries = (await store.list()).slice().sort((a, b) => b.entry_date.localeCompare(a.entry_date));
    const days = [6, 5, 4, 3, 2, 1, 0].map(TN.daysAgo);
    const byDate = Object.fromEntries(entries.map(e => [e.entry_date, e]));
    chart.data.labels = days.map(d => d.slice(5));
    chart.data.datasets = Object.entries(goals).map(([key, [field, goal]]) => ({
      label: key[0].toUpperCase() + key.slice(1), backgroundColor: colors[key],
      data: days.map(d => byDate[d] ? Math.min(100, Math.round(byDate[d][field] / goal * 100)) : 0)
    }));
    chart.update();
    Object.entries(goals).forEach(([key, g]) => { $('#s-' + key).textContent = streak(g); });
    $('#saved').replaceChildren(...(entries.length ? entries.slice(0, 30).map(e => TN.row([
      el('strong', {}, TN.niceDate(e.entry_date)), el('br'), `💧 ${e.water} glasses · 🚶 ${e.walk_minutes} min · 😴 ${Number(e.sleep_hours)} h`
    ], () => TN.run(async () => { await store.remove(e.id); await refresh(); }, 'Deleted'))) : [el('li', { class: 'empty' }, 'No days logged yet.')]));
  }

  $('#date').value = $('#date').max = TN.date();
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    TN.run(async () => {
      await store.save({ entry_date: $('#date').value, water: Number($('#water').value), walk_minutes: Number($('#walk').value), sleep_hours: Number($('#sleep').value) });
      await refresh();
    }, 'Day saved');
  });
  TN.run(refresh);
})();
