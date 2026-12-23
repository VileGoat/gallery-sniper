// Mouse, keyboard and the in-game menu.
"use strict";
const ray=new THREE.Raycaster();
function aim(){
  ray.setFromCamera({x:0,y:0},cam); scene.updateMatrixWorld();
  return ray.intersectObjects(solids.filter(o=>o.parent.visible).concat(hitMeshes),false)[0]||null;
}
function fire(){ if(!playing||role!=='sniper'||!scoped||overText||fire.cd>0||!(V.ammo[myId]>0))return; fire.cd=1.2; const h=aim(); toHost({t:'shoot',id:h&&h.object.userData.id||null}); }
let lockFailed=false, zoom=1;
const stick={f:0,r:0};          // the on-screen joystick
const locked=()=>document.pointerLockElement===renderer.domElement;
function lock(){ if(TOUCH||locked()||!renderer.domElement.requestPointerLock)return; const p=renderer.domElement.requestPointerLock(); if(p&&p.catch)p.catch(()=>{}); }
document.addEventListener('pointerlockerror',()=>lockFailed=true);
let menuOpen=false;
function openMenu(){ if(!playing)return; menuOpen=true; scoped=false; for(const k in keys)keys[k]=false; document.exitPointerLock&&document.exitPointerLock();
  $('giveup').style.display=practice||(me&&me.dead)?'none':''; $('endround').style.display=isHost?'':'none'; $('endround').textContent=practice?'Restart practice':'End round for everyone';
  for(const b of [$('giveup'),$('endround'),$('leave')]){b.dataset.sure='';b.textContent=b.textContent.replace('Sure? ','');} $('pause').style.display='flex'; }
function closeMenu(){ menuOpen=false; $('pause').style.display='none'; }
const sure=(id,fn)=>$(id).onclick=()=>{const b=$(id); if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Sure? '+b.textContent;return;} b.blur(); closeMenu(); fn();};
$('mbtn').onclick=()=>{$('mbtn').blur();menuOpen?closeMenu():openMenu();};
$('resume').onclick=()=>{$('resume').blur();closeMenu();};
sure('giveup',()=>toHost({t:'giveup'}));
sure('leave',()=>location.reload());
sure('endround',()=>{ if(practice) practiceRound(G.snipers.length>0); else {G=null;broadcast({t:'abort'});} });
function toggleScope(){
  if(!playing||role!=='sniper'||overText||spectating())return; scoped=!scoped; zoom=1; SFX.scope();
  if(scoped){const d=new THREE.Vector3(0,(FLOORS-1)*H/2+.5,0).sub(cam.position).normalize();yaw=Math.atan2(d.x,d.z);pitch=Math.asin(d.y);lock();}
}
addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT')return; keys[e.code]=true; if(e.repeat||!playing)return; if(menuOpen&&e.code!=='KeyP'){keys[e.code]=false;return;}
  if(e.code==='ShiftLeft'||e.code==='ShiftRight')toggleScope(); if(e.code==='Space'){e.preventDefault(); if(spectating())nextView(); else if(role==='sniper'){ if(!scoped)toggleScope(); else zoom=zoom<1.5?2:zoom<3?3.5:1; }} if(e.code==='KeyP'){menuOpen?closeMenu():openMenu();} if(menuOpen)return; if(e.code==='KeyF'&&role==='guard'&&me&&!me.dead&&!overText)toHost({t:'arrest'}); if(e.code==='KeyM'){muted=!muted;if(out)out.gain.value=muted?0:.6;} });
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
renderer.domElement.addEventListener('mousedown',e=>{ if(TOUCH||!playing||overText)return;
  const was=locked()||lockFailed; lock(); if(spectating()){if(was)nextView();return;} if(e.button===2)toggleScope(); else if(e.button===0&&was){ if(role==='guard'){if(me&&!me.dead)toHost({t:'arrest'});} else fire(); } });
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{ if(TOUCH)return;
  if(role==='sniper'&&scoped){yaw-=e.movementX*.00045/zoom;pitch=Math.max(-1.2,Math.min(.3,pitch-e.movementY*.00045/zoom));}
  else if((role!=='sniper'||spectating())&&(locked()||e.buttons)){camYaw-=e.movementX*.006;camPitch=Math.max(.35,Math.min(1.35,camPitch+e.movementY*.004));}
});
addEventListener('wheel',e=>{ if(playing&&scoped) zoom=Math.max(.6,Math.min(4,zoom*(e.deltaY<0?1.15:1/1.15))); },{passive:true});
