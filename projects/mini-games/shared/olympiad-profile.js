// Both Olympiads share this save format. Only known properties cross the storage boundary.
const OlympiadProfile = (() => {
  const levels = ['easy', 'medium', 'hard'];
  const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const flag = n => typeof n === 'boolean';
  const idFor = (id, level) => typeof id === 'string' && id.length <= 100 &&
    id.startsWith(level + '-') && /^[a-z0-9-]+$/.test(id);

  function deck(rows, level) {
    if (!Array.isArray(rows) || rows.length > 200) return [];
    const seen = new Set();
    for (const row of rows) {
      if (!Array.isArray(row) || !row.length || row.length > 5) return [];
      for (const id of row) {
        if (!idFor(id, level) || seen.has(id) || seen.size >= 200) return [];
        seen.add(id);
      }
    }
    return rows;
  }

  function record(item) {
    if (!item || !levels.includes(item.level) || !flag(item.practice) ||
        !integer(item.date, 8640000000000000) ||
        !Array.isArray(item.answers) || item.answers.length !== 5) return null;
    const {level, practice, date} = item;
    const answers = [];
    for (const a of item.answers) {
      if (!a || !idFor(a.id, level) || answers.some(other => other.id === a.id) ||
          !integer(a.hints, 3) || !integer(a.ms, practice ? Number.MAX_SAFE_INTEGER : 60000) ||
          !flag(a.expired) || !flag(a.correct) || (a.expired && (practice || a.correct)) ||
          typeof a.value !== 'string' || a.value.length > 160) return null;
      // Drop unfinished drafts from historical timeouts too. Categories are restored
      // from the local question bank when the player opens a review.
      const {id, hints, correct, expired, ms} = a;
      const category = typeof a.category === 'string' && /^[a-zA-Z &-]{1,64}$/.test(a.category) ? a.category : '';
      answers.push({id, category, hints, correct, expired, ms, value: expired ? '' : a.value,
        marks: correct ? (practice ? 5 : 5 - hints) : 0});
    }
    return {level, practice, date, answers};
  }

  function restore(raw, motion) {
    const data = {decks: {}, history: [], best: {}, prefs: {sound: true, motion, large: false}};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return data;
    for (const k of Object.keys(data.prefs)) {
      if (flag(raw.prefs?.[k])) data.prefs[k] = raw.prefs[k];
    }
    for (const level of levels) {
      data.decks[level] = deck(raw.decks?.[level], level);
      for (const key of [level, level + '-practice']) {
        const score = raw.best?.[key];
        if (integer(score, 25)) data.best[key] = score;
      }
    }
    if (Array.isArray(raw.history)) data.history = raw.history.slice(0, 100).map(record).filter(Boolean);
    return data;
  }

  function validChoice(q, value, engine) {
    if (q.type === 'number') return !!engine.fraction(value);
    if (q.type === 'order' || q.type === 'match') {
      const parts = value.split(' | ');
      return parts.length === q.choices.length && q.choices.every(name => parts.includes(name));
    }
    if (q.type === 'graphic') {
      const v = q.visual, n = Number(value);
      if (v.kind === 'plane') {
        const point = /^\((\d+), (\d+)\)$/.exec(value);
        return point && point[1] <= v.size && point[2] <= v.size;
      }
      if (String(n) !== value || !Number.isSafeInteger(n)) return false;
      if (v.kind === 'line') return n >= v.start && n <= v.end && (n - v.start) % v.step === 0;
      if (v.kind === 'clock') return n >= 1 && n <= 12;
      return v.kind === 'tiles' && n >= 1 && n <= v.rows * v.cols;
    }
    return q.choices.includes(value);
  }

  function review(saved, bank, engine) {
    const questions = saved.answers.map(a => bank.find(p => p.id === a.id));
    if (questions.includes(undefined)) return null;
    const answers = saved.answers.map((a, i) => {
      const q = questions[i];
      const value = !a.expired && validChoice(q, a.value, engine) ? a.value : '';
      // Older scores stored rounded milliseconds, including answers just before 60s.
      const time = saved.practice ? a.ms : a.expired ? 60000 : Math.min(a.ms, 59999);
      return engine.grade(q, value, a.hints, saved.practice, time);
    });
    return {...saved, questions, answers};
  }

  function open(key, motion, warn, storage = () => localStorage) {
    let raw;
    try {
      const text = storage().getItem(key);
      if (text) raw = JSON.parse(text);
    } catch (err) {
      if (!(err instanceof SyntaxError)) warn();
    }
    let current = restore(raw, motion);
    let savedProfile = null;

    function persist(next) {
      if (savedProfile) return true;
      try {
        storage().setItem(key, JSON.stringify(next));
        return true;
      } catch {
        warn();
        return false;
      }
    }
    return {
      get data() { return current; },
      get guest() { return savedProfile !== null; },
      save() { return persist(current); },
      toggleGuest() {
        if (savedProfile) {
          current = savedProfile;
          savedProfile = null;
        } else {
          savedProfile = current;
          current = restore({prefs: current.prefs}, motion);
        }
      },
      clear(allProgress) {
        const next = {...current, history: []};
        if (allProgress) {
          next.best = {};
          next.decks = {};
        }
        // A failed write must not look like a successful deletion on a shared device.
        if (!persist(next)) return false;
        current = next;
        return true;
      }
    };
  }

  // Use the existing game dialog and controls so keyboard and touch work the same way.
  function options(guest) {
    const note = guest
      ? 'Guest progress lasts until you leave guest mode or reload. Your regular saves are separate.'
      : 'This browser saves your settings, question progress and last 100 results. On a shared computer, play as a guest.';
    return `<p class="fine">${note}</p>
      <div class="profile-options">
        <button class="secondary" data-action="guest">${guest ? 'Leave guest mode' : 'Play as guest'}</button>
        <button class="ghost" data-action="clearHistory">Clear history</button>
        <button class="ghost" data-action="clearProgress">Clear progress</button>
      </div>`;
  }

  function actions(profile, view, showDialog, onChange) {
    const settings = () => showDialog(view.settings(profile.data.prefs, profile.guest));
    function confirm(title, message, action) {
      const target = profile.guest ? 'This affects only this guest session.' : 'This affects only this game in this browser.';
      showDialog(view.modal(title, `<p>${message} ${target}</p><div class="dialog-actions">
        ${view.actions('data-action="settings"', 'Cancel', 'back', true)}
        ${view.actions('data-action="' + action + '"', 'Confirm', 'check')}</div>`));
      document.querySelector('dialog [data-action="settings"]').focus();
    }
    function clear(all) {
      if (!profile.clear(all)) {
        showDialog(view.modal('Unable to clear saves', '<p>The browser blocked the change. Your saved data may still be on this device.</p>'));
        return;
      }
      onChange();
      showDialog(view.modal(all ? 'Progress cleared' : 'History cleared',
        '<p>Your settings are unchanged.</p>' + view.actions('data-action="settings"', 'Back to Settings', 'back')));
    }
    function switchProfile() {
      profile.toggleGuest();
      document.getElementById('guest-bar').hidden = !profile.guest;
      onChange();
    }
    return {
      settings,
      guest: () => profile.guest
        ? confirm('Leave guest mode?', 'Discard guest results and restore your regular profile.', 'leaveGuest')
        : switchProfile(),
      leaveGuest: switchProfile,
      clearHistory: () => confirm('Clear history?', 'Remove completed sets and answers. Keep personal bests and question progress.', 'forgetHistory'),
      clearProgress: () => confirm('Clear progress?', 'Remove completed sets, answers, personal bests and question progress. This cannot be undone.', 'forgetProgress'),
      forgetHistory: () => clear(false),
      forgetProgress: () => clear(true)
    };
  }
  return {open, restore, review, options, actions};
})();
if (typeof module !== 'undefined') module.exports = OlympiadProfile;
