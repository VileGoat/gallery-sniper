// Phone and tablet controls: joystick, buttons, drag to look or aim, pinch to zoom.
"use strict";
if(TOUCH){
document.body.classList.add('touch');
$('mbtn').textContent='☰ Menu';
const ui=document.createElement('div'); ui.id='touch';
ui.innerHTML=`<div id="stick"><i></i></div>
<div id="tbtns"><button id="tb_scope">🔭<span>Scope</span></button><button id="tb_fire">💥<span>Fire</span></button><button id="tb_steal">✋<span>Hold to steal</span></button><button id="tb_search">🔍<span>Search</span></button><button id="tb_next">👀<span>Next view</span></button></div>
<div id="rot">📱 Turn your phone sideways for a better view</div>`;
document.body.appendChild(ui);
const on=(el,type,fn)=>el.addEventListener(type,fn,{passive:false});
// every button reacts the moment the finger lands
const press=(id,down,up)=>{ const b=$(id);
  on(b,'pointerdown',e=>{e.preventDefault(); try{b.setPointerCapture(e.pointerId);}catch(x){} b.classList.add('down'); down();});
  for(const t of ['pointerup','pointercancel','lostpointercapture']) on(b,t,()=>{b.classList.remove('down'); up&&up();}); };
press('tb_scope',()=>toggleScope());
press('tb_fire',()=>fire());
press('tb_steal',()=>keys.KeyE=true,()=>keys.KeyE=false);
press('tb_search',()=>{ if(me&&!me.dead&&!overText)toHost({t:'arrest'}); });
press('tb_next',()=>nextView());

// joystick
const base=$('stick'), knob=base.firstChild; let sid=null;
const push=e=>{ const r=base.getBoundingClientRect(), R=r.width/2; let x=(e.clientX-r.left-R)/R, y=(e.clientY-r.top-R)/R; const d=Math.hypot(x,y); if(d>1){x/=d;y/=d;}
  knob.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`; stick.f=d>.2?-y:0; stick.r=d>.2?x:0; };
const release=()=>{ sid=null; stick.f=stick.r=0; knob.style.transform=''; };
on(base,'pointerdown',e=>{e.preventDefault(); sid=e.pointerId; try{base.setPointerCapture(sid);}catch(x){} push(e);});
on(base,'pointermove',e=>{ if(e.pointerId===sid)push(e); });
for(const t of ['pointerup','pointercancel']) on(base,t,e=>{ if(e.pointerId===sid)release(); });

// fingers on the picture: one drags, two pinch
const fingers=new Map(), view=renderer.domElement;
on(view,'pointerdown',e=>{ if(e.pointerType==='mouse')return; e.preventDefault(); fingers.set(e.pointerId,{x:e.clientX,y:e.clientY}); try{view.setPointerCapture(e.pointerId);}catch(x){} });
on(view,'pointermove',e=>{
  const f=fingers.get(e.pointerId); if(!f||!playing||overText||menuOpen)return;
  const dx=e.clientX-f.x, dy=e.clientY-f.y;
  const other=[...fingers].find(([id])=>id!==e.pointerId);
  if(other){
    const o=other[1], was=Math.hypot(f.x-o.x,f.y-o.y), is=Math.hypot(e.clientX-o.x,e.clientY-o.y);
    if(was>10&&is>10){ if(scoped) zoom=Math.max(.6,Math.min(4,zoom*is/was)); else camDist=Math.max(5,Math.min(14,camDist*was/is)); }
  } else if(scoped){ const k=cam.fov*PI/180/innerHeight; yaw-=dx*k; pitch=Math.max(-1.2,Math.min(.3,pitch-dy*k)); }
  else if(role==='sniper'&&!spectating()||spectating()&&!specI){ orbit-=dx*.007; height=Math.max(3,Math.min(34+(FLOORS-2)*8,height+dy*.1)); }
  else { camYaw-=dx*.008; camPitch=Math.max(.35,Math.min(1.35,camPitch+dy*.005)); }
  f.x=e.clientX; f.y=e.clientY;
});
for(const t of ['pointerup','pointercancel','lostpointercapture']) on(view,t,e=>fingers.delete(e.pointerId));

// show only the buttons that make sense right now
let lock_=null, hinted=0;
setInterval(()=>{
  const live=playing&&!overText&&!menuOpen, watch=live&&spectating(), spy=live&&!watch&&role==='spy', guard=live&&!watch&&role==='guard', snp=live&&!watch&&role==='sniper';
  const show=(id,v,as='')=>{ $(id).style.display=v?as:'none'; };
  const walk=(spy||guard)&&me&&!me.dead;
  show('stick',walk,'block'); if(!walk&&sid!==null)release();
  show('tb_scope',snp); show('tb_fire',snp&&scoped); show('tb_steal',spy&&me&&!me.dead&&!me.jail); show('tb_search',guard&&me&&!me.dead); show('tb_next',watch);
  if(!spy)keys.KeyE=false;
  if(!playing)hinted=0; else if(!hinted)hinted=Date.now();
  show('rot',playing&&innerHeight>innerWidth&&Date.now()-hinted<8000,'block');
  // keep the screen awake during a round
  if(playing&&!lock_&&navigator.wakeLock){ lock_=1; navigator.wakeLock.request('screen').then(l=>{lock_=l;l.addEventListener('release',()=>lock_=null);},()=>{}); }
},100);

// full screen, where the browser allows it (most Android phones and tablets; not iPhones)
const root=document.documentElement;
if(root.requestFullscreen){
  const full=()=>{ if(!document.fullscreenElement) root.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{}),()=>{}); };
  for(const where of [$('volbox'),document.querySelector('#pause .card')]){ const b=document.createElement('button'); b.textContent='⛶ Full screen'; b.onclick=full; where.appendChild(b); }
  for(const id of ['host','join']) $(id).addEventListener('click',full);
}
}
