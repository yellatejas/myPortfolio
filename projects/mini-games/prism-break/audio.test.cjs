'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('./audio.js');
test('original soundtrack is a deterministic stereo 32-second loop with safe levels',()=>{
 const a=A.renderTrack(),b=A.renderTrack();
 assert.equal(a.left.length,a.right.length);assert.equal(a.left.length/a.rate,32);assert.equal(a.rate,22050);
 let peak=0,energy=0,spread=0;
 for(let i=0;i<a.left.length;i++){
  assert(Number.isFinite(a.left[i])&&Number.isFinite(a.right[i]));
  peak=Math.max(peak,Math.abs(a.left[i]),Math.abs(a.right[i]));energy+=a.left[i]**2;spread+=(a.left[i]-a.right[i])**2;
  assert.equal(a.left[i],b.left[i]);assert.equal(a.right[i],b.right[i]);
 }
 assert(peak>.5&&peak<=.8);assert(Math.sqrt(energy/a.left.length)>.08);assert(Math.sqrt(spread/a.left.length)>.02);
 assert(Math.abs(a.left[0]-a.left.at(-1))<.03&&Math.abs(a.right[0]-a.right.at(-1))<.03);
});
test('audio preferences validate only known booleans and survive storage failures',()=>{
 assert.deepEqual(A.preferences('not JSON'),{v:1,music:true,effects:true});
 assert.deepEqual(A.preferences('{"v":1,"music":false,"effects":true,"unknown":"ignored"}'),{v:1,music:false,effects:true});
 assert.deepEqual(A.preferences('{"v":1,"music":1,"effects":false}'),{v:1,music:true,effects:true});
 const states=[],host={document:{hidden:false},addEventListener(){},localStorage:{getItem(){throw Error('denied');},setItem(){throw Error('denied');}}};
 const audio=A.create(host,p=>states.push(p));audio.toggle('music');assert.equal(audio.snapshot().music,false);assert.equal(audio.snapshot().effects,true);
 audio.begin();assert.equal(audio.snapshot().unavailable,true);assert.doesNotThrow(()=>audio.play({type:'break'}));audio.pause();audio.finish();
 assert(states.length>=3);
});
