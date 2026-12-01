(function () {
  const { $ } = TN;
  const W = 600, H = 800;
  const themes = {
    sage:   { bg: '#F7F3EC', band: '#9CAF88', text: '#3F4A3C', accent: '#3F4A3C', badge: '#fff' },
    sunset: { bg: '#FFF1E3', band: '#E07A5F', text: '#4A2C2A', accent: '#E07A5F', badge: '#fff' },
    night:  { bg: '#232B3A', band: '#C9A857', text: '#F7F3EC', accent: '#C9A857', badge: '#232B3A' },
    blush:  { bg: '#FBEAEA', band: '#C9807D', text: '#523B3B', accent: '#9B5F5C', badge: '#fff' }
  };
  const canvas = new fabric.Canvas('canvas', { width: W, height: H, preserveObjectStacking: true, selection: false, allowTouchScrolling: true });
  let photo = null, positions = {};

  function text(key, content, top, opts) {
    const t = new fabric.Textbox(content, { left: W / 2, top, width: 540, originX: 'center', originY: 'center', textAlign: 'center', fontFamily: 'Poppins', hasControls: false, ...opts });
    // shrink long text until it fits
    while ((t.width > 541 || t.textLines.length > (opts.maxLines || 1)) && t.fontSize > 14) { t.set({ fontSize: t.fontSize - 2, width: 540 }); t.initDimensions(); }
    t.tnKey = key;
    if (positions[key]) t.set(positions[key]);
    canvas.add(t);
  }

  function draw() {
    const c = themes[$('#template').value];
    const v = id => $('#f-' + id).value || ' ';
    canvas.clear();
    canvas.setBackgroundColor(c.bg, () => {});
    const shape = (Type, o) => canvas.add(new Type({ selectable: false, evented: false, ...o }));
    shape(fabric.Rect, { left: 0, top: 0, width: W, height: 150, fill: c.band });
    shape(fabric.Rect, { left: 0, top: 730, width: W, height: 70, fill: c.band });
    shape(fabric.Circle, { left: -70, top: 640, radius: 100, fill: c.band, opacity: .25 });
    shape(fabric.Circle, { left: 480, top: 130, radius: 90, fill: c.band, opacity: .25 });

    text('business', v('business'), 45, { fontSize: 28, fill: c.badge, fontWeight: 600 });
    text('headline', v('headline'), 105, { fontSize: 52, fill: c.badge, fontFamily: 'Playfair Display', fontWeight: 700 });
    if (photo) {
      photo.set(positions.photo || { left: W / 2, top: 330 });
      canvas.add(photo);
    } else {
      shape(fabric.Circle, { left: W / 2, top: 330, originX: 'center', originY: 'center', radius: 140, fill: c.band, opacity: .35 });
      canvas.add(new fabric.Text('Add your photo', { selectable: false, evented: false, left: W / 2, top: 330, originX: 'center', originY: 'center', fontSize: 20, fill: c.text, fontFamily: 'Poppins' }));
    }
    text('offer', v('offer'), 545, { fontSize: 90, fill: c.accent, fontFamily: 'Playfair Display', fontWeight: 700 });
    text('details', v('details'), 645, { fontSize: 24, fill: c.text, maxLines: 3 });
    text('contact', v('contact'), 765, { fontSize: 24, fill: c.badge, fontWeight: 500 });
    canvas.requestRenderAll();
  }

  // Keep the 600x800 design but show it at the width of the screen
  function fit() {
    const w = Math.min(W * .9, $('.canvas-wrap').clientWidth);
    canvas.setDimensions({ width: w + 'px', height: (w * H / W) + 'px' }, { cssOnly: true });
    canvas.calcOffset();
  }

  canvas.on('object:modified', e => {
    const o = e.target;
    positions[o === photo ? 'photo' : o.tnKey] = { left: o.left, top: o.top };
  });

  $('#photo').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8e6) return TN.toast('Choose a JPG, PNG or WEBP under 8 MB.', true);
    const reader = new FileReader();
    reader.onload = () => fabric.Image.fromURL(reader.result, img => {
      img.scale(Math.min(420 / img.width, 300 / img.height));
      img.set({ originX: 'center', originY: 'center', hasControls: false });
      photo = img;
      delete positions.photo;
      draw();
    });
    reader.readAsDataURL(file);
  });

  const image = () => { canvas.discardActiveObject().renderAll(); return canvas.toDataURL({ format: 'png', multiplier: 2 }); };
  $('#png').onclick = () => TN.el('a', { href: image(), download: 'flyer.png' }).click();
  $('#pdf').onclick = () => {
    const doc = new jspdf.jsPDF({ unit: 'mm', format: [150, 200] });
    doc.addImage(image(), 'PNG', 0, 0, 150, 200, undefined, 'FAST');
    doc.save('flyer.pdf');
  };
  $('#reset').onclick = () => { positions = {}; draw(); };
  ['template', 'f-business', 'f-headline', 'f-offer', 'f-details', 'f-contact'].forEach(id => $('#' + id).addEventListener('input', draw));
  window.addEventListener('resize', fit);

  Promise.all(['400 20px Poppins', '500 20px Poppins', '600 20px Poppins', '700 20px "Playfair Display"'].map(f => document.fonts.load(f)))
    .finally(() => { draw(); fit(); });
})();
