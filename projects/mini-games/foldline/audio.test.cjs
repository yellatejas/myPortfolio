'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('./audio.js');
test('Paper Constellations is an original deterministic, bounded stereo 24-second loop',()=>{
 const a=A.renderTrack(),b=A.renderTrack();assert.equal(a.rate,22050);assert.equal(a.left.length/a.rate,24);assert.equal(a.right.length,a.left.length);
 let peak=0,energy=0,spread=0;
 for(let i=0;i<a.left.length;i++){assert(Number.isFinite(a.left[i])&&Number.isFinite(a.right[i]));peak=Math.max(peak,Math.abs(a.left[i]),Math.abs(a.right[i]));energy+=a.left[i]**2;spread+=(a.left[i]-a.right[i])**2;assert.equal(a.left[i],b.left[i]);assert.equal(a.right[i],b.right[i]);}
 assert(peak>.5&&peak<=.8);assert(Math.sqrt(energy/a.left.length)>.08);assert(Math.sqrt(spread/a.left.length)>.02);
 assert(Math.abs(a.left[0]-a.left.at(-1))<.03&&Math.abs(a.right[0]-a.right.at(-1))<.03);
});
test('audio preferences are independent; Silent Mode playback is explicitly opt-in and local',()=>{
 const defaults={v:1,music:true,effects:true,silentPlayback:false};
 assert.deepEqual(A.preferences('malformed'),defaults);
 assert.deepEqual(A.preferences('{"v":1,"music":false,"effects":true,"unknown":"ignored"}'),{...defaults,music:false});
 assert.deepEqual(A.preferences('{"v":1,"music":true,"effects":false,"silentPlayback":true}'),{...defaults,effects:false,silentPlayback:true});
 assert.deepEqual(A.preferences('{"v":1,"music":1,"effects":false}'),defaults);
 const storage=new Map(),session={type:'auto'},host={navigator:{audioSession:session},document:{hidden:false},addEventListener(){},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
 const audio=A.create(host);assert.equal(session.type,'auto');audio.toggle('music');assert.equal(audio.snapshot().music,false);assert.equal(audio.snapshot().effects,true);
 audio.toggle('silentPlayback');assert.equal(session.type,'auto');assert.equal(JSON.parse(storage.get(A.STORE)).silentPlayback,true);audio.begin();assert.equal(audio.snapshot().unavailable,true);assert.equal(session.type,'auto');audio.pause();assert.equal(session.type,'auto');assert.doesNotThrow(()=>audio.play('fold'));
});
test('no audio device/storage does not prevent flight; recovery can be explicitly requested',()=>{
 const host={document:{hidden:false},addEventListener(){},localStorage:{getItem(){throw Error('denied');},setItem(){throw Error('denied');}}};
 const audio=A.create(host);audio.begin();assert.equal(audio.snapshot().unavailable,true);audio.retry();assert.equal(audio.snapshot().unavailable,true);assert.doesNotThrow(()=>{audio.play('blocked');audio.pause();audio.finish();});
});
test('interrupted context is rebuilt on a subsequent gesture; no autoplay before gesture',()=>{
 let count=0,closed=0,ctx;
 const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(){}});
 const node=()=>({gain:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect(){},disconnect(){}});
 class AudioContext{constructor(){count++;ctx=this;this.state='suspended';this.currentTime=0;this.destination={};}createDynamicsCompressor(){return node();}createGain(){return node();}addEventListener(){}resume(){this.state='running';return Promise.resolve();}close(){closed++;this.state='closed';return Promise.resolve();}}
 const session={type:'auto'};const host={AudioContext,navigator:{audioSession:session},document:{hidden:false},addEventListener(){},setTimeout(){},localStorage:{getItem(){return '{"v":1,"music":false,"effects":true}'},setItem(){}}};
 const audio=A.create(host);assert.equal(count,0);audio.toggle('silentPlayback');assert.equal(session.type,'auto');audio.begin();assert.equal(session.type,'playback');assert.equal(count,1);ctx.state='interrupted';audio.pause();assert.equal(session.type,'auto');audio.resume();assert.equal(session.type,'playback');assert.equal(count,2);assert.equal(closed,1);audio.retry();assert.equal(count,3);assert.equal(closed,2);
});
