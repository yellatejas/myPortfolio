// Distances are in a 1200 × 700 playfield. Aim and physics share the same parabola.
const BowGame = (() => {
  'use strict';
  const W = 1200, H = 700, gravity = 590, speed = 1080;
  const player = Object.freeze({x: 182, y: 404, size: 1});
  const step = 1 / 120;
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  const scoreLimit = 999999999;
  const key = 'samurai-bow.v1';
  const legacyKey = 'stickman-bow.v1';

  function profile(raw) {
    const best = value => Number.isInteger(value) && value >= 0 && value <= scoreLimit ? value : 0;
    return {survival: best(raw?.survival), rush: best(raw?.rush), sound: raw?.sound !== false};
  }

  // Keep records earned before the rename. Both keys belong to this game.
  function readProfile(storage) {
    function load(name) {
      try {
        const raw = storage.getItem(name);
        if (!raw || raw.length > 320) return null;
        const saved = JSON.parse(raw);
        return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : null;
      } catch { return null; }
    }
    const current = load(key);
    const previous = profile(load(legacyKey));
    if (!current) return previous;
    const prefs = profile(current);
    prefs.survival = Math.max(previous.survival, prefs.survival);
    prefs.rush = Math.max(previous.rush, prefs.rush);
    return prefs;
  }

  function heightAt(slope, dx) {
    return player.y + slope * dx + gravity * (dx / speed) ** 2 / 2;
  }

  function aimAt(game, x, y) {
    const dx = Math.max(80, x - player.x);
    game.slope = clamp((y - heightAt(0, dx)) / dx, -1.08, .45);
    game.range = clamp(dx, 160, W - player.x - 24);
  }

  function create(mode = 'survival', random = Math.random) {
    const game = {
      mode: mode === 'rush' ? 'rush' : 'survival', random,
      time: 0, remaining: 60, wave: 1, cleared: 0, hits: 0, shots: 0, perfect: 0, defeated: 0,
      score: 0, hp: 5, invulnerable: 0, cooldown: 0, power: 0, over: false, respawn: 0,
      enemy: null, target: null, apple: null, appleTimer: 5, arrows: [], events: [], blocks: 0,
      slope: -.22, range: 832, ledge: 480
    };
    spawn(game);
    const focus = game.target || game.enemy;
    aimAt(game, focus.x, focus.y);
    return game;
  }

  const quota = g => Math.min(6, 3 + Math.floor(g.wave / 2));

  function spawn(g) {
    if (g.mode === 'rush') {
      const x = g.hits ? 625 + g.random() * 382 : 905;
      const y = g.hits ? 206 + g.random() * 224 : 322;
      g.target = {x, y, cx: x, cy: y, age: 0, direction: g.random() < .5 ? -1 : 1};
      return;
    }
    const boss = g.cleared === quota(g);
    const size = boss ? 1.24 : 1;
    const hp = boss ? Math.min(6, 3 + Math.floor((g.wave - 1) / 2)) : 1;
    const y = g.defeated ? 270 + g.random() * 158 : 360;
    const delay = g.defeated ? Math.max(.95, 1.94 - .105 * g.wave) : 3.7;
    g.enemy = {x: 1010, y, size, boss, hp, maxHp: hp, age: 0, delay, recoil: 0, hurt: 0,
      phase: (g.random() < .5 ? -1 : 1), volleys: 0};
    g.ledge = y + size * 120;
    if (boss) notify(g, 'boss', 'Bow master', 600, 210);
  }

  function notify(g, type, text, x, y) {
    if (g.events.length < 24) g.events.push({type, text, x, y});
  }

  function projectile(x, y, vx, slope, friendly, special) {
    const dt = (friendly ? 82 : 68) / Math.abs(vx);
    const vy = Math.abs(vx) * slope;
    return {x: x + vx * dt, y: y + vy * dt + gravity * dt * dt / 2,
      vx, vy: vy + gravity * dt, friendly, special, gone: false};
  }

  function fire(g) {
    if (g.over || g.cooldown > 0 || g.respawn > 0) return false;
    const triple = g.power === 3;
    if (triple) g.power = 0;
    for (const offset of triple ? [0, -.092, .092] : [0]) {
      g.arrows.push(projectile(player.x, player.y, speed, g.slope + offset, true, triple));
    }
    g.shots++;
    g.cooldown = .42;
    notify(g, 'fire', '', player.x, player.y);
    return true;
  }

  function enemySlope(g, e, offset = 0) {
    const dx = e.x - player.x, v = enemySpeed(g, e);
    return (player.y + 12 + offset - e.y - gravity * (dx / v) ** 2 / 2) / dx;
  }
  function enemySpeed(g, e) {
    return Math.min(895, 545 + 28 * g.wave + (e.boss ? 60 : 0));
  }
  function attack(g, e) {
    e.volleys++;
    const noise = (g.random() - .5) * Math.max(15, 70 - g.wave * 6);
    const spread = e.hp === 1 ? 102 : 82;
    for (const offset of e.boss ? [0, -spread, spread] : [0]) {
      g.arrows.push(projectile(e.x, e.y, -enemySpeed(g, e), enemySlope(g, e, noise + offset), false, e.boss));
    }
    e.delay = Math.max(1.08, (e.boss ? 2.23 : 2.72) - .12 * g.wave - (e.boss && e.hp === 1 ? .38 : 0));
    e.recoil = .42;
    notify(g, 'enemy', '', e.x, e.y);
  }

  function award(g, points, type, label, x, y) {
    g.score = Math.min(scoreLimit, g.score + points);
    notify(g, type, label + ' +' + points, x, y);
  }
  function charge(g) {
    g.power = Math.min(3, g.power + 1);
  }
  function hitEnemy(g, head) {
    const e = g.enemy;
    e.hp--;
    e.hurt = .19;
    g.hits++;
    if (head) g.perfect++;
    charge(g);
    const down = e.hp === 0;
    if (down && e.boss) {
      award(g, 500, 'victory', 'Master defeated', e.x, e.y);
      g.wave++;
      g.cleared = 0;
      g.arrows.length = 0;
    } else {
      award(g, head ? 150 : 100, 'hit', head ? 'Perfect' : 'Hit', e.x, e.y);
    }
    if (!down) return;
    if (!e.boss) g.cleared++;
    g.defeated++;
    g.enemy = null;
    g.respawn = e.boss ? 1.25 : .6;
  }

  function hitTarget(g, center) {
    const t = g.target;
    g.hits++;
    if (center) g.perfect++;
    award(g, center ? 200 : 100, 'hit', center ? 'Bullseye' : 'Hit', t.x, t.y);
    g.target = null;
    g.respawn = .21;
    g.arrows.length = 0;
  }

  // Swept distance to a moving point, so two fast arrows cannot cross between ticks.
  function near(a, b, radius) {
    const dx = a.x - b.x, dy = a.y - b.y;
    const vx = (a.px - a.x) - ((b.px ?? b.x) - b.x);
    const vy = (a.py - a.y) - ((b.py ?? b.y) - b.y);
    const t = clamp(-(dx * vx + dy * vy) / (vx * vx + vy * vy || 1), 0, 1);
    return (dx + t * vx) ** 2 + (dy + t * vy) ** 2 <= radius * radius;
  }
  function characterHit(a, actor) {
    const s = actor.size;
    const dx = (a.x - actor.x) / s, dy = (a.y - actor.y) / s;
    if (dx ** 2 + (dy + 29) ** 2 <= 27 ** 2) return 'head';
    if (dy >= -10 && dy <= 70 && Math.abs(dx) <= 19) return 'body';
    if (dy > 70 && dy < 122 && Math.abs(Math.abs(dx) - (dy - 70) * .8) < 14) return 'body';
    return '';
  }

  function arrows(g, dt) {
    for (const a of g.arrows) {
      a.px = a.x;
      a.py = a.y;
      a.x += a.vx * dt;
      a.y += a.vy * dt + gravity * dt * dt / 2;
      a.vy += gravity * dt;
      a.gone = a.x < -55 || a.x > W + 55 || a.y > H + 40;
    }
    for (const a of g.arrows) {
      if (!a.friendly || a.gone) continue;
      const counter = g.arrows.find(b => !b.friendly && !b.gone && near(a, b, 21));
      if (counter) {
        a.gone = counter.gone = true;
        g.blocks++;
        charge(g);
        award(g, 75, 'block', 'Blocked', a.x, a.y);
      } else if (g.apple && near(a, g.apple, 29)) {
        a.gone = true;
        const heal = g.hp < 5;
        g.hp = Math.min(5, g.hp + 1);
        g.apple = null;
        g.appleTimer = 6 + g.random() * 4;
        award(g, 50, 'apple', heal ? 'Healed' : 'Apple', a.x, a.y);
      } else if (g.target && near(a, g.target, 48)) {
        // Evaluate accuracy at the target's center line, not the leading edge.
        if (a.x >= g.target.x || Math.abs(a.y - g.target.y) > 44 && a.vy * (a.y - g.target.y) > 0) {
          a.gone = true;
          hitTarget(g, Math.abs(a.y - g.target.y) <= 18);
        }
      } else if (g.enemy) {
        const part = characterHit(a, g.enemy);
        if (part) {
          a.gone = true;
          hitEnemy(g, part === 'head');
        } else if (a.x >= 906 && a.y > g.ledge) a.gone = true;
      }
    }
    for (const a of g.arrows) {
      if (a.friendly || a.gone || !characterHit(a, player)) continue;
      a.gone = true;
      if (g.invulnerable > 0) continue;
      g.hp--;
      g.invulnerable = .82;
      notify(g, 'hurt', '−1', player.x, player.y);
      if (g.hp === 0) g.over = true;
    }
    g.arrows = g.arrows.filter(a => !a.gone);
  }

  function tick(g, aim = 0) {
    if (g.over) return;
    const dt = step;
    g.time += dt;
    g.slope = clamp(g.slope + aim * dt * .55, -1.08, .45);
    g.cooldown = Math.max(0, g.cooldown - dt);
    g.invulnerable = Math.max(0, g.invulnerable - dt);
    if (g.mode === 'rush') {
      g.remaining = Math.max(0, 60 - g.time);
      if (g.remaining < 1e-8) {
        g.remaining = 0;
        g.over = true;
        return;
      }
    } else if (g.apple) {
      g.apple.y = g.apple.cy + Math.sin(g.time * 1.8) * 13;
    } else if ((g.appleTimer -= dt) <= 0) {
      const cy = 184 + g.random() * 66;
      g.apple = {x: 450 + 260 * g.random(), y: cy, cy};
    }
    if (g.respawn > 0) {
      g.respawn -= dt;
      if (g.respawn <= 0) spawn(g);
    }
    const e = g.enemy;
    if (e) {
      e.age += dt;
      e.hurt = Math.max(0, e.hurt - dt);
      e.recoil = Math.max(0, e.recoil - dt);
      const pace = Math.min(2.4, .68 + .16 * g.wave) * (e.boss ? 1.3 : 1);
      const distance = e.boss ? 48 : Math.min(74, 20 + 9 * g.wave);
      e.x = 1010 + e.phase * distance * Math.sin(e.age * pace);
      e.delay -= dt;
      if (e.delay <= 0) attack(g, e);
    }
    const t = g.target;
    if (t) {
      t.px = t.x;
      t.py = t.y;
      t.age += dt;
      const speedup = Math.min(1.9, .79 + g.hits * .049);
      t.x = t.cx + Math.sin(t.age * speedup) * 58 * t.direction;
      t.y = t.cy + Math.sin(t.age * speedup * 1.26) * Math.min(98, 31 + g.hits * 5) * t.direction;
    }
    arrows(g, dt);
  }
  return {W, H, player, step, gravity, speed, profile, key, readProfile, create, quota, aimAt, heightAt, fire, tick, enemySlope};
})();
if (typeof module !== 'undefined') module.exports = BowGame;
