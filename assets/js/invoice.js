(function () {
  const { $, $$, el, money } = TN;
  const store = TN.store('invoices');
  const val = id => $('#' + id).value.trim();

  function addItem(item = {}) {
    const input = (cls, label, attrs) => el('div', { class: cls }, el('input', { class: 'form-control form-control-sm', 'aria-label': label, placeholder: label, ...attrs }));
    const row = el('div', { class: 'row g-2 mb-2 item-row' },
      input('col-12 col-sm-6', 'Description', { 'data-k': 'name', value: item.name || '', maxlength: 80 }),
      input('col-4 col-sm-2', 'Qty', { 'data-k': 'qty', type: 'number', min: 0, step: 'any', value: item.qty ?? 1 }),
      input('col-5 col-sm-3', 'Price', { 'data-k': 'price', type: 'number', min: 0, step: 'any', value: item.price ?? '' }),
      el('div', { class: 'col-3 col-sm-1' }, el('button', { type: 'button', class: 'btn-del mt-1', 'aria-label': 'Remove item', onclick: () => { row.remove(); update(); } }, '×')));
    $('#items').append(row);
  }

  function read() {
    const items = $$('.item-row').map(r => {
      const g = k => $(`[data-k="${k}"]`, r).value;
      return { name: g('name').trim(), qty: Math.max(0, Number(g('qty')) || 0), price: Math.max(0, Number(g('price')) || 0) };
    }).filter(i => i.name);
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    const taxRate = Math.min(100, Math.max(0, Number(val('tax')) || 0));
    const tax = subtotal * taxRate / 100;
    const discount = Math.min(subtotal + tax, Math.max(0, Number(val('disc')) || 0));
    return { from: val('from'), client: val('client'), no: val('no'), date: val('date'), due: val('due'), cur: val('cur'), notes: val('notes'),
      items, subtotal, taxRate, tax, discount, total: Math.round((subtotal + tax - discount) * 100) / 100 };
  }

  const symbol = c => (c === '€' ? 'EUR' : c);   // jsPDF's built-in font has no euro sign

  function update() {
    const d = read();
    $('#sub').textContent = `${d.cur} ${money(d.subtotal)}`;
    $('#taxv').textContent = `${d.cur} ${money(d.tax)}`;
    $('#discv').textContent = `${d.cur} ${money(d.discount)}`;
    $('#total').textContent = `${d.cur} ${money(d.total)}`;
  }

  function valid(d) {
    if (!$('#inv-form').reportValidity()) return false;
    if (!d.items.length) { TN.toast('Add at least one item with a description.', true); return false; }
    return true;
  }

  function makePdf(d) {
    const doc = new jspdf.jsPDF();
    const cur = symbol(d.cur), amount = n => `${cur} ${money(n)}`;
    doc.setFillColor(63, 74, 60).rect(0, 0, 210, 34, 'F');
    doc.setTextColor(255).setFont('helvetica', 'bold').setFontSize(24).text('INVOICE', 15, 22);
    doc.setFontSize(11).setFont('helvetica', 'normal').text(`No: ${d.no}`, 195, 14, { align: 'right' }).text(`Date: ${d.date}`, 195, 21, { align: 'right' });
    if (d.due) doc.text(`Due: ${d.due}`, 195, 28, { align: 'right' });
    doc.setTextColor(40);
    const from = doc.splitTextToSize(d.from, 80), to = doc.splitTextToSize(d.client, 80);
    doc.setFont('helvetica', 'bold').text('From', 15, 46).text('Bill to', 115, 46);
    doc.setFont('helvetica', 'normal').text(from, 15, 53).text(to, 115, 53);
    let y = 60 + Math.max(from.length, to.length) * 5;
    const tableHead = () => {
      doc.setFillColor(156, 175, 136).rect(15, y - 6, 180, 9, 'F');
      doc.setFont('helvetica', 'bold').text('Description', 18, y).text('Qty', 118, y, { align: 'right' }).text('Price', 155, y, { align: 'right' }).text('Amount', 192, y, { align: 'right' });
      doc.setFont('helvetica', 'normal'); y += 10;
    };
    tableHead();
    d.items.forEach(i => {
      const lines = doc.splitTextToSize(i.name, 85);
      if (y + lines.length * 5 > 270) { doc.addPage(); y = 25; tableHead(); }
      doc.text(lines, 18, y).text(String(i.qty), 118, y, { align: 'right' }).text(money(i.price), 155, y, { align: 'right' }).text(money(i.qty * i.price), 192, y, { align: 'right' });
      y += lines.length * 5 + 3;
      doc.setDrawColor(225).line(15, y - 4, 195, y - 4);
    });
    if (y > 245) { doc.addPage(); y = 25; }
    y += 5;
    [['Subtotal', d.subtotal], [`Tax (${d.taxRate}%)`, d.tax], ['Discount', d.discount]].forEach(([k, v]) => { doc.text(k, 140, y).text(amount(v), 192, y, { align: 'right' }); y += 7; });
    doc.setFont('helvetica', 'bold').setFontSize(13).text('Total', 140, y + 3).text(amount(d.total), 192, y + 3, { align: 'right' });
    if (d.notes) doc.setFont('helvetica', 'italic').setFontSize(10).text(doc.splitTextToSize(d.notes, 180), 15, y + 18);
    doc.save(`invoice-${d.no.replace(/[^\w-]+/g, '_')}.pdf`);
  }

  function load(saved) {
    const d = saved.details || {};
    [['from', d.from], ['client', d.client], ['no', saved.invoice_no], ['date', saved.invoice_date], ['due', d.due], ['cur', d.cur || 'Rs'], ['tax', d.taxRate || 0], ['disc', d.discount || 0], ['notes', d.notes]]
      .forEach(([id, v]) => { $('#' + id).value = v ?? ''; });
    $('#items').replaceChildren();
    (d.items || []).forEach(addItem);
    update();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function refresh() {
    const list = (await store.list()).slice().sort((a, b) => b.id - a.id);
    $('#saved').replaceChildren(...(list.length ? list.map(s => TN.row([
      el('strong', {}, s.invoice_no), ` · ${s.client_name}`, el('br'), `${s.invoice_date} · ${(s.details || {}).cur || ''} ${money(s.total)} `,
      el('button', { type: 'button', class: 'btn btn-link btn-sm p-0 align-baseline', onclick: () => load(s) }, 'Open')
    ], () => TN.run(async () => { await store.remove(s.id); await refresh(); }, 'Deleted'))) : [el('li', { class: 'empty' }, 'Nothing saved yet.')]));
  }

  $('#date').value = TN.date();
  addItem();
  update();
  $('#add-item').onclick = () => addItem();
  $('#inv-form').addEventListener('input', update);
  $('#cur').addEventListener('change', update);
  $('#inv-form').addEventListener('submit', e => e.preventDefault());
  $('#pdf').onclick = () => { const d = read(); if (valid(d)) makePdf(d); };
  $('#save').onclick = () => {
    const d = read();
    if (!valid(d)) return;
    TN.run(async () => {
      await store.save({ invoice_no: d.no, client_name: d.client.split('\n')[0].slice(0, 120), invoice_date: d.date, total: d.total, details: d });
      await refresh();
    }, 'Invoice saved');
  };
  TN.run(refresh);
})();
