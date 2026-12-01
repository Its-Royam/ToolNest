(function () {
  const { $, el } = TN;
  const S = 1080;
  const backgrounds = { cream: ['#F7F3EC', '✿', '#C9807D', '#3F4A3C'], night: ['#1F2740', '★', '#E6C675', '#ffffff'], sage: ['#9CAF88', '●', '#F7F3EC', '#26301F'], blush: ['#F8E1E1', '♥', '#D98C8C', '#6B3E3C'] };
  const canvas = new fabric.StaticCanvas('canvas', { width: S, height: S });
  const spots = [[110, 120, 60], [260, 230, 34], [920, 110, 46], [800, 220, 70], [150, 880, 72], [300, 970, 40], [900, 900, 60], [980, 700, 32], [80, 520, 30], [540, 90, 38], [620, 960, 52]];

  function draw() {
    const [bg, symbol, deco, ink] = backgrounds[$('#bg').value];
    const effect = $('#effect').value, font = $('#font').value, name = $('#name').value.trim() || 'Name';
    canvas.clear();
    canvas.setBackgroundColor(bg, () => {});
    spots.forEach(([left, top, size]) => canvas.add(new fabric.Text(symbol, { left, top, fontSize: size, fill: deco, opacity: .55, originX: 'center', originY: 'center' })));

    const text = new fabric.Text(name, { left: S / 2, top: S / 2 - 40, originX: 'center', originY: 'center', fontFamily: font, fontSize: 260, fill: ink,
      fontWeight: font === 'Playfair Display' ? 700 : (font === 'Dancing Script' || font === 'Poppins' ? 600 : 400), padding: 40 });
    if (text.width > 920) text.set('fontSize', Math.floor(260 * 920 / text.width));
    text.initDimensions();

    const gradient = colors => new fabric.Gradient({ type: 'linear', coords: { x1: 0, y1: 0, x2: text.width, y2: 0 }, colorStops: colors.map((color, i) => ({ offset: i / (colors.length - 1), color })) });
    if (effect === 'shadow') text.set('shadow', new fabric.Shadow({ color: deco, offsetX: 12, offsetY: 12, blur: 0 }));
    if (effect === 'neon') text.set({ fill: '#ffffff', stroke: '#E0529C', strokeWidth: 3, shadow: new fabric.Shadow({ color: '#E0529C', blur: 55 }) });
    if (effect === 'gold') text.set({ fill: gradient(['#8C6A1D', '#F4D77A', '#A87F24', '#F7E6A1', '#8C6A1D']), shadow: new fabric.Shadow({ color: 'rgba(0,0,0,.35)', offsetX: 4, offsetY: 6, blur: 8 }) });
    if (effect === 'rainbow') text.set({ fill: gradient(['#E0605A', '#E9A23B', '#5BA66B', '#4E8FC7', '#8E6BBF']) });
    if (effect === 'outline') text.set({ fill: 'transparent', stroke: ink, strokeWidth: 5 });
    canvas.add(text);

    const sub = $('#sub').value.trim();
    if (sub) {
      const line = new fabric.Text(sub, { left: S / 2, top: S / 2 + 190, originX: 'center', originY: 'center', fontFamily: 'Poppins', fontSize: 46, fill: ink, charSpacing: 150 });
      if (line.width > 920) line.scale(920 / line.width);
      canvas.add(line);
    }
    canvas.requestRenderAll();
  }

  function fit() {
    const w = $('.canvas-wrap').clientWidth;
    canvas.setDimensions({ width: w + 'px', height: w + 'px' }, { cssOnly: true });
  }

  ['name', 'sub'].forEach(id => $('#' + id).addEventListener('input', draw));
  ['font', 'effect', 'bg'].forEach(id => $('#' + id).addEventListener('change', () => { fabric.util.clearFabricFontCache(); draw(); }));
  $('#png').onclick = () => el('a', { href: canvas.toDataURL({ format: 'png' }), download: 'name-art.png' }).click();
  window.addEventListener('resize', fit);
  Promise.all(['400 40px Pacifico', '600 40px "Dancing Script"', '700 40px "Playfair Display"', '400 40px "Bebas Neue"', '600 40px Poppins', '400 40px Poppins'].map(f => document.fonts.load(f)))
    .finally(() => { draw(); fit(); });
})();
