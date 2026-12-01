(function () {
  const { $, el } = TN;
  const store = TN.store('appointments');
  const when = a => `${a.appt_date}T${a.appt_time.slice(0, 5)}`;

  function fill(box, list, emptyText) {
    box.replaceChildren(...(list.length ? list.map(a => TN.row([
      el('strong', {}, a.doctor), el('br'), `${TN.niceDate(a.appt_date)} at ${a.appt_time.slice(0, 5)}`,
      a.notes ? el('div', { class: 'small text-muted' }, a.notes) : null,
      when(a) >= TN.date() ? el('button', { type: 'button', class: 'btn btn-link btn-sm p-0 d-block', onclick: () => calendarFile(a) }, 'Add to phone calendar') : null
    ], () => TN.run(async () => { await store.remove(a.id); await refresh(); }, 'Deleted'))) : [el('li', { class: 'empty' }, emptyText)]));
  }

  // Calendar (.ics) file: the phone's calendar can then alert even when this site is closed
  function calendarFile(a) {
    const stamp = a.appt_date.replace(/-/g, '') + 'T' + a.appt_time.slice(0, 5).replace(':', '') + '00';
    const clean = s => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ToolNest//EN', 'BEGIN:VEVENT', `UID:${a.id}-${stamp}@toolnest`,
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + stamp, 'DURATION:PT30M',
      'SUMMARY:' + clean('Appointment: ' + a.doctor), 'DESCRIPTION:' + clean(a.notes)];
    for (const trigger of ['-P1D', '-PT1H']) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Appointment reminder', 'TRIGGER:' + trigger, 'END:VALARM');
    lines.push('END:VEVENT', 'END:VCALENDAR');
    const link = el('a', { href: URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })), download: 'appointment.ics' });
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function showStatus() {
    const s = TN.reminder.get();
    TN.$$('.lead-opt').forEach(c => { c.checked = s.leads.includes(Number(c.value)); });
    $('#remind-toggle').textContent = s.on ? 'Turn reminders off' : 'Turn reminders on';
    const allowed = window.Notification && Notification.permission === 'granted';
    $('#remind-status').textContent = !s.on ? 'Reminders are off.'
      : (allowed ? 'Reminders are on. Keep a ToolNest tab open.' : 'On-screen reminders are on. Browser notifications are not allowed, so keep this site visible.');
  }

  async function askPermission() {
    try { if (window.Notification && Notification.permission === 'default') await Notification.requestPermission(); } catch { /* not supported */ }
  }

  $('#remind-toggle').onclick = async () => {
    const s = TN.reminder.get();
    s.on = !s.on;
    if (s.on && !s.leads.length) { s.on = false; TN.toast('Tick at least one reminder time.', true); }
    if (s.on) await askPermission();
    TN.reminder.set(s); showStatus(); TN.reminder.check();
  };
  $('#remind-test').onclick = async () => { await askPermission(); TN.reminder.show('Test reminder', 'This is how your appointment reminder will look.'); showStatus(); };
  TN.$$('.lead-opt').forEach(c => c.addEventListener('change', () => {
    const s = TN.reminder.get();
    s.leads = TN.$$('.lead-opt').filter(x => x.checked).map(x => Number(x.value));
    if (!s.leads.length) s.on = false;
    TN.reminder.set(s); showStatus(); TN.reminder.check();
  }));
  TN.ready.then(showStatus);

  async function refresh() {
    const all = (await store.list()).slice().sort((a, b) => when(a).localeCompare(when(b)));
    const now = `${TN.date()}T${new Date().toTimeString().slice(0, 5)}`;
    fill($('#upcoming'), all.filter(a => when(a) >= now), 'No upcoming appointments.');
    fill($('#past'), all.filter(a => when(a) < now).reverse(), 'Nothing here.');
  }

  $('#date').value = TN.date();
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const item = { doctor: $('#doctor').value.trim(), appt_date: $('#date').value, appt_time: $('#time').value, notes: $('#notes').value.trim() };
    if (!item.doctor) return TN.toast('Enter the doctor or clinic name.', true);
    TN.run(async () => { await store.save(item); e.target.reset(); $('#date').value = TN.date(); await refresh(); await TN.reminder.check(); }, 'Appointment added');
  });
  TN.run(refresh);
})();
