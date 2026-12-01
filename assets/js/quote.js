(function () {
  const { $, el } = TN;
  const S = 1080;
  const presets = [['#F7F3EC', '#F7F3EC'], ['#9CAF88', '#F7F3EC'], ['#F6D5C3', '#E8B4BC'], ['#CFE3EA', '#E6DDF1'], ['#FBE7A1', '#F4B393'], ['#3F4A3C', '#1F261E'], ['#232B3A', '#5B4B7A']];
  const canvas = new fabric.Canvas('canvas', { width: S, height: S, selection: false, allowTouchScrolling: true });
  let background = presets[1], photo = null, pos = null, authorPos = null;

  function draw() {
    canvas.clear();
    if (photo) {
      canvas.add(photo);
    } else {
      canvas.add(new fabric.Rect({ width: S, height: S, selectable: false, evented: false,
        fill: new fabric.Gradient({ type: 'linear', coords: { x1: 0, y1: 0, x2: S, y2: S }, colorStops: [{ offset: 0, color: background[0] }, { offset: 1, color: background[1] }] }) }));
    }
    const color = $('#color').value, font = $('#font').value;
    canvas.add(new fabric.Rect({ left: 50, top: 50, width: S - 104, height: S - 104, fill: 'transparent', stroke: color, strokeWidth: 3, opacity: .45, selectable: false, evented: false }));
    const base = { originX: 'center', originY: 'center', textAlign: 'center', fill: color, fontFamily: font, hasControls: false, width: 860 };
    const quote = new fabric.Textbox($('#text').value || ' ', { ...base, left: S / 2, top: S / 2 - 40, fontSize: Number($('#size').value), lineHeight: 1.25, ...(pos || {}) });
    while (quote.height > 700 && quote.fontSize > 24) { quote.set('fontSize', quote.fontSize - 4); quote.initDimensions(); }
    quote.on('modified', () => { pos = { left: quote.left, top: quote.top }; });
    canvas.add(quote);
    const name = $('#author').value.trim();
    if (name) {
      const author = new fabric.Textbox('— ' + name, { ...base, left: S / 2, top: 920, fontSize: 36, ...(authorPos || {}) });
      author.on('modified', () => { authorPos = { left: author.left, top: author.top }; });
      canvas.add(author);
    }
    canvas.requestRenderAll();
  }

  function fit() {
    const w = $('.canvas-wrap').clientWidth;
    canvas.setDimensions({ width: w + 'px', height: w + 'px' }, { cssOnly: true });
    canvas.calcOffset();
  }

  presets.forEach(p => $('#swatches').append(el('button', {
    type: 'button', 'aria-label': 'Background ' + p[0], style: `width:38px;height:38px;border-radius:50%;border:2px solid #cfd6c6;background:linear-gradient(135deg,${p[0]},${p[1]})`,
    onclick: () => {
      background = p; photo = null; $('#photo').value = '';
      $('#color').value = ['#3F4A3C', '#232B3A', '#9CAF88'].includes(p[0]) ? '#ffffff' : '#3f4a3c';
      draw();
    } })));

  $('#bgcolor').addEventListener('input', e => { background = [e.target.value, e.target.value]; photo = null; draw(); });
  $('#photo').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8e6) return TN.toast('Choose a JPG, PNG or WEBP under 8 MB.', true);
    const reader = new FileReader();
    reader.onload = () => fabric.Image.fromURL(reader.result, img => {
      img.set({ originX: 'center', originY: 'center', left: S / 2, top: S / 2, selectable: false, evented: false });
      img.scale(Math.max(S / img.width, S / img.height));
      photo = img;
      $('#color').value = '#ffffff';
      draw();
    });
    reader.readAsDataURL(file);
  });
  ['text', 'author', 'color', 'size'].forEach(id => $('#' + id).addEventListener('input', draw));
  const loadFonts = () => Promise.all(['700 40px "Playfair Display"', '400 40px "Playfair Display"', '400 40px Poppins', '600 40px "Dancing Script"', '400 40px Pacifico', '400 40px "Bebas Neue"'].map(f => document.fonts.load(f)));
  $('#font').addEventListener('change', () => { fabric.util.clearFabricFontCache(); draw(); });
  $('#png').onclick = () => { canvas.discardActiveObject().renderAll(); el('a', { href: canvas.toDataURL({ format: 'png' }), download: 'quote.png' }).click(); };
  window.addEventListener('resize', fit);
  loadFonts().finally(() => { draw(); fit(); });
})();
