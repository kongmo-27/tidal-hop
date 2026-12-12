"use strict";

let dive;
const bossHealth=30, hammerDamage=3;
const bossStage=hp=>hp<=10?2:hp<=20?1:0;
const attackWidth={tentacle:13,beam:12};
const swimKeys={KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",
  KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
const bossX=()=>max(.075,30*unit/W);
function startDive() {
  dive={x:.55,y:.48,keys:new Set(),pointer:null,scroll:0,hp:bossHealth,bossY:.5,
    ammo:0,shots:[],throws:[],hit:-1,attack:null,turn:0,nextAttack:clock+1.55,
    nextObject:1.7,nextHammer:1.9,
    objects:[{x:.83,y:.74,kind:"kelp"},{x:1.12,y:.23,kind:"reef"}],
    hammers:[{x:.76,y:.42}]};
  progress.active=null;
  progress.guard=0;
  control=bonus=null;
  particles=[];
  setPhase("dive");
  scene.setAttribute("aria-label",`水下复活赛，方向键或拖动游泳，捡到锤子后按空格或点投掷。章鱼 ${bossHealth} 点血，每锤 ${hammerDamage} 点伤害`);
  cue("拖动或方向键游泳 · 拾取锤子",3);
  tone(170,62,.7,0,"triangle");
}
function stopSwimming() {
  if(!dive) return;
  dive.keys.clear();
  dive.pointer=null;
}
function swimPointer(e) {
  if(phase!=="dive" || paused) return;
  const box=scene.getBoundingClientRect();
  dive.pointer={id:e.pointerId,x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height};
}
function swimKey(e,down) {
  const dir=swimKeys[e.code];
  if(!dir) return false;
  e.preventDefault();
  if(down) {dive.pointer=null;dive.keys.add(dir);}
  else dive.keys.delete(dir);
  return true;
}
function throwHammer() {
  if(paused || phase!=="dive" || !dive.ammo || dive.throws.length*hammerDamage>=dive.hp) return;
  dive.ammo--;
  dive.throws.push({x:dive.x,y:dive.y,t:0});
  tone(340,1100,.25,0,"triangle");
}
function endDive(reason) {
  lossReason=reason;
  stopSwimming();
  setPhase("over");
  showOverlay(true);
  tone(250,58,.5);
}
function windUp(d) {
  const stage=bossStage(d.hp);
  const pattern=stage===0?["fan","tentacle"]:["fan","tentacle","beam","fan","beam","tentacle"];
  const kind=pattern[d.turn%pattern.length];
  const warning=(kind==="fan" ? .75 : 1)-.08*stage;
  const a={kind,fire:clock+warning,y:d.y};
  // Lock the target now, so dodging the warning also dodges the attack.
  if(kind==="fan") {
    const x=bossX()+22*unit/W, y=d.bossY;
    const angle=Math.atan2(d.y-y,d.x-x), speed=.38+.055*stage;
    const spread=d.turn===0?0:stage===2?2:1;
    a.shots=[];
    for(let i=-spread;i<=spread;i++) {
      const dir=angle+i*.34;
      if(cos(dir)>.05) a.shots.push({x,y,vx:speed*cos(dir),vy:speed*sin(dir)});
    }
  } else if(kind==="tentacle") {
    a.columns=[d.x];
    if(stage===2) a.columns.push(d.x+(d.x<.62 ? .27 : -.27));
  }
  d.attack=a;
  d.turn++;
  d.nextAttack=clock+2.35-.31*stage;
  tone(250,520,warning,0,"triangle");
}
const tentacleReach=t=>min(clamp(t/.18),clamp((.64-t)/.17));
function updateBoss(d,dt) {
  if(!d.attack && clock>=d.nextAttack) windUp(d);
  const a=d.attack;
  if(!a) {
    d.bossY+=(.49+.19*sin(elapsed*1.37)-d.bossY)*min(1,dt*5);
    return;
  }
  const t=clock-a.fire;
  if(a.kind==="beam" && t<0) d.bossY+=(a.y-d.bossY)*min(1,dt/-t);
  if(t<0) return;
  if(!a.fired) {
    a.fired=true;
    tone(a.kind==="beam"?1100:290,65,.33,0,"triangle");
  }
  if(a.kind==="fan") {
    d.shots.push(...a.shots);
    d.attack=null;
  } else if(a.kind==="beam") {
    if(t>=.48) d.attack=null;
    else if(abs(d.y-a.y)*H<(attackWidth.beam+8)*unit) endDive("被水炮击中");
  } else {
    if(t>=.64) d.attack=null;
    else if(d.y*H+8*unit>H*(1-tentacleReach(t)) &&
      a.columns.some(x=>abs(d.x-x)*W<(attackWidth.tentacle+8)*unit)) endDive("被触手击中");
  }
}
// Hammers and terrain scroll together. Check both spawn orders so a later
// obstacle can't cover a collectible that was already on its way in.
function blocksHammer(o,h) {
  if(abs(o.x-h.x)*W>=48*unit) return false;
  return o.kind==="kelp" ? h.y>o.y-.18 : abs(o.y-h.y)<.18;
}
function updateDive(dt) {
  const d=dive;
  if(phase==="surface") {
    if(elapsed>=1) {
      dive=null;
      safeIce();
      streak=0;
      cue("重返冰面",1.2);
      burst(camera,0,20,false);
    }
    return;
  }
  d.scroll+=dt*.15;
  const keys=d.keys;
  let dx=Number(keys.has("right"))-Number(keys.has("left"));
  let dy=Number(keys.has("down"))-Number(keys.has("up"));
  if(d.pointer) {dx=d.pointer.x-d.x;dy=d.pointer.y-d.y;}
  const dist=Math.hypot(dx,dy);
  if(dist) {
    const stride=min(dist,.65*dt);
    d.x+=stride*dx/dist;
    d.y+=stride*dy/dist;
  }
  d.x=max(bossX()+49*unit/W,min(.95,d.x));
  d.y=max(.14,min(.92,d.y));
  const near=(obj,r)=>Math.hypot((obj.x-d.x)*W,(obj.y-d.y)*H)<r*unit;
  if(elapsed>=d.nextObject) {
    for(let i=0;i<8;i++) {
      const kind=Math.random()<.5?"kelp":"reef";
      const o={x:1.1,kind,y:kind==="kelp" ? .62+Math.random()*.21 : .2+Math.random()*.5};
      if(d.hammers.some(h=>blocksHammer(o,h))) continue;
      d.objects.push(o);
      break;
    }
    d.nextObject+=1.7+Math.random()*.65;
  }
  if(elapsed>=d.nextHammer) {
    const lanes=[.26,.42,.58,.74].filter(y=>!d.objects.some(o=>blocksHammer(o,{x:1.06,y})));
    d.hammers.push({x:1.06,y:lanes[floor(Math.random()*lanes.length)]??.17});
    d.nextHammer+=1.8;
  }
  for(const o of d.objects) {
    o.x-=.15*dt;
    const kelp=o.kind==="kelp";
    if(kelp ? abs(o.x-d.x)*W<19*unit && (d.y-o.y)*H>-9*unit : near(o,27)) {
      endDive(kelp?"缠上海草":"撞上礁石");
      return;
    }
  }
  d.objects=d.objects.filter(o=>o.x>-.1);
  d.hammers=d.hammers.filter(h=>{
    h.x-=.15*dt;
    if(!near(h,23)) return h.x>-.05;
    d.ammo++;
    if(d.hp===bossHealth && !d.throws.length && d.ammo===1) cue("投掷 · 空格",1.2);
    tone(640,1280,.16);
    return false;
  });
  updateBoss(d,dt);
  if(phase!=="dive") return;
  for(const s of d.shots) {
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(near(s,16)) {endDive("被章鱼击中");return;}
  }
  d.shots=d.shots.filter(s=>s.x<1.06 && s.y>-.06 && s.y<1.06);
  for(const h of d.throws) {
    h.t+=dt;
    if(h.t<.48) continue;
    d.hp=max(0,d.hp-hammerDamage);
    d.hit=clock;
    tone(230,70,.28,0,"triangle");
    if(!d.hp) {
      stopSwimming();
      d.attack=null;
      d.shots=[];
      d.throws=[];
      setPhase("surface");
      tipUntil=0;
      [440,554,659,880].forEach((hz,i)=>tone(hz,hz,.32,.1*i));
      return;
    }
  }
  d.throws=d.throws.filter(h=>h.t<.48);
}

function drawHammer(x,y,angle) {
  g.save();
  g.translate(round(x),round(y));
  g.rotate(angle);
  g.scale(1.7*unit,1.7*unit);
  sprite(badges.hammer,-7,-6);
  g.restore();
}
function drawBossHealth(d) {
  const stage=bossStage(d.hp);
  const color=["#ff689e","#fc4f68","#ff813c"][stage];
  g.save();
  g.translate(round(W/2),round(H*(W<H*.85 ? .112 : .07)));
  g.scale(unit,unit);
  rect(-51,-6,102,12,ink);
  rect(-49,-4,81,8,"#452451");
  const fill=round(81*d.hp/bossHealth);
  rect(-49,-4,fill,8,clock-d.hit<.16?white:color);
  rect(-49,-4,fill,2,"#ffc5c3");
  for(const x of [-23,4]) rect(x,-4,2,8,ink);
  const text=String(d.hp);
  [...text].forEach((n,i)=>sprite(digits[n].map(s=>s.replaceAll("1","w")),41-3*text.length+i*6,-3));
  g.restore();
}
function drawBossAttack(a) {
  const t=clock-a.fire;
  const pulse=.5+.5*sin(clock*24);
  if(a.kind==="fan") {
    for(const s of a.shots) {
      for(let i=0;i<32;i++) {
        const p=(i+(clock*7)%1)*.065;
        const x=(s.x+p*s.vx)*W, y=(s.y+p*s.vy)*H;
        rect(x,y,3*unit,2*unit,i%2?"#ff705d":"#ffed99");
      }
    }
    return;
  }
  const beam=a.kind==="beam", half=attackWidth[a.kind]*unit;
  const y=a.y*H;
  if(t<0) {
    // Draw the locked lane with blinking edges before it turns dangerous.
    g.save();
    for(const pos of beam?[y]:a.columns.map(x=>x*W)) {
      g.globalAlpha=.2+pulse*.15;
      if(beam) rect(0,pos-half,W,2*half,"#ff376e");
      else rect(pos-half,0,2*half,H,"#ff376e");
      g.globalAlpha=.65+.35*pulse;
      for(const side of [-1,1]) {
        const edge=pos+side*half;
        if(beam) rect(0,edge,W,2*unit,"#ff975e");
        else rect(edge,0,2*unit,H,"#ff975e");
      }
      const x=beam?W*.92:pos, cy=beam?y:H*.86;
      oval(x,cy,9*unit,9*unit,ink);
      oval(x,cy,7*unit,7*unit,"#ff315d");
      rect(x-unit,cy-5*unit,2*unit,6*unit,white);
      rect(x-unit,cy+3*unit,2*unit,2*unit,white);
    }
    g.restore();
  } else if(beam) {
    const left=bossX()*W;
    for(const [r,c] of [[1.35,"#ff438855"],[1,"#ff4489"],[.8,"#4cf6ff"],[.5,white]]) {
      rect(left,y-half*r,W,2*half*r,c);
    }
    for(let i=0;i<23;i++) {
      const x=left+((i*.323+t*3)%1)*(W-left);
      rect(x,y+sin(i*45+t*38)*half,12*unit,2*unit,white);
    }
  } else {
    const top=H*(1-tentacleReach(t));
    for(const pos of a.columns) {
      g.save();
      g.translate(round(pos*W),round(top));
      g.scale(unit,unit);
      for(let j=0;j<(H-top)/unit;j+=3) {
        const x=round(sin(j*.1+clock*9)*2), r=min(attackWidth.tentacle,3+j*.32);
        rect(x-r,j,2*r,4,ink);
        rect(x-r+2,j,2*r-4,4,"#bd3389");
        rect(x-r+2,j,r,4,"#ff689e");
        if(j%12===6) {
          oval(x+3,j,5,4,"#91205b");
          oval(x+3,j,4,3,"#ffd0aa");
          rect(x+2,j-1,3,2,"#bd3389");
        }
      }
      g.restore();
    }
  }
}
function drawOctopus(d) {
  g.save();
  g.translate(round(W*bossX()),round(H*d.bossY));
  g.scale(unit,unit);
  const flashing=clock-d.hit<.25;
  const stage=bossStage(d.hp);
  const skin=flashing?"#fff6e0":["#ff689e","#fa426b","#ff5935"][stage];
  for(let i=-3;i<=3;i++) {
    for(let j=0;j<11;j++) {
      const x=i*(6+j*.37)+sin(clock*4+i+j*.49)*4;
      const y=10+j*2+cos(i+clock*2)*3;
      oval(x,y,5,6,ink);
      oval(x,y,3,5,i%2?"#bd3b89":skin);
      if(j%3===0) rect(x+1,y,2,2,"#ffd0aa");
    }
  }
  oval(0,-3,27,26,ink);
  oval(0,-3,25,24,"#ac2975");
  oval(0,-6,24,20,skin);
  oval(-8,-19,9,3,"#ffc5ca");
  for(const sign of [-1,1]) {
    const x=sign*10;
    oval(x,0,8,10,ink);
    oval(x,0,6,8,stage===2?"#fff06c":white);
    oval(x+2,0,3,5,ink);
    rect(x+2,-4,2,3,white);
    for(let i=0;i<6;i++) rect(sign*(3+i*3),-6-i,sign*4,3,ink);
  }
  oval(0,11,7,6,ink);
  oval(0,10,6,5,"#ffbf98");
  oval(0,10,3,3,ink);
  if(d.attack && clock<d.attack.fire) {
    star(28,0,9,"#ffdb4a");star(28,0,5,white);
  }
  g.restore();
}
function drawReef(x,y) {
  g.save();
  g.translate(round(x),round(y));
  g.scale(unit,unit);
  poly([[-21,8],[-16,-9],[-9,-19],[4,-18],[12,-11],[22,6],[14,17],[-13,16]],ink);
  poly([[-18,8],[-14,-8],[-8,-16],[4,-15],[11,-9],[19,5],[12,14],[-11,13]],"#63539c");
  poly([[-18,8],[-14,-8],[-8,-16],[4,-15],[11,-9],[-6,-5]],"#ba96dd");
  poly([[-14,10],[-6,-3],[10,-7],[3,7]],"#9278c3");
  for(const i of [-10,-4,4,12]) {
    rect(i,7-abs(i),3,4,"#392e77");
    rect(i,7-abs(i),3,1,"#fbc5e1");
  }
  g.restore();
}
function drawDive() {
  const d=dive, t=phase==="surface"?elapsed:0;
  gradient(0,H,[[0,"#70f7ed"],[.12,"#149fc7"],[.48,"#1655a2"],[.84,"#152b70"],[1,"#1c164b"]]);
  const rand=randomStream(723);
  const rays=g.createLinearGradient(0,0,0,H*.72);
  rays.addColorStop(0,"#c0ffff30");
  rays.addColorStop(1,"#8ffff900");
  for(let i=0;i<9;i++) {
    const x=((rand()*W-d.scroll*W*.09)%W+W)%W;
    poly([[x,0],[x+unit*21,0],[x-H*.25,H*.73],[x-H*.41,H*.73]],rays);
  }
  for(let i=0;i<85;i++) {
    const x=((rand()-d.scroll*.45)%1+1)%1*W;
    const y=((rand()-clock*.063)%1+1)%1*H;
    if(i<17) shockRing(x,y,2*unit,2*unit,1,"#98eeff85");
    else rect(x,y,rand()*5*unit+1,1,"#bfffff78");
  }
  for(let i=0;i<27;i++) {
    const x=((i/27-d.scroll*.65)%1+1)%1*W;
    const h=(12+rand()*27)*unit;
    oval(x,H,22*unit,h,"#132458");
    oval(x,H,21*unit,h*.77,"#111d49");
  }
  for(const o of d.objects) {
    const x=W*o.x,y=H*o.y;
    if(o.kind==="reef") drawReef(x,y);
    else for(const side of [-1,1,0]) {
      for(let j=0;j<(H-y)/unit;j+=2) {
        const px=x+(side*7+3*sin(clock*3+side+j*.14))*unit;
        const py=y+(abs(side)*10+j)*unit;
        rect(px-4*unit,py,8*unit,4*unit,ink);
        rect(px-2*unit,py,5*unit,4*unit,side?"#00aa90":"#8bdd67");
        if(j%12===0) rect(px,py,3*unit,2*unit,"#f8ff91");
      }
    }
  }
  for(const h of d.hammers) {
    const x=h.x*W,y=h.y*H;
    oval(x,y,16*unit,16*unit,"#ffc55442");
    shockRing(x,y,15*unit,15*unit,unit,"#ffed97");
    drawHammer(x,y,.15*sin(5*clock));
    star(x-10*unit,y-10*unit,4);
  }
  if(d.attack) drawBossAttack(d.attack);
  if(d.hp) drawOctopus(d);
  if(clock-d.hit<.48) drawImpact({time:d.hit,x:bossX(),y:d.bossY},0);
  for(const s of d.shots) {
    const x=s.x*W,y=s.y*H;
    oval(x,y,9*unit,9*unit,ink);
    oval(x,y,7*unit,7*unit,"#ec385d");
    oval(x-2*unit,y-2*unit,4*unit,4*unit,"#ffad48");
    star(x-3*unit,y-3*unit,3);
  }
  for(const h of d.throws) {
    const p=clamp(h.t/.48);
    drawHammer((h.x+(bossX()-h.x)*p)*W,(h.y+(d.bossY-h.y)*p)*H-sin(PI*p)*24*unit,-p*11);
  }
  g.save();
  g.translate(W*d.x,H*(d.y-t*t));
  g.rotate(-.57-.6*t);
  penguin(0,16*unit,clock,0,true,sin(clock*10));
  g.restore();
  if(d.hp) drawBossHealth(d);
  if(t) rect(0,0,W,H,`rgba(183,255,255,${ease(clamp(t))})`);
}
