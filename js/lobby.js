// Menu, outfits, role choice and practice.
"use strict";
function lobby(code){$('home').style.display='none';$('lobby').style.display='block';$('rc').textContent=code;}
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
function showSetup(m){
  const n=m.list.length, s=(k,w,ws)=>k+' '+(k===1?w:ws);
  const team=split=>{const t=teamSizes(n,m.guard,split);return `${s(t.spies,'spy','spies')}, ${s(t.snipers,'sniper','snipers')}, ${s(t.guards,'guard','guards')}`;};
  const either=n>=13&&m.guard&&m.split==='random', text=either?team('2s')+'  or  '+team('1s'):team(m.split==='1s'?'1s':'2s');
  $('setup').textContent=`${s(n,'player','players')}: ${text} · ${m.goals} objectives · ${mapSize(m.goals,n).name} map`;
  $('goals_v').textContent=m.goals;
}
$('guardok').onchange=()=>{guardAllowed=$('guardok').checked;roster();};
function showGuardOption(on){ $('wantguard').style.display=on?'':'none'; if(!on&&want==='guard')setWant('spy');
  }
$('wantguard').onclick=()=>setWant('guard');
let want='spy';
function setWant(w){ want=w; $('wantspy').classList.toggle('sel',w==='spy'); $('wantsniper').classList.toggle('sel',w==='sniper'); $('wantguard').classList.toggle('sel',w==='guard'); toHost({t:'want',want:w}); }
$('wantspy').onclick=()=>setWant('spy'); $('wantsniper').onclick=()=>setWant('sniper');
const MODES=[{id:'original',name:'Original',ready:true},{id:'escape',name:'The Escape',ready:false}];
for(const m of MODES){const b=document.createElement('button');b.textContent=m.ready?m.name:m.name+' (coming soon)';b.disabled=!m.ready;b.style.flex=1;if(m.ready)b.className='sel';$('modes').appendChild(b);}
function practiceRound(asSniper){ startRound(asSniper?[myId]:[],[],4); }
function startPractice(asSniper){
  practice=true; isHost=true; myId='me'; players.set(myId,{name:myName(),outfit});
  practiceRound(asSniper);
}
$('pspy').onclick=()=>startPractice(false); $('psn').onclick=()=>startPractice(true);
OUTFITS.slice(0,GUARD_OUTFIT).forEach((o,i)=>{   // the guard uniform is not a choice
const b=document.createElement('button');b.className='sw'+(i?'':' sel');
  b.style.background=`linear-gradient(#${o[0].toString(16).padStart(6,'0')} 60%,#${o[1].toString(16).padStart(6,'0')} 60%)`;
  b.onclick=()=>{outfit=i;[...$('outfits').children].forEach((c,j)=>c.classList.toggle('sel',i===j));};$('outfits').appendChild(b);});
