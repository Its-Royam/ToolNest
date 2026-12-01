(function () {
  const input = TN.$('#q'), title = TN.$('main h1');
  const filter = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    TN.$$('.tool-item').forEach(card => { const hit = words.every(w => card.dataset.search.includes(w)); card.hidden = !hit; if (hit) shown++; });
    title.textContent = !words.length ? 'All tools' : (shown ? `Results for "${input.value}"` : 'No tool matched');
  };
  input.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 60);
  input.addEventListener('input', filter);
  filter();
})();
