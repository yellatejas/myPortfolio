// The pitch is 1,000 by 600 units. Speeds are in units per second.
// The engine runs in small, equal time steps, independently of the display.
const WIDTH = 1000, HEIGHT = 600, MID = 300, GOAL = 83;
const RADIUS = 16, BALL = 7.5, STEP = 1 / 120;
const MATCH_SECONDS = 120;
const CUP_SIZE = 3;
// The format counts outfield players. Every formation also has a goalkeeper
// (role 0), and a striker (role 4) who takes kickoffs.
const formations = {
  1: [0, 4],
  2: [0, 1, 4],
  3: [0, 2, 3, 4],
  4: [0, 1, 2, 3, 4]
};
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function unit(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

// The four ratings are pace, finishing, passing and defending.
const nations = [
  { name: "Brazil", code: "BRA", shirt: "#ffdf26", trim: "#14754b", shorts: "#1649bd", away: "#1649bd", ratings: [94, 91, 89, 83] },
  { name: "Argentina", code: "ARG", shirt: "#fffdf7", trim: "#67caff", shorts: "#142332", away: "#542b83", ratings: [89, 93, 94, 84] },
  { name: "Portugal", code: "POR", shirt: "#d8203d", trim: "#056342", shorts: "#02533f", away: "#d2fff0", ratings: [91, 95, 85, 84] },
  { name: "France", code: "FRA", shirt: "#153793", trim: "#ffdd99", shorts: "#f8faff", away: "#fffaf3", ratings: [96, 91, 85, 86] },
  { name: "England", code: "ENG", shirt: "#ffffff", trim: "#ce1c42", shorts: "#202951", away: "#df3349", ratings: [87, 92, 88, 91] },
  { name: "Germany", code: "GER", shirt: "#fafafa", trim: "#1c2232", shorts: "#181e2b", away: "#272633", ratings: [85, 89, 91, 94] },
  { name: "Spain", code: "ESP", shirt: "#f0282e", trim: "#ffe151", shorts: "#18295b", away: "#ffe581", ratings: [88, 87, 96, 87] },
  { name: "United States", code: "USA", shirt: "#162851", trim: "#f84053", shorts: "#122550", away: "#fffafa", ratings: [93, 84, 86, 90] }
];

function kitsFor(home, away) {
  // Similar colours? Put the visitors in a contrasting change strip.
  const clashes = [["ARG", "ENG", "GER"], ["ESP", "POR"], ["FRA", "USA"]];
  if (!clashes.some(group => group.includes(home.code) && group.includes(away.code))) return [home, away];
  return [home, { ...away, shirt: away.away, trim: away.shirt, alternate: true }];
}

const levels = [
  { name: "Easy",   speed: 118, reaction: .30, press: .55, miss: 47, risk: .32, reach: 21 },
  { name: "Medium", speed: 141, reaction: .17, press: .76, miss: 26, risk: .59, reach: 25 },
  { name: "Hard",   speed: 159, reaction: .095, press: .92, miss: 14, risk: .77, reach: 28 }
];

function newPlayer(side, role, nation) {
  return {
    side, role, ratings: nation.ratings, number: [1, 4, 7, 11, 9][role],
    x: 0, y: 0, vx: 0, vy: 0, fx: 1, fy: 0, stamina: 1,
    run: 0, sprint: false, slow: 0, cooldown: 0, lunge: 0, flash: 0,
    charging: false, power: 0, think: 0, tx: 0, ty: 0, dive: 0, readError: 0
  };
}

const neutral = { x: 0, y: 0, sprint: false };
class Match {
  constructor({ teams = [0, 1], mode = "single", outfield = 4, difficulty = 1, drill = -1, emit = () => {} } = {}) {
    this.teams = teams.map(i => nations[i]);
    this.kits = kitsFor(...this.teams);
    this.mode = mode;
    this.emit = emit;
    this.human = [true, mode === "versus"];
    this.drill = drill;
    this.training = drill >= 0 && drill < 7;
    this.ai = [levels[1], levels[drill >= 0 ? 0 : difficulty]];
    this.score = [0, 0];
    this.shots = [0, 0];
    this.passes = [0, 0];
    this.possession = [0, 0];
    this.half = 1;
    this.remaining = drill === 7 ? 30 : MATCH_SECONDS;
    this.time = 0;
    this.extra = 0;
    this.phase = "kickoff";
    this.wait = 0;
    this.outfield = mode === "cup" ? CUP_SIZE : drill >= 0 ? 4 : outfield;
    this.squads = this.teams.map((team, side) =>
      formations[this.outfield].map(role => newPlayer(side, role, team)));
    this.players = this.squads.flat();
    this.control = [null, null];
    this.ball = { x: 500, y: MID, vx: 0, vy: 0, spin: 0, owner: null, last: null, kind: "", lock: 0 };
    this.targets = [];
    this.cones = [];
    this.kickoff(0);
    if (this.training) this.prepareDrill();
  }

  // Teams always keep their identity on the scoreboard, even after swapping ends.
  dir(side) { return (side === 0 ? 1 : -1) * (this.half === 2 ? -1 : 1); }
  goalX(side) { return this.dir(side) > 0 ? WIDTH : 0; }
  homeX(side, forward) { return this.dir(side) > 0 ? forward : WIDTH - forward; }
  controlled(p) { return this.human[p.side] && this.control[p.side] === p; }
  nearest(side, target, exclude = null) {
    return this.squads[side].filter(p => p !== exclude && p.role && !p.hidden)
      .sort((a, b) => distance(a, target) - distance(b, target))[0];
  }

  place(p, x, y) {
    Object.assign(p, { x, y, tx: x, ty: y, vx: 0, vy: 0, fx: this.dir(p.side), fy: 0,
      sprint: false, charging: false, power: 0, cooldown: 0, slow: 0, lunge: 0, dive: 0, think: 0, hidden: false });
  }

  kickoff(side) {
    this.phase = "kickoff";
    this.wait = 1.35;
    this.restartSide = side;
    for (const p of this.players) {
      const wideStart = this.outfield === 3 ? 245 : 354;
      const forward = [33, 212, wideStart, wideStart, p.side === side ? 476 : 310][p.role];
      this.place(p, this.homeX(p.side, forward), [300, 300, 132, 468, 300][p.role]);
      if (p.role === 4) this.control[p.side] = p;
    }
    this.give(this.control[side]);
    this.kicker = this.ball.owner;
    this.ball.x = 500;
    this.ball.y = MID;
  }

  give(p) {
    const b = this.ball;
    this.kicker = null;
    if (b.owner) { b.owner.charging = false; b.owner.power = 0; }
    if (b.kind === "pass" && b.last && b.last !== p && b.last.side === p.side) {
      this.passes[p.side]++;
    }
    Object.assign(b, { owner: p, last: p, kind: "", lock: 0, vx: 0, vy: 0, held: 0, receiver: null });
    if (p.role) this.control[p.side] = p;
    p.think = 0;
    p.power = 0;
    p.charging = false;
    this.followFoot();
  }

  followFoot() {
    const b = this.ball, p = b.owner;
    const touch = Math.min(1, Math.hypot(p.vx, p.vy) / 130);
    const lead = p.role ? 23 + touch * (3 * Math.sin(p.run * 2) + (p.sprint ? 5 : 1)) : 14;
    b.x = clamp(p.x + p.fx * lead, BALL, WIDTH - BALL);
    b.y = clamp(p.y + p.fy * lead, BALL, HEIGHT - BALL);
  }

  switchPlayer(side) {
    const current = this.control[side];
    const next = this.nearest(side, this.ball, current);
    if (!next) return;
    current.charging = false;
    current.power = 0;
    this.control[side] = next;
    this.emit("switch", side);
    if (this.drill === 6) this.completeDrill();
  }

  // Hold to charge, release to shoot. Passes and tackles are single presses.
  action(side, key, input = neutral) {
    if (this.phase !== "play" || !this.human[side]) return;
    if (this.training) {
      const actions = [[], [], ["pass"], ["shoot", "release"], [], ["tackle"], ["switch"]];
      if (!actions[this.drill].includes(key)) return;
    }
    const p = this.control[side];
    if (key === "switch") return this.switchPlayer(side);
    if (p.slow > 0) return;
    if (this.ball.owner !== p) {
      if (key === "tackle") this.tackle(p, input);
      return;
    }
    if (key === "pass") {
      const target = this.outfield === 1 ? this.squads[side][0] : this.passTarget(p, input);
      if (target) this.pass(p, target);
    } else if (key === "shoot" && !p.charging) {
      p.charging = true;
      p.power = 0;
    } else if (key === "release" && p.charging) {
      this.shoot(p, input.y, p.power);
    }
  }

  // Choose the teammate nearest the requested direction. With no direction
  // held, reward progressive passes and avoid lanes occupied by defenders.
  passTarget(p, input = neutral) {
    let best = -Infinity, choice = null;
    const dir = this.dir(p.side);
    for (const mate of this.squads[p.side]) {
      if (mate === p || mate.hidden || !mate.role) continue;
      const dx = mate.x - p.x, dy = mate.y - p.y, length = Math.hypot(dx, dy) || 1;
      const aimed = input.x || input.y;
      let value = aimed ? (input.x * dx + input.y * dy) / length * 650 : dir * dx * .57;
      value -= Math.abs(length - 205) * .44;
      for (const defender of this.squads[1 - p.side]) {
        if (defender.hidden) continue;
        const t = clamp(((defender.x - p.x) * dx + (defender.y - p.y) * dy) / (length * length), .12, 1);
        const gap = Math.hypot(defender.x - p.x - dx * t, defender.y - p.y - dy * t);
        if (gap < 48) value -= (48 - gap) * (aimed ? 1.6 : 6);
      }
      if (value > best) { best = value; choice = mate; }
    }
    return choice;
  }

  kick(p, x, y, speed, kind) {
    const b = this.ball;
    const aim = unit(x - p.x, y - p.y);
    p.fx = aim.x;
    p.fy = aim.y;
    p.charging = false;
    p.power = 0;
    p.flash = .17;
    Object.assign(b, { x: p.x + 22 * aim.x, y: p.y + 22 * aim.y, vx: aim.x * speed,
      vy: aim.y * speed, owner: null, kind, last: p, lock: .18, receiver: null });
    this.emit("kick", kind);
  }

  pass(p, mate) {
    const length = distance(p, mate);
    const speed = clamp(278 + length * .46, 310, 585) * (.68 + p.ratings[2] / 280);
    const lead = Math.min(.35, length / speed * .55);
    const variation = (100 - p.ratings[2]) * (Math.random() - .5) * 1.15;
    this.kick(p, clamp(mate.x + mate.vx * lead, 20, 980), clamp(mate.y + mate.vy * lead + variation, 20, 580), speed, "pass");
    this.ball.receiver = mate;
    // In 1v1 you can play the ball back, but the keeper stays automatic.
    if (mate.role) this.control[p.side] = mate;
  }

  shotY(p, vertical, power) {
    const keeper = this.squads[1 - p.side][0];
    const corner = Math.abs(vertical) > .2 ? Math.sign(vertical) : keeper.y > MID ? -1 : 1;
    return MID + corner * (22 + 40 * power);
  }

  shoot(p, vertical, power) {
    const ai = !this.controlled(p);
    const error = (ai ? this.ai[p.side].miss : 7) + (100 - p.ratings[1]) * .58;
    const targetY = this.shotY(p, vertical, power) + (Math.random() * 2 - 1) * error;
    const speed = (362 + 417 * power) * (.64 + p.ratings[1] / 250);
    this.shots[p.side]++;
    this.kick(p, this.goalX(p.side), targetY, speed, "shot");
    this.ball.power = power;
    // A keeper needs time to see the strike and can misjudge a corner.
    const goalie = this.squads[1 - p.side][0];
    const skill = this.ai[goalie.side];
    goalie.think = .05 + skill.reaction * .46 + Math.random() * .085;
    goalie.readError = (Math.random() * 2 - 1) * (12 + skill.miss * .46);
  }

  tackle(p, input) {
    if (p.cooldown > 0 || this.ball.owner?.side === p.side) return;
    const b = this.ball;
    const towards = distance(p, b) < 87 || !(input.x || input.y);
    const aim = towards ? unit(b.x - p.x, b.y - p.y) : unit(input.x, input.y);
    p.fx = aim.x; p.fy = aim.y;
    p.vx = p.fx * 275; p.vy = p.fy * 275;
    p.lunge = .155;
    p.cooldown = 1.02;
    p.stamina = Math.max(0, p.stamina - .08);
  }

  trySteal(p) {
    const b = this.ball, other = b.owner;
    if (!other || !other.role || other.side === p.side || b.held < .21 || p.slow > 0) return;
    const close = distance(p, b), reach = 32 + (p.ratings[3] - 82) * .38;
    const lunging = p.lunge > 0;
    // Leave the receiver a first touch before an AI player can take it back.
    if (!this.controlled(p) && p.role && b.held < .38) return;
    if (lunging) {
      if (close > reach + 10 || (close > reach && distance(p, other) > reach + 6)) return;
    } else if (close > (this.controlled(p) ? 18 : 12)) return;
    other.slow = .30;
    p.lunge = 0;
    p.vx *= .36; p.vy *= .36;
    p.fx = this.dir(p.side); p.fy = 0;
    this.give(p);
    this.emit("tackle", p.side);
    if (this.drill === 5 && p.side === 0 && lunging) this.completeDrill();
  }

  move(p, direction, wantsSprint, pace, dt) {
    const moving = direction.x || direction.y;
    p.sprint = !!(moving && wantsSprint && p.stamina > (p.sprint ? .018 : .20) && p.slow <= 0);
    p.stamina = clamp(p.stamina + dt * (p.sprint ? -.22 : moving ? .083 : .16), 0, 1);
    if (p.lunge <= 0 && p.dive <= 0) {
      let speed = pace * (.66 + p.ratings[0] / 265) * (p.sprint ? 1.38 : 1);
      if (this.ball.owner === p) speed *= p.charging ? .84 : .93;
      if (p.slow > 0) speed = 0;
      const dx = direction.x * speed - p.vx, dy = direction.y * speed - p.vy;
      const change = Math.min(1, dt * (moving ? 930 : 1250) / (Math.hypot(dx, dy) || 1));
      p.vx += dx * change; p.vy += dy * change;
      if (moving && p.slow <= 0) {
        const turn = Math.atan2(direction.y, direction.x) - Math.atan2(p.fy, p.fx);
        const a = Math.atan2(p.fy, p.fx) + clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -15 * dt, 15 * dt);
        p.fx = Math.cos(a); p.fy = Math.sin(a);
      }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.run += Math.hypot(p.vx, p.vy) * dt * .102;
    if (p.charging) p.power = Math.min(1, p.power + dt / .72);
  }


  // Each footballer makes decisions on a reaction clock, then steers toward
  // the chosen spot between decisions. Hard opponents read the play earlier.
  plan(p) {
    const b = this.ball, side = p.side, ai = this.ai[side], dir = this.dir(side);
    const own = b.owner?.side === side;
    const bx = this.homeX(side, b.x), by = b.y;
    const advance = this.homeX(side, p.x);
    p.think = ai.reaction * (.85 + Math.random() * .3);
    p.burst = false;
    if (!p.role) return this.planKeeper(p);
    // Keep the defending side in formation until the kickoff has developed.
    if (this.kicker && b.owner === this.kicker && !own && b.held < .43 + ai.reaction * 3 &&
        Math.hypot(b.x - 500, b.y - MID) < 118) return;
    if (b.owner === p) {
      const near = this.nearest(1 - side, p);
      const gap = distance(near, p);
      const toGoal = WIDTH - advance;
      if (b.held > .31 + ai.reaction && toGoal < 190 + 95 * ai.risk && (Math.abs(p.y - MID) < 130 || toGoal < 75)) {
        this.shoot(p, 0, .45 + ai.risk * .33 + Math.random() * .17);
        return;
      }
      const mate = this.passTarget(p);
      if (mate && b.held > .48 && (gap < 91 || b.held > 2.4)) {
        const gain = dir * (mate.x - p.x);
        if ((gain > 35 || (gap < 67 && gain > -170)) && Math.random() < ai.risk + .13) {
          this.pass(p, mate);
          return;
        }
      }
      // Shade away from the nearest marker, then cut inside in the last third.
      const dodge = gap < 145 && toGoal > 215 ? (near.y > p.y ? -99 : 99) * ai.press : 0;
      p.tx = this.homeX(side, Math.min(940, advance + 110));
      p.ty = clamp(p.y + (MID - p.y) * (toGoal < 290 ? .8 : .23) + dodge, 50, 550);
      p.burst = gap < 113 && p.stamina > .36;
      return;
    }
    if (!b.owner && b.receiver === p) {
      p.tx = b.x + b.vx * .17;
      p.ty = b.y + b.vy * .17;
      return;
    }
    const lead = ai.press * .16;
    const closest = this.nearest(side, b);
    if (!own && (p === closest || (!b.owner && p === this.nearest(side, b, closest) && distance(p, b) < 170))) {
      const vx = b.owner ? b.owner.vx : b.vx, vy = b.owner ? b.owner.vy : b.vy;
      p.tx = b.x + vx * lead;
      p.ty = b.y + vy * lead;
      p.burst = distance(p, b) > 180 && p.stamina > .4;
      if (b.owner?.role && distance(p, b) < 60 && !p.cooldown && Math.random() < ai.press) this.tackle(p, neutral);
      return;
    }
    // In 3v3 the wide players also cover the space in front of the keeper.
    const compact = this.outfield === 3;
    const wingDepth = compact ? (own ? bx - 72 : bx * .62) : (own ? bx + 88 : bx * .78 - 12);
    const lane = [0, 300, compact ? 158 : 105, compact ? 442 : 495, 300][p.role];
    const lines = [0, own ? bx - 200 : bx * .61 - 45, wingDepth, wingDepth, own ? bx + 215 : bx * .72 + 135];
    const depth = clamp(lines[p.role], p.role === 1 ? 78 : 110, p.role === 1 ? 620 : 915);
    p.tx = this.homeX(side, depth);
    p.ty = lane + (by - MID) * (p.role === 1 ? .48 : .22);
    if (own && (p.role === 2 || p.role === 3) && bx > 630) p.ty += p.role === 2 ? 61 : -61;
    if (!own && p.role !== 4) {
      const mark = this.nearest(1 - side, { x: p.tx, y: p.ty }, b.owner);
      if (mark && distance(mark, p) < 235) {
        p.tx += (mark.x - dir * 32 - p.tx) * ai.risk * .6;
        p.ty += (mark.y - p.ty) * ai.risk * .6;
      }
    }
    if (own && distance(p, b) < 105) p.ty += p.y > by ? 82 : -82;
  }

  planKeeper(p) {
    const b = this.ball, side = p.side, dir = this.dir(side), ai = this.ai[side];
    const bx = this.homeX(side, b.x);
    if (b.owner === p) {
      if (b.held > .68) this.pass(p, this.passTarget(p));
      p.tx = p.x; p.ty = p.y;
      return;
    }
    const rush = bx < 129 && Math.abs(b.y - MID) < 131 && b.owner?.side !== side && b.kind !== "shot";
    p.tx = this.homeX(side, rush ? Math.min(91, bx) : clamp(50 - bx * .052, 17, 49));
    p.ty = MID + clamp((b.y - MID) * (rush ? 1 : .38), -71, 71);
    if (!b.owner && b.vx * dir < -100) {
      const arrival = (p.x - b.x) / b.vx;
      if (arrival > 0 && arrival < .60) {
        const error = b.kind === "shot" ? p.readError : 0;
        const y = clamp(b.y + b.vy * arrival + error, MID - GOAL, MID + GOAL);
        p.ty += (y - p.ty) * ai.press;
        if (arrival < .24 && !p.cooldown && Math.abs(y - p.y) > 16) {
          p.dive = .19;
          p.cooldown = .75;
          p.vx = -dir * 19;
          p.vy = clamp((y - p.y) / .19, -224, 224) * ai.press;
        }
      }
    }
  }

  computer(p, dt) {
    if (p.think <= 0 && p.slow <= 0) this.plan(p);
    p.tx = clamp(p.tx, 18, 982);
    p.ty = clamp(p.ty, 18, 582);
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const marking = this.ball.owner && this.ball.owner.side !== p.side;
    const pace = p.role ? this.ai[p.side].speed * (marking && this.human[1 - p.side] ? .94 : 1) : 148;
    this.move(p, Math.hypot(dx, dy) < 4 ? neutral : unit(dx, dy), p.burst, Math.min(pace, Math.hypot(dx, dy) * 6), dt);
    if (!p.role) { p.fx = this.dir(p.side); p.fy = 0; }
  }

  // Resolve overlapping bodies symmetrically, even when players are sprinting.
  collide() {
    const active = this.players.filter(p => !p.hidden);
    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      for (let j = i + 1; j < active.length; j++) {
        const q = active[j];
        const d = distance(p, q);
        const overlap = RADIUS * 2 - d;
        if (overlap <= 0) continue;
        const normal = d ? unit(p.x - q.x, p.y - q.y) : { x: 1, y: 0 };
        const push = overlap / 2;
        p.x += normal.x * push; p.y += normal.y * push;
        q.x -= normal.x * push; q.y -= normal.y * push;
        const closing = Math.min(0, (p.vx - q.vx) * normal.x + (p.vy - q.vy) * normal.y) * .52;
        p.vx -= normal.x * closing; p.vy -= normal.y * closing;
        q.vx += normal.x * closing; q.vy += normal.y * closing;
      }
      for (const cone of this.cones) {
        const d = distance(cone, p);
        if (d >= 33) continue;
        const out = unit(p.x - cone.x, p.y - cone.y);
        p.x = cone.x + out.x * 33; p.y = cone.y + out.y * 33;
      }
      p.x = clamp(p.x, 16, WIDTH - 16);
      p.y = clamp(p.y, 16, HEIGHT - 16);
    }
  }

  freeBall(dt) {
    const b = this.ball;
    const speed = Math.hypot(b.vx, b.vy);
    b.x += b.vx * dt; b.y += b.vy * dt;
    const drag = Math.max(0, 1 - dt * (54 / Math.max(1, speed) + .15));
    b.vx *= drag; b.vy *= drag;
    b.lock = Math.max(0, b.lock - dt);
    for (const x of [0, WIDTH]) {
      for (const y of [MID - GOAL, MID + GOAL]) {
        if (Math.hypot(b.x - x, b.y - y) >= BALL + 4) continue;
        const n = unit(b.x - x, b.y - y);
        const dot = b.vx * n.x + b.vy * n.y;
        if (dot < 0) {
          b.vx -= 1.76 * dot * n.x; b.vy -= 1.76 * dot * n.y;
          b.kind = "rebound";
          this.emit("kick", "post");
        }
      }
    }
    if (b.x < -BALL || b.x > WIDTH + BALL) {
      if (Math.abs(b.y - MID) < GOAL - BALL) {
        const scorer = this.goalX(0) === (b.x < 0 ? 0 : WIDTH) ? 0 : 1;
        return this.goal(scorer);
      }
      return this.outOfPlay(true);
    }
    if (b.y < -BALL || b.y > HEIGHT + BALL) return this.outOfPlay(false);
    // A ball that stops astride the paint is still in play. Keep it within
    // toe reach even at the corner, where players must stay inside two lines.
    if (speed < 12) {
      b.x = clamp(b.x, BALL, WIDTH - BALL);
      b.y = clamp(b.y, BALL, HEIGHT - BALL);
    }
    if (this.training && this.drill === 3 && speed < 15) return this.retryDrill("Try a stronger shot");
    for (const p of this.players) {
      if (p.hidden || (p === b.last && b.lock > 0)) continue;
      const goalie = p.role === 0;
      const reach = goalie ? this.ai[p.side].reach + (p.dive > 0 ? 5 : 0) : 22;
      if (distance(p, b) > reach) continue;
      if (b.kind === "shot" && !goalie && p.side === b.last.side && speed > 180) continue;
      if (b.kind === "shot" && speed > 380 && (!goalie || (speed > 575 && distance(p, b) > 19))) {
        // A powerful drive can ricochet off a defender or a keeper's gloves.
        b.vx = this.dir(p.side) * speed * .39;
        b.vy = (b.y >= p.y ? 1 : -1) * speed * .46;
        b.kind = "rebound"; b.last = p; b.lock = .18;
        this.emit(goalie ? "save" : "kick");
        return;
      }
      if (goalie && b.kind === "shot") this.emit("save");
      this.give(p);
      if (this.drill === 2 && p.role === 2) this.completeDrill();
      return;
    }
  }


  outOfPlay(endLine) {
    if (this.training) return this.retryDrill("Give it another go");
    const b = this.ball;
    const side = 1 - b.last.side;
    const corner = endLine && this.goalX(side) === (b.x < 0 ? 0 : WIDTH);
    const goalKick = endLine && !corner;
    const x = goalKick ? this.homeX(side, 60) : clamp(b.x, 22, WIDTH - 22);
    const y = goalKick ? MID : b.y < MID ? 23 : HEIGHT - 23;
    const p = goalKick ? this.squads[side][0] : this.nearest(side, { x, y });
    this.place(p, x, y);
    for (const q of this.squads[1 - side]) {
      if (distance(p, q) < 95) {
        q.x = clamp(x + (x > 500 ? -85 : 85), 20, 980);
        q.y = clamp(y + (y > 300 ? -65 : 65), 20, 580);
      }
    }
    if (!goalKick) { p.fx = 0; p.fy = y < MID ? 1 : -1; }
    this.give(p);
    this.phase = "restart";
    this.reason = goalKick ? "Goal kick" : corner ? "Corner kick" : "Kick-in";
    this.restartSide = side;
    this.wait = .95;
    this.emit("whistle");
  }

  goal(side) {
    if (this.training) {
      if (this.drill === 3 && this.ball.power >= .42) this.completeDrill();
      else this.retryDrill("Hold Shoot until the bar turns green");
      return;
    }
    this.score[side]++;
    this.scorer = side;
    this.phase = "goal";
    this.wait = 2.55;
    this.ball.vx = this.ball.vy = 0;
    this.emit("goal", side);
  }

  finish() {
    if (this.mode === "cup" && this.score[0] === this.score[1]) {
      this.extra = 0;
      this.half = 3;
      this.phase = "golden";
      this.wait = 2.5;
      for (const p of this.players) p.stamina = 1;
    } else {
      this.phase = "full";
      this.emit("full");
    }
    this.emit("whistle");
  }

  advanceBreak() {
    switch (this.phase) {
      case "kickoff":
        this.emit("whistle");
        this.phase = "play";
        break;
      case "restart": this.phase = "play"; break;
      case "goal":
        if (this.half === 3) this.finish();
        else this.kickoff(1 - this.scorer);
        break;
      case "half":
        this.half = 2;
        for (const p of this.players) p.stamina = 1;
        this.kickoff(1);
        break;
      case "golden": this.kickoff(Math.random() < .5 ? 0 : 1); break;
      case "retry": this.prepareDrill(); break;
      case "success": this.phase = "done"; this.emit("lesson"); break;
    }
  }

  tick(dt, inputs = [neutral, neutral]) {
    if (this.phase === "full" || this.phase === "done") return;
    if (this.phase !== "play") {
      this.wait -= dt;
      if (this.wait <= 0) this.advanceBreak();
      return;
    }
    this.time += dt;
    // Only playing time counts. The match clock stops for restarts and goals.
    if (!this.training) {
      if (this.half === 3) this.extra += dt;
      else this.remaining = Math.max(0, this.remaining - dt);
      if (this.drill !== 7 && this.half === 1 && this.remaining <= MATCH_SECONDS / 2 + .00001) {
        this.remaining = MATCH_SECONDS / 2;
        this.phase = "half";
        this.wait = 3.5;
        this.emit("whistle");
        return;
      }
      if (this.half !== 3 && this.remaining < .00001) {
        this.remaining = 0;
        return this.finish();
      }
    }

    const b = this.ball, x = b.x, y = b.y;
    for (const p of this.players) {
      if (p.hidden) continue;
      for (const key of ["slow", "cooldown", "lunge", "flash", "think", "dive"]) {
        p[key] = Math.max(0, p[key] - dt);
      }
      if (this.controlled(p) && b.receiver === p && !b.owner &&
          (p.x - b.x) * b.vx + (p.y - b.y) * b.vy > 0) {
        // Help the receiver meet the pass instead of running away in the
        // direction the passer was aiming. Steering resumes on the first touch.
        const t = distance(p, b) / (Math.hypot(b.vx, b.vy) || 1);
        const dx = b.x + b.vx * t - p.x, dy = b.y + b.vy * t - p.y;
        this.move(p, unit(dx, dy), false, Math.min(165, Math.hypot(dx, dy) * 7), dt);
      } else if (this.controlled(p)) {
        const input = inputs[p.side] || neutral;
        this.move(p, input, input.sprint, 167, dt);
      } else if (!this.training) this.computer(p, dt);
    }
    this.collide();
    if (b.owner) {
      b.held += dt;
      this.possession[b.owner.side] += dt;
      this.followFoot();
      for (const p of this.players) {
        if (!p.hidden && (!this.training || (this.drill === 5 && p.lunge > 0))) this.trySteal(p);
      }
    } else if (!this.noBall) this.freeBall(dt);
    b.spin += Math.min(10, Math.hypot(b.x - x, b.y - y)) * .083;
    if (this.training && this.phase === "play") this.checkDrill(dt);
  }

  // Lessons use real match movement and the same ball, with a smaller cast.
  prepareDrill() {
    this.phase = "play";
    this.noBall = this.drill === 0 || this.drill === 4 || this.drill === 6;
    this.targets = [];
    this.targetIndex = 0;
    this.sprintTime = 0;
    this.resting = false;
    this.cones = [];
    for (const p of this.players) p.hidden = true;
    const player = this.squads[0][4], mate = this.squads[0][2], rival = this.squads[1][4];
    this.place(player, 204, MID);
    this.control[0] = player;
    player.stamina = 1;
    this.ball.owner = null;
    this.ball.kind = "";
    this.ball.vx = this.ball.vy = 0;
    if (this.drill === 0) this.targets = [{ x: 470, y: 300 }, { x: 710, y: 155 }];
    if (this.drill === 1) {
      this.targets = [{ x: 360, y: 209 }, { x: 530, y: 391 }, { x: 700, y: 209 }];
      this.cones = this.targets.map(t => ({ x: t.x, y: MID }));
    }
    if (this.drill === 2 || this.drill === 6) {
      this.place(player, 307, 365);
      this.place(mate, 655, 232);
    }
    if (this.drill === 3) this.place(player, 747, MID);
    if (this.drill === 4) this.targets = [{ x: 747, y: MID }];
    if (this.drill === 5) {
      this.place(player, 353, MID);
      this.place(rival, 563, MID);
      this.give(rival);
    } else if (!this.noBall) this.give(player);
  }

  checkDrill(dt) {
    const p = this.control[0], t = this.targets[this.targetIndex];
    if (this.drill === 4) {
      if (p.sprint) this.sprintTime += dt;
      if (!this.resting && this.sprintTime > .45 && distance(t, p) < 58) {
        this.resting = true;
        this.recoverTo = Math.min(1, p.stamina + .09);
        this.emit("rest");
      }
      if (this.resting && !p.sprint && p.stamina >= this.recoverTo) this.completeDrill();
    } else if (t && distance(t, p) < 47 && (!this.drill || this.ball.owner === p)) {
      this.targetIndex++;
      if (this.targetIndex === this.targets.length) this.completeDrill();
      else this.emit("mark");
    }
    if (this.drill === 2 && !this.ball.owner && Math.hypot(this.ball.vx, this.ball.vy) < 10) {
      this.retryDrill("Get closer and pass again");
    }
  }

  retryDrill(reason) {
    this.reason = reason;
    this.phase = "retry";
    this.wait = 1.3;
  }

  completeDrill() {
    this.phase = "success";
    this.wait = 1.12;
    this.emit("correct");
  }
}
