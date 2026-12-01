(function () {
  const { $, el, money } = TN;
  const store = TN.store('gifts');
  // [icon, name, level, cost Rs, occasions (B E W G T), materials, steps]
  const ideas = [
    ['💌', 'Handmade greeting card', 'Easy', 250, 'BEWGT', 'Card sheet, colours, glue, ribbon', ['Fold the sheet in half.', 'Decorate the front with drawings or cut-outs.', 'Add ribbon and write a personal message.']],
    ['🫙', 'Memory jar', 'Easy', 400, 'BGT', 'Clean glass jar, coloured paper, pen, ribbon', ['Cut paper into small strips.', 'Write one memory or compliment on each.', 'Fold them into the jar and tie a ribbon.']],
    ['🖼️', 'Decorated photo frame', 'Easy', 700, 'BWGT', 'Plain frame, buttons or shells, glue, photo', ['Plan the pattern around the frame.', 'Glue the pieces and let them dry.', 'Insert the photo.']],
    ['🔖', 'Pressed flower bookmark', 'Easy', 200, 'BGT', 'Dried pressed flowers, card, clear tape, string', ['Cut a card strip.', 'Arrange the flowers and cover with clear tape.', 'Punch a hole and tie the string.']],
    ['🍬', 'Eid treat box', 'Easy', 900, 'ET', 'Small box, butter paper, sweets or dates, tag', ['Line the box with butter paper.', 'Arrange the treats neatly.', 'Close it and add a name tag.']],
    ['🪴', 'Painted plant pot', 'Easy', 600, 'BEGT', 'Clay pot, acrylic paint, brush, small plant, soil', ['Clean and dry the pot.', 'Paint a design and let it dry.', 'Add soil and the plant.']],
    ['📒', 'Hand-covered notebook', 'Easy', 500, 'BGT', 'Notebook, fabric or wrapping paper, glue', ['Cut the cover material slightly larger than the notebook.', 'Glue it and fold the edges inside.', 'Add a name label.']],
    ['📿', 'Beaded bracelet', 'Easy', 350, 'BE', 'Beads, elastic thread, scissors', ['Measure the thread around the wrist with extra length.', 'Add beads in a pattern.', 'Tie a firm knot and trim.']],
    ['🎁', 'Photo explosion box', 'Medium', 1200, 'BWG', 'Thick coloured sheets, photos, glue, ruler', ['Cut a cross shape and fold up the sides.', 'Make a second smaller layer.', 'Stick photos and messages, then add a lid.']],
    ['🕯️', 'Homemade candle', 'Medium', 1000, 'BEWT', 'Candle wax, wick, heat-safe cup, double boiler', ['Fix the wick in the cup.', 'With adult care, melt wax in a double boiler, never over direct flame.', 'Pour slowly and leave to set completely.']],
    ['🧶', 'Wall hanging', 'Medium', 1500, 'BWE', 'Wooden stick, cotton cord, scissors', ['Cut equal lengths of cord.', 'Knot each onto the stick.', 'Tie a simple knot pattern and trim the ends.']],
    ['🧺', 'Customised gift hamper', 'Easy', 2000, 'BEWT', 'Small basket, shredded paper, a few favourite items, wrap', ['Fill the base with shredded paper.', 'Place taller items at the back.', 'Wrap and add a card.']]
  ];
  const occCode = { 'Birthday': 'B', 'Eid': 'E', 'Wedding': 'W', 'Graduation': 'G', 'Thank you': 'T' };

  function render() {
    const occ = $('#occasion').value, level = $('#level').value, max = Number($('#budget').value);
    const hits = ideas.filter(x => (!occ || x[4].includes(occCode[occ])) && (!level || x[2] === level) && x[3] <= max);
    $('#ideas').replaceChildren(...(hits.length ? hits.map(([icon, name, lvl, cost, , materials, steps]) =>
      el('div', { class: 'col-md-6 col-lg-4' }, el('div', { class: 'panel h-100 d-flex flex-column' },
        el('div', { class: 'fs-1', 'aria-hidden': 'true' }, icon), el('h2', {}, name),
        el('div', { class: 'chips' }, el('span', { class: 'chip' }, lvl), el('span', { class: 'chip' }, `About Rs ${money(cost)}`)),
        el('details', { class: 'mb-3' }, el('summary', {}, 'Materials and steps'),
          el('p', { class: 'small mt-2' }, el('strong', {}, 'You need: '), materials),
          el('ol', { class: 'small' }, ...steps.map(s => el('li', {}, s)))),
        el('button', { type: 'button', class: 'btn btn-outline-tn btn-sm mt-auto', onclick: () => TN.run(async () => {
          await store.save({ item_name: 'DIY: ' + name, price: cost, occasion: occ }); await refresh();
        }, 'Added to your list') }, 'Save'))))
      : [el('p', { class: 'col-12' }, 'No ideas for these choices. Try another filter.')]));
  }

  async function refresh() {
    const list = (await store.list()).slice().sort((a, b) => b.id - a.id);
    $('#saved').replaceChildren(...(list.length ? list.map(i => TN.row(
      [el('strong', {}, i.item_name), ` · Rs ${money(i.price)}${i.occasion ? ' · ' + i.occasion : ''}`],
      () => TN.run(async () => { await store.remove(i.id); await refresh(); }, 'Deleted'))) : [el('li', { class: 'empty' }, 'Your list is empty.')]));
  }

  ['occasion', 'level', 'budget'].forEach(id => $('#' + id).addEventListener('change', render));
  render();
  TN.run(refresh);
})();
