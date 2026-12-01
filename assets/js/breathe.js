(function () {
  const { $ } = TN;
  const circle = $('#circle');
  const names = ['Breathe in', 'Hold', 'Breathe out', 'Hold'];
  let tick = null, left = 0, phase = 0, phaseLeft = 0, durations = [];
  const clock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  function enter(i) {
    while (!durations[i % 4]) i++;           // skip phases of 0 seconds
    phase = i % 4;
    phaseLeft = durations[phase];
    $('#phase').textContent = names[phase];
    if (phase === 0 || phase === 2) {
      circle.style.transitionDuration = phaseLeft + 's';
      circle.style.transform = phase === 0 ? 'scale(1)' : 'scale(.55)';
    }
  }

  function stop(message) {
    clearInterval(tick); tick = null;
    $('#start').textContent = 'Start';
    $('#phase').textContent = message;
    $('#count').textContent = '';
    circle.style.transitionDuration = '1s';
    circle.style.transform = 'scale(.55)';
    reset();
  }

  function reset() { $('#timer').textContent = clock($('#minutes').value * 60); }

  $('#start').onclick = () => {
    if (tick) return stop('Ready');
    durations = $('#pattern').value.split(',').map(Number);
    left = $('#minutes').value * 60;
    $('#start').textContent = 'Stop';
    enter(0);
    $('#count').textContent = phaseLeft;
    tick = setInterval(() => {
      left--; phaseLeft--;
      $('#timer').textContent = clock(left);
      if (left <= 0) return stop('Well done');
      if (phaseLeft <= 0) enter(phase + 1);
      $('#count').textContent = phaseLeft;
    }, 1000);
  };
  $('#minutes').onchange = () => { if (!tick) reset(); else stop('Ready'); };
  $('#pattern').onchange = () => { if (tick) stop('Ready'); };
})();
