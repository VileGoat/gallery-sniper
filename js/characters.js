// Player and crowd models and animation.
"use strict";
/* ---------- characters ---------- */
const chars=new Map(), hitMeshes=[];
// One character = one draw. The boxes are glued into a single mesh that bends at the hips and shoulders.
const skinPaint=new THREE.MeshLambertMaterial({vertexColors:true,skinning:true});
function skin(g,bones){
  const pos=[],nor=[],col=[],idx=[],wgt=[]; let coarse=0;
  g.updateMatrixWorld(true);
  for(const detail of [false,true]){        // small details go last, so they can be left undrawn from far away
    bones.forEach((bone,b)=>{
      for(const m of bone.children.filter(o=>o.isMesh&&!!o.userData.detail===detail)){
        const geo=m.geometry.toNonIndexed(); m.updateWorldMatrix(true,false); geo.applyMatrix4(m.matrixWorld);
        const p=geo.attributes.position.array, n=geo.attributes.normal.array, c=m.material.color;
        for(let i=0;i<p.length;i+=3){pos.push(p[i],p[i+1],p[i+2]);nor.push(n[i],n[i+1],n[i+2]);col.push(c.r,c.g,c.b);idx.push(b,0,0,0);wgt.push(1,0,0,0);}
        geo.dispose(); m.geometry.dispose(); m.material.dispose(); bone.remove(m);
      }
    });
    if(!detail)coarse=pos.length/3;
  }
  const geo=new THREE.BufferGeometry();
  for(const [k,a] of [['position',pos],['normal',nor],['color',col]]) geo.setAttribute(k,new THREE.Float32BufferAttribute(a,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(idx,4)); geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(wgt,4));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.3);      // roomy enough for every pose
  const mesh=new THREE.SkinnedMesh(geo,skinPaint); g.add(mesh); mesh.add(bones[0]); g.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones)); return {mesh,coarse};
}
function makeChar(id,look){
  const {color,female,hair,extra,skirt}=readLook(look);
  const [shirt,pants]=OUTFITS[color], g=new THREE.Group(), body=new THREE.Bone(); g.add(body);
  const SKIN=0xd9a87e, hairC=HAIR[hair];
  const part=(w,h,d,c,x,y,z,par=body)=>{const m=box(w,h,d,c,x,y,z,par,false);m.userData.detail=par===body&&(d<=.03||Math.max(w,h,d)<=.15);return m;};
  const limb=(x,y,w,h,c)=>{const p=new THREE.Bone();p.position.set(x,y,0);body.add(p);part(w,h,w,c,0,-h/2,0,p);if(y>1)part(w*.95,.13,w*.95,SKIN,0,-h-.05,0,p);return p;};
  const legW=skirt?.16:.2, legs=[limb(-.14,.75,legW,.75,skirt?SKIN:pants),limb(.14,.75,legW,.75,skirt?SKIN:pants)];
  part(female?.48:.55,.65,female?.27:.3,shirt,0,1.07,0);
  const sleeve=female?.36:.37, arms=[limb(-sleeve,1.37,female?.13:.15,.55,shirt),limb(sleeve,1.37,female?.13:.15,.55,shirt)];
  part(.34,.34,.32,SKIN,0,1.58,0);
  // face: the front is easy to tell from the back through the scope
  for(const x of [-.08,.08]){ part(.09,.07,.02,0xffffff,x,1.62,.165); part(.045,.05,.02,0x111111,x,1.62,.178); part(.1,.025,.02,hairC,x,1.685,.17); if(female)part(.1,.015,.02,0x111111,x,1.66,.175); }
  part(.05,.08,.05,0xc48f68,0,1.56,.17); part(.13,female?.045:.03,.02,female?0xc0334d:0x8a3b32,0,1.48,.165);
  // hair
  part(.37,.11,.35,hairC,0,1.78,0);
  if(female){ part(.4,.56,.1,hairC,0,1.5,-.19); for(const x of [-.195,.195]) part(.07,.46,.24,hairC,x,1.55,-.05); }
  else part(.36,.24,.04,hairC,0,1.65,-.165);
  // clothes
  if(skirt){ const c=SKIRTS[color%6]; part(.52,.16,.33,c,0,.73,0); part(.6,.24,.4,c,0,.55,0); }
  else part(.57,.08,.32,0x1a1a1a,0,.77,0);                                          // belt
  if(female) part(.18,.08,.02,0xd9a87e,0,1.36,.14);                                 // neckline
  else { part(.2,.09,.02,0xf4f4f4,0,1.34,.155); part(.07,.34,.02,pants,0,1.13,.158); }  // collar and tie
  for(const leg of legs) part(female?.18:.22,.09,.3,female?shirt:0x151515,0,-.705,.05,leg);   // shoes, part of the leg so they step with it
  // extras
  if(extra===1){ const c=female?SKIRTS[color%6]:pants; part(female?.56:.42,.06,female?.56:.42,c,0,1.84,0); part(.3,.16,.3,c,0,1.93,0); }
  if(extra===2){ if(female){ part(.13,.13,.2,hairC,0,1.72,-.29); part(.11,.34,.11,hairC,0,1.52,-.36); }
    else { part(.3,.13,.06,hairC,0,1.43,.155); for(const x of [-.17,.17]) part(.04,.2,.16,hairC,x,1.52,.08); part(.16,.035,.03,hairC,0,1.515,.175); } }
  if(extra===3){ for(const x of [-.08,.08]){ part(.13,.02,.03,0x111111,x,1.66,.19); part(.13,.02,.03,0x111111,x,1.585,.19); } part(.05,.02,.03,0x111111,0,1.63,.19); }
  if(color===GUARD_OUTFIT){ part(.58,.12,.33,0xf2e03a,0,1.02,0); part(.1,.1,.02,0xffd166,-.14,1.24,.16); }
  const {mesh,coarse}=skin(g,[body,...legs,...arms]); mesh.userData.id=id; hitMeshes.push(mesh);
  const glow=new THREE.Group(); glow.visible=false; g.add(glow);
  const gm=o=>new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false});
  const aura=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,2.1,16,1,true),gm(.35)); aura.position.y=1.05; glow.add(aura);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.07,6,24),gm(.9)); ring.rotation.x=Math.PI/2; ring.position.y=.08; glow.add(ring);
  scene.add(g);
  const cv=document.createElement('canvas');cv.width=cv.height=64;
  const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false}));badge.scale.set(1,1,1);badge.position.y=2.55;badge.visible=false;g.add(badge);
  return {id,g,body,legs,arms,mesh,coarse,detailed:true,buf:[],badge,cv,glowMesh:glow,look,x:0,y:0,z:0,a:0,dead:false,steal:false,phase:0,first:true};
}
function clearChars(){for(const c of chars.values()){scene.remove(c.g);c.g.traverse(o=>{if(o.isMesh)o.geometry.dispose();}); c.mesh.skeleton.dispose();}chars.clear();hitMeshes.length=0;}
function setDetail(c,on){ if(c.detailed!==on){c.detailed=on; c.mesh.geometry.setDrawRange(0,on?Infinity:c.coarse);} }
// Other people are shown a split second in the past, gliding between the positions the host sent.
// That hides the uneven arrival of messages over the internet.
const net_={off:null,delay:150,gap:100,late:0,last:0};
function netClock(ts){       // call once for every update from the host
  const now=performance.now(), seen=now-ts;
  net_.off=net_.off===null?seen:Math.min(net_.off+.5,seen);
  net_.late=Math.max(net_.late*.97,Math.min(300,seen-net_.off));
  if(net_.last) net_.gap+=(Math.min(400,ts-net_.last)-net_.gap)*.1;
  net_.last=ts; net_.delay+=(Math.max(90,Math.min(400,net_.gap+net_.late+15))-net_.delay)*.08;
}
function netReset(){ Object.assign(net_,{off:null,delay:150,gap:100,late:0,last:0}); }
function glide(c,g,dt){
  const b=c.buf, t=performance.now()-net_.off-net_.delay;
  while(b.length>2&&b[1].t<=t) b.shift();
  const p=b[0], q=b[1]||p, k=q.t>p.t?Math.max(0,Math.min(1,(t-p.t)/(q.t-p.t))):1;
  if(Math.hypot(q.x-p.x,q.z-p.z)>3){const s=k<1?p:q; g.set(s.x,s.y,s.z);}      // teleported: jail, rescue
  else g.set(p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,p.z+(q.z-p.z)*k);
  let da=q.a-c.g.rotation.y; da=Math.atan2(Math.sin(da),Math.cos(da)); c.g.rotation.y+=da*Math.min(1,dt*12);
}
function drawChar(c,dt){
  const g=c.g.position;
  if(c!==me&&c.buf.length){
    const ox=g.x,oz=g.z; glide(c,g,dt);
    const d=Math.hypot(g.x-ox,g.z-oz); c.mv=d>dt*.4&&d<3?.15:(c.mv||0)-dt;
  } else {
    const dx=c.x-g.x, dy=c.y-g.y, dz=c.z-g.z, dist=Math.hypot(dx,dz);
    const k=c.first||dist>4?1:Math.min(1,dt*11); c.first=false;
    g.x+=dx*k; g.y+=dy*k; g.z+=dz*k;
    let da=c.a-c.g.rotation.y; da=Math.atan2(Math.sin(da),Math.cos(da)); c.g.rotation.y+=da*Math.min(1,dt*12);
    const moved=Math.hypot(c.x-(c.px??c.x),c.z-(c.pz??c.z))>1e-4; c.px=c.x; c.pz=c.z;
    c.mv=moved?.15:(c.mv||0)-dt;      // short hold, so the swing does not stutter
  }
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
