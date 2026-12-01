(function () {
  const { $, el, money } = TN;
  const store = TN.store('gifts');
  // [name, price Rs, gender (f/m/any), ages (c t a s), occasions (B E W G T), icon]
  const gifts = [
    ['Colouring and craft kit', 900, '', 'c', 'BE', '🖍️'], ['Story book set', 1500, '', 'c', 'BEG', '📚'], ['Building blocks', 2500, '', 'c', 'BE', '🧱'], ['Puzzle game', 800, '', 'ct', 'BET', '🧩'],
    ['Remote control car', 3500, 'm', 'c', 'BE', '🚗'], ['Doll house set', 5500, 'f', 'c', 'BE', '🏠'], ['Kids bicycle', 14000, '', 'c', 'BE', '🚲'], ['School bag', 2200, '', 'ct', 'BEG', '🎒'],
    ['Chocolate box', 1000, '', 'ctas', 'BEWTG', '🍫'], ['Personalised mug', 900, '', 'tas', 'BETG', '☕'], ['Journal and pen set', 1200, '', 'tas', 'BGT', '📓'], ['Indoor plant', 1000, '', 'tas', 'BETW', '🪴'],
    ['Water bottle', 950, '', 'cta', 'BTG', '🚰'], ['Scented candle set', 1800, 'f', 'as', 'BETW', '🕯️'], ['Wireless earbuds', 5000, '', 'ta', 'BEG', '🎧'], ['Power bank', 3500, '', 'ta', 'BEGT', '🔋'],
    ['Wrist watch', 6500, 'm', 'tas', 'BEWG', '⌚'], ['Leather wallet', 2500, 'm', 'tas', 'BEGT', '👛'], ['Perfume', 4500, '', 'tas', 'BEWG', '🌸'], ['Handbag', 4000, 'f', 'tas', 'BEWG', '👜'],
    ['Jewellery set', 6000, 'f', 'tas', 'BEW', '💍'], ['Bangles and mehndi box', 1500, 'f', 'cta', 'E', '✨'], ['Dupatta or shawl', 2800, 'f', 'as', 'BEWT', '🧣'], ['Men\'s kurta', 3800, 'm', 'tas', 'BEW', '👕'],
    ['Skin care basket', 3000, 'f', 'ta', 'BEG', '🧴'], ['Grooming kit', 3000, 'm', 'ta', 'BEG', '🪒'], ['Sports ball and kit', 3000, 'm', 'cta', 'BE', '⚽'], ['Badminton set', 2000, '', 'cta', 'BE', '🏸'],
    ['Smart watch', 9000, '', 'ta', 'BEG', '📱'], ['Laptop backpack', 5500, '', 'ta', 'BG', '💼'], ['Dinner set', 12000, '', 'as', 'WE', '🍽️'], ['Tea set', 5000, '', 'as', 'WET', '🫖'],
    ['Photo frame with memories', 1300, '', 'as', 'BWTE', '🖼️'], ['Bed sheet set', 4500, '', 'as', 'WE', '🛏️'], ['Electric kettle', 4000, '', 'as', 'WT', '♨️'], ['Prayer mat and tasbeeh set', 2500, '', 'as', 'EWT', '📿'],
    ['Warm shawl', 3000, '', 's', 'BET', '🧣'], ['Reading glasses and case', 1500, '', 's', 'BT', '👓'], ['Foot massager', 8500, '', 's', 'BE', '🦶'], ['Dry fruit basket', 3000, '', 'as', 'EWT', '🥜'],
    ['Flower bouquet', 2000, '', 'as', 'BWGT', '💐'], ['Art supplies kit', 2800, '', 'cta', 'BG', '🎨']
  ];
  const ageCode = { child: 'c', teen: 't', adult: 'a', senior: 's' };
  const occCode = { 'Birthday': 'B', 'Eid': 'E', 'Wedding': 'W', 'Graduation': 'G', 'Thank you': 'T' };

  async function save(name, price, occasion) {
    await store.save({ item_name: name, price, occasion });
    await refresh();
  }

  $('#finder').addEventListener('submit', e => {
    e.preventDefault();
    const g = $('#gender').value, a = ageCode[$('#age').value], max = Number($('#budget').value), occ = $('#occasion').value;
    const hits = gifts.filter(x => (!g || !x[2] || x[2] === g) && x[3].includes(a) && x[1] <= max && x[4].includes(occCode[occ]))
      .sort((x, y) => y[1] - x[1]).slice(0, 12);
    $('#results').replaceChildren(...(hits.length ? hits.map(([name, price, , , , icon]) =>
      el('div', { class: 'col-6 col-md-4 col-lg-3' }, el('div', { class: 'panel h-100 text-center d-flex flex-column' },
        el('div', { class: 'fs-1', 'aria-hidden': 'true' }, icon), el('strong', {}, name), el('div', { class: 'small mb-2' }, `About Rs ${money(price)}`),
        el('button', { type: 'button', class: 'btn btn-outline-tn btn-sm mt-auto', onclick: () => TN.run(() => save(name, price, occ), 'Added to your list') }, 'Save'))))
      : [el('p', { class: 'col-12' }, 'No ideas for these choices. Try a higher budget or another occasion.')]));
  });

  $('#own').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#own-name').value.trim();
    if (!name) return TN.toast('Enter a gift name.', true);
    TN.run(async () => { await save(name, Number($('#own-price').value), $('#occasion').value); e.target.reset(); }, 'Added to your list');
  });

  async function refresh() {
    const list = (await store.list()).slice().sort((a, b) => b.id - a.id);
    $('#saved').replaceChildren(...(list.length ? list.map(i => TN.row(
      [el('strong', {}, i.item_name), ` · Rs ${money(i.price)}${i.occasion ? ' · ' + i.occasion : ''}`],
      () => TN.run(async () => { await store.remove(i.id); await refresh(); }, 'Deleted'))) : [el('li', { class: 'empty' }, 'Your list is empty.')]));
  }
  TN.run(refresh);
})();
