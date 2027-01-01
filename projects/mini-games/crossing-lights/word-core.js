/* Crossing Lights — original, local shared-letter puzzle mechanics. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CrossingCore=api;})(globalThis,function(){'use strict';
const coord=(e,i)=>[e.r+(e.dir==='down'?i:0),e.c+(e.dir==='across'?i:0)],key=(r,c)=>r+':'+c;
function make(board){if(!board||!Number.isInteger(board.w)||!Number.isInteger(board.h)||board.w>11||board.h>11||board.w<1||board.h<1||!Array.isArray(board.clues)||board.clues.length<2||board.clues.length>12)throw Error('Invalid board');const cells=new Map(),ids=new Set(),starts=new Map();
for(const e of board.clues){if(typeof e.id!=='string'||ids.has(e.id)||!Number.isInteger(e.r)||!Number.isInteger(e.c)||!Number.isInteger(e.n)||!e.clue||!(/^[A-Z]{2,11}$/.test(e.answer))||!['across','down'].includes(e.dir))throw Error('Invalid entry');ids.add(e.id);starts.set(key(e.r,e.c),e.n);
for(let i=0;i<e.answer.length;i++){const [r,c]=coord(e,i),k=key(r,c);if(r<0||c<0||r>=board.h||c>=board.w)throw Error('Entry outside board');const old=cells.get(k);if(old&&(old.answer!==e.answer[i]||old.dirs.includes(e.dir)))throw Error('Conflicting crossing');const cell=old||{r,c,answer:e.answer[i],letter:'',owners:[],dirs:[]};cell.owners.push(e.id);cell.dirs.push(e.dir);cells.set(k,cell);}}
const sorted=[...starts.keys()].sort((a,b)=>{const [ar,ac]=a.split(':').map(Number),[br,bc]=b.split(':').map(Number);return ar-br||ac-bc;});if(sorted.some((k,i)=>starts.get(k)!==i+1))throw Error('Incorrect numbering');
for(const cell of cells.values()){for(const [r,c,d] of [[cell.r+1,cell.c,'down'],[cell.r,cell.c+1,'across']]){const n=cells.get(key(r,c));if(n&&!cell.owners.some(id=>n.owners.includes(id)&&board.clues.find(e=>e.id===id).dir===d))throw Error('Unintended word');}}
const visited=new Set([board.clues[0].id]);for(let i=0;i<board.clues.length;i++)for(const c of cells.values())if(c.owners.some(id=>visited.has(id)))c.owners.forEach(id=>visited.add(id));if(visited.size!==ids.size)throw Error('Disconnected board');
return {board,cells,active:board.clues[0].id,cursor:0,placements:0,hints:0};}
function clue(s,id=s.active){return s.board.clues.find(e=>e.id===id);}
function tile(s,e,i){return s.cells.get(key(...coord(e,i)));}
function solved(s,id){const e=clue(s,id);return !!e&&[...e.answer].every((a,i)=>tile(s,e,i).letter===a);}
function crossings(s){return [...s.cells.values()].filter(c=>c.owners.length>1&&c.letter===c.answer&&c.owners.some(id=>solved(s,id)));}
function select(s,id,i){const e=clue(s,id);if(!e)return false;s.active=id;if(!Number.isInteger(i)){i=[...e.answer].findIndex((a,j)=>!tile(s,e,j).letter);if(i<0)i=[...e.answer].findIndex((a,j)=>tile(s,e,j).letter!==a);if(i<0)i=0;}s.cursor=Math.max(0,Math.min(e.answer.length-1,i));return true;}
function advance(s,e){for(let j=s.cursor+1;j<e.answer.length;j++)if(!tile(s,e,j).letter){s.cursor=j;return;}for(let j=0;j<s.cursor;j++)if(!tile(s,e,j).letter){s.cursor=j;return;}s.cursor=Math.min(s.cursor+1,e.answer.length-1);}
function type(s,char){if(typeof char!=='string'||!(/^[a-zA-Z]$/.test(char))||solved(s,s.active))return false;const e=clue(s),c=tile(s,e,s.cursor);c.letter=char.toUpperCase();s.placements++;if(!solved(s,e.id))advance(s,e);return true;}
function erase(s){const e=clue(s),c=tile(s,e,s.cursor);if(c.letter)c.letter='';else if(s.cursor>0){s.cursor--;tile(s,e,s.cursor).letter='';}return true;}
function hint(s){const e=clue(s);if(solved(s,e.id))return false;let i=s.cursor;if(tile(s,e,i).letter===e.answer[i])i=[...e.answer].findIndex((a,j)=>tile(s,e,j).letter!==a);s.cursor=i;s.hints++;return type(s,e.answer[i]);}
function complete(s){return s.board.clues.every(e=>solved(s,e.id));}
function dateBoard(date,length){const day=Math.floor(date.getTime()/86400000);return ((day%length)+length)%length;}
function readRecords(raw){const out={v:1,campaign:{},daily:null};try{if(typeof raw!=='string'||raw.length>4000)return out;const p=JSON.parse(raw);if(p.v!==1)return out;const valid=v=>Number.isInteger(v)&&v>=1&&v<=3;for(let i=0;i<12;i++)if(valid(p.campaign?.[i]))out.campaign[i]=p.campaign[i];if(/^\d{4}-\d\d-\d\d$/.test(p.daily?.date)&&valid(p.daily.medal))out.daily={date:p.daily.date,medal:p.daily.medal};}catch{}return out;}
function medal(hints){return hints===0?3:hints<=2?2:1;}
return{coord,key,make,clue,tile,solved,crossings,select,type,erase,hint,complete,dateBoard,readRecords,medal};});
