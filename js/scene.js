// 3D building and decoration, rebuilt from the generated level each round.
"use strict";
// graphics setting: 'auto' lowers the sharpness by itself when the computer struggles
let gfx='auto'; try{gfx=localStorage.getItem('gs-gfx')||'auto';}catch(e){}
const renderer=new THREE.WebGLRenderer({antialias:gfx!=='fast'&&devicePixelRatio<1.5,powerPreference:'high-performance'});
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x121a30);
const cam=new THREE.PerspectiveCamera(55,1,.1,500);
const sharpest=()=>Math.min(devicePixelRatio,1.5);
const startRatio=()=>gfx==='fast'?.7:gfx==='nice'?sharpest():Math.min(devicePixelRatio,TOUCH?1:1.25);      // phones start a bit lighter
let ratio=startRatio();
const sharpness=()=>renderer.setPixelRatio(ratio);
sharpness();
const resize=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};
addEventListener('resize',resize); resize();
function autoSharpness(fps,now){       // called once a second with the current frame rate
  if(gfx!=='auto')return;
  const a=autoSharpness;
  a.slow=fps<50?(a.slow||0)+1:0; a.good=fps>=58?(a.good||0)+1:0;
  let r=ratio;
  if(a.slow>=2){ r=Math.max(.65,ratio-.15); a.hold=now+30000; a.slow=0; }
  else if(a.good>=5&&now>(a.hold||0)){ r=Math.min(sharpest(),ratio+.1); a.good=0; }
  if(Math.abs(r-ratio)>.01){ ratio=r; sharpness(); resize(); }
}
scene.add(new THREE.HemisphereLight(0xffffff,0x555566,.95));
const sun=new THREE.DirectionalLight(0xffffff,.35); sun.position.set(20,40,10); scene.add(sun);
let world=null, floors=[], solids=[], roof=null, art=[];
const mat=c=>new THREE.MeshLambertMaterial({color:c});
function box(w,h,d,c,x,y,z,parent=scene,solid=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); parent.add(m); if(solid)solids.push(m); return m;
}
// Glue many coloured boxes of one group into a single mesh. One draw instead of hundreds = much smoother.
const paint=new THREE.MeshLambertMaterial({vertexColors:true});
function bake(parent,keep=()=>true){
  const list=parent.children.filter(o=>o.isMesh&&o.material!==paint&&o.material.isMeshLambertMaterial&&!o.material.map&&!o.material.transparent&&keep(o));
  if(!list.length)return null;
  const pos=[],nor=[],col=[];
  for(const m of list){
    m.updateMatrix(); const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(); g.applyMatrix4(m.matrix);
    const p=g.attributes.position.array, n=g.attributes.normal.array, c=m.material.color;
    for(let i=0;i<p.length;i+=3){pos.push(p[i],p[i+1],p[i+2]);nor.push(n[i],n[i+1],n[i+2]);col.push(c.r,c.g,c.b);}
    g.dispose(); m.geometry.dispose(); m.material.dispose(); parent.remove(m);
  }
  const geo=new THREE.BufferGeometry();
  for(const [k,a] of [['position',pos],['normal',nor],['color',col]]) geo.setAttribute(k,new THREE.Float32BufferAttribute(a,3));
  const mesh=new THREE.Mesh(geo,paint); parent.add(mesh); return mesh;
}
// same for the whole building, keeping what stops bullets apart from what does not
function bakeWorld(){
  const groups=[]; world.traverse(o=>{if(!o.isMesh)groups.push(o);});
  const stops=new Set(solids);
  for(const g of groups){ const a=bake(g,m=>stops.has(m)); bake(g,m=>!stops.has(m)); if(a)solids.push(a); }
  solids=solids.filter(m=>m.parent);
}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const parquet=canvasTex(128,128,g=>{for(let y=0;y<8;y++)for(let x=-1;x<3;x++){g.fillStyle=['#a98a68','#b3936f','#9f8060','#ad8d6b'][(x*3+y*5+8)%4];g.fillRect(x*64+(y%2)*32,y*16,63,15);}});
const marble=canvasTex(128,128,g=>{for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=(x+y)%2?'#8e9bab':'#a3afbd';g.fillRect(x*64,y*64,64,64);}g.strokeStyle='#ffffff30';for(let i=0;i<7;i++){g.beginPath();g.moveTo(i*23,0);g.lineTo(i*23-40,128);g.stroke();}});
const windows=canvasTex(64,64,g=>{g.fillStyle='#161d33';g.fillRect(0,0,64,64);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x*7+y*5)%6<2?'#ffd98a':'#26304f';g.fillRect(x*16+4,y*16+3,8,10);}});
function textured(mesh,tex,rx,ry,basic){ const t=tex.clone(); t.needsUpdate=true; t.repeat.set(rx,ry); mesh.material=new (basic?THREE.MeshBasicMaterial:THREE.MeshLambertMaterial)({map:t}); }

/* ---- the city around the tower (never changes) ---- */
box(130,.2,130,0x3b4252,0,-12,0,scene,false);
{ const pos=[],uv=[];
  for(let i=0;i<22;i++){const a=i/22*Math.PI*2,h=6+(i*7%11), g=new THREE.BoxGeometry(5,h,5).toNonIndexed(); g.translate(Math.cos(a)*85,h/2-12,Math.sin(a)*85);
    pos.push(...g.attributes.position.array); const u=g.attributes.uv.array, up=Math.max(1,Math.round(h/5)); for(let k=0;k<u.length;k+=2)uv.push(u[k],u[k+1]*up); g.dispose(); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:windows}))); }
const moon=new THREE.Mesh(new THREE.SphereGeometry(6,16,12),new THREE.MeshBasicMaterial({color:0xfff3c4})); moon.position.set(-120,55,-160); scene.add(moon);

function clearWorld(){
  if(!world)return; scene.remove(world);
  world.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material&&o.material!==paint){ if(o.material.map)o.material.map.dispose(); o.material.dispose(); } });
}
// a floor slab, with a hole where stairs come up from below
function slab(l,f){
  const hole=RAMPS.find(r=>r.lo===l-1), tex=l%2?marble:parquet, col=l%2?0x7d8a99:0x8d7b68;
  const piece=(w,d,x,z)=>textured(box(w,.25,d,col,x,-.12,z,f),tex,w/3,d/3);
  if(!hole){piece(W*2,D*2,0,0);return;}
  const s=Math.sign(hole.x);
  piece(W*2-3,D*2,-s*1.5,0); for(const z of [-(D+5)/2,(D+5)/2]) piece(3,D-5,s*(W-1.5),z);
}

let builtKey='';
function buildMap(cfg){
  const key=cfg.seed+','+cfg.goals+','+cfg.players+','+(cfg.must||''); if(key===builtKey)return; builtKey=key;
  generateLevel(cfg); clearWorld(); solids=[]; world=new THREE.Group(); scene.add(world);
  floors=[...Array(FLOORS)].map((_,l)=>{const f=new THREE.Group();f.position.y=l*H;world.add(f);return f;});
  textured(box(W*2,11.5,D*2,0x2a3350,0,-6,0,world),windows,Math.round(W*2/5),2,true);
  floors.forEach((f,l)=>{
    slab(l,f);
    for(let i=0;i<=10;i++) for(const z of [-D,D]) box(.18,H,.18,0x20263a,-W+i*W/5,H/2,z,f);
    for(let i=1;i<7;i++) for(const x of [-W,W]) box(.18,H,.18,0x20263a,x,H/2,-D+i*D/3.5,f);
    for(const [w,d,x,z] of [[W*2,.04,0,-D],[W*2,.04,0,D],[.04,D*2,-W,0],[.04,D*2,W,0]]){
      const g=box(w,H,d,0x99ccff,x,H/2,z,f,false); g.material.transparent=true; g.material.opacity=.07; g.material.depthWrite=false;
      box(w>1?w:.12,.12,d>1?d:.12,0x20263a,x,.9,z,f,false); }
  });
  const top=floors[FLOORS-1];
  roof=new THREE.Group(); top.add(roof);
  box(W*2+.6,.3,D*2+.6,0x39415c,0,H+.05,0,roof);
  for(const [w,h,d,x,z] of [[4,1,3,-W/2,-D/3],[3,.7,3,W/3,D/2],[2,1.3,2,W*.65,-D/2]]) box(w,h,d,0x555e78,x,H+.2+h/2,z,roof,false);
  box(.1,3,.1,0x999999,-W+4,H+1.7,D/2,roof,false); box(.3,.3,.3,0xff3030,-W+4,H+3.3,D/2,roof,false);
  for(const r of RAMPS) for(let i=0;i<14;i++) box(3,.22,.7,0xb0a190,r.x,H*(r.lo+(i+.5)/14)-.1,-5+10*(i+.5)/14,world);
  for(const b of WALLS){
    const f=floors[b.l];
    if(b.kind==='rail') box(b.w,1.1,b.d,0x555555,b.x,.55,b.z,f);
    else if(b.kind==='wall'){ box(b.w,2.4,b.d,0xe8e2d5,b.x,1.2,b.z,f); box(b.w+.08,.12,b.d+.08,0x4a4f66,b.x,2.46,b.z,f,false); }
    else if(b.kind==='pillar'){ box(b.w,H-.3,b.d,0xe8e2d5,b.x,(H-.3)/2,b.z,f); for(const y of [.1,H-.45]) box(1.05,.2,1.05,0x4a4f66,b.x,y,b.z,f,false); }
  }
  for(const r of DECOR.rugs){ const f=floors[r.l]; box(r.w,.02,r.d,r.l%2?0x2f4858:0x7b2d35,r.x,.02,r.z,f,false); box(r.w-.5,.02,r.d-.5,r.l%2?0x3f6275:0x9c3f46,r.x,.03,r.z,f,false); }
  for(const p of DECOR.plants){ const f=floors[p.l]; box(.7,.6,.7,0x7a4a32,p.x,.3,p.z,f); const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.6,0),mat(0x2f7d4a)); bush.position.set(p.x,1.1,p.z); f.add(bush); solids.push(bush); }
  for(const p of DECOR.benches){ const f=floors[p.l]; box(2.4,.14,.7,0x5b3a29,p.x,.48,p.z,f); for(const o of [-1,1]) box(.12,.42,.6,0x222222,p.x+o,.21,p.z,f,false); }
  for(const p of DECOR.statues){ const f=floors[p.l]; box(.9,.8,.9,0xd8d4c8,p.x,.4,p.z,f); box(.55,.7,.35,0xbfc3c7,p.x,1.15,p.z,f); box(.32,.34,.32,0xbfc3c7,p.x,1.67,p.z,f); }
  box(2.6,.06,1.4,0x2ecc71,EXIT.x,.04,EXIT.z,floors[0]); box(2.6,.2,.12,0x2ecc71,0,H-.35,D,floors[0],false);
  art=ITEMS.map((p,i)=>{
    const g=new THREE.Group(); g.position.set(p.x,0,p.z); g.rotation.y=p.ry||0; floors[p.l].add(g);
    const pic=new THREE.Group(); g.add(pic);
    const add=(geo,c,x,y,z)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);pic.add(m);return m;};
    const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
    if(p.type==='painting'){
      box(1.6,1.2,.04,0x5a4a3a,0,1.6,0,g,false);
      const c=[0xd35400,0x16a085,0x2980b9,0x8e44ad][i%4];
      add(B(1.45,1.05,.06),0xc9a227,0,1.6,.03); add(B(1.25,.85,.04),c,0,1.6,.07); add(B(.5,.35,.04),0xf5e6c8,-.2,1.7,.09); add(B(.3,.5,.04),0x2c3e50,.3,1.5,.1);
    } else if(p.type==='trophy'||p.type==='ring'){
      box(.8,.95,.8,0xf4f1ea,0,.475,0,g); box(.95,.08,.95,0x2c3e50,0,.99,0,g,false);
      if(p.type==='trophy'){
        add(B(.34,.14,.34),0x4a2f1b,0,1.1,0); add(B(.09,.24,.09),0xf2c230,0,1.29,0);
        add(new THREE.CylinderGeometry(.27,.13,.36,12),0xf2c230,0,1.58,0);
        for(const x of [-.3,.3]) add(new THREE.TorusGeometry(.11,.03,6,12),0xf2c230,x,1.6,0);
      } else {
        add(B(.46,.2,.4),0x9b1c31,0,1.13,0); const lid=add(B(.46,.08,.4),0xb8243d,0,1.37,-.24); lid.rotation.x=-1.2;
        add(new THREE.TorusGeometry(.11,.035,8,16),0xffe27a,0,1.32,0); add(new THREE.OctahedronGeometry(.07),0xbff3ff,0,1.45,0);
      }
    } else buildPiece(p,g,pic,0,0);      // the stand stays, the piece itself can be taken
    return {g,pic};
  });
  buildExhibits();
  buildJail();
  bakeWorld();
  world.traverse(o=>{ if(o.isMesh){o.updateMatrix();o.matrixAutoUpdate=false;} });      // the building never moves
}
