// Random map generator (same seed = same map on every computer), loot and collision.
"use strict";
let W=19, D=14, FLOORS=2, ROUND=BASE_TIME, CROWD=54;
let WALLS=[], ITEMS=[], RAMPS=[], NEEDS={}, DECOR={}, EXIT={x:0,z:13.2};
const PI=Math.PI;
const wall=(x,z,w,d,l,kind='solid')=>WALLS.push({x,z,w,d,l,kind});

function seeded(a){ return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

// bigger lobbies and more objectives give a bigger map, the biggest get a third floor
function mapSize(goals,players){
  const s=goals+players;
  return s<=8?{W:15,D:11,floors:2,name:'Small'}:s<=15?{W:19,D:14,floors:2,name:'Medium'}:s<=20?{W:23,D:17,floors:2,name:'Large'}:{W:23,D:17,floors:3,name:'Tower'};
}

function generateLevel(cfg){
  const rnd=seeded(cfg.seed), between=(a,b)=>a+rnd()*(b-a), shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
  const size=mapSize(cfg.goals,cfg.players); W=size.W; D=size.D; FLOORS=size.floors;
  ROUND=BASE_TIME+EXTRA_TIME*Math.max(0,cfg.goals-4);
  CROWD=Math.min(90,Math.round(W*2*D*2*FLOORS/40));
  EXIT={x:0,z:D-.8}; WALLS=[]; ITEMS=[]; DECOR={rugs:[],plants:[],benches:[],statues:[],exhibits:[]};

  // stairs: ground to 1st on the left, 1st to 2nd on the right
  RAMPS=[{lo:0,x:-W+1.5}]; if(FLOORS===3) RAMPS.push({lo:1,x:W-1.5});
  for(const r of RAMPS){ const rail=r.x<0?-W+3.1:W-3.1;
    for(const l of [r.lo,r.lo+1]) wall(rail,0,.2,10,l,'rail');
    wall(r.x,-5,3,.2,r.lo+1,'rail'); wall(r.x,5,3,.2,r.lo,'rail'); }

  const used=[...Array(FLOORS)].map(()=>[]);
  const fits=(l,x,z,w,d,gap)=>Math.abs(x)+w/2<W-gap && Math.abs(z)+d/2<D-gap && used[l].every(o=>Math.abs(x-o.x)>=(w+o.w)/2+gap||Math.abs(z-o.z)>=(d+o.d)/2+gap);
  const place=(l,w,d,gap)=>{ for(let i=0;i<200;i++){ const x=between(-W,W), z=between(-D,D); if(fits(l,x,z,w,d,gap)){const o={x,z,w,d,l};used[l].push(o);return o;} } return null; };
  for(let l=0;l<FLOORS;l++){
    for(const s of [-1,1]) used[l].push({x:s*(W-2),z:0,w:4,d:13});      // keep stairs and cell door clear
    if(l===0) used[l].push({x:0,z:D-2,w:5,d:4});                        // keep the exit clear
    const walls=Math.min(10,Math.round(W*D/27));
    for(let i=0;i<walls;i++){ const len=between(4,7), flat=rnd()<.5, o=place(l,flat?len:.3,flat?.3:len,2.2); if(o) wall(o.x,o.z,o.w,o.d,l,'wall'); }
    for(let i=0;i<4;i++){ const o=place(l,.8,.8,1.8); if(o) wall(o.x,o.z,.8,.8,l,'pillar'); }
  }

  // loot: random mix, plus decoys so the sniper cannot just watch the targets
  const types=['painting','trophy','ring'], want={painting:0,trophy:0,ring:0};
  for(let i=0;i<cfg.goals;i++) want[types[rnd()*3|0]]++;
  const faces=shuffle(WALLS.filter(w=>w.kind==='wall').flatMap(w=>[-1,1].map(s=>w.w>w.d?{x:w.x,z:w.z+s*.17,l:w.l,ry:s>0?0:PI}:{x:w.x+s*.17,z:w.z,l:w.l,ry:s>0?PI/2:-PI/2})));
  NEEDS={painting:0,trophy:0,ring:0};
  let floor=rnd()*FLOORS|0;
  const addItem=type=>{
    if(type==='painting'){ const i=faces.findIndex(f=>f.l===floor%FLOORS); const f=faces.splice(i<0?0:i,1)[0]; if(f){ITEMS.push({type,...f});floor++;return type;} type='trophy'; }
    const l=floor++%FLOORS, o=place(l,.7,.7,1.3)||place(l,.7,.7,.8); if(!o)return null;
    ITEMS.push({type,x:o.x,z:o.z,l}); wall(o.x,o.z,.7,.7,l); return type;
  };
  for(const type of types){
    for(let i=0;i<want[type];i++){ const got=addItem(type); if(got) NEEDS[got]++; }
    if(want[type]) for(let i=0;i<Math.max(1,Math.round(want[type]*.6));i++) addItem(type);
  }

  // decoration
  for(let l=0;l<FLOORS;l++){
    for(let i=0;i<3;i++) DECOR.rugs.push({x:between(-W+8,W-8),z:between(-D+4,D-4),w:between(4,7),d:between(3,6),l});
    for(const sx of [-1,1]) for(const sz of [-1,1]){ const p={x:sx*(W-1.2),z:sz*(D-1.2),l}; DECOR.plants.push(p); wall(p.x,p.z,.7,.7,l); }
    for(let i=0;i<3;i++){ const o=place(l,2.4,.7,1.2); if(o){DECOR.benches.push(o);wall(o.x,o.z,2.4,.7,l);} }
    if(l) for(let i=0;i<2;i++){ const o=place(l,.9,.9,1.4); if(o){DECOR.statues.push(o);wall(o.x,o.z,.9,.9,l);} }
  }
  // museum pieces nobody can steal: one big one per floor, then smaller ones
  const SIZES={dino:[4.6,1.8],sarcophagus:[2.6,1.3],knight:[.9,.9],vase:[.9,.9],globe:[1.1,1.1],column:[.9,.9],head:[1.2,1.2],fossils:[1.8,.9]};
  const small=['knight','vase','globe','column','head','fossils'];
  for(let l=0;l<FLOORS;l++){
    const list=[l%2?'sarcophagus':'dino',...shuffle([...small]).slice(0,Math.min(6,Math.round(W/4)))];
    for(const kind of list){ const [w,d]=SIZES[kind], o=place(l,w,d,1.25); if(o){DECOR.exhibits.push({...o,kind});wall(o.x,o.z,w,d,l);} }
  }
}

const stand=p=>({x:p.x+Math.sin(p.ry||0)*.9,z:p.z+Math.cos(p.ry||0)*.9});
const lvl=y=>Math.max(0,Math.min(FLOORS-1,Math.round(y/H)));
const near=(p,e)=>p.l===lvl(e.y)&&(p.type==='painting'?Math.hypot(stand(p).x-e.x,stand(p).z-e.z)<.9:Math.hypot(p.x-e.x,p.z-e.z)<1.4);
const count=(taken,type)=>ITEMS.filter((p,i)=>p.type===type&&taken[i]).length;
const canTake=(taken,i)=>!taken[i]&&count(taken,ITEMS[i].type)<NEEDS[ITEMS[i].type];
const allTaken=taken=>Object.keys(NEEDS).every(k=>count(taken,k)>=NEEDS[k]);
const itemNear=(taken,e)=>ITEMS.findIndex((p,i)=>canTake(taken,i)&&near(p,e));
const rampAt=e=>RAMPS.find(r=>Math.abs(e.x-r.x)<1.5&&e.z>-5&&e.z<5&&e.y>r.lo*H-.2&&e.y<(r.lo+1)*H+.2);
function blocked(x,z,l,r=.35){
  if(x<-W+r||x>W-r||z<-D+r||z>D-r) return true;
  return WALLS.some(b=>b.l===l&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
function move(e,dx,dz){
  if(!blocked(e.x+dx,e.z,lvl(e.y))) e.x+=dx;
  if(!blocked(e.x,e.z+dz,lvl(e.y))) e.z+=dz;
  const r=rampAt(e); e.y=r?H*(r.lo+(e.z+5)/10):lvl(e.y)*H;
}
function clearPath(a,b,l){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.4);
  for(let i=1;i<=n;i++){const t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,l,.45))return false;}
  return true;
}
