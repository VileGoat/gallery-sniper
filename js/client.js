// What each player receives and shows.
"use strict";
/* ---------- client ---------- */
let V={time:0,ammo:{},taken:[],dots:[]}, guardCount=0, strikes=0, me=null, playing=false, scoped=false, yaw=0, pitch=0, prog=0;
let orbit=0, height=19, camYaw=0, camPitch=.75, flashT=0, flashText='', overText='';
const keys={};
const dots=[0,1].map(()=>{const d=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0xff1010})); d.visible=false; scene.add(d); return d;});
function onMsg(m){
  if(m.t==='welcome') lobby(pendingCode), $('err').textContent='';
  else if(m.t==='closed') hostLost();
  else if(m.t==='abort'){ if(playing){ toLobby('The host ended the round.'); } }
  else if(m.t==='full'){fail('That room is full.');}
  else if(m.t==='roster'){ showGuardOption(!!m.guard); for(const [id,name] of m.list) names[id]=name; showSetup(m); }
  else if(m.t==='start'){
    clearTimeout(endTimer); clearChars(); closeMenu(); buildMap(m.map); idleIn=0; coolLeft=0; strikes=0; $('results').style.display='none';
    role=m.snipers.includes(myId)?'sniper':m.guards.includes(myId)?'guard':'spy';
    flashT=3; flashText='You are '+(role==='sniper'?'a SNIPER':role==='guard'?'a SECURITY GUARD':'a SPY');
    guardCount=m.guards.length; jailRoom.visible=guardCount>0; hasGuard=guardCount>0; playing=true; scoped=false; overText=''; prog=0; me=null; specI=0; zoom=1; netReset();
    orbit=m.snipers.indexOf(myId)===1?Math.PI:0; height=19*W/19+(FLOORS-2)*5; camYaw=0;
    V={time:ROUND,ammo:Object.fromEntries(m.snipers.map(i=>[i,BULLETS])),taken:ITEMS.map(()=>0),dots:[]};
    for(const [id,o,x,y,z] of m.ents){const c=makeChar(id,o);Object.assign(c,{x,y,z});chars.set(id,c);if(id===myId)me=c;}
    art.forEach(a=>{a.pic.position.set(0,0,0);a.pic.visible=true;});
    renderer.compile(scene,cam);      // prepare the graphics now, not at the first glance
    $('menu').style.display='none'; $('mbtn').style.display='block';
  }
  else if(m.t==='pong') ping=Date.now()-m.ts;
  else if(!playing) return;
  else if(m.t==='s'){
    V=m; const lift=[];
    for(const [id,X,Y,Z,A,fl,steal,P,warn,left] of m.e){const c=chars.get(id);if(!c)continue;
      const x=X/100,y=Y/100,z=Z/100,a=A/100,p=(P||0)/100;
      const jail=!!(fl&4); if(c===me&&jail!==!!c.jail){c.x=x;c.y=y;c.z=z;} c.jail=jail;
      c.dead=!!(fl&1); c.glow=!!(fl&2); c.searching=!!(fl&8); c.searched=!!(fl&16); c.left=left||0; c.steal=!!steal; if(steal)lift[steal-1]=p;
      if(c===me){prog=p;idleIn=warn||0;if(c.searching||c.searched){c.a=a;}continue;}
      Object.assign(c,{x,y,z,a});}
    netClock(m.ts);
    for(const c of chars.values()) if(c!==me){ c.buf.push({t:m.ts,x:c.x,y:c.y,z:c.z,a:c.a}); if(c.buf.length>12)c.buf.shift(); }
    art.forEach((a,i)=>a.pic.position.y=(lift[i]||0)*.4);
  }
  else if(m.t==='search'){ if(m.id===myId){flashT=2.5;flashText='The guard is searching you. Hold still.';SFX.scope();} else if(m.by===myId){flashT=2.5;flashText='Searching...';SFX.scope();} }
  else if(m.t==='arrest'){ flashT=2.5; flashText=m.id===myId?'The guard caught you!':m.by===myId?(m.ok?'Spy arrested!':'Just a visitor.'):m.ok?'A spy was arrested':'';
    if(m.by===myId){coolFor=m.wait;coolLeft=m.wait;strikes=m.fails;} if(m.ok)SFX.down(); }
  else if(m.t==='freed'){ flashT=2.5; flashText='The prisoners were set free!'; SFX.took(); }
  else if(m.t==='alarm'){ playAlarm(); flashT=3.5; flashText=m.id===myId?say('ALARM! Let go of E, then hold it again to take it.','ALARM! Let go, then hold ✋ again to take it.'):'An alarm is going off!'; }
  else if(m.t==='took'){ if(role==='spy')SFX.took(); }
  else if(m.t==='shot'){ SFX.shot(); if(m.spy)SFX.down(); if(m.by===myId)SFX.reload();flashT=1.5;flashText=m.spy?'SPY DOWN':'Shot fired... missed a spy';}
  else if(m.t==='over'){
    (m.winner===(role==='spy'?'spies':'sniper')?SFX.win:SFX.lose)(); setHum(null);
    overText=(m.winner==='spies'?'SPY TEAM WINS. ':'SNIPER TEAM WINS. ')+m.why; scoped=false; document.exitPointerLock&&document.exitPointerLock();
    endTimer=setTimeout(()=>showResults(m),1500);
  }
}
const names={};
let endTimer=0, specI=0, idleIn=0, hasGuard=false, coolLeft=0, coolFor=1;
function showResults(m){
  const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'), medal=i=>['🥇','🥈','🥉'][i]||(i+1)+'.';
  const table=(title,head,rows,won)=>`<h3 class="${won?'won':''}">${title}${won?' · WINNERS':''}</h3><table><tr><th></th><th>Player</th>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.join('')}</table>`;
  const row=(p,i,cells)=>`<tr class="${p.id===myId?'mine':''}"><td>${medal(i)}</td><td>${esc(p.name)}</td>${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`;
  const spiesWon=m.winner==='spies';
  const spy=table('Spy team',['Stole','Freed','Arrested','Fate'],m.board.spies.map((p,i)=>row(p,i,[p.stolen,p.rescues,p.jailed,p.fate])),spiesWon);
  const hunt=m.board.hunters.length?table('Sniper team',['Role','Killed','Arrested'],m.board.hunters.map((p,i)=>row(p,i,[p.role,p.role==='Sniper'?p.kills:'-',p.role==='Guard'?p.arrests:'-'])),!spiesWon):'';
  $('rtitle').textContent=spiesWon?'Spy team wins':'Sniper team wins'; $('rwhy').textContent=m.why;
  $('rtables').innerHTML=spiesWon?spy+hunt:hunt+spy;
  $('results').style.display='flex'; $('msg').textContent='';
}
$('rback').onclick=()=>{ $('rback').blur(); $('results').style.display='none'; if(practice)location.reload(); else toLobby(overText); };
function toLobby(note){
  clearTimeout(endTimer); $('results').style.display='none'; playing=false; scoped=false; G=isHost?null:G; closeMenu(); document.exitPointerLock&&document.exitPointerLock(); setHum(null);
  $('menu').style.display='flex';$('hud').innerHTML='';hud.html='';$('msg').textContent='';$('scope').style.display='none';$('bar').style.display='none';$('mbtn').style.display='none';
  $('note').textContent=note;
}
