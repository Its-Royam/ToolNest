(function () {
  const { $, el } = TN;
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  let classes = TN.local.get('timetable');

  function render() {
    const shown = days.filter((d, i) => i < 5 || classes.some(c => c.day === d));
    $('#week').replaceChildren(...shown.map(day => {
      const list = classes.filter(c => c.day === day).sort((a, b) => a.start.localeCompare(b.start));
      return el('div', { class: 'day-col' }, el('h3', {}, day), ...(list.length ? list.map(c => el('div', { class: 'slot' },
        el('strong', {}, c.subject), el('div', {}, `${c.start} - ${c.end}`), el('div', {}, c.room || ''),
        el('button', { type: 'button', class: 'no-print', 'aria-label': 'Delete ' + c.subject, onclick: () => { classes = classes.filter(x => x.id !== c.id); TN.local.set('timetable', classes); render(); } }, '×')))
        : [el('p', { class: 'empty' }, 'Free')]));
    }));
  }

  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const c = { id: Date.now(), day: $('#day').value, start: $('#start').value, end: $('#end').value, subject: $('#subject').value.trim(), room: $('#room').value.trim() };
    if (!c.subject) return TN.toast('Enter a subject.', true);
    if (c.end <= c.start) return TN.toast('End time must be after start time.', true);
    const clash = classes.some(x => x.day === c.day && c.start < x.end && c.end > x.start);
    classes.push(c);
    TN.local.set('timetable', classes);
    $('#subject').value = $('#room').value = '';
    render();
    TN.toast(clash ? 'Added, but it overlaps another class.' : 'Class added', clash);
  });
  render();
})();
