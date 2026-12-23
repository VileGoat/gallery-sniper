// Online play: rooms, messages, disconnects.
"use strict";
/* ---------- networking: everything goes through a public relay (MQTT over secure WebSocket) ---------- */
const q=new URLSearchParams(location.search).get('server');
const BROKERS=q?[q]:window.RELAY_URL?[window.RELAY_URL]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081'];
const PREFIX='gallery-sniper-9f3/';
function send(obj){ if(net&&net.client.connected) net.client.publish(net.out,JSON.stringify(obj)); }
function broadcast(m){ if(!practice) send(m); onMsg(m); }
function toHost(m){ if(isHost) fromClient(myId,m); else send({...m,from:myId}); }
const active=()=>[...players].filter(([,p])=>!p.gone);
let guardAllowed=false;
// every room has its own address: .../gallery-sniper/ABCDE
const HOME=location.pathname.replace(/[^/]*$/,''), WEB=location.protocol.startsWith('http');
const QUERY=(()=>{const p=new URLSearchParams(location.search); p.delete('room'); const s=p.toString(); return s?'?'+s:'';})();
const roomLink=code=>location.origin+HOME+code+QUERY;
function showRoomInAddress(code){ if(WEB&&!practice) history.replaceState(null,'',HOME+code+QUERY); }
function goHome(){ if(WEB) history.replaceState(null,'',HOME+QUERY); location.reload(); }
let goalCount=4, splitChoice='random';
function roster(){ broadcast({t:'roster',list:active().map(([id,p])=>[id,p.name,p.outfit,p.want||'spy',p.ping||0]),guard:guardAllowed,goals:goalCount,split:splitChoice}); }
function leftGame(id){
  const p=players.get(id); if(!p||p.gone||id===myId)return; p.gone=true;
  if(G&&!G.over){
    if(G.snipers.includes(id)) G.out.add(id);
    else {const e=G.ents.get(id); if(e){e.gone=true;e.holding=false;if(e.guard)e.dead=true;} checkSpies();}
    checkHunters(); }
  roster();
}
function fromClient(id,m){
  if(!m)return;
  if(id!==myId){
    if(m.t==='hello'){
      if(!players.has(id)&&active().length>=MAX_PLAYERS){send({t:'full',to:id});return;}
      players.set(id,{name:String(m.name).slice(0,12),outfit:cleanLook(m.outfit),want:ROLES.includes(m.want)?m.want:'spy',seen:Date.now()}); send({t:'welcome',to:id}); roster(); return; }
    const p=players.get(id); if(!p)return;
    if(m.t==='bye'){leftGame(id);return;}
    p.seen=Date.now();
    if(m.t==='ping'){ p.ping=m.rtt|0; send({t:'pong',to:id,ts:m.ts}); }
    if(p.gone){p.gone=false; if(G)G.out.delete(id); const e=G&&G.ents.get(id); if(e)e.gone=false; roster();}   // came back
  }
  if(m.t==='want'){const p=players.get(id); if(p){p.want=ROLES.includes(m.want)?m.want:'spy';roster();} return;}
  if(!G||G.over)return;
  if(m.t==='shoot'&&G.snipers.includes(id)) shoot(m.id,id);
  if(m.t==='dot'&&G.snipers.includes(id)) G.dots[id]=m.p;
  if(m.t==='me'){const e=G.ents.get(id); if(e&&!e.dead&&!e.search&&!e.searched&&!!m.j===!!e.jail){e.tx=m.x;e.ty=m.y;e.tz=m.z;e.a=m.a;e.holding=m.h;}}
  if(m.t==='arrest') arrest(id);
  if(m.t==='giveup'){
    if(G.snipers.includes(id)){ G.out.add(id); G.ammo[id]=0; delete G.dots[id]; }
    else {const e=G.ents.get(id); if(e&&!e.dead){e.dead=true;e.quit=true;e.jail=false;e.holding=false;e.art=-1;e.rescue=0;checkSpies();}}
    checkHunters(); }
}
const ROLES=['spy','sniper','guard'];
const myName=()=>$('name').value.trim()||'Player';
function fail(t){$('err').textContent=t; $('host').disabled=$('join').disabled=false; if(net){net.client.end(true);net=null;}}
function connect(url,code,asHost,onReady,onFail){
  const base=PREFIX+code, will=asHost?undefined:{topic:base+'/up',payload:JSON.stringify({t:'bye',from:myId}),qos:0,retain:false};
  const client=mqtt.connect(url,{connectTimeout:6000,reconnectPeriod:2000,keepalive:10,will});
  let ready=false; const n={client,out:base+(asHost?'/down':'/up'),last:Date.now()};
  const t=setTimeout(()=>{if(!ready){client.end(true);onFail();}},7000);
  client.on('message',(topic,data)=>{ let m; try{m=JSON.parse(data);}catch(e){return;}
    if(asHost) fromClient(m.from,m); else if(!m.to||m.to===myId){n.last=Date.now();onMsg(m);} });
  client.on('connect',()=>client.subscribe(base+(asHost?'/up':'/down'),err=>{ if(err||ready)return; ready=true;clearTimeout(t);net=n;onReady(); }));
  client.on('error',()=>{});
}
// try all relays at once and time a message there and back, so the room opens on the quickest one
function fastest(){
  return new Promise(done=>{
    const order=[], probe='probe/'+Math.random().toString(36).slice(2);
    let over=false;
    const finish=()=>{ if(over)return; over=true; clients.forEach(c=>c.end(true)); done([...order,...BROKERS.map((u,i)=>i).filter(i=>!order.includes(i))]); };
    const clients=BROKERS.map((url,i)=>{ const c=mqtt.connect(url,{connectTimeout:4000,reconnectPeriod:0}); c.on('error',()=>{});
      c.on('connect',()=>c.subscribe(PREFIX+probe+i,()=>c.publish(PREFIX+probe+i,'1'))); c.on('message',()=>{order.push(i);finish();}); return c; });
    setTimeout(finish,4500);
  });
}
$('host').onclick=()=>{
  $('host').disabled=$('join').disabled=true; $('err').textContent='Connecting...';
  let order=[];
  const tryBroker=n=>{ const i=order[n];
    if(i===undefined){fail('Could not reach any game server. Check your internet, or try another network.');return;}
    const code=(i+1)+Array.from({length:4},()=>rand('ABCDEFGHJKMNPQRSTUVWXYZ23456789')).join('');
    connect(BROKERS[i],code,true,()=>{ isHost=true; myId='host'; players.set(myId,{name:myName(),outfit}); $('err').textContent=''; players.get(myId).want=want; lobby(code); $('hostctl').style.display='block'; roster(); },()=>tryBroker(n+1));
  };
  fastest().then(o=>{order=o;tryBroker(0);});
};
$('join').onclick=()=>{
  const code=$('code').value.trim().toUpperCase(), url=BROKERS[+code[0]-1];
  if(code.length!==5||!url){fail('Check the 5-character room code.');return;}
  $('host').disabled=$('join').disabled=true; $('err').textContent='Connecting...';
  myId='c'+Math.random().toString(36).slice(2,9);
  connect(url,code,false,()=>{
    let tries=0; const hello=()=>{ if($('lobby').style.display==='block')return;
      if(tries++>=4){fail('No room with that code. Ask the host to check it and keep the game open.');return;}
      send({t:'hello',from:myId,name:myName(),outfit,want}); hello.code=code; setTimeout(hello,1500); };
    pendingCode=code; hello();
  },()=>fail('Could not reach the game server. Check your internet, or try another network.'));
};
let pendingCode='';
addEventListener('pagehide',()=>{ if(net&&!isHost) send({t:'bye',from:myId}); if(net&&isHost) send({t:'closed'}); });
// keep-alive, ping, and noticing who has gone quiet
let beat=0, ping=0;
function netTick(){
  if(!net||practice||Date.now()-beat<2000)return; beat=Date.now();
  if(isHost){ for(const [id,p] of players) if(id!==myId&&!p.gone&&beat-p.seen>10000) leftGame(id); roster(); }
  else { send({t:'ping',from:myId,ts:beat,rtt:ping}); if($('lobby').style.display==='block'&&beat-net.last>15000) hostLost(); }
}
function hostLost(){ if(hostLost.done)return; hostLost.done=true; alert('Lost connection to the host.'); goHome(); }
