// Menu, lobby, outfits, role choice and the rules screen.
"use strict";
function lobby(code){$('home').style.display='none';$('lobby').style.display='block';$('rc').textContent=code;document.querySelector('#menu .card').classList.add('wide');}
$('start').onclick=()=>{
  for(const [id,p] of players) if(p.gone) players.delete(id);
  if(players.size<2){$('err').textContent='You need at least 2 players.';return;} $('err').textContent='';
  const t=pickTeams(); startRound(t.snipers,t.guards,goalCount); };
// fill each role with the people who asked for it; extra places are drawn by chance
function pickTeams(){
  const split=splitChoice!=='random'?splitChoice:!guardAllowed||Math.random()<.5?'2s':'1s';
  const size=teamSizes(players.size,guardAllowed,split);
  let pool=[...players.keys()];
  const shuffle=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
  const take=(n,role)=>{
    const wants=id=>players.get(id).want||'spy';
    const order=[...shuffle(pool.filter(id=>wants(id)===role)),...shuffle(pool.filter(id=>wants(id)!==role)).sort((a,b)=>(wants(a)==='spy'?0:1)-(wants(b)==='spy'?0:1))];
    const got=order.slice(0,n); pool=pool.filter(id=>!got.includes(id)); return got;
  };
  return {snipers:take(size.snipers,'sniper'),guards:take(size.guards,'guard')};
}
$('split').onchange=()=>{splitChoice=$('split').value;$('split').blur();roster();};
$('goals_n').oninput=()=>{goalCount=+$('goals_n').value;roster();};
// the lobby screen: who is here, and what the next round will look like
function showSetup(m){
  const n=m.list.length, esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'), icon={sniper:'🎯',guard:'👮',spy:'🕵️'};
  $('pcount').textContent=n+'/'+MAX_PLAYERS;
  $('plist').innerHTML=m.list.map(([id,name,o,w])=>`<div class="pl ${id===myId?'me':''}"><i style="background:#${OUTFITS[o][0].toString(16).padStart(6,'0')}"></i><span>${esc(name)}${id==='host'?' 👑':''}</span>${icon[w]||icon.spy}</div>`).join('');
  const either=n>=13&&m.guard&&m.split==='random', a=teamSizes(n,m.guard,either?'2s':m.split==='1s'?'1s':'2s'), b=either?teamSizes(n,m.guard,'1s'):a;
  for(const k of ['spies','snipers','guards']) $('t_'+k).textContent=n<2?'-':a[k]===b[k]?a[k]:Math.min(a[k],b[k])+'–'+Math.max(a[k],b[k]);
  const size=mapSize(m.goals,n), secs=BASE_TIME+EXTRA_TIME*Math.max(0,m.goals-4);
  $('facts').innerHTML=[['Objectives',m.goals],['Round time',(secs/60|0)+':'+String(secs%60).padStart(2,'0')],['Map',size.name+', '+size.floors+' floors'],['Bullets per sniper',BULLETS],['Guard strikes',m.guard?GUARD_STRIKES:'no guard']]
    .map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('');
  $('goals_v').textContent=m.goals;
  $('waiting').style.display=isHost?'none':'';
  $('start').disabled=n<2; $('start').textContent=n<2?'Waiting for a second player…':'Start round';
}
$('copy').onclick=()=>{ const text=`Play Gallery Sniper with me: ${location.href.split(/[?#]/)[0]}  Room code: ${$('rc').textContent}`;
  const done=ok=>{$('copy').textContent=ok?'Copied ✓':'Copy failed';setTimeout(()=>$('copy').textContent='Copy invite',1500);};
  navigator.clipboard?navigator.clipboard.writeText(text).then(()=>done(true),()=>done(false)):done(false); };
for(const b of document.querySelectorAll('.howbtn')) b.onclick=()=>{b.blur();$('how').style.display='flex';};
$('howclose').onclick=()=>$('how').style.display='none';
addEventListener('keydown',e=>{if(e.code==='Escape')$('how').style.display='none';});
$('guardok').onchange=()=>{guardAllowed=$('guardok').checked;roster();};
function showGuardOption(on){ $('wantguard').style.display=on?'':'none'; if(!on&&want==='guard')setWant('spy');
  }
$('wantguard').onclick=()=>setWant('guard');
let want='spy';
function setWant(w){ want=w; $('wantspy').classList.toggle('sel',w==='spy'); $('wantsniper').classList.toggle('sel',w==='sniper'); $('wantguard').classList.toggle('sel',w==='guard'); toHost({t:'want',want:w}); }
$('wantspy').onclick=()=>setWant('spy'); $('wantsniper').onclick=()=>setWant('sniper');
const MODES=[{id:'original',name:'Original',ready:true},{id:'escape',name:'The Escape',ready:false}];
for(const m of MODES){const b=document.createElement('button');b.textContent=m.ready?m.name:m.name+' (coming soon)';b.disabled=!m.ready;b.style.flex=1;if(m.ready)b.className='sel';$('modes').appendChild(b);}
let practiceRound=()=>{};      // only the testing page (test.html) plays alone
OUTFITS.slice(0,GUARD_OUTFIT).forEach((o,i)=>{   // the guard uniform is not a choice
const b=document.createElement('button');b.className='sw'+(i?'':' sel');
  b.style.background=`linear-gradient(#${o[0].toString(16).padStart(6,'0')} 60%,#${o[1].toString(16).padStart(6,'0')} 60%)`;
  b.onclick=()=>{outfit=i;[...$('outfits').children].forEach((c,j)=>c.classList.toggle('sel',i===j));};$('outfits').appendChild(b);});
