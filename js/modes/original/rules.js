// Game logic (runs on the host's computer): crowd, stealing, shooting, winning.
"use strict";
/* ---------- game state (host authoritative) ---------- */
let myId='me', isHost=false, role=null, practice=false, outfit=0, net=null, G=null;
const players=new Map();
const rand=a=>a[Math.random()*a.length|0];
function spot(l){ for(;;){const x=(Math.random()-.5)*(W*2-1),z=(Math.random()-.5)*(D*2-1); if(!blocked(x,z,l,.5)&&Math.abs(x)<W-3.5)return{x,z};} }
const stat=id=>G.stats[id]||(G.stats[id]={kills:0,arrests:0,stolen:0,rescues:0,jailed:0});
// who plays what, by lobby size. 13 to 16 players can be 2 snipers + 1 guard, or 1 sniper + 2 guards.
// split: '2s' or '1s'; only used from 13 players up
function teamSizes(n,guardsOn,split='2s'){
  let snipers=1, guards=n<3?0:n<9?1:2;
  if(n>=13){ snipers=split==='1s'?1:2; guards=split==='1s'?2:1; }
  if(!guardsOn) guards=0;
  return {snipers,guards,spies:n-snipers-guards};
}
function scoreboard(){
  const name=id=>(players.get(id)||{}).name||'Player';
  const hunters=[...G.snipers.map(id=>[id,'Sniper']),...G.guards.map(id=>[id,'Guard'])].filter(([id])=>players.has(id))
    .map(([id,role])=>({id,name:name(id),role,kills:stat(id).kills,arrests:stat(id).arrests}))
    .sort((a,b)=>(b.kills+b.arrests)-(a.kills+a.arrests));
  const spies=[...G.ents.values()].filter(e=>!e.npc&&!e.guard).map(e=>({id:e.id,name:name(e.id),stolen:stat(e.id).stolen,rescues:stat(e.id).rescues,jailed:stat(e.id).jailed,
    fate:e.id===G.escaped?'Escaped':e.shot?'Shot':e.quit?'Gave up':e.gone?'Disconnected':e.jail?'Locked up':'Survived'}))
    .sort((a,b)=>b.stolen-a.stolen||(a.fate==='Shot')-(b.fate==='Shot')||b.rescues-a.rescues);
  return {hunters,spies};
}
function startRound(snipers,guards,goals,seed){
  const spies=[...players.keys()].filter(i=>!snipers.includes(i)&&!guards.includes(i));
  const map={seed:seed||Math.random()*1e9|0,goals,players:players.size,must:practice&&startRound.must||''};
  buildMap(map);
  G={stats:{},map,snipers,guards,ammo:Object.fromEntries(snipers.map(i=>[i,BULLETS])),out:new Set(),dots:{},time:ROUND,taken:ITEMS.map(()=>0),tripped:ITEMS.map(()=>0),over:null,ents:new Map(),count:spies.length};
  // visitors copy each spy's exact look a few times, so no spy stands out; the rest are random, half of them women
  const copies=[...new Set(spies.map(i=>players.get(i).outfit))], cloned=Math.min(copies.length*5,Math.round(CROWD*.6));
  for(let n=0;n<CROWD;n++){const l=n%FLOORS,s=spot(l);
    G.ents.set('n'+n,{id:'n'+n,npc:true,x:s.x,z:s.z,y:l*H,a:Math.random()*6,o:n<cloned?copies[n%copies.length]:randomLook(n%2),path:[],wait:Math.random()*4,stuck:0});}
  for(const i of spies){const l=Math.random()*FLOORS|0,s=spot(l);
    G.ents.set(i,{id:i,x:s.x,z:s.z,y:l*H,a:0,o:players.get(i).outfit,prog:0,art:-1});}
  guards.forEach((i,n)=>G.ents.set(i,{id:i,guard:true,x:W-1.5,z:n?-1.8:1.8,y:0,a:-PI/2,o:GUARD_LOOK,cool:0,fails:0,art:-1,prog:0}));
  broadcast({t:'start',map,snipers,guards,ents:[...G.ents.values()].map(e=>[e.id,e.o,e.x,e.y,e.z])});
}
function npcThink(e,dt){
  if(e.dead||e.searched) return;
  if(e.wait>0){e.wait-=dt;return;}
  if(!e.path.length){
    const l=lvl(e.y), r=Math.random();
    if(r<.12){ const st=rand(RAMPS.filter(s=>s.lo===l||s.lo+1===l)); if(st){ const b={x:st.x,z:-6},t={x:st.x,z:6}, seq=st.lo===l?[b,t]:[t,b]; if(clearPath(e,seq[0],l)) e.path=seq; } }
    if(!e.path.length) for(let i=0;i<12;i++){
      const ps=[...ITEMS,...DECOR.exhibits].filter(p=>p.l===l), it=rand(ps), an=Math.random()*6.3, far=it&&it.w?Math.max(it.w,it.d)/2+.7:1;
      const s=it&&Math.random()<.35?(it.type==='painting'?stand(it):{x:it.x+Math.sin(an)*far,z:it.z+Math.cos(an)*far}):spot(l);
      if(clearPath(e,s,l)){e.path=[s];break;}
    }
    return;
  }
  const t=e.path[0], dx=t.x-e.x, dz=t.z-e.z, d=Math.hypot(dx,dz);
  if(d<.2){e.path.shift(); if(!e.path.length){ e.wait=2+Math.random()*5; const p=[...ITEMS,...DECOR.exhibits].find(p=>p.l===lvl(e.y)&&Math.hypot(p.x-e.x,p.z-e.z)<(p.w?Math.max(p.w,p.d)/2+1:1.5)); if(p)e.a=Math.atan2(p.x-e.x,p.z-e.z);} return;}
  const ox=e.x,oz=e.z, st=Math.min(d,SPEED*dt);
  e.a=Math.atan2(dx,dz); move(e,dx/d*st,dz/d*st);
  e.stuck=Math.hypot(e.x-ox,e.z-oz)<st*.3?e.stuck+dt:0;
  if(e.stuck>.6){e.path=[];e.stuck=0;}
}
function end(winner,why){ if(G.over)return; G.over={winner,why}; broadcast({t:'over',winner,why,board:scoreboard()}); }
function hostStep(dt){
  if(!G||G.over) return;
  if(!practice) G.time-=dt;
  for(const e of G.ents.values()){
    if(e.npc){npcThink(e,dt);continue;}
    if(e.cool>0)e.cool-=dt;
    if(e.guard)searchStep(e,dt);
    if(e.dead) continue;
    if(e.tx!==undefined){ // walk toward the last reported spot, so spies move as smoothly as the crowd
      const dx=e.tx-e.x,dz=e.tz-e.z,d=Math.hypot(dx,dz),st=SPEED*1.35*dt;
      if(d<=st||d>3){e.x=e.tx;e.y=e.ty;e.z=e.tz;} else {const k=st/d;e.x+=dx*k;e.z+=dz*k;e.y+=(e.ty-e.y)*k;} }
    if(!e.anchor||Math.hypot(e.x-e.anchor.x,e.z-e.anchor.z)>IDLE_RADIUS||lvl(e.y)!==e.anchor.l){e.anchor={x:e.x,z:e.z,l:lvl(e.y)};e.idle=0;}
    else if(!practice||!G.snipers.includes(myId)) e.idle+=dt;
    if(e.guard) continue;
    if(e.jail){e.idle=0;e.prog=0;e.art=-1;continue;}
    if(e.searched){e.prog=0;e.art=-1;e.rescue=0;continue;}
    rescueStep(e,dt);
    const i=itemNear(G.taken,e);
    if(!e.holding)e.startled=false;
    if(e.holding&&i>=0&&BIG_LOOT.includes(ITEMS[i].type)&&!G.tripped[i]){      // first touch: the alarm goes off
      G.tripped[i]=1; e.startled=true; broadcast({t:'alarm',id:e.id,i}); }
    if(e.holding&&i>=0&&!e.startled){ if(e.art!==i){e.art=i;e.prog=0;} e.prog+=dt; if(e.prog>=STEAL){G.taken[i]=1;stat(e.id).stolen++;e.prog=0;e.art=-1;broadcast({t:'took'});} }
    else {e.prog=0;e.art=-1;}
    if(allTaken(G.taken)&&lvl(e.y)===0&&Math.hypot(e.x-EXIT.x,e.z-EXIT.z)<1.2&&!e.gone) (G.escaped=e.id,end('spies','A spy escaped with the loot.'));
  }
  if(G.time<=0) end('sniper','Time ran out.');
}
const glowing=e=>!e.npc&&!e.guard&&!e.jail&&!e.dead&&(e.gone||e.idle>=IDLE);
function snapshot(){
  const all=packAll(), full=!G.sent||(G.beat=(G.beat||0)+1)%10===0; G.sent=G.sent||{};
  const changed=all.filter(a=>{const s=a.join(), same=G.sent[a[0]]===s; G.sent[a[0]]=s; return full||!same||a[6];});   // only send who changed
  return {t:'s',ts:Math.round(performance.now()),time:+G.time.toFixed(1),ammo:G.ammo,taken:G.taken,dots:Object.values(G.dots).filter(Boolean),
    e:changed};
}
function packAll(){
  return [...G.ents.values()].map(e=>{const a=[e.id,Math.round(e.x*100),Math.round(e.y*100),Math.round(e.z*100),Math.round(e.a*100),(e.dead?1:0)+(glowing(e)?2:0)+(e.jail?4:0)+(e.search?8:0)+(e.searched?16:0),e.art>=0?e.art+1:e.rescue>0?99:0];
      if(e.art>=0)a.push(Math.round(e.prog/STEAL*100)); else if(e.rescue>0)a.push(Math.round(e.rescue/RESCUE*100)); if(!e.npc&&!e.guard&&!e.jail&&!e.dead&&!e.gone&&e.idle>IDLE-6&&e.idle<IDLE){a[7]=a[7]||0;a[8]=Math.ceil(IDLE-e.idle);}
      if(e.searched){const g=[...G.ents.values()].find(o=>o.search&&o.search.id===e.id); a[7]=a[7]||0;a[8]=a[8]||0;a[9]=g?Math.ceil(g.search.t):0;} return a;});
}
function checkSpies(){ if(!G||G.over||!G.count||[...G.ents.values()].some(free))return;
  end('sniper',[...G.ents.values()].some(e=>e.jail)?'The guard locked up the last free spy.':'No spies left.'); }
// spies also win when every hunter is finished: snipers out of bullets (or gone) and guards out of strikes (or gone)
function checkHunters(){
  if(!G||G.over||!(G.snipers.length+G.guards.length))return;
  const sniperUp=G.snipers.some(id=>G.ammo[id]>0&&!G.out.has(id));
  const guardUp=G.guards.some(id=>{const e=G.ents.get(id);return e&&!e.dead&&!e.gone&&e.fails<GUARD_STRIKES;});
  if(sniperUp||guardUp)return;
  end('spies',G.guards.length?'The snipers and guards have nothing left.':'The snipers have nothing left.');
}
function shoot(id,by){
  if(G.over||!(G.ammo[by]>0)) return;
  const e=id&&G.ents.get(id); const safe=e&&(e.guard||e.jail); const spy=e&&!safe&&!e.npc&&!e.dead;
  if(e&&!safe&&!e.dead){e.dead=true; if(!e.npc){e.shot=true;stat(by).kills++;}e.holding=false;e.art=-1;}
  if(!spy) G.ammo[by]--;
  broadcast({t:'shot',spy:!!spy,by});
  checkSpies(); checkHunters();
}
