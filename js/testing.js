// Testing page only (test.html): a solo sandbox. The real game (index.html) does not load this file.
"use strict";
const T={role:'spy',players:6,goals:4,seed:'',move:true,noEnd:true,ammo:true,noGlow:false,target:'',showSpies:false,strikes:true,timer:false};
try{Object.assign(T,JSON.parse(localStorage.getItem('gs-test')||'{}'));}catch(e){}
const saveT=()=>{try{localStorage.setItem('gs-test',JSON.stringify(T));}catch(e){}};

const panel=document.createElement('div'); panel.id='lab';
panel.innerHTML=`<style>
#lab{position:fixed;right:10px;top:100px;z-index:7;width:230px;max-height:calc(100% - 170px);overflow:auto;background:#10182cf2;border:2px solid #ff8a3d;border-radius:12px;padding:10px;font-size:13px}
#lab summary{font-weight:700;color:#ff8a3d;cursor:pointer}#lab label{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:6px 0}
#lab input[type=number],#lab select{width:100px;padding:4px}#lab button{padding:6px;margin:3px 0;width:100%;font-size:13px}#lab .two{display:flex;gap:6px}</style>
<details open><summary>TEST LAB (F2 hides)</summary>
<label>Play as<select data-k="role"><option>spy</option><option>sniper</option><option>guard</option></select></label>
<label>Players (map size)<input type="number" data-k="players" min="1" max="16"></label>
<label>Objectives<input type="number" data-k="goals" min="3" max="10"></label>
<label>Must include<select data-k="target"><option value="">random</option>${Object.entries(KINDS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
<label>Map number<input type="number" data-k="seed" placeholder="random"></label>
<button id="tgo" class="main">Start / restart</button>
<label>Fake spies walk<input type="checkbox" data-k="move"></label>
<label>Round never ends<input type="checkbox" data-k="noEnd"></label>
<label>Endless bullets<input type="checkbox" data-k="ammo"></label>
<label>Guard never strikes out<input type="checkbox" data-k="strikes"></label>
<label>No glowing for spies<input type="checkbox" data-k="noGlow"></label>
<label>Make fake spies glow<input type="checkbox" data-k="showSpies"></label>
<label>Run the clock<input type="checkbox" data-k="timer"></label>
<div class="two"><button id="titem">Go to loot</button><button id="tdoor">Go to cell door</button></div>
<div class="two"><button id="texit">Go to exit</button><button id="tall">Steal all</button></div>
<div class="two"><button id="tjme">Lock me up</button><button id="tjbot">Lock a fake spy</button></div>
<div style="color:#99a6cc">Press Esc to get the mouse back, then click here.</div></details>`;
document.body.appendChild(panel);
for(const el of panel.querySelectorAll('[data-k]')){
  const k=el.dataset.k, check=el.type==='checkbox';
  if(check) el.checked=T[k]; else el.value=T[k];
  el.onchange=()=>{ T[k]=check?el.checked:el.type==='number'&&el.value!==''?+el.value:el.value; saveT(); el.blur(); };
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v|0));

function testRound(){
  practice=true; isHost=true; myId='me'; players.clear();
  players.set('me',{name:myName(),outfit});
  const total=clamp(T.players,1,MAX_PLAYERS);
  for(let i=1;i<total;i++) players.set('bot'+i,{name:'Fake spy '+i,outfit:randomLook(i%2)});
  startRound.must=T.target; closeMenu(); startRound(T.role==='sniper'?['me']:[], T.role==='guard'?['me']:[], clamp(T.goals,3,10), +T.seed||0);
  jailRoom.visible=true; hasGuard=true;      // the cell is always there for testing
}
practiceRound=testRound;                      // "Restart practice" in the P menu uses the lab settings
$('tgo').onclick=()=>{ $('tgo').blur(); testRound(); };

const realEnd=end;
end=(winner,why)=>{ if(practice&&T.noEnd){ flashT=3; flashText='Round would end: '+why; return; } realEnd(winner,why); };
const realStep=hostStep;
hostStep=dt=>{
  if(!G||G.over) return;
  const bots=[...G.ents.values()].filter(e=>String(e.id).startsWith('bot'));
  if(T.move) for(const e of bots) if(!e.dead&&!e.jail&&!e.searched){ e.path=e.path||[]; e.wait=e.wait||0; e.stuck=e.stuck||0; npcThink(e,dt); }
  if(T.timer) G.time=Math.max(T.noEnd?1:0,G.time-dt);
  if(T.ammo&&G.ammo.me!==undefined) G.ammo.me=BULLETS;
  const g=G.ents.get('me'); if(T.strikes&&g&&g.guard){ g.fails=0; strikes=0; }
  realStep(dt);
  for(const e of G.ents.values()) if(!e.npc&&!e.guard){ if(T.noGlow) e.idle=0; else if(T.showSpies&&e.id!=='me') e.idle=IDLE+1; }
};

// teleport and shortcut buttons
function warp(x,z,y){ if(!me||role==='sniper'){flashT=2;flashText='Start as a spy or guard first';return;} Object.assign(me,{x,z,y,jail:false}); const e=G.ents.get('me'); Object.assign(e,{x,z,y,tx:x,ty:y,tz:z,jail:false}); }   // teleporting also releases you
let lootAt=0;
$('titem').onclick=()=>{ if(!G)return; const all=ITEMS.filter((p,i)=>canTake(G.taken,i)), wanted=all.filter(p=>p.type===T.target), left=wanted.length?wanted:all; if(!left.length)return; const p=left[lootAt++%left.length];
  const s=p.type==='painting'?stand(p):[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>({x:p.x+a*(p.w/2+.6),z:p.z+b*(p.d/2+.6)})).find(q=>!blocked(q.x,q.z,p.l))||p; warp(s.x,s.z,p.l*H); };
$('tdoor').onclick=()=>warp(DOOR.x,DOOR.z,0);
$('texit').onclick=()=>warp(EXIT.x,EXIT.z,0);
$('tall').onclick=()=>{ if(!G)return; ITEMS.forEach((p,i)=>{ if(canTake(G.taken,i)) G.taken[i]=1; }); };
function lockUp(e){ if(!e)return; const s=jailSpot(); Object.assign(e,s,{jail:true,tx:s.x,ty:0,tz:s.z,holding:false,art:-1}); }
$('tjme').onclick=()=>{ if(G&&role==='spy') lockUp(G.ents.get('me')); };
$('tjbot').onclick=()=>{ if(G) lockUp([...G.ents.values()].find(e=>String(e.id).startsWith('bot')&&!e.jail&&!e.dead)); };
addEventListener('keydown',e=>{ if(e.code==='F2'){e.preventDefault();panel.hidden=!panel.hidden;} });
