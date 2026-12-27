(function(root){'use strict';
const MAPS=Object.freeze([
['S.....','.###..','...#..','.#....','.#.###','.....G'],
['S..#..','##.#..','...#..','.###..','......','...##G'],
['S..#..','#..#..','..#...','.#..#.','.#.#..','....#G']
].map(rows=>Object.freeze(rows)));
const DIR=Object.freeze({up:[-1,0],left:[0,-1],down:[1,0],right:[0,1]});
function position(map,c){for(let r=0;r<map.length;r++){const x=map[r].indexOf(c);if(x!==-1)return [r,x];}throw Error('Map marker missing');}
function neighbor(map,p,d){if(!Object.hasOwn(DIR,d))return null;const [dr,dc]=DIR[d],r=p[0]+dr,c=p[1]+dc;return r>=0&&r<map.length&&c>=0&&c<map[0].length&&map[r][c]!=='#'?[r,c]:null;}
function same(a,b){return a[0]===b[0]&&a[1]===b[1];}
function route(map,start,goal){const seen=new Set([start.join(',')]),q=[{p:start,path:[]}];for(let i=0;i<q.length;i++){const {p,path}=q[i];if(same(p,goal))return path;for(const d of Object.keys(DIR)){const n=neighbor(map,p,d);if(n&&!seen.has(n.join(','))){seen.add(n.join(','));q.push({p:n,path:[...path,d]});}}}return null;}
function create(level){if(!Number.isInteger(level)||level<0||level>=MAPS.length)level=0;const map=MAPS[level],start=position(map,'S'),goal=position(map,'G');const shortest=route(map,start,goal);if(!shortest)throw Error('Unsolvable level');return {level,map,player:start,goal,optimal:shortest.length,moves:0,hints:0,won:false,trail:[start.join(',')]};}
function move(s,d){if(s.won)return s;const p=neighbor(s.map,s.player,d);if(!p)return s;const k=p.join(',');return {...s,player:p,moves:s.moves+1,won:same(p,s.goal),trail:s.trail.includes(k)?s.trail:[...s.trail,k]};}
function hint(s){if(s.won)return {state:s,direction:null};const direction=route(s.map,s.player,s.goal)?.[0]??null;return {state:direction?{...s,hints:s.hints+1}:s,direction};}
function score(s){return s.won?Math.max(0,100-5*Math.max(0,s.moves-s.optimal)-10*s.hints):0;}
const api=Object.freeze({MAPS,DIR,create,move,hint,score,route,neighbor,same});if(typeof module==='object'&&module.exports)module.exports=api;else root.GridCourier=api;
})(typeof globalThis==='object'?globalThis:this);