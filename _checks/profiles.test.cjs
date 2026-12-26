const test = require('node:test');
const assert = require('node:assert/strict');
const games = '../projects/mini-games/';
const olympiad = require(games + 'shared/olympiad-profile');
const campaign = require(games + 'Cybertruck-Game/campaign');
const arena = require(games + 'echo-strike/arena');
const arsenal = require(games + 'echo-strike/arsenal');

test('Cybertruck keeps old world unlocks, race records, renderer choice and partial scores', () => {
  const record = {mask: 7, time: 35.28, place: 2};
  const profile = campaign.restoreProfile({
    unlocked: 3, campaign: {records: {30: record, 31: {time: null}, 52: record}, selected: 31},
    high: {rush: 982.5}, level: 7, miles: 6.75, graphics: 'Smooth', renderer: '3D', camera: 2
  }, false);
  assert.deepEqual(profile.campaign, {legacy: 3, selected: 31, records: {30: record}});
  assert.ok(campaign.available(profile.campaign, 31));
  assert.deepEqual(profile.high, {rush: 982.5, adventure: 0});
  assert.deepEqual([profile.camera, profile.level, profile.miles, profile.graphics, profile.renderer],
    [2, 7, 6.75, 'Smooth', '3D']);
});

test('Cybertruck ignores malformed settings and only opts into 3D explicitly', () => {
  const defaults = campaign.restoreProfile(null, true);
  const restored = campaign.restoreProfile({won: 'false', camera: -1, renderer: ['3D'], graphics: 7,
    high: {rush: -1, adventure: Infinity}, level: 99, sound: {}, reduce: 0,
    campaign: {selected: 2.5, records: [null, 'old']}, extra: 1}, true);
  assert.deepEqual(restored, defaults);
  assert.equal(restored.renderer, 'Lite');
});

test('Echo Strike preserves purchased weapons, mission rewards and valid preferences', () => {
  const p = arsenal.restoreProfile({coins: 525, xp: 665, done: [1, 3, 1, 98],
    owned: [1, 16, 25], loadout: [1, 16, 25], quest: {wins: 3}, mode: 2, map: 1,
    tier: 3, sensitivity: .8, hints: false, claims: 2}, arena);
  assert.deepEqual(p.done, [1, 3]);
  assert.deepEqual(p.loadout, [1, 16, 25]);
  assert.deepEqual([p.coins, p.xp, p.quest.wins, p.claims], [525, 665, 3, 2]);
  assert.deepEqual([p.mode, p.map, p.tier, p.sensitivity, p.hints], [2, 1, 3, .8, false]);
});

test('Echo Strike discards unknown fields and invalid indexes without changing defaults', () => {
  const raw = JSON.parse('{"__proto__":{"tier":3},"xp":-2,"done":{},"sensitivity":"1","best":null}');
  const p = arsenal.restoreProfile({...raw, owned: {}, map: -1, mode: '0', loadout: [9, 19, 29],
    coins: 1.5, tier: 4, kills: [], quest: {wins: -1}}, arena);
  assert.deepEqual(p, arsenal.restoreProfile(null, arena));
  assert.equal(Object.getPrototypeOf(p), Object.prototype);
});

for (const subject of ['math', 'science']) {
  const base = games + subject + '-olympiad/';
  const engine = require(base + 'engine');
  for (const level of ['easy', 'medium', 'hard']) {
    test(subject + ' ' + level + ' keeps every question, answer type and partial deck compatible', () => {
      const bank = require(base + 'questions/' + level + '.json');
      const deck = engine.packs(bank);
      deck[0].shift();
      const history = [];
      for (let i = 0; i < bank.length; i += 5) {
        const practice = i % 10 === 0;
        const answers = bank.slice(i, i + 5).map(q => engine.grade(q, q.answer, 1, practice, 59999.7));
        history.push({level, practice, answers, date: 1738000000000});
      }
      const loaded = olympiad.restore({decks: {[level]: deck}, history}, false);
      assert.deepEqual(loaded.decks[level], deck);
      assert.equal(loaded.history.length * 5, bank.length);
      for (const set of loaded.history) {
        const restored = olympiad.review(set, bank, engine);
        assert.ok(restored.answers.every(a => a.correct && a.marks === (set.practice ? 5 : 4)));
      }
    });
  }
}

test('Olympiad saves drop invalid records, excess history and unfinished timeout text', () => {
  const engine = require(games + 'math-olympiad/engine');
  const bank = require(games + 'math-olympiad/questions/easy.json');
  const answers = bank.slice(0, 5).map(q => engine.grade(q, q.answer, 0, false, 500));
  answers[0] = engine.grade(bank[0], 'draft', 0, false, 60000);
  assert.equal(answers[0].value, '');
  answers[0].value = 'old draft';
  answers[1].value = 'unknown';
  const set = {level: 'easy', practice: false, date: 123456789, answers};
  const loaded = olympiad.restore({history: [null, {...set, level: 'invalid'}, {...set, answers: []},
    ...Array(101).fill(set)], decks: {easy: [['easy-1', 'easy-1']]}, prefs: {large: 'x'},
    best: {easy: 24, 'easy-practice': 25, medium: 26}}, false);
  assert.equal(loaded.history.length, 97);
  assert.deepEqual(loaded.decks.easy, []);
  assert.deepEqual(loaded.best, {easy: 24, 'easy-practice': 25});
  assert.equal(loaded.prefs.large, false);
  assert.equal(loaded.history[0].answers[0].value, '');
  const review = olympiad.review(loaded.history[0], bank, engine);
  assert.equal(review.answers[1].value, '');
  assert.equal(review.answers[1].correct, false);
  assert.equal(olympiad.review(loaded.history[0], [], engine), null);
});

test('Guest switches and resets keep saved profiles separate', () => {
  let raw = JSON.stringify({prefs: {sound: false}, best: {easy: 18}, decks: {easy: [['easy-one']]}});
  const original = raw;
  const profile = olympiad.open('test', false, assert.fail, () => ({
    getItem: () => raw, setItem: (key, value) => { raw = value; }
  }));
  profile.toggleGuest();
  assert.equal(profile.guest, true);
  assert.deepEqual(profile.data.best, {});
  profile.data.best.easy = 25;
  profile.data.prefs.sound = true;
  profile.save();
  profile.clear(true);
  assert.equal(raw, original);
  profile.toggleGuest();
  assert.equal(profile.data.best.easy, 18);
  assert.equal(profile.data.prefs.sound, false);
  profile.clear(false);
  assert.equal(JSON.parse(raw).best.easy, 18);
  assert.deepEqual(JSON.parse(raw).decks.easy, [['easy-one']]);
  profile.clear(true);
  assert.deepEqual(JSON.parse(raw).best, {});
  assert.deepEqual(JSON.parse(raw).decks, {});
  assert.equal(JSON.parse(raw).prefs.sound, false);
});

test('Unavailable storage and failed writes preserve play and report failed deletion', () => {
  let warnings = 0;
  const blocked = olympiad.open('test', false, () => warnings++, () => { throw Error('disabled'); });
  assert.equal(warnings, 1);
  blocked.data.best.easy = 19;
  assert.equal(blocked.clear(true), false);
  assert.equal(warnings, 2);
  assert.equal(blocked.data.best.easy, 19);
  const corrupt = olympiad.open('test', false, assert.fail, () => ({getItem: () => '{'}));
  assert.deepEqual(corrupt.data.history, []);
});
