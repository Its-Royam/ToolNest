(function () {
  const { $, $$, el } = TN;
  const points = { 'A': 4.0, 'A-': 3.67, 'B+': 3.33, 'B': 3.0, 'B-': 2.67, 'C+': 2.33, 'C': 2.0, 'C-': 1.67, 'D+': 1.33, 'D': 1.0, 'F': 0 };

  function addCourse(c = {}) {
    const grade = el('select', { class: 'form-select', 'data-k': 'grade', 'aria-label': 'Grade' }, ...Object.keys(points).map(g => el('option', {}, g)));
    grade.value = c.grade || 'A';
    const row = el('div', { class: 'row g-2 mb-2 course' },
      el('div', { class: 'col-12 col-sm-6' }, el('input', { class: 'form-control', 'data-k': 'name', placeholder: 'Course name', 'aria-label': 'Course name', value: c.name || '', maxlength: 60 })),
      el('div', { class: 'col-4 col-sm-2' }, el('input', { type: 'number', class: 'form-control', 'data-k': 'ch', min: 1, max: 6, 'aria-label': 'Credit hours', value: c.ch || 3 })),
      el('div', { class: 'col-5 col-sm-3' }, grade),
      el('div', { class: 'col-3 col-sm-1' }, el('button', { type: 'button', class: 'btn-del mt-2', 'aria-label': 'Remove course', onclick: () => { row.remove(); calc(); } }, '×')));
    $('#courses').append(row);
  }

  function calc() {
    const courses = $$('.course').map(r => ({ name: $('[data-k=name]', r).value, ch: Math.min(6, Math.max(0, Number($('[data-k=ch]', r).value) || 0)), grade: $('[data-k=grade]', r).value }));
    const hours = courses.reduce((s, c) => s + c.ch, 0);
    const quality = courses.reduce((s, c) => s + c.ch * points[c.grade], 0);
    const prevG = Math.min(4, Math.max(0, Number($('#pcgpa').value) || 0)), prevH = Math.max(0, Number($('#pch').value) || 0);
    $('#gpa').textContent = (hours ? quality / hours : 0).toFixed(2);
    $('#cgpa').textContent = (hours + prevH ? (quality + prevG * prevH) / (hours + prevH) : 0).toFixed(2);
    $('#hours').textContent = `${hours} credit hours this semester`;
    TN.local.set('gpa', { courses, prevG: $('#pcgpa').value, prevH: $('#pch').value });
  }

  const saved = TN.local.get('gpa', null);
  (saved?.courses?.length ? saved.courses : [{}, {}, {}, {}]).forEach(addCourse);
  $('#pcgpa').value = saved?.prevG || '';
  $('#pch').value = saved?.prevH || '';
  $('#add').onclick = () => { addCourse(); calc(); };
  $('#clear').onclick = () => { if (!confirm('Clear all courses?')) return; $('#courses').replaceChildren(); $('#pcgpa').value = $('#pch').value = ''; addCourse(); calc(); };
  $('.tool-area').addEventListener('input', calc);
  calc();
})();
