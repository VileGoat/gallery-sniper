// Player and crowd models and animation.
"use strict";
/* ---------- characters ---------- */
const chars=new Map(), hitMeshes=[];
function makeChar(id,outfit){
  const [shirt,pants,hat]=OUTFITS[outfit], g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const part=(w,h,d,c,x,y,z,par=body)=>{const m=box(w,h,d,c,x,y,z,par,false);m.userData.id=id;hitMeshes.push(m);if(d<=.03||Math.max(w,h,d)<=.15)details.push(m);return m;};
  const details=[];      // face, tie and hands: skipped when too far away to see
  const limb=(x,y,w,h,c)=>{const p=new THREE.Group();p.position.set(x,y,0);body.add(p);part(w,h,w,c,0,-h/2,0,p);if(y>1)part(w*.95,.13,w*.95,0xd9a87e,0,-h-.05,0,p);return p;};
  const legs=[limb(-.14,.75,.2,.75,pants),limb(.14,.75,.2,.75,pants)];
  part(.55,.65,.3,shirt,0,1.07,0);
  const arms=[limb(-.37,1.37,.15,.55,shirt),limb(.37,1.37,.15,.55,shirt)];
  part(.34,.34,.32,0xd9a87e,0,1.58,0);
  for(const x of [-.08,.08]){ part(.09,.07,.02,0xffffff,x,1.62,.165); part(.045,.05,.02,0x111111,x,1.62,.178); part(.1,.025,.02,0x3b2a1a,x,1.685,.17); }
  part(.05,.08,.05,0xc48f68,0,1.56,.17); part(.13,.03,.02,0x8a3b32,0,1.48,.165);
  part(.36,.24,.03,0x3b2a1a,0,1.65,-.165);                                  // hair on the back of the head
  if(outfit===6){ part(.58,.12,.33,0xf2e03a,0,1.02,0); part(.1,.1,.02,0xffd166,-.14,1.24,.16); }
  part(.2,.09,.02,0xf4f4f4,0,1.34,.155); part(.07,.34,.02,pants,0,1.13,.158); part(.57,.08,.32,0x1a1a1a,0,.77,0);  // collar, tie, belt
  for(const x of [-.14,.14]) part(.22,.09,.3,0x151515,x,.045,.05);          // shoes
  if(hat){part(.42,.08,.42,pants,0,1.79,0);part(.28,.14,.28,pants,0,1.89,0);} else part(.37,.11,.35,0x3b2a1a,0,1.78,0);
  const glow=new THREE.Group(); glow.visible=false; g.add(glow);
  const gm=o=>new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false});
  const aura=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,2.1,16,1,true),gm(.35)); aura.position.y=1.05; glow.add(aura);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.07,6,24),gm(.9)); ring.rotation.x=Math.PI/2; ring.position.y=.08; glow.add(ring);
  scene.add(g);
  const cv=document.createElement('canvas');cv.width=cv.height=64;
  const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false}));badge.scale.set(1,1,1);badge.position.y=2.55;badge.visible=false;g.add(badge);
  return {id,g,body,legs,arms,details,detailed:true,badge,cv,glowMesh:glow,outfit,x:0,y:0,z:0,a:0,dead:false,steal:false,phase:0,first:true};
}
function clearChars(){for(const c of chars.values())scene.remove(c.g);chars.clear();hitMeshes.length=0;}
function setDetail(c,on){ if(c.detailed!==on){c.detailed=on;for(const m of c.details)m.visible=on;} }
function drawChar(c,dt){
  const g=c.g.position, dx=c.x-g.x, dy=c.y-g.y, dz=c.z-g.z, dist=Math.hypot(dx,dz);
  const k=c.first||dist>4?1:Math.min(1,dt*11); c.first=false;
  g.x+=dx*k; g.y+=dy*k; g.z+=dz*k;
  let da=c.a-c.g.rotation.y; da=Math.atan2(Math.sin(da),Math.cos(da)); c.g.rotation.y+=da*Math.min(1,dt*12);
  const moved=Math.hypot(c.x-(c.px??c.x),c.z-(c.pz??c.z))>1e-4; c.px=c.x; c.pz=c.z;
  c.mv=moved||(c!==me&&dist>.03)?.15:(c.mv||0)-dt;      // short hold, so network gaps don't stutter the swing
  const walking=c.mv>0&&!c.dead&&!c.steal; c.phase=walking?c.phase+dt*9:0;
  const s=Math.sin(c.phase)*.7;
  c.legs[0].rotation.x=s; c.legs[1].rotation.x=-s;
  c.arms[0].rotation.x=c.steal?-2.2+Math.sin(performance.now()/150)*.15:-s;
  c.arms[1].rotation.x=c.steal?-2.2-Math.sin(performance.now()/150)*.15:s;
  const now=performance.now();
  c.arms[0].rotation.z=c.arms[1].rotation.z=0;
  if(c.searching){ const w=Math.sin(now/110); c.arms[0].rotation.x=-1.35+w*.55; c.arms[1].rotation.x=-1.35-w*.55; c.body.position.y=Math.sin(now/220)*.08-.06; }
  if(c.searched){ c.arms[0].rotation.x=c.arms[1].rotation.x=0; c.arms[0].rotation.z=-2.5; c.arms[1].rotation.z=2.5; }
  c.badge.visible=!!c.searched&&c.left>0;
  if(c.badge.visible&&c.shown!==c.left){ c.shown=c.left; const x=c.cv.getContext('2d'); x.clearRect(0,0,64,64); x.fillStyle='#ffd166'; x.beginPath(); x.arc(32,32,30,0,7); x.fill();
    x.fillStyle='#111'; x.font='bold 38px system-ui'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(c.left,32,35); c.badge.material.map.needsUpdate=true; }
  c.glowMesh.visible=!!c.glow&&!c.dead; if(c.glow){const k=1+Math.sin(performance.now()/180)*.12;c.glowMesh.scale.set(k,1,k);}
  c.body.rotation.x=c.dead?-Math.PI/2:c.searching?.22:0; c.body.position.y=c.dead?.18:c.searching?c.body.position.y:0;
}
