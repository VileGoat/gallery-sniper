// Sound effects and menu music (generated in the browser), plus the recorded crowd noise and alarm.
"use strict";
/* ---------- sound effects (generated) ---------- */
let ac=null, out=null, noiseBuf=null, muted=false, hum=null, musicBus=null, ambBus=null;
const VOL={music:.5,amb:.5};                       // slider positions, 0 to 1
try{Object.assign(VOL,JSON.parse(localStorage.getItem('gs-volume')||'{}'));}catch(e){}
function audioInit(){
  if(!ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A)return; ac=new A(); out=ac.createGain(); out.gain.value=.6; out.connect(ac.destination);
    musicBus=ac.createGain(); ambBus=ac.createGain(); musicBus.connect(out); ambBus.connect(out); applyVolume();
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1; }
  if(ac.state==='suspended')ac.resume();
}
addEventListener('pointerdown',audioInit,true); addEventListener('keydown',audioInit,true);
function applyVolume(){ if(!ac)return; musicBus.gain.value=VOL.music*1.6; ambBus.gain.value=VOL.amb*1.6; }
function env(node,vol,dur,at,dest=out){const g=ac.createGain();g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.001,at+dur);node.connect(g);g.connect(dest);}
function tone(f,dur,vol=.2,type='sine',delay=0,f2){ if(!ac)return; const t=ac.currentTime+delay,o=ac.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur); env(o,vol,dur,t); o.start(t); o.stop(t+dur); }
function noise(freq,dur,vol,delay=0,type='lowpass'){ if(!ac)return; const t=ac.currentTime+delay,n=ac.createBufferSource(),f=ac.createBiquadFilter(); n.buffer=noiseBuf; f.type=type; f.frequency.value=freq; n.connect(f); env(f,vol,dur,t); n.start(t,Math.random()); n.stop(t+dur); }
const SFX={
  shot(){noise(2500,.25,.9);noise(500,.9,.6);tone(150,.3,.5,'sine',0,40);noise(900,.5,.15,.35);},
  reload(){noise(3000,.05,.3,.55,'highpass');noise(2000,.07,.3,.85,'highpass');},
  scope(){tone(900,.07,.12,'triangle',0,1500);},
  step(){noise(350+Math.random()*150,.08,.22);},
  steal(p){tone(420+p*500,.06,.08,'square');},
  took(){[660,880,1320].forEach((f,i)=>tone(f,.25,.18,'triangle',i*.09));},
  down(){tone(400,.6,.3,'sawtooth',.15,70);},
  win(){[523,659,784,1047].forEach((f,i)=>tone(f,.35,.2,'triangle',i*.14));},
  lose(){[392,330,262,196].forEach((f,i)=>tone(f,.4,.2,'triangle',i*.18));},
  tick(){tone(1000,.05,.15,'square');},
};
// looping background: helicopter for the sniper, soft room tone for spies
function setHum(kind){
  if(hum&&hum.kind===kind)return; if(hum){hum.nodes.forEach(n=>n.stop());hum=null;} if(!kind||!ac)return;
  const n=ac.createBufferSource(); n.buffer=noiseBuf; n.loop=true;
  const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=kind==='heli'?220:400;
  const g=ac.createGain(); g.gain.value=kind==='heli'?.3:.035; n.connect(f); f.connect(g); g.connect(ambBus); n.start();
  const nodes=[n];
  if(kind==='heli'){const l=ac.createOscillator(),lg=ac.createGain(); l.frequency.value=11; lg.gain.value=.25; l.connect(lg); lg.connect(g.gain); l.start(); nodes.push(l);}
  hum={kind,nodes};
}

/* ---------- crowd noise: a looping recording, heard by spies and guards ---------- */
// a plain audio element, so it also works when index.html is opened straight from a folder
const crowd=new Audio('sounds/crowd.mp3'); crowd.loop=true; crowd.preload='auto';
setInterval(()=>{
  const on=!!ac&&playing&&!overText&&role!=='sniper';
  crowd.volume=muted?0:VOL.amb;
  if(on&&crowd.paused) crowd.play().catch(()=>{});
  else if(!on&&!crowd.paused) crowd.pause();
},100);

/* ---------- the alarm on big loot: everyone hears it ---------- */
const alarm=new Audio('sounds/alarm.mp3'); alarm.preload='auto';
function playAlarm(){ if(muted)return; alarm.currentTime=0; alarm.volume=.9; alarm.play().catch(()=>{}); }
// browsers only let a sound play later if it was first started by a tap or key press
const unlockOn=['pointerup','click','keydown'];
function unlockAlarm(){ if(!alarm.paused)return; alarm.muted=true;
  alarm.play().then(()=>{alarm.pause();alarm.currentTime=0;alarm.muted=false; unlockOn.forEach(t=>removeEventListener(t,unlockAlarm,true));},()=>{alarm.muted=false;}); }
unlockOn.forEach(t=>addEventListener(t,unlockAlarm,true));

/* ---------- menu music: a slow, sneaky loop ---------- */
const CHORDS=[[57,60,64],[53,57,60],[50,53,57],[52,56,59]];       // Am F Dm E
const TUNE=[76,0,72,69, 0,69,72,0, 74,0,77,74, 76,0,71,68];
const hz=n=>440*Math.pow(2,(n-69)/12);
function voice(n,at,dur,vol,type){ const o=ac.createOscillator(); o.type=type; o.frequency.value=hz(n);
  const g=ac.createGain(); g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(vol,at+.04); g.gain.exponentialRampToValueAtTime(.001,at+dur);
  o.connect(g); g.connect(musicBus); o.start(at); o.stop(at+dur); }
let beatNo=0, nextBeat=0;
setInterval(()=>{
  if(!ac||ac.state!=='running'||playing){nextBeat=0;return;}
  if(nextBeat<ac.currentTime) nextBeat=ac.currentTime+.05;
  while(nextBeat<ac.currentTime+.4){
    const chord=CHORDS[(beatNo/4|0)%4], step=beatNo%4;
    if(step===0) for(const n of chord) voice(n,nextBeat,2.3,.05,'triangle');            // pad
    if(step===0||step===2) voice(chord[0]-24+(step?7:0),nextBeat,.5,.22,'sine');        // bass
    const note=TUNE[beatNo%TUNE.length]; if(note) voice(note,nextBeat,.7,.07,'sine');    // melody
    nextBeat+=.55; beatNo++;
  }
},120);

/* ---------- volume sliders (in the menu and in the P menu) ---------- */
const sliders=()=>document.querySelectorAll('input[data-vol]');
for(const el of sliders()){
  el.value=VOL[el.dataset.vol]*100;
  el.addEventListener('input',()=>{ VOL[el.dataset.vol]=el.value/100; applyVolume();
    for(const o of sliders()) if(o.dataset.vol===el.dataset.vol) o.value=el.value;
    try{localStorage.setItem('gs-volume',JSON.stringify(VOL));}catch(e){} });
  el.addEventListener('change',()=>el.blur());
}
