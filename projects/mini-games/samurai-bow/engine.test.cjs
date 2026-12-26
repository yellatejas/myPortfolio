const test = require('node:test');
const assert = require('node:assert/strict');
const bow = require('./engine.js');
const create = (mode='survival') => bow.create(mode, () => .5);

function advance(game, seconds) {
  for (let i=0; i<Math.round(seconds / bow.step); i++) bow.tick(game);
}

test('The aiming guide matches a flying arrow, including after a steep touch adjustment', () => {
  const game=create();
  bow.aimAt(game, 670, 182);
  assert.equal(bow.heightAt(game.slope, 670-bow.player.x),182);
  assert.ok(bow.fire(game));
  assert.ok(!bow.fire(game));
  advance(game,.35);
  const a=game.arrows[0];
  assert.ok(Math.abs(a.y-bow.heightAt(game.slope, a.x-bow.player.x))<.0001);
  assert.equal(game.shots,1);
});

test('A direct shot scores once and a new archer appears after the transition', () => {
  const g=create();
  bow.fire(g);
  advance(g,1);
  assert.equal(g.score,100);
  assert.equal(g.defeated,1);
  assert.equal(g.enemy,null);
  assert.equal(bow.fire(g),false);
  advance(g,.5);
  assert.equal(g.enemy.hp,1);
  assert.equal(g.power,1);
});

test('A healed heart never exceeds five, and an apple cannot be collected twice', () => {
  for (const hp of [2,5]) {
    const g=create();
    g.hp=hp;
    g.apple={x:600,y:204,cy:204};
    bow.aimAt(g,600,204);
    bow.fire(g);
    advance(g,.7);
    assert.equal(g.hp,Math.min(5,hp+1));
    assert.equal(g.apple,null);
    assert.equal(g.score,50);
  }
});

test('Arrow interception cancels incoming damage and charges one triple shot', () => {
  const g=create();
  g.power=2;
  g.arrows=[{x:315,y:300,vx:1080,vy:0,friendly:true},{x:329,y:300,vx:-895,vy:0,friendly:false}];
  bow.tick(g);
  assert.equal(g.hp,5);
  assert.equal(g.blocks,1);
  assert.equal(g.arrows.length,0);
  assert.equal(g.power,3);
  bow.fire(g);
  assert.equal(g.arrows.length,3);
  assert.equal(new Set(g.arrows.map(a=>a.vy)).size,3);
  assert.equal(g.power,0);
});

test('A full first wave spawns a Bow Master, whose defeat opens wave two', () => {
  const g=create();
  for(let i=0;i<3;i++){
    bow.aimAt(g,g.enemy.x,g.enemy.y);
    bow.fire(g);
    advance(g,1.45);
  }
  assert.ok(g.enemy.boss);
  assert.equal(g.enemy.hp,3);
  const boss=g.enemy;
  advance(g,2);
  assert.equal(g.arrows.filter(a=>!a.friendly).length,3);
  for (let i=0;i<8 && g.wave===1;i++) {
    bow.aimAt(g,g.enemy.x,g.enemy.y);
    bow.fire(g);
    advance(g,.8);
  }
  assert.equal(boss.hp,0);
  assert.equal(g.wave,2);
  assert.equal(g.cleared,0);
  assert.ok(g.score>=1000);
  advance(g,1.4);
  assert.equal(g.enemy.boss,false);
});

test('Taking a volley only costs one heart during the damage grace period', () => {
  const g=create();
  g.arrows=Array.from({length:3},()=>({x:189,y:405,vx:-720,vy:0,friendly:false}));
  bow.tick(g);
  assert.equal(g.hp,4);
  advance(g,30);
  assert.equal(g.over,true);
  assert.equal(g.hp,0);
  const time=g.time;
  advance(g,1);
  assert.equal(g.time,time);
  assert.equal(bow.fire(g),false);
});

test('Target Rush awards double for a bullseye and stops after exactly sixty seconds', () => {
  const g=create('rush');
  g.arrows.push({x:g.target.x-3,y:g.target.y,vx:1080,vy:0,friendly:true});
  bow.tick(g);
  assert.equal(g.perfect,1);
  assert.equal(g.score,200);
  assert.equal(g.enemy,null);
  advance(g,60-2*bow.step);
  assert.equal(g.over,false);
  bow.tick(g);
  assert.equal(g.over,true);
  assert.equal(g.remaining,0);
  assert.equal(g.hp,5);
});

test('Ten minutes of late-wave play keeps projectile counts and event queues bounded', () => {
  const g=create();
  g.wave=500;
  let peak=0;
  for(let i=0;i<600/bow.step;i++) {
    if (g.enemy) bow.aimAt(g,g.enemy.x,g.enemy.y);
    if (!g.cooldown) bow.fire(g);
    g.hp=5;
    bow.tick(g);
    peak=Math.max(peak,g.arrows.length);
  }
  assert.ok(peak<=18);
  assert.ok(g.events.length<=24);
  assert.ok(g.defeated>0);
  assert.ok(Number.isFinite(g.score));
});

test('Profiles accept only valid score integers and a boolean sound preference', () => {
  const defaults = {survival:0,rush:0,sound:true};
  assert.deepEqual(bow.profile(null), defaults);
  assert.deepEqual(bow.profile({survival:-1,rush:2.8,sound:'false'}),defaults);
  assert.deepEqual(bow.profile({survival:1e10,rush:['4'],sound:0}),defaults);
  assert.deepEqual(bow.profile({survival:125,rush:800,sound:false,unexpected:'discard'}),
    {survival:125,rush:800,sound:false});
});

test('Samurai Bow keeps both earlier scores and uses the newest sound preference', () => {
  const saved = new Map([['stickman-bow.v1', JSON.stringify({survival:975,rush:200,sound:false})]]);
  const storage = {getItem: name => saved.get(name)};
  assert.equal(bow.key, 'samurai-bow.v1');
  assert.deepEqual(bow.readProfile(storage), {survival:975,rush:200,sound:false});
  saved.set(bow.key, JSON.stringify({survival:80,rush:480,sound:true}));
  assert.deepEqual(bow.readProfile(storage), {survival:975,rush:480,sound:true});
  saved.set(bow.key, '{broken');
  assert.deepEqual(bow.readProfile(storage), {survival:975,rush:200,sound:false});
  saved.set('stickman-bow.v1', JSON.stringify({survival:'12',rush:-1,extra:'ignore'}));
  assert.deepEqual(bow.readProfile(storage), bow.profile());
  assert.deepEqual(bow.readProfile({getItem(){ throw Error('blocked'); }}), bow.profile());
});
