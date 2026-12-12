"use strict";

const stunTime=.5, cloudTime=10, cloudTransit=.92;
let cloudRun;

function springOutcome(roll) {
  const boosted=progress.talents.has("sky");
  if(roll<(boosted ? .65 : .75)) return "bounce";
  return roll<(boosted ? .80 : .90)?"shatter":"cloud";
}
function triggerSpring() {
  const outcome=springOutcome(Math.random());
  if(outcome==="shatter") {
    platform.spring=false;
    platform.shattered=true;
    // Without the spring only the bypassed floe is in jumping range.
    platform.next=[platform.skip];
    delete platform.skip;
    const protectedByShield=blockHit();
    if(!platform.frozen) platform.limit=platform.remaining=2.5;
    tipUntil=0;
    setPhase(protectedByShield?"ready":"stunned");
    burst(platform.x,platform.h-6,34,false);
    burst(platform.x,platform.h-10,15,true);
    tone(190,34,.35,0,"sawtooth");
    tone(1150,360,.45,.08,"triangle");
    return;
  }
  jump=trajectory(true);
  burst(platform.x,platform.h,20,true);
  if(outcome==="cloud") {
    startCloud();
    return;
  }
  jump.fish=platform.boost?[.18,.34,.50,.66,.82]:[.24,.50,.76];
  setPhase("flight");
  tone(170,1280,.37,0,"triangle");
}
function drawStun(x,y) {
  drawImpact({x:x/W,y:y/H,time:clock-elapsed,ice:true},0);
  const p=clamp(elapsed/stunTime);
  y-=(1-ease(clamp(p*3)))*12*unit;
  g.save();
  g.translate(x,y);
  g.rotate(.26*sin(p*21)*(1-p));
  penguin(0,0,clock,.55*(1-p),false,0);
  g.restore();
  for(let i=0;i<3;i++) {
    const a=2*PI*i/3+p*9;
    const sx=x+cos(a)*17*unit, sy=y+(-40+sin(a)*4)*unit;
    sprite(["    k","   kyk","   kyk","kkkyyykkk"," kaywyak","  kyyyk"," kayyyak"," kakk kak"," kk   kk"],sx-4,sy-4);
  }
}

// Horizontal positions are in screen widths, vertical positions in sprite units.
const cloudDistance=t=>.34*t+.016*t*t;
const cloudPlayerX=run=>(focus+run.distance-run.scroll)*W;
const cloudBase=.81, tierHeight=50, wallHeight=26, gravity=720;
function cloudCourse(sections=4) {
  const decks=[], walls=[], school=[];
  function deck(level,left,right,wall) {
    const height=level*tierHeight;
    decks.push({left,right,height});
    if(wall!=null) walls.push({d:wall,height});
    const start=max(.135,left+.055), end=right-.045;
    const count=1+floor((end-start)/(.093-level*.009));
    for(let i=0;i<count;i++) {
      const d=start+(end-start)*i/max(1,count-1);
      if(wall!=null && abs(d-wall)<.072) continue;
      school.push({d,height});
    }
  }
  // Leave at least .28 screen widths of solid deck below each upper gap.
  // This covers a full tier of free fall at top speed, including a slow frame.
  let bottom=-.5, middle=.18, upper=.44;
  for(let i=0;i<sections;i++) {
    const x=i*1.5;
    const offset=(Math.random()-.5)*.1;
    const gap=x+(i ? .82+Math.random()*.12 : .90);
    deck(0,bottom,x+.96+offset,i?x+.32+offset:null);
    deck(1,middle,x+1.32,x+.61+offset);
    deck(2,upper,gap,i?x+.18-offset:null);
    bottom=x+1.14+offset;
    middle=x+1.54+Math.random()*.09;
    upper=x+1.04;
    // A high arc rewards jumping the gap instead of taking the lower route.
    const apex=(gap+upper)/2;
    for(let k=-1;k<=1;k++) {
      school.push({d:apex+k*.085,height:2*tierHeight+55-15*k*k});
    }
  }
  return {decks,walls,school};
}
function startCloud() {
  // A natural run plus two stored timer resets can cover 18.2 screens.
  const sections=progress.skill==="cloud"?13:4;
  cloudRun={...cloudCourse(sections),travel:0,scroll:0,distance:0,lift:0,vy:0,grounded:true,blocked:false};
  jump.to.spikes=jump.to.limit=jump.to.remaining=0;
  scene.setAttribute("aria-label","点按或空格跳跃，按向下键或点右下角箭头下降一层。被挡出屏幕或掉进底层坑洞会返回冰面");
  setPhase("ascend");
  tone(210,1760,.68,0,"triangle");
  [523,659,784,1047].forEach((hz,i)=>tone(hz,hz,.24,.52+i*.1));
}
function cloudJump() {
  if(!cloudRun.grounded) return;
  cloudRun.grounded=false;
  cloudRun.vy=288;
  tone(400,900,.18,0,"triangle");
}
function cloudDown() {
  if(paused || drafting || phase!=="cloud" || !cloudRun.grounded || cloudRun.lift<tierHeight) return;
  cloudRun.lift=floor(cloudRun.lift/tierHeight)*tierHeight-1;
  cloudRun.vy=-125;
  cloudRun.grounded=cloudRun.blocked=false;
  tone(620,240,.14);
}
function moveOnClouds(run,dt) {
  // Walls stop the runner, never the camera. Catch up gradually once clear.
  const lag=max(0,run.scroll-run.distance);
  run.travel+=dt;
  run.scroll=cloudDistance(min(run.travel,cloudTime))+max(0,run.travel-cloudTime)*.66;
  const catchUp=run.grounded ? .2 : .08;
  let next=run.scroll-max(0,lag-catchUp*dt);
  const before=run.lift;
  let feet=before+run.vy*dt-gravity*dt*dt/2;
  run.vy-=gravity*dt;
  run.blocked=false;
  run.grounded=false;
  const landAt=height=>{
    if(run.vy<=0 && before>=height && feet<=height) {
      feet=height;
      run.vy=0;
      run.grounded=true;
    }
  };
  for(const wall of run.walls) {
    const edge=wall.d-17*unit/W;
    if(next<edge || run.distance>wall.d+6*unit/W) continue;
    const top=wall.height+wallHeight;
    if(run.distance<=edge && before>=wall.height && feet<top && before<top) {
      next=edge;
      run.blocked=true;
    } else if(next<=wall.d+6*unit/W) {
      landAt(top);
    }
  }
  // Platforms are one-way: pass through from below, land only while descending.
  for(const deck of run.decks) {
    if(next>=deck.left && next<deck.right) landAt(deck.height);
  }
  run.lift=feet;
  run.distance=next;
}
function updateCloud(dt) {
  const run=cloudRun;
  if(phase==="ascend") {
    if(elapsed>=cloudTransit) {
      setPhase("cloud");
      cue("点按跳跃",1.7);
    }
    return;
  }
  if(phase==="descend") {
    if(elapsed>=cloudTransit) {
      cloudRun=null;
      setMode(false);
      if(jump.summoned) platform=jump.to;
      else touchdown();
      if(progress.active==="cloud") progress.active=null;
      // The camera is already centered on the safe landing.
      setPhase("ready");
    }
    return;
  }
  moveOnClouds(run,dt);
  for(const f of run.school) {
    if(f.caught || abs(f.d-run.distance)*W>18*unit || abs(f.height-run.lift)>22) continue;
    f.caught=true;
    award(fishValue());
    burst(camera+f.d-run.scroll,(cloudBase-.669)*H/unit-17-f.height,6,true);
    tone(700+f.height*7,980+f.height*7,.11);
  }
  const offscreen=cloudPlayerX(run)+17*unit<=0;
  if(run.lift<0 || offscreen || elapsed>=cloudTime) {
    run.fell=run.lift<0 || offscreen;
    tipUntil=0;
    setPhase("descend");
    camera=jump.to.x;
    // Reveal the next paths as the ocean comes back into view.
    buildFork(jump.to);
    tone(940,260,.7,0,"triangle");
  }
}

function drawCloudSky(scroll) {
  gradient(0,H,[[0,"#4956c6"],[.32,"#9785ee"],[.59,"#ffadba"],[.79,"#efa3cd"],[1,"#7660c6"]]);
  const sx=W*.8-scroll*.025, sy=H*.33;
  for(const [r,c] of [[55,"#ffe6a518"],[43,"#fff0ba30"],[34,"#ffda9780"],[30,"#fff5b8"]]) {
    oval(sx,sy,r*unit,r*unit,c);
  }
  for(let i=1;i<=4;i++) {
    rect(sx-31*unit,sy+i*6*unit,62*unit,i*unit,"#ffbda5");
  }
  const rand=randomStream(914);
  for(let i=0;i<56;i++) {
    const x=(rand()*W+W-scroll*.08)%W, y=(.06+rand()*.5)*H;
    if(i%4) rect(x,y,1,1,white);
    else star(x,y,2+round(sin(clock*3+i)),"#fff9c9");
  }
  g.save();
  g.globalAlpha=.5;
  for(let layer=0;layer<2;layer++) {
    const span=(layer?98:150)*unit, offset=scroll*(layer?.29:.11);
    for(let i=floor(offset/span)-1;i<(offset+W)/span+1;i++) {
      const x=i*span-offset;
      if(layer) cloud(x,H*.99,(21+sin(i*7)*9)*unit,i+178);
      else cloud(x,H*(.35+.09*sin(i*2.3)),(10+sin(i*9)*4)*unit,i+183);
    }
  }
  g.restore();
  for(let i=0;i<12;i++) {
    const x=(rand()*W+8*W-scroll*1.22)%W;
    rect(x,H*(.83+.16*rand()),(10+rand()*28)*unit,unit,"#ffeffa70");
  }
}
function drawCloudDeck(left,right,y,height) {
  const w=right-left;
  const n=Math.ceil(w/(22*unit)), size=w/n;
  const shade=height===0?"#8061c7":height===tierHeight?"#4c87d0":"#b863b7";
  const tint=height===0?"#beb5ff":height===tierHeight?"#96eaff":"#ffccdf";
  for(let i=0;i<n;i++) {
    const x=left+(i+.5)*size;
    if(x<-size || x>W+size) continue;
    const h=(6+sin(i*2.3)*1.5)*unit;
    oval(x,y+5*unit,size*.56,h+unit,shade);
    oval(x,y+4*unit,size*.56,h,tint);
    oval(x,y+2*unit,size*.54,4*unit,white);
    if(i%3===1) rect(x-5*unit,y+6*unit,6*unit,unit,white);
  }
  rect(left,y,w,4*unit,white);
  for(const side of [-1,1]) {
    const edge=side===1?right:left;
    rect(edge-(side===1?7:0)*unit,y-2*unit,7*unit,2*unit,height?"#fff58a":"#ff6379");
  }
}
function drawCloudWall(x,y) {
  g.save();
  g.translate(round(x),round(y));
  g.scale(unit,unit);
  rect(-6,-wallHeight,12,wallHeight,ink);
  rect(-4,-wallHeight+2,8,wallHeight-4,"#ce3559");
  for(let i=0;i<3;i++) {
    for(let j=0;j<4;j++) rect(-4+2*j,-20+i*7-j,2,3,"#ffe78b");
  }
  rect(-8,-wallHeight,16,6,ink);
  rect(-6,-wallHeight+2,12,2,"#ff7668");
  rect(-8,-4,16,5,ink);
  rect(-6,-3,12,2,"#ff7668");
  g.restore();
}
function drawCloudRun() {
  const run=cloudRun, ground=H*cloudBase;
  const rising=phase==="ascend", running=phase==="cloud";
  const t=clamp(elapsed/cloudTransit);
  const blend=running?1:ease(rising?t:1-t);
  const x=W*focus+(cloudPlayerX(run)-W*focus)*blend;
  const seam=round(blend*H);
  if(!running) {
    g.save();
    g.translate(0,seam);
    ocean(clock,(seaOffset+camera)*W,stage);
    drawIslands();
    g.restore();
  }
  g.save();
  g.translate(0,seam-H);
  drawCloudSky(run.scroll*W);
  const screenX=d=>(focus+d-run.scroll)*W;
  for(const deck of run.decks) {
    const left=screenX(deck.left),right=screenX(deck.right);
    if(right>0 && left<W) drawCloudDeck(left,right,ground-deck.height*unit,deck.height);
  }
  for(const wall of run.walls) {
    const wx=screenX(wall.d);
    if(wx>-9*unit && wx<W+9*unit) drawCloudWall(wx,ground-wall.height*unit);
  }
  for(const f of run.school) {
    const fx=screenX(f.d);
    if(!f.caught && fx>-16*unit && fx<W+16*unit) {
      fish(fx,ground-(17+f.height)*unit,clock+f.d*3);
    }
  }
  g.restore();
  if(!running) {
    const mist=34*unit;
    g.save();
    g.globalAlpha=clamp(min(blend,1-blend)*H/mist);
    gradient(seam-mist,seam+mist,[[0,"#e6e4ff00"],[.48,"#fffaff"],[.53,white],[1,"#d2f1ff00"]]);
    for(let i=0;i*mist<W+mist;i++) {
      cloud(i*mist,seam+4*unit,(14+sin(i*5)*6)*unit,i+30);
    }
    g.restore();
    const fromIce=rising?yPos(platform)-launchHeight(platform):yPos(jump.to);
    const arc=sin(PI*t);
    const arcHeight=run.fell?-34:min(78,ground/unit-run.lift-52);
    const y=fromIce+(ground-run.lift*unit-fromIce)*blend-arc*arcHeight*unit;
    g.save();
    g.translate(x,y-16*unit);
    g.rotate(rising?-PI/2:PI/2);
    trail(0,0,arc*100*unit,clock);
    g.restore();
    penguin(x,y,clock,0,true,arc);
    return;
  }
  const stride=run.distance*48;
  const runningFeet=run.grounded && !run.blocked;
  const y=ground-run.lift*unit;
  if(run.grounded) oval(x,y+unit,11*unit,2*unit,"#867bc475");
  if(!run.blocked) trail(x,y-16*unit,42*unit,clock);
  if(progress.guard>clock) drawShield(x,y-16*unit);
  penguin(x,y-(runningFeet?2*abs(sin(stride))*unit:0),clock,0,!run.grounded,
    .23*sin(2*stride),runningFeet?stride:null);
  // Keep the score and timer above the highest fish on short screens.
  const compact=H<350*unit;
  const scoreY=H*(compact ? .03 : .12), size=max(2,round((compact ? 2 : 3.2)*unit));
  gameScore(score,scoreY,size);
  const w=76*unit, top=scoreY+12*size, left=(W-w)/2;
  rect(left-2,top-2,w+4,4*unit+4,ink);
  rect(left,top,w*(1-elapsed/cloudTime),4*unit,elapsed>cloudTime-2?"#ff8e61":"#ffe365");
  rect(left,top,w*(1-elapsed/cloudTime),unit,white);
}
