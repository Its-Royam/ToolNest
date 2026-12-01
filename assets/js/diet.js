TN.$$('#days [data-day]').forEach(btn => btn.addEventListener('click', () => {
  TN.$$('#days [data-day]').forEach(b => b.classList.toggle('active', b === btn));
  TN.$$('.day-plan').forEach(p => { p.hidden = p.dataset.plan !== btn.dataset.day; });
}));
