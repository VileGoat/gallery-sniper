// Original mode: optional security guard and holding room.
"use strict";
/* ---------- security guard and holding room ---------- */
const GUARD_OUTFIT=6, ARREST_RANGE=1.6, RESCUE=4, SEARCH=3, WAIT_OK=3, WAIT_WRONG=8;
OUTFITS.push([0x14213d,0x0b1020]);
const GUARD_LOOK=makeLook({color:GUARD_OUTFIT,female:0,hair:1,extra:1,skirt:0});   // uniform and cap
let JAIL={}, DOOR={}, jailRoom=null;
const jailSpot=()=>({x:JAIL.x1+1+Math.random()*4,z:JAIL.z1+1+Math.random()*5,y:0});
const clampJail=e=>{e.x=Math.max(JAIL.x1+.35,Math.min(JAIL.x2-.35,e.x));e.z=Math.max(JAIL.z1+.35,Math.min(JAIL.z2-.35,e.z));e.y=0;};
// the holding cell hangs outside the right wall, so it moves with the map size
function buildJail(){
  JAIL={x1:W+.4,x2:W+6.4,z1:-3.5,z2:3.5}; DOOR={x:W-.7,z:0};
  jailRoom=new THREE.Group(); floors[0].add(jailRoom); jailRoom.visible=false;
  const cx=(JAIL.x1+JAIL.x2)/2;
  box(6.4,.24,7,0x4b4f5c,cx-.2,-.12,0,jailRoom);
  for(let x=JAIL.x1;x<=JAIL.x2+.01;x+=.75) for(const z of [JAIL.z1,JAIL.z2]) box(.08,2.4,.08,0x9aa0ad,x,1.2,z,jailRoom,false);
  for(let z=JAIL.z1;z<=JAIL.z2;z+=.7) box(.08,2.4,.08,0x9aa0ad,JAIL.x2,1.2,z,jailRoom,false);
  for(const z of [JAIL.z1,JAIL.z2]) box(6,.1,.12,0x333844,cx,2.4,z,jailRoom,false);
  box(.12,.1,7,0x333844,JAIL.x2,2.4,0,jailRoom,false);
  for(const z of [-1,1]) box(.25,2.6,.25,0xd93a3a,W,1.3,z,jailRoom,false);
  box(.25,.25,2.3,0xd93a3a,W,2.6,0,jailRoom,false);                       // door frame
  box(1.4,.04,1.8,0xf2c230,DOOR.x,.05,DOOR.z,jailRoom,false);              // rescue mat
}
const free=e=>!e.npc&&!e.guard&&!e.dead&&!e.gone&&!e.jail;
function arrest(id){
  const g=G.ents.get(id); if(!g||!g.guard||g.dead||g.cool>0||g.search||g.fails>=GUARD_STRIKES)return;
  let best=null,bd=ARREST_RANGE;
  for(const e of G.ents.values()){ if(e===g||e.dead||e.jail||e.searched||lvl(e.y)!==lvl(g.y))continue; const d=Math.hypot(e.x-g.x,e.z-g.z); if(d<bd){bd=d;best=e;} }
  if(!best)return;
  g.search={id:best.id,t:SEARCH}; best.searched=true;
  g.a=Math.atan2(best.x-g.x,best.z-g.z); best.a=g.a+PI;
  for(const e of [g,best]) if(!e.npc){e.tx=e.x;e.ty=e.y;e.tz=e.z;e.holding=false;e.art=-1;e.prog=0;e.rescue=0;}
  broadcast({t:'search',id:best.id,by:id});
}
function searchStep(g,dt){
  if(!g.search)return;
  const t=G.ents.get(g.search.id);
  if(g.dead||!t||t.dead){ if(t)t.searched=false; g.search=null; return; }
  if((g.search.t-=dt)>0)return;
  g.search=null; t.searched=false;
  const ok=!t.npc; g.cool=ok?WAIT_OK:WAIT_WRONG; g.fails=ok?0:g.fails+1;
  if(ok){ Object.assign(t,jailSpot()); t.jail=true; t.tx=t.x; t.ty=0; t.tz=t.z; t.holding=false; t.idle=0; t.anchor=null; stat(g.id).arrests++; stat(t.id).jailed++; }
  broadcast({t:'arrest',ok,id:t.id,by:g.id,wait:g.cool,fails:g.fails}); checkSpies(); checkHunters();
}
function rescueStep(e,dt){
  const can=e.holding&&lvl(e.y)===0&&Math.hypot(e.x-DOOR.x,e.z-DOOR.z)<1.4&&[...G.ents.values()].some(o=>o.jail&&!o.dead);
  e.rescue=can?(e.rescue||0)+dt:0;
  if(e.rescue<RESCUE)return;
  e.rescue=0; stat(e.id).rescues++;
  for(const o of G.ents.values()) if(o.jail&&!o.dead){ o.jail=false; o.x=DOOR.x-.4; o.z=(Math.random()-.5)*2; o.y=0; o.tx=o.x; o.ty=0; o.tz=o.z; }
  broadcast({t:'freed'});
}
