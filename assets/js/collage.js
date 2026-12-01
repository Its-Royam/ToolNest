(function () {
  const { $, el } = TN;
  const S = 1080;
  // boxes as fractions: [x, y, width, height]
  const layouts = {
    side: [[0, 0, .5, 1], [.5, 0, .5, 1]],
    stack: [[0, 0, 1, .5], [0, .5, 1, .5]],
    three: [[0, 0, 1, .55], [0, .55, .5, .45], [.5, .55, .5, .45]],
    four: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]]
  };
  const canvas = new fabric.Canvas('canvas', { width: S, height: S, selection: false, allowTouchScrolling: true, preserveObjectStacking: true });
  const photos = [null, null, null, null];   // { img, zoom, left, top }
  let target = 0, selected = null;

  function boxes() {
    const gap = Number($('#gap').value), bottom = $('#caption').value.trim() ? 130 : 0;
    const W = S - gap, H = S - gap - bottom;
    return layouts[$('#layout').value].map(([x, y, w, h]) => ({ left: gap + x * W, top: gap + y * H, width: w * W - gap, height: h * H - gap }));
  }

  // keep the photo covering its whole box
  function clamp(img, b) {
    const hw = img.getScaledWidth() / 2, hh = img.getScaledHeight() / 2;
    img.left = Math.min(b.left + hw, Math.max(b.left + b.width - hw, img.left));
    img.top = Math.min(b.top + hh, Math.max(b.top + b.height - hh, img.top));
  }

  function choose(i) { target = i; $('#file').value = ''; $('#file').click(); }

  function select(i) {
    selected = i;
    const p = i === null ? null : photos[i];
    $('#zoom').disabled = $('#replace').disabled = !p;
    $('#zoom').value = p ? p.zoom : 1;
  }

  function draw() {
    canvas.clear();
    canvas.setBackgroundColor($('#border').value, () => {});
    const list = boxes();
    list.forEach((b, i) => {
      const p = photos[i];
      if (!p) {
        const empty = new fabric.Rect({ ...b, fill: '#E4E9DC', selectable: false, hoverCursor: 'pointer' });
        const label = new fabric.Text(`+ Photo ${i + 1}`, { left: b.left + b.width / 2, top: b.top + b.height / 2, originX: 'center', originY: 'center', fontSize: 38, fontFamily: 'Poppins', fill: '#3F4A3C', selectable: false, evented: false });
        empty.on('mousedown', () => choose(i));
        canvas.add(empty, label);
        return;
      }
      const img = p.img;
      img.scale(Math.max(b.width / img.width, b.height / img.height) * p.zoom);
      img.set({ originX: 'center', originY: 'center', left: p.left ?? b.left + b.width / 2, top: p.top ?? b.top + b.height / 2, hasControls: false, hasBorders: false,
        clipPath: new fabric.Rect({ ...b, absolutePositioned: true }) });
      clamp(img, b);
      img.setCoords();
      // only the part inside the box should react to touch
      img.containsPoint = point => point.x / canvas.getZoom() >= b.left && point.x / canvas.getZoom() <= b.left + b.width && point.y / canvas.getZoom() >= b.top && point.y / canvas.getZoom() <= b.top + b.height;
      img.off();
      img.on('mousedown', () => select(i));
      img.on('moving', () => clamp(img, b));
      img.on('modified', () => { p.left = img.left; p.top = img.top; });
      canvas.add(img);
    });
    const caption = $('#caption').value.trim();
    if (caption) {
      const hex = $('#border').value, light = (parseInt(hex.slice(1, 3), 16) * 299 + parseInt(hex.slice(3, 5), 16) * 587 + parseInt(hex.slice(5, 7), 16) * 114) / 1000 > 140;
      canvas.add(new fabric.Text(caption, { left: S / 2, top: S - 70, originX: 'center', originY: 'center', fontSize: 52, fontFamily: 'Dancing Script', fontWeight: 600, fill: light ? '#3F4A3C' : '#ffffff', selectable: false, evented: false }));
    }
    $('#slot-buttons').replaceChildren(...list.map((b, i) => el('button', { type: 'button', class: 'btn btn-outline-tn btn-sm', onclick: () => choose(i) }, `${photos[i] ? 'Change' : 'Add'} photo ${i + 1}`)));
    canvas.requestRenderAll();
  }

  const reposition = () => { photos.forEach(p => { if (p) p.left = p.top = null; }); draw(); };

  function fit() {
    const w = $('.canvas-wrap').clientWidth;
    canvas.setDimensions({ width: w + 'px', height: w + 'px' }, { cssOnly: true });
    canvas.calcOffset();
  }

  $('#file').addEventListener('change', e => {
    const file = e.target.files[0], slot = target;
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8e6) return TN.toast('Choose a JPG, PNG or WEBP under 8 MB.', true);
    const reader = new FileReader();
    reader.onload = () => fabric.Image.fromURL(reader.result, img => {
      if (!img.width) return TN.toast('That picture could not be opened.', true);
      photos[slot] = { img, zoom: 1, left: null, top: null };
      draw(); select(slot);
    });
    reader.readAsDataURL(file);
  });
  $('#zoom').addEventListener('input', e => { if (selected !== null && photos[selected]) { photos[selected].zoom = Number(e.target.value); draw(); } });
  $('#replace').onclick = () => choose(selected);
  $('#clear').onclick = () => { photos.fill(null); select(null); draw(); };
  $('#layout').addEventListener('change', () => { select(null); reposition(); });
  $('#gap').addEventListener('input', reposition);
  $('#caption').addEventListener('input', reposition);
  $('#border').addEventListener('input', draw);
  $('#png').onclick = () => {
    if (!boxes().some((b, i) => photos[i])) return TN.toast('Add at least one photo first.', true);
    if (boxes().some((b, i) => !photos[i])) return TN.toast('Fill every box, or choose a smaller layout.', true);
    canvas.discardActiveObject().renderAll();
    el('a', { href: canvas.toDataURL({ format: 'png' }), download: 'collage.png' }).click();
  };
  window.addEventListener('resize', fit);
  Promise.all(['400 30px Poppins', '600 30px "Dancing Script"'].map(f => document.fonts.load(f))).finally(() => { draw(); fit(); });
})();
