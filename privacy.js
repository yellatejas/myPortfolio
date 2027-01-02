(() => {
  // Separate file URLs can have separate storage. Never claim to erase another
  // file's saves or clear the entire origin (other Pages sites can share it).
  if (!['https:', 'http:'].includes(location.protocol)) return;
  const games = new Map([
    ['Silk Relay: Rooftop Rush', ['silk.records.v1', 'silk.audio.v1']],
    ['Crossing Lights: Word Arcade', ['crossing.records.v1', 'crossing.audio.v1']],
    ['Weightshift: Kinetic Gallery', ['weightshift.records.v1', 'weightshift.audio.v1']],
    ['Wildframe: Nature Quest', ['wildframe.v1', 'wildframe.audio.v1']],
    ['Skyline: Jet Trials', ['skyline.v1', 'skyline.audio.v1']],
    ['Prism Break', ['prism-break.v1', 'prism-break.audio.v1']],
    ['Orbital Rescue', ['orbital-rescue.audio.v1']],
    ['Samurai Bow', ['samurai-bow.v1', 'stickman-bow.v1']],
    ['Science Olympiad', ['science-olympiad.v1']],
    ['Math Olympiad', ['math-olympiad.v1']],
    ['Echo Strike', ['echo-strike.profile.1']],
    ['Cybertruck: Beyond the Road', ['beyond-the-road.v1']],
    ['Summit 2048', ['summit2048-v3', 'summit2048-v2']],
    ['Mini-Football', ['football-audio', 'football-played']],
    ['The 1% Challenge', ['one-percent-challenge-best']],
    ['Mystery Reveal', ['mystery-reveal-best-v1']],
    ['Word Rush', ['easy', 'medium', 'hard'].flatMap(level => [
      'word-rush-best-' + level, 'word-rush-best-60s-' + level
    ])]
  ]);
  const select = document.getElementById('saved-game');
  const status = document.getElementById('reset-status');
  const button = document.getElementById('reset');
  for (const name of games.keys()) select.add(new Option(name, name));
  document.getElementById('reset-controls').hidden = false;
  status.textContent = '';
  select.addEventListener('change', () => {
    button.disabled = !games.has(select.value);
    status.textContent = '';
  });
  button.addEventListener('click', () => {
    const name = select.value;
    const keys = games.get(name);
    if (!keys || !window.confirm('Remove all ' + name + ' saves and settings in this browser? This cannot be undone.')) return;
    try {
      for (const key of keys) localStorage.removeItem(key);
      if (keys.some(key => localStorage.getItem(key) !== null)) throw new Error();
      status.textContent = 'No saved data remains for ' + name + ' in this browser on this site.';
      select.value = '';
      button.disabled = true;
      select.focus();
    } catch {
      status.textContent = 'Unable to confirm removal. Some saves may remain. Check your browser’s site data settings.';
    }
  });
})();
