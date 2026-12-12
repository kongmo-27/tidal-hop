"use strict";

const $=selector=>document.querySelector(selector);
const hint=$("#hint"), tip=$("#tip"), overlay=$("#overlay"), action=$("#action"), sound=$("#sound");
function read(key) {
  try { return Number(localStorage.getItem("tidal-hop:"+key))||0; }
  catch { return 0; }
}
function save(key,value) {
  try { localStorage.setItem("tidal-hop:"+key,value); } catch {}
}
let flyingMode=false,best=max(read("best"),read("flightBest")), muted=!!read("muted"), audio;
function updateSound() {
  paintIcons(muted);
  sound.setAttribute("aria-label",muted?"开启音效":"关闭音效");
  sound.setAttribute("aria-pressed",String(!muted));
}
function unlock() {
  if(muted || !window.AudioContext) return;
  audio ||= new AudioContext();
  if(audio.state==="suspended") audio.resume();
}
function tone(hz,end,duration,delay=0,type="sine") {
  if(!audio || muted) return;
  const at=audio.currentTime+delay;
  const osc=audio.createOscillator(), volume=audio.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(hz,at);
  osc.frequency.exponentialRampToValueAtTime(end,at+duration);
  volume.gain.setValueAtTime(.001,at);
  volume.gain.exponentialRampToValueAtTime(.09,at+.01);
  volume.gain.exponentialRampToValueAtTime(.001,at+duration);
  osc.connect(volume).connect(audio.destination);
  osc.start(at); osc.stop(at+duration);
}
sound.onclick=()=>{
  muted=!muted;
  save("muted",Number(muted)); updateSound(); unlock();
  tone(690,920,.15);
  sound.blur();
};

const wardrobe=$("#wardrobe");
let outfitIndex=read("outfit");
if(!Number.isInteger(outfitIndex) || !outfits[outfitIndex]) outfitIndex=0;
function selectOutfit(index) {
  if(wardrobe.hidden || index===outfitIndex) return;
  wardrobe.children[outfitIndex].setAttribute("aria-pressed","false");
  outfitIndex=index;
  wardrobe.children[index].setAttribute("aria-pressed","true");
  save("outfit",index);
  unlock();
  tone(530+index*65,850+index*65,.11);
}
outfits.forEach((outfit,index)=>{
  const button=document.createElement("button");
  button.className="tile";
  button.setAttribute("aria-label",outfit.name);
  button.setAttribute("aria-pressed",String(index===outfitIndex));
  const icon=document.createElement("canvas");
  icon.width=icon.height=30;
  icon.getContext("2d").drawImage(paintPenguin(outfit),-5,-Math.floor((10+(outfit.y??0))/2));
  button.append(icon);
  button.onclick=()=>{selectOutfit(index);button.blur();};
  wardrobe.append(button);
});

// Positions along the course are in viewport widths, so resizing never changes a jump.
let score,steps,streak,platform,camera,phase,elapsed,paused,control,lossReason,iceWarned;
// A successful jump and a fish each bank one count, even across a star ring.
const rushCost=15, rushTime=5, shiftTime=.82;
let jumpCost=5;
let energy, stage, home, seaOffset, tipUntil;
let jump,charge,particles,bonus,clock=0,last=performance.now(),landedAt;
const focus=.225;
const clamp=v=>min(1,max(0,v));
const ease=v=>v*v*(3-2*v);
const level=()=>min(1,steps/25);
const xPos=x=>(x-camera+focus)*W;
const yPos=(island,time=clock)=>H*.669+(island.h+sin(time*2.3+island.id*1.6)*1.3)*unit;
const width=island=>min(island.w*W*(W<H?1.3:1),unit*106)+(charms.ice ? min(22*unit,.066*W) : 0);
const islandX=(island,time=clock)=>island.x+(island.moving && !charms.ice ? .054*sin(time*2.5+island.id) : 0);
const launchHeight=island=>island.spring?12*unit:0;
// Insert optional ring forks between the usual spring and double-fish routes.
const islandRingGap=()=>ringGap(2,8,.2,.07);
let forksUntilRing;
function placeHazard(island,difficulty,allowSpikes=true) {
  if(allowSpikes && Math.random()<.5) island.spikes=Math.random()<.5?-1:1;
  else island.remaining=island.limit=3.2-1.55*difficulty;
}
function buildFork(from) {
  const ring=--forksUntilRing===0;
  if(ring) forksUntilRing=islandRingGap();
  const lowRing=ring && Math.random()<.5;
  const highRing=ring && !lowRing;
  const board=!ring && (from.nextBoard ?? (from.id===0 || Math.random()<.5));
  const difficulty=level();
  const node=(step,dx,h,w,props={})=>({
    id:from.id+step,x:from.x+dx,h,w,next:[],...props
  });
  const low=node(1,lowRing ? .25+Math.random()*.05 : .275+Math.random()*.025,
    lowRing ? 3+round(Math.random()*16) : 8+round(Math.random()*6),
    .19-.026*difficulty,{ring:lowRing});
  const high=node(1,highRing ? .465+Math.random()*.07 : .48+Math.random()*.035,
    highRing ? -26-round(Math.random()*20) : board?-22:-36,
    .13-.026*difficulty,{spring:board,ring:highRing,fishCount:board||highRing?0:2});
  const join=node(3,(board?1.135:1.055)+Math.random()*.022,-5+round(Math.random()*10),
    .17-.03*difficulty);
  if(ring) join.nextBoard=from.nextBoard;
  else if(from.nextBoard===undefined) join.nextBoard=!board;
  const midway=node(2,(board ? .714 : .674)+Math.random()*.02,12,
    .17-.04*difficulty,{moving:board,fishCount:1});
  from.next=[low,high];
  if(!ring && (!from.id || Math.random()<.68)) {
    const host=!board && Math.random()<.45 ? high : low;
    host.charm=chooseCharm(false);
    if(host.charm) host.fishCount=0;
  }
  low.next=[midway];
  midway.next=[join];
  if(board) {
    high.next=[join];
    high.skip=midway;
  } else {
    const ridge=node(2,.838+Math.random()*.024,-40+round(Math.random()*13),
      .132-.025*difficulty,{fishCount:2});
    high.next=[ridge];
    ridge.next=[join];
  }
  if(steps<3) return;
  // Keep a clear alternative at each fork and never trap the spring's landing.
  const choices=[low,high].filter(p=>!p.ring && !p.charm && !p.spring);
  if(choices.length && Math.random()<.4+.52*difficulty) {
    placeHazard(choices[floor(Math.random()*choices.length)],difficulty);
  }
  if(board) {
    if(Math.random()<.38+.48*difficulty) placeHazard(join,difficulty,false);
  } else {
    for(const route of [low,high]) {
      if(!route.limit && !route.spikes && Math.random()<.35+.52*difficulty) {
        placeHazard(route.next[0],difficulty);
      }
    }
  }
}
function menu(visible) {
  home=visible;
  wardrobe.hidden=!visible || paused;
  hint.style.opacity=visible?"1":"0";
}
function cue(text,seconds=1.8) {
  tip.textContent=text;
  tipUntil=clock+seconds;
}
function setMode(fly) {
  flyingMode=fly;
  scene.setAttribute("aria-label",fly?`点按或按空格振翅，攒满${rushCost}条金鱼自动直冲${rushTime}秒，沿途自动收鱼。穿过星环返回跳岛，绕开继续飞行`:
    `按住画面或空格蓄力，松开跳跃。每成功跳跃${jumpCost}次可补跳一次。跳上星环岛起飞，走另一条路可跳过`);
}
function reset() {
  score=steps=streak=camera=elapsed=charge=0;
  lossReason="落水了";iceWarned=false;
  energy=stage=seaOffset=tipUntil=0;
  resetProgress();
  dive=null;
  setMode(false);
  landedAt=-1;
  resetCharms();
  platform={id:0,x:0,h:0,w:.201};
  forksUntilRing=islandRingGap();
  buildFork(platform);
  flight=cloudRun=null;
  phase="ready"; paused=false; control=null; particles=[]; bonus=null;
  menu(true); overlay.hidden=true;
  $("#pause").disabled=false;
  $("output").textContent="";
}
function setPhase(name) {
  phase=name; elapsed=0;
}
function begin(input) {
  if(paused || drafting || control!==null) return;
  unlock();
  if(dive) {throwHammer();return;}
  if(cloudRun) {
    if(phase==="cloud") cloudJump();
    return;
  }
  if(phase==="shift") {
    // A press held through the landing starts charging as soon as feet touch ice.
    if(flyingMode) control=input;
    else if(elapsed>shiftTime-.25) flight.flapQueued=true;
    return;
  }
  if(flyingMode) {flap();return;}
  if((phase==="flight" || phase==="fall") && energy>=jumpCost && !jump.spring && !jump.rescued) {
    saveJump();return;
  }
  if(phase!=="ready") return;
  control=input; charge=0;
  setPhase("charge"); menu(false);
  tone(270,410,.09);
}
function cancel() {
  if(phase==="shift") {
    control=null; flight.flapQueued=false;
    return;
  }
  if(phase!=="charge") return;
  control=null; charge=0;
  setPhase("ready");
  if(!steps) menu(true);
}
function trajectory(spring=false) {
  const origin=platform;
  const distance=spring?origin.next[0].x-origin.x:.138+charge*.416;
  const duration=spring?1.12:.44+distance*.49;
  const errorTo=node=>origin.x+distance-islandX(node,clock+duration);
  // Use the closest landing edge so the wide route retains its full hit area.
  const miss=node=>abs(errorTo(node))*W-width(node)/2;
  const target=origin.next.reduce((a,b)=>miss(a)<=miss(b)?a:b);
  return {
    from:origin, to:target, distance,spring,
    duration, peak:spring?67:32+distance*76+min(0,origin.h+12)*.5,
    error:errorTo(target), time:clock, collected:0
  };
}
function path(j,p) {
  const a=j.lift!=null?H*.669+j.lift*unit:yPos(j.from,j.time)-launchHeight(j.from);
  const b=yPos(j.to,j.time+j.duration)-launchHeight(j.to);
  return {x:xPos((j.start??j.from.x)+p*j.distance),y:a+(b-a)*p-4*j.peak*p*(1-p)*unit};
}
function saveJump(source="energy") {
  const pos=path(jump,phase==="fall"?1:clamp(elapsed/jump.duration));
  const start=pos.x/W+camera-focus, lift=(pos.y-H*.669)/unit+(phase==="fall"?elapsed*310:0);
  const duration=.48;
  const to=jump.to;
  jump={from:platform,to,start,lift,time:clock,duration,peak:31,
    distance:islandX(to,clock+duration)-start,error:0,rescued:true};
  burst(start,lift,15,true);
  if(source==="whale") callWhale(start,lift);
  if(source==="energy") {
    energy-=jumpCost;
    if(progress.talents.has("bonus")) award(5);
  }
  tipUntil=0;
  setPhase("flight");tone(460,1150,.31,0,"triangle");
}
function release(input) {
  if(control!==input || paused) return;
  control=null;
  if(phase!=="charge") return;
  jump=trajectory(); charge=0; setPhase("flight");
  burst(platform.x,platform.h,8,false);
  tone(300,820,.23,0,"triangle");
}
function burst(x,y,count,gold) {
  for(let i=0;i<count;i++) {
    particles.push({
      x,y,vx:(Math.random()-.5)*104,vy:-28-Math.random()*83,age:0,
      life:.22+Math.random()*.46,color:gold?(i%2?"#ffc228":"#fffc87"):(i%2?"#8ffbff":white)
    });
  }
}
function award(points) {
  score+=points;
  chargeSkill(points);
  if(score>best) {
    best=score;numberCanvas($("#best"),best);
    save("best",best);
  }
  $("output").textContent=`${score} 分`;
}
function collectSpringFish() {
  const p=elapsed/jump.duration;
  while(jump.collected<jump.fish.length && jump.fish[jump.collected]<=p) {
    const fraction=jump.fish[jump.collected++];
    const pos=path(jump,fraction);
    burst(jump.from.x+fraction*jump.distance,(pos.y-H*.669)/unit-13,7,true);
    award(fishValue());
    tone(580+jump.collected*110,820+jump.collected*110,.16);
  }
}
function hitsSpikes(island,offset) {
  return !charms.ice && island.spikes && offset*island.spikes>=width(island)*.22;
}
function lose(reason,x,h) {
  lossReason=reason;
  control=null;charge=0;
  setPhase("splash");
  burst(x,h,38,false);
  tone(490,88,.35);tone(230,79,.3,.08);
}
function tickIce(dt) {
  const left=platform.remaining;
  platform.remaining-=dt;
  if(left>.7 && platform.remaining<=.7) tone(730,280,.2,0,"triangle");
  if(platform.remaining>0) return;
  if(charms.whale || blockHit()) {
    if(charms.whale) callWhale(platform.x,platform.h);
    platform.limit=0;
  } else {
    platform.broken=true;
    lose("冰面碎裂",platform.x,platform.h);
  }
}
function touchdown() {
  const target=jump.to;
  jump.error=(jump.start??jump.from.x)+jump.distance-islandX(target);
  const error=abs(jump.error)*W;
  if(error>width(target)*.5+2*unit) {
    setPhase("fall");
    return;
  }
  if(hitsSpikes(target,jump.error*W)) {
    if(!blockHit()) {
      lose("踩中冰刺",target.x+jump.error,target.h);
      return;
    }
    target.spikes=0;
  }
  target.x=islandX(target);target.moving=false;
  const perfect=!jump.rescued && error<=width(target)*.19;
  let caught=perfect ? target.fishCount||0 : 0;
  if(charms.ghost && !caught && !jump.spring) {
    const loot=jump.from.next.find(node=>node.fishCount);
    if(loot) {
      caught=loot.fishCount;
      sendGhost(islandX(loot),loot.h-22);
      loot.fishCount=0;
    }
  }
  streak=perfect?streak+1:0;
  const points=1+caught*fishValue()+min(3,max(0,streak-1));
  award(points); steps++;
  if(!jump.rescued && !jump.spring && energy<jumpCapacity()) {
    energy++;
    if(energy%jumpCost===0 && !target.ring && !target.spring) {
      cue("空中再点一下补跳",2.6);
      tone(970,1570,.3,.18);
    }
  }
  if(target.spring) target.boost=perfect;
  if(charms.ice) {
    target.spikes=target.limit=0;
    if(target.spring) target.frozen=true;
    if(!jump.spring) charms.ice--;
  }
  if(target.charm) {
    takeCharm(target.charm,target.x,target.h-20);
    target.charm=null;
  }
  target.fishCount=0;
  platform=target;
  if(!platform.next.length) buildFork(platform);
  landedAt=clock;
  burst(target.x+jump.error,target.h,caught?20:9,caught);
  bonus={x:target.x,h:target.h,points};
  setPhase("slide");
  tone(400,570,.13);
  if(perfect) tone(780,825,.16,.065);
  if(caught) tone(1030,1320,.22,.14);
}
function showOverlay(over) {
  overlay.hidden=false;
  $("#pause").disabled=true;
  $("#total").hidden=!over;
  if(over) numberCanvas($("#total"),score);
  $("h1").textContent=over?lossReason:"已暂停";
  action.textContent=over?"再来一局":"继续";
  action.focus({preventScroll:true});
}
function pause() {
  if(drafting || phase==="over" || phase==="splash" || phase==="fall") return;
  stopSwimming();
  if(paused) {
    overlay.hidden=true;
    $("#pause").disabled=false;
    paused=false;
  } else {
    cancel(); paused=true; showOverlay(false);
  }
  menu(home);
}
action.onclick=()=>{ if(paused) pause(); else reset(); };
$("#pause").onclick=pause;
scene.addEventListener("pointerdown",e=>{
  if(!e.isPrimary || e.button!==0 || paused || drafting) return;
  e.preventDefault();
  scene.setPointerCapture(e.pointerId);
  if(dive) {swimPointer(e);return;}
  begin(e.pointerId);
});
scene.addEventListener("pointermove",e=>{
  if(dive && dive.pointer?.id===e.pointerId) swimPointer(e);
});
scene.addEventListener("pointerup",e=>release(e.pointerId));
scene.addEventListener("lostpointercapture",e=>{
  if(dive?.pointer?.id===e.pointerId) dive.pointer=null;
  if(e.pointerId===control) cancel();
});
scene.addEventListener("contextmenu",e=>e.preventDefault());
window.addEventListener("keydown",e=>{
  if(e.repeat) return;
  if(drafting) {
    if(/^Digit[123]$/.test(e.code)) $("#cards").children[+e.key-1]?.click();
    return;
  }
  if(!paused && phase!=="over") {
    if(home && (e.code==="ArrowLeft" || e.code==="ArrowRight")) {
      e.preventDefault();
      const delta=e.code==="ArrowLeft"?-1:1;
      selectOutfit((outfitIndex+delta+outfits.length)%outfits.length);
      if(wardrobe.contains(document.activeElement)) wardrobe.children[outfitIndex].focus();
      return;
    }
    if(dive && swimKey(e,true)) return;
    if(e.code==="KeyQ") {castSkill();return;}
    if(phase==="cloud" && ["ArrowDown","KeyS"].includes(e.code)) {e.preventDefault();cloudDown();return;}
    if(phase==="cloud" && ["ArrowUp","KeyW"].includes(e.code)) {e.preventDefault();cloudJump();return;}
  }
  if(e.code==="Escape" || e.code==="KeyP") pause();
  if(e.code!=="Space") return;
  if(e.target.tagName==="BUTTON" && !paused && phase!=="over") return;
  e.preventDefault();
  if(paused || phase==="over") action.click();
  else begin("space");
});
window.addEventListener("keyup",e=>{
  if(dive) swimKey(e,false);
  if(e.code==="Space") release("space");
});
window.addEventListener("blur",()=>{
  if(!paused && (steps || phase==="flight" || phase==="slide" || phase==="soar")) pause();
  else cancel();
});
window.addEventListener("resize",()=>{buildSea();draw();});

function startShift() {
  if(!flyingMode) {
    platform.ring=false;
    flightReset();
  }
  const lift=flyingMode?(flight.y-.669)*H/unit:platform.h-18;
  burst(camera,lift,24,true);
  setPhase("shift");
  cue(flyingMode?"按住蓄力 · 松开跳跃":"点按振翅",shiftTime+1.7);
  const notes=[523,659,784,1047];
  if(flyingMode) notes.reverse();
  notes.forEach((hz,i)=>tone(hz,hz*1.06,.25,i*.09,"triangle"));
}
function finishShift() {
  setMode(!flyingMode);
  if(flyingMode) {
    setPhase("soar");
    if(flight.flapQueued) flap();
  } else {
    seaOffset+=flight.distance;
    if(progress.active==="rush") progress.active=null;
    energy=min(energy,jumpCapacity());
    flight=null;
    burst(camera,platform.h,12,false);
    setPhase(control===null?"ready":"charge");
  }
}
function update(dt) {
  if(drafting) return;
  clock+=dt; elapsed+=dt;
  stage=min(floor(steps/9),stage+dt*.38);
  if(dive) {updateDive(dt);return;}
  if((phase==="ready" || phase==="charge" || phase==="stunned") && platform.limit) tickIce(dt);
  if(cloudRun) updateCloud(dt);
  else if(phase==="stunned") {
    if(elapsed>=stunTime) setPhase("ready");
  } else if(phase==="shift") {
    if(elapsed>=shiftTime) finishShift();
  } else if(phase==="soar") updateFlight(dt);
  else if(phase==="charge") {
    const cycle=elapsed*(.87+.23*level())%2;
    charge=1-abs(1-cycle);
  } else if(phase==="flight") {
    if(jump.spring) collectSpringFish();
    if(elapsed>=jump.duration) touchdown();
  } else if(phase==="slide") {
    camera=jump.from.x+(jump.to.x-jump.from.x)*ease(clamp(elapsed/.39));
    if(elapsed>=.39) {
      camera=platform.x;
      if(platform.ring) startShift();
      else if(platform.spring) triggerSpring();
      else {
        setPhase("ready");
        if(platform.limit && !iceWarned) {
          cue("薄冰 · 尽快起跳",1.25);
          iceWarned=true;
        }
      }
    }
  } else if(phase==="fall" && charms.whale && elapsed>.09) {
    saveJump("whale");
  } else if(phase==="fall" && elapsed>.16) {
    if(blockHit()) saveJump("shield");
    else lose("落水了",jump.from.x+jump.distance,jump.to.h+27);
  } else if(phase==="splash" && elapsed>.49) {
    if(score>=1000 && lossReason==="落水了") startDive();
    else {setPhase("over"); showOverlay(true);}
  }
  particles=particles.filter(p=>(p.age+=dt)<p.life);
  checkMilestones();
}
function aim() {
  const j=trajectory();
  const onTarget=abs(j.error)*W<=width(j.to)*.5+2*unit;
  const perfect=abs(j.error)*W<=width(j.to)*.19;
  const color=perfect?"#ffdf4e":!onTarget?white:hitsSpikes(j.to,j.error*W)?"#ff455c":"#8dffda";
  for(let n=1;n<15;n++) {
    const p=(n+(clock*3%1)) / 16;
    const {x,y}=path(j,p);
    const r=unit*(p<.7?1.35:1);
    oval(x,y,r+1,r+1,"#18509c75");
    oval(x,y,r,r,color);
  }
  const {x,y}=path(j,1);
  if(onTarget) {
    const center=xPos(islandX(j.to,clock+j.duration));
    for(const side of [-1,1]) {
      const edge=center+side*(width(j.to)/2+3*unit);
      for(let i=0;i<4;i++) {
        const px=edge+side*i*unit;
        rect(px-1,y-i*unit-1,unit+2,2*i*unit+3,ink);
      }
      for(let i=0;i<4;i++) rect(edge+side*i*unit,y-i*unit,unit,2*i*unit+1,color);
    }
  }
  oval(x,y,5*unit,2*unit,ink);
  oval(x,y,4*unit,unit,onTarget?color:"#ff6576");
}
function drawPlayer() {
  let x=xPos(platform.x), y=yPos(platform)-launchHeight(platform), squash=charge, stretch=0;
  if(phase==="stunned") {
    drawStun(x,y);
    return;
  }
  if(phase==="flight") {
    const p=clamp(elapsed/jump.duration);
    ({x,y}=path(jump,p));
    stretch=sin(p*PI*2);
    if(jump.spring || jump.rescued) {
      trail(x,y-14*unit,unit*65,clock);
      if(jump.spring) for(const fraction of jump.fish){
        const pos=path(jump,fraction);
        if(p<fraction) fish(pos.x,pos.y-13*unit,clock);
        else if(p<fraction+.13) star(pos.x,pos.y-13*unit,4,"#ffee52");
      }
    }
  } else if(phase==="fall") {
    x=xPos(jump.from.x+jump.distance);
    y=yPos(jump.to)+elapsed*310*unit;
    g.save();
    g.beginPath(); g.rect(0,0,W,yPos(jump.to)+27*unit); g.clip();
    penguin(x,y,clock,0,true,1);
    g.restore(); return;
  } else {
    if(phase==="slide"){
      const p=clamp(elapsed/.39);
      x+=jump.error*W*(1-ease(p));
      squash=.5*sin(min(1,p*2)*PI);
      if(platform.spring) y+=sin(p*PI)*5*unit;
    }
    oval(x,y+1,12*unit,2*unit,"#4f9cd28a");
    stretch=sin(clock*3)*.29;
  }
  drawGhost(x,y-17*unit);
  drawShield(x,y-16*unit);
  penguin(x,y,clock,squash,phase==="flight",stretch);
}
function thinIce(island,x,y,w) {
  const h=min(29*unit,w*.46);
  const fraction=clamp(island.remaining/island.limit);
  for(const sign of [-1,1]) {
    const cx=x+sign*w*.22;
    const crack=(a,b)=>[cx+sign*w*a,y+h*b];
    poly([crack(-.09,-.09),crack(.035,.18),crack(-.04,.34),crack(.09,.82),
      crack(.026,.4),crack(.105,.17),crack(-.025,-.09)],"#174580");
    poly([crack(-.07,-.09),crack(.078,.17),crack(.01,.34),crack(.038,.17)],"#ff8759");
  }
  if(island!==platform || phase==="flight") return;
  const bar=round(min(w*.8,40*unit)), top=round(y+h*.66);
  rect(x-bar/2-2,top-2,bar+4,4*unit+4,ink);
  rect(x-bar/2,top,bar*fraction,4*unit,fraction<.35?"#ff455c":"#ffbb40");
  rect(x-bar/2,top,bar*fraction,unit,"#fff8ae");
}
function drawIsland(island) {
  const x=xPos(islandX(island)), y=yPos(island);
  let w=width(island);
  if(island.broken || x-w>W || x+w<0) return;
  const shake=island.limit && island.remaining<.7 && island===platform ? sin(clock*48)*1.6*unit : 0;
  if(island.shattered) {
    for(const sign of [-1,1]) {
      floe(x+sign*w*.51,y+(6+sin(clock*5+sign)*2)*unit,round(w*.23),island.id+sign);
    }
    w*=.72;
  }
  floe(x+shake,y,round(w),island.id);
  if(island.spring) spring(x,y,w,phase==="slide" && island===platform?sin(PI*elapsed/.39):0);
  if(charms.ice) frost(x,y,w);
  else if(island.spikes) crystals(x+island.spikes*w*.36,y,w*.28,-1);
  else if(island.limit) thinIce(island,x+shake,y,w);
  else if(island.moving) driftArrows(x,y,w);
  if(island.charm) drawCharm(island.charm,x,y-22*unit);
  if(island.fishCount===1) fish(x,y-21*unit,clock+island.id);
  if(island.fishCount===2) {
    fish(x-10*unit,y-22*unit,clock+island.id);
    fish(x+10*unit,y-28*unit,clock+island.id+.4);
  }
  if(island.ring) starRing(x,y-24*unit);
}
function drawIslands() {
  if(phase==="slide") {
    drawIsland(jump.from);
    if(jump.spring) drawIsland(jump.from.skip);
  }
  drawIsland(platform);
  if(platform.skip) drawIsland(platform.skip);
  for(const route of platform.next) {
    const fading=phase==="flight" && route!==jump.to;
    g.save();
    if(fading) g.globalAlpha*=1-ease(clamp(elapsed/jump.duration));
    drawIsland(route);
    for(const next of route.next) {
      if(!fading || next!==jump.to.skip) drawIsland(next);
    }
    g.restore();
  }
  if(phase==="flight" && jump.to.skip) drawIsland(jump.to.skip);
  if(phase==="charge") aim();
  if(!cloudRun && !["over","splash","shift"].includes(phase)) drawPlayer();
}
function drawShift() {
  const t=clamp(elapsed/shiftTime), arc=sin(t*PI);
  const blend=ease(flyingMode?1-t:t);
  g.save();
  g.globalAlpha=1-blend;
  g.translate(0,round(blend*H*.17));
  drawIslands();
  g.restore();
  g.save();
  g.globalAlpha=blend;
  drawFlight();
  g.restore();
  const feet=yPos(platform), air=flight.y*H+16*unit;
  const x=focus*W+arc*28*unit, y=feet+(air-feet)*blend-arc*42*unit;
  trail(x,y-16*unit,arc*80*unit,clock);
  drawGhost(x,y-16*unit);
  drawShield(x,y-16*unit);
  g.save();
  g.globalAlpha=arc;
  for(let i=0;i<10;i++) {
    const a=i*PI/5+3*t,r=(21+12*arc)*unit;
    star(x+cos(a)*r,y-16*unit+sin(a)*r,3,i%2?white:"#ffe759");
  }
  g.restore();
  penguin(x,y,clock,0,true,arc);
}
function draw() {
  updateSkillUI();
  if(dive) {
    tip.hidden=clock>=tipUntil || phase==="over";
    drawDive();
    return;
  }
  if(cloudRun) drawCloudRun();
  else {
    ocean(clock,(seaOffset+camera+(flight?.distance??0))*W,stage);
    if(phase==="shift") drawShift();
    else if(flyingMode) drawFlight();
    else drawIslands();
  }
  if(!cloudRun && !home && phase!=="over") {
    drawWhale();
    chargeMeter();
    charmMeter();
  }
  const hideTip=clock>=tipUntil || phase==="over" || phase==="splash";
  if(tip.hidden!==hideTip) tip.hidden=hideTip;
  for(const p of particles) {
    const x=xPos(p.x)+p.vx*p.age*unit;
    const y=H*.669+(p.y+p.vy*p.age+138*p.age**2)*unit;
    const s=unit*(1-p.age/p.life)*2+1;
    rect(x,y,s,s,p.color);
  }
  if(bonus && clock-landedAt<.68) {
    const t=clock-landedAt;
    g.save();
    g.globalAlpha=clamp((.68-t)*6);
    g.translate(round(xPos(bonus.x)),round(H*.669+(bonus.h-46-23*t)*unit));
    g.scale(unit,unit);
    stamp((dx,dy,c)=>{
      rect(-6+dx,3+dy,5,1,c); rect(-4+dx,1+dy,1,5,c);
      [...String(bonus.points)].forEach((d,k)=>digits[+d].forEach((r,j)=>[...r].forEach((v,i)=>{
        if(v==="1") rect(1+k*6+i+dx,j+dy,1,1,c===white?"#ffef6c":c);
      })));
    });
    g.restore();
  }
  drawPulse();
  if(home) title(clock);
  else if(phase!=="over" && phase!=="cloud") gameScore(score);
}
function frame(now) {
  const dt=max(0,min(.05,(now-last)/1000)); last=now;
  if(!paused && phase!=="over") update(dt);
  draw();
  requestAnimationFrame(frame);
}
buildSea();
numberCanvas($("#best"),best);
updateSound();
reset();
draw();
requestAnimationFrame(frame);
