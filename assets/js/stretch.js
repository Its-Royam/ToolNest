(function () {
  const { $ } = TN;
  // each pose: head [x, y] and the lines of the stick figure (original drawings)
  const poses = [
    ['Neck side tilt', 'Sit tall. Slowly tilt your head towards one shoulder. Change sides halfway.', [118, 52], 'M113 63L100 82V135M100 85L72 130M100 85L128 130M100 135L80 190M100 135L120 190'],
    ['Shoulder rolls', 'Lift your shoulders, roll them back and down in slow circles.', [100, 45], 'M100 66V135M100 82L70 74L62 120M100 82L130 74L138 120M100 135L82 190M100 135L118 190'],
    ['Overhead reach', 'Link your fingers, turn palms up and reach towards the ceiling.', [100, 62], 'M100 82V138M100 90L74 55L96 18M100 90L126 55L104 18M100 138L82 190M100 138L118 190'],
    ['Side bend', 'Raise one arm and lean gently to the opposite side. Change sides halfway.', [76, 55], 'M82 74Q105 100 100 138M86 82Q80 30 44 28M88 90L128 132M100 138L80 190M100 138L120 190'],
    ['Chest opener', 'Take your arms back behind you and gently open your chest.', [100, 45], 'M100 66V135M100 80L56 96L40 130M100 80L144 96L160 130M100 135L82 190M100 135L118 190'],
    ['Gentle forward fold', 'Bend your knees a little, fold forward softly and let your arms hang. Rise slowly.', [48, 126], 'M62 112Q90 78 130 105M68 108L62 168M84 96L82 166M130 105L122 148L130 190M130 105L146 148L150 190']
  ];
  let i = 0, left = 0, timer = null, done = false;
  const hold = () => Number($('#hold').value);

  function drawing([x, y], path) {
    return `<svg class="pose" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="105" r="92" fill="#F8E7E3"/><path d="M40 192h120" stroke="#9CAF88" stroke-width="6" stroke-linecap="round"/>
      <g class="move"><circle cx="${x}" cy="${y}" r="19" fill="#E9B89A" stroke="#3F4A3C" stroke-width="5"/><path d="${path}" fill="none" stroke="#3F4A3C" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  }

  function paint() {
    $('#time').textContent = done ? '✔' : `${left}s`;
    $('#bar').style.width = done ? '100%' : `${(i + 1 - left / hold()) / poses.length * 100}%`;
  }

  function show() {
    const [name, how, head, path] = poses[i];
    $('#step').textContent = `Stretch ${i + 1} of ${poses.length}`;
    $('#name').textContent = name;
    $('#how').textContent = how;
    $('#figure').innerHTML = drawing(head, path);   // fixed built-in drawings only
    left = hold();
    done = false;
    paint();
  }

  function pause() { clearInterval(timer); timer = null; $('#start').textContent = 'Start'; }

  function next() {
    if (i < poses.length - 1) { i++; show(); TN.reminder.beep(); return; }
    pause();
    done = true;
    $('#name').textContent = 'Great job!';
    $('#how').textContent = 'Your stretch break is complete.';
    paint();
  }

  $('#start').onclick = () => {
    if (timer) return pause();
    if (done) { i = 0; show(); }
    $('#start').textContent = 'Pause';
    timer = setInterval(() => { left--; if (left <= 0) next(); else paint(); }, 1000);
  };
  $('#skip').onclick = () => { if (!done) next(); };
  $('#restart').onclick = () => { pause(); i = 0; show(); };
  $('#hold').onchange = () => { pause(); show(); };
  show();
})();
