// Cameras, on-screen info and the main loop.
"use strict";
const axis=(a,b,c,d)=>(keys[a]||keys[c]?1:0)-(keys[b]||keys[d]?1:0);
let camDist=8.5;
// an upright phone is narrow, so widen the view to keep the sides on screen
const wide=f=>cam.aspect<1?Math.min(95,2*Math.atan(Math.tan(f*PI/360)/Math.pow(cam.aspect,.8))*180/PI):f;
const say=(computer,phone)=>TOUCH?phone:computer;
function updateSniper(dt){
  const R=55*W/19;
  orbit+=axis('KeyD','KeyA','ArrowRight','ArrowLeft')*dt*.6; height=Math.max(3,Math.min(34+(FLOORS-2)*8,height+axis('KeyW','KeyS','ArrowUp','ArrowDown')*dt*8));
  cam.position.set(Math.sin(orbit)*R,height,Math.cos(orbit)*R);
  const fov=scoped?8*55/R/zoom/Math.min(1,cam.aspect):wide(FLOORS>2?54:48); if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
  if(scoped) cam.lookAt(cam.position.x+Math.sin(yaw)*Math.cos(pitch),cam.position.y+Math.sin(pitch),cam.position.z+Math.cos(yaw)*Math.cos(pitch));
  else cam.lookAt(0,1+(FLOORS-2)*H/2,0);
  floors.forEach(f=>f.visible=true); roof.visible=true;
  shown=FLOORS-1; cam.updateMatrixWorld();
}
let shown=0;
const lastSent={}, dotAt=new THREE.Vector3();
function sendNew(k,m){ const s=JSON.stringify(m), now=performance.now(), l=lastSent[k]; if(l&&l.s===s&&now-l.t<1000)return; lastSent[k]={s,t:now}; toHost(m); }
function updateSpy(dt){
  if(!me)return;
  camYaw+=axis('KeyQ','KeyR')*dt*2;
  const hold=role==='spy'&&!!keys.KeyE&&!me.dead&&!me.jail;
  if(!me.dead&&!overText&&!me.searching&&!me.searched){
    let f=axis('KeyW','KeyS','ArrowUp','ArrowDown')||stick.f, r=axis('KeyD','KeyA','ArrowRight','ArrowLeft')||stick.r;
    if((f||r)&&!hold){const n=Math.hypot(f,r),s=Math.sin(camYaw),c=Math.cos(camYaw);
      const dx=(-s*f+c*r)/n, dz=(-c*f-s*r)/n; me.a=Math.atan2(dx,dz); const v=SPEED*(role==='guard'?1.2:1)*dt; if(me.jail){me.x+=dx*v;me.z+=dz*v;clampJail(me);} else move(me,dx*v,dz*v);}
    if(hold){const p=ITEMS[itemNear(V.taken,me)]; if(p)me.a=Math.atan2(p.x-me.x,p.z-me.z);}
    if((f||r)&&!hold){updateSpy.s=(updateSpy.s||0)+dt; if(updateSpy.s>.38){updateSpy.s=0;SFX.step();}}
    if(prog>0){updateSpy.k=(updateSpy.k||0)+dt; if(updateSpy.k>.45){updateSpy.k=0;SFX.steal(prog);}}
    updateSpy.t=(updateSpy.t||0)+dt; if(updateSpy.t>.07){updateSpy.t=0;sendNew('me',{t:'me',x:+me.x.toFixed(2),y:+me.y.toFixed(2),z:+me.z.toFixed(2),a:+me.a.toFixed(2),h:hold,j:!!me.jail});}
  }
  followCam(me);
}
function followCam(p){
  const st=rampAt(p); shown=st&&p.y>st.lo*H+1?st.lo+1:lvl(p.y);      // highest floor a player on foot can see
  floors.forEach((f,i)=>f.visible=i<=shown); roof.visible=false;
  const d=camDist;
  cam.position.set(p.x+Math.sin(camYaw)*Math.cos(camPitch)*d, p.y+1+Math.sin(camPitch)*d, p.z+Math.cos(camYaw)*Math.cos(camPitch)*d);
  cam.lookAt(p.x,p.y+1,p.z);
  const fov=wide(55); if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
}
// out of the round? Watch from above, or follow anyone who is still in it
const spectating=()=>playing&&!overText&&(role==='sniper'?!(V.ammo[myId]>0):!!(me&&me.dead));
const watchable=()=>[...chars.values()].filter(c=>!/^n\d+$/.test(c.id)&&!c.dead&&c!==me);
function nextView(){ specI=(specI+1)%(watchable().length+1); }
function updateSpectator(dt){
  const t=watchable()[specI-1]; scoped=false;
  if(t){ camYaw+=axis('KeyQ','KeyR')*dt*2; floors.forEach(f=>f.visible=true); followCam(t.g.position); floors.forEach((f,i)=>f.visible=i<=shown); roof.visible=false; }
  else { specI=0; updateSniper(dt); }
}
function watchText(){
  const t=watchable()[specI-1];
  return (t?`Watching ${names[t.id]||'a player'} (${readLook(t.look).color===GUARD_OUTFIT?'guard':'spy'})`:'You are out. Watching from above')+say(' · click or Space for the next view',' · tap Next view to switch');
}
function hud(){
  const t=Math.max(0,V.time|0), done=allTaken(V.taken), sniper=role==='sniper';
  let m=overText||(flashT>0?flashText:'');
  const guard=role==='guard';
  if(spectating()&&!m) m=watchText();
  if(sniper&&!m&&!(V.ammo[myId]>0)) m='Out of bullets. Watch your team.';
  if(guard&&!m&&me) m=me.dead?'You are out. Watch your team.':strikes>=GUARD_STRIKES?'Three wrong searches. You can no longer arrest.':TOUCH?'Stand next to a suspect and tap Search':locked()?'Press F or click next to a suspect to arrest':'Click once to look around with the mouse';
  if(!sniper&&!guard&&!m&&me&&me.jail) m='You are locked up. A free spy can get you out at the red door.';
  if(!sniper&&!guard&&!m&&me&&!me.dead&&hasGuard&&lvl(me.y)===0&&Math.hypot(me.x-DOOR.x,me.z-DOOR.z)<1.4&&[...chars.values()].some(c=>c.jail&&!c.dead)) m=say('Hold E to free the prisoners','Hold the ✋ button to free the prisoners');
  if(!sniper&&!guard&&!m&&me){ const p=ITEMS[itemNear(V.taken,me)]; m=me.dead?'You are out. Watch your team.':me.glow?'You are glowing! Move away from this spot.':idleIn?`Move! You start glowing in ${idleIn}s`:done?'Get to the green exit on the ground floor!':p?say('Hold E to steal the ','Hold ✋ to steal the ')+KINDS[p.type].toLowerCase():TOUCH||locked()?'':'Click once to look around with the mouse'; }
  const line=k=>{const n=count(V.taken,k);return `<div class="${n>=NEEDS[k]?'done':''}">${ICONS[k]} ${KINDS[k]} <b>${n}/${NEEDS[k]}</b>${n>=NEEDS[k]?' ✓':''}</div>`;};
  const goals=[['Big loot 🔔',true],['Small loot',false]].map(([title,big])=>{const ks=Object.keys(NEEDS).filter(k=>NEEDS[k]&&BIG_LOOT.includes(k)===big); return ks.length?`<small>${title}</small>`+ks.map(line).join(''):'';}).join('');
  const bullets=n=>Array.from({length:BULLETS},(_,i)=>`<i class="${i<n?'':'used'}"></i>`).join('');
  const ammo=sniper?bullets(V.ammo[myId]||0):Object.values(V.ammo).map(n=>`<div>${bullets(n)}</div>`).join('')||'-';
  const K=(k,d)=>`<div><kbd>${k}</kbd> ${d}</div>`;
  const help=(spectating()?K('Click / Space','next view')+(specI?K('Mouse / Q R','camera'):K('A D','circle')+K('W S','height')):sniper?K('A D','circle')+K('W S','height')+K('Right-click / Shift','scope')+K('Space / Wheel','zoom')+K('Click','fire'):K('W A S D','walk')+K('Mouse / Q R','camera')+(guard?K('F / Click','arrest'):K('Hold E',hasGuard?'steal / free':'steal')))+K('P','menu')+K('M','mute')+K('Esc','free mouse');
  const html=`<div id="time" class="panel ${!practice&&t<=30?'low':''}">${practice?'Practice':(t/60|0)+':'+String(t%60).padStart(2,'0')}</div>
    <div id="goals" class="panel"><div class="lbl" style="margin:0">${role!=='spy'?'Stolen so far':'Your targets'}</div>${goals}</div>
    <div id="ammo" class="panel"><div class="lbl" style="margin:0 0 4px">${sniper?'Your bullets':'Sniper bullets'}</div>${ammo}</div>
    <div id="keys" class="panel">${help}</div>`
    +(guard&&me&&!me.dead&&!overText?`<div id="cool" class="panel">${me.searching?'Searching':coolLeft>0?'Arrest ready in '+Math.ceil(coolLeft)+'s':strikes>=GUARD_STRIKES?'No more arrests':say('Arrest ready (F)','Search ready')} · wrong ${strikes}/${GUARD_STRIKES}<div><i style="width:${me.searching?100:coolLeft>0?Math.round((1-coolLeft/coolFor)*100):100}%"></i></div></div>`:'');
  if(html!==hud.html){hud.html=html;$('hud').innerHTML=html;}
  const sec=V.time|0; if(!practice&&sec<=10&&sec>0&&sec!==hud.sec&&!overText){hud.sec=sec;SFX.tick();}
  $('msg').textContent=$('results').style.display==='flex'?'':m; $('msg').className=overText?'over':guard?'low':'';
  $('scope').style.display=scoped?'block':'none'; $('zoom').textContent=zoom.toFixed(1)+'×';
  $('bar').style.display=role==='spy'&&prog>0?'block':'none'; $('bar').firstChild.style.width=prog*100+'%';
}
function step(dt){
  if(isHost&&G){hostStep(dt); step.n=(step.n||0)+dt; if(step.n>(players.size>8?.11:.08)){step.n=0;broadcast(snapshot());}}
}
let last=performance.now(), lastSim=last;
function sim(){const n=performance.now(),dt=Math.min(.5,(n-lastSim)/1000);lastSim=n;for(let r=dt;r>0;r-=.05)step(Math.min(.05,r)); netTick();}
// a worker keeps the host simulating even when its tab is in the background
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));w.onmessage=sim;}catch(e){setInterval(sim,33);}
// ping and frames per second, to tell a slow connection from a slow computer
function netInfo(now){
  netInfo.n=(netInfo.n||0)+1; if(now-(netInfo.t||0)<1000)return;
  const span=now-(netInfo.t||0), fps=Math.round(netInfo.n*1000/span); netInfo.n=0; netInfo.t=now;
  if(span<1600&&!document.hidden) autoSharpness(fps,now);
  const el=$('net'); el.style.display=net?'block':'none';
  el.textContent=(isHost?'You host':ping?ping+' ms':'… ms')+' · '+fps+' FPS';
  el.className=ping>350||fps<25?'bad':ping>180||fps<40?'meh':'';
}
function frame(now){
  requestAnimationFrame(frame); netInfo(now);
  const dt=Math.min(.1,(now-last)/1000); last=now; flashT-=dt; coolLeft-=dt; fire.cd=(fire.cd||0)-dt;
  updateLamps(dt);
  if(playing){
    const watch=spectating(); watch?updateSpectator(dt):role==='sniper'?updateSniper(dt):updateSpy(dt);
    const above=role==='sniper'&&!watch||watch&&!specI;
    for(const c of chars.values()){ drawChar(c,dt); c.g.visible=above||c.g.position.y<(shown+1)*H-.6;
      setDetail(c,above?scoped:c.g.position.distanceTo(cam.position)<24); }   // no floating people from the floor above
    if(me) me.g.position.set(me.x,me.y,me.z);
    art.forEach((a,i)=>{ a.pic.visible=!V.taken[i]; });
    setHum(overText?null:role==='sniper'?'heli':'room');
    if(role==='sniper'){
      dots.forEach(d=>d.visible=false);
      step.d=(step.d||0)+dt;
      if(step.d>.08){step.d=0;const h=scoped&&!overText?aim():null;sendNew('dot',{t:'dot',p:h?h.point.toArray().map(v=>+v.toFixed(2)):null});}
    } else dots.forEach((d,i)=>{const p=V.dots[i], was=d.visible; d.visible=!!p&&p[1]<(shown+1)*H-.2; if(p){ dotAt.fromArray(p); was&&d.position.distanceTo(dotAt)<4?d.position.lerp(dotAt,Math.min(1,dt*14)):d.position.copy(dotAt); }});
    hud();
  } else { setHum(null); cam.position.set(Math.sin(now/9000)*55,24,Math.cos(now/9000)*55); floors.forEach(f=>f.visible=true); roof.visible=true; dots.forEach(d=>d.visible=false); cam.lookAt(0,1,0); }
  renderer.render(scene,cam);
}
buildMap({seed:7,goals:4,players:5});      // backdrop for the menu
requestAnimationFrame(frame);
window.__dbg=()=>({myId,role,playing,V,me:me&&{x:me.x,y:me.y,z:me.z},over:overText,G});
