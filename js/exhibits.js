// Museum pieces: each has a stand, and an object on it that spies may have to steal.
"use strict";
function buildExhibits(){ for(const e of DECOR.exhibits) buildPiece(e,floors[e.l],floors[e.l],e.x,e.z); }
// base = what stays behind, obj = what gets carried off
function buildPiece(e,base,obj,ox,oz){
    const kind=e.kind||e.type;
    const B=(w,h,d,c,x,y,z)=>box(w,h,d,c,ox+x,y,oz+z,base), O=(w,h,d,c,x,y,z)=>box(w,h,d,c,ox+x,y,oz+z,obj);
    const shape=(geo,c,x,y,z)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(ox+x,y,oz+z);obj.add(m);solids.push(m);return m;};
    const BONE=0xe6dcc3, STONE=0x8f8a80, STEEL=0xaab2bd, PLINTH=0x3a3f52;
    const rope=()=>{ const x=e.w/2-.08,z=e.d/2-.08;
      for(const sx of [-x,x]) for(const sz of [-z,z]) B(.08,.8,.08,0xc9a227,sx,.4,sz);
      for(const sz of [-z,z]) B(2*x,.05,.05,0xb01e3c,0,.7,sz);
      for(const sx of [-x,x]) B(.05,.05,2*z,0xb01e3c,sx,.7,0); };
    if(kind==='dino'){
      B(4,.3,1.3,PLINTH,0,.15,0); rope();
      O(2,.14,.16,BONE,-.1,1.45,0);                                            // spine
      for(let i=0;i<6;i++){ const x=-.75+i*.26; for(const z of [-.32,.32]) O(.07,.55,.07,BONE,x,1.12,z); O(.07,.07,.66,BONE,x,1.39,0); }
      for(const x of [-.85,.65]) for(const z of [-.3,.3]) O(.14,1.1,.14,BONE,x,.85,z);
      for(let i=0;i<4;i++) O(.3,.14-i*.02,.13,BONE,-1.2-i*.24,1.35-i*.17,0);   // tail
      O(.16,.6,.16,BONE,.95,1.72,0); O(.62,.34,.4,BONE,1.28,2.1,0); O(.46,.1,.34,BONE,1.36,1.84,0);
      for(const z of [-.205,.205]) O(.12,.1,.02,0x222222,1.2,2.15,z);
    } else if(kind==='sarcophagus'){
      B(2.4,.35,1.1,PLINTH,0,.18,0); rope();
      O(1.9,.45,.75,0xc58b3a,0,.58,0); O(1.7,.14,.6,0x1f6f8b,0,.87,0);
      for(let i=0;i<5;i++) O(.12,.02,.62,0xe8c15a,-.6+i*.22,.95,0);
      O(.42,.22,.46,0xe8c15a,.68,.98,0); O(.18,.03,.24,0xd9a87e,.74,1.1,0);
    } else if(kind==='knight'){
      B(.8,.25,.8,PLINTH,0,.12,0);
      for(const x of [-.13,.13]) O(.18,.7,.2,STEEL,x,.6,0);
      O(.55,.62,.32,STEEL,0,1.26,0); for(const x of [-.38,.38]) O(.15,.6,.18,STEEL,x,1.25,0);
      O(.34,.36,.34,STEEL,0,1.78,0); O(.26,.05,.02,0x111111,0,1.8,.18); O(.1,.22,.2,0xb01e3c,0,2.06,0);
      O(.05,1.7,.05,0x6d4c41,.5,1.1,.1); shape(new THREE.ConeGeometry(.09,.26,6),STEEL,.5,2.07,.1);
      O(.34,.44,.05,0x2e4a8c,-.4,1.1,.2); O(.08,.44,.02,0xe8c15a,-.4,1.1,.235);
    } else if(kind==='vase'){
      B(.7,.9,.7,0xf4f1ea,0,.45,0); B(.8,.07,.8,PLINTH,0,.93,0);
      shape(new THREE.SphereGeometry(.28,10,8),0x2f5f9e,0,1.23,0); shape(new THREE.CylinderGeometry(.09,.13,.3,10),0x2f5f9e,0,1.55,0);
      shape(new THREE.CylinderGeometry(.17,.1,.08,10),0xf4f1ea,0,1.73,0); shape(new THREE.CylinderGeometry(.285,.285,.07,10),0xf4f1ea,0,1.23,0);
    } else if(kind==='globe'){
      B(.8,.12,.8,0x5b3a29,0,.06,0); O(.14,.7,.14,0x5b3a29,0,.45,0);
      shape(new THREE.IcosahedronGeometry(.48,1),0x2a75b3,0,1.25,0);
      for(const [x,y,z,s] of [[.3,1.42,.24,.2],[-.34,1.2,.26,.17],[.1,1.05,-.4,.2],[-.2,1.6,-.14,.14]]) shape(new THREE.IcosahedronGeometry(s,0),0x4f9d58,x,y,z);
      shape(new THREE.TorusGeometry(.55,.025,6,20),0xc9a227,0,1.25,0);
    } else if(kind==='column'){
      B(.9,.18,.9,STONE,0,.09,0); shape(new THREE.CylinderGeometry(.27,.3,1.5,10),0xd8d0bd,0,.93,0);
      O(.62,.14,.62,0xd8d0bd,0,1.75,0); O(.22,.18,.2,0xd8d0bd,.14,1.9,.1);
    } else if(kind==='head'){
      B(1.1,.3,1.1,PLINTH,0,.15,0); O(.72,1.45,.66,STONE,0,1.02,0);
      O(.78,.16,.2,0x77736a,0,1.42,.3); O(.16,.5,.18,STONE,0,1.13,.4); O(.4,.07,.05,0x4d4a44,0,.74,.34);
      for(const x of [-.2,.2]) O(.14,.08,.03,0x333029,x,1.28,.335);
    } else {   // fossils in a glass case
      B(1.7,.8,.8,0x5b3a29,0,.4,0); B(1.6,.04,.7,0x2b2f3a,0,.82,0);
      shape(new THREE.TorusGeometry(.14,.06,6,12,5),BONE,-.45,.9,0).rotation.x=-Math.PI/2;
      shape(new THREE.DodecahedronGeometry(.16),0x55505a,.05,.98,0);
      O(.4,.05,.1,BONE,.5,.88,.05).rotation.y=.5; O(.1,.07,.16,BONE,.66,.89,-.05);
      const glass=B(1.66,.45,.76,0x99ccff,0,1.05,0); glass.material.transparent=true; glass.material.opacity=.14; glass.material.depthWrite=false;
    }
}
