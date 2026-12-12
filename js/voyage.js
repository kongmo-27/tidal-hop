"use strict";

// Recolor the static landscape once per resize, then crossfade between seas.
let skies;
function buildSkies() {
  skies=[sky];
  const pixels=sky.getContext("2d").getImageData(0,0,W,H);
  const sets=[
    [[0x553476,0x85519b,0xf27387,0xffb475,0xffebac],[0x281e60,0x543480,0xad5091,0xf48b89,0xffd299]],
    [[0x080d31,0x17174a,0x1c2671,0x27569d,0x6ddacb],[0x090e30,0x171849,0x2a367e,0x28639e,0x53c3c9]]
  ];
  for(const [air,water] of sets) {
    const sheet=document.createElement("canvas");
    sheet.width=W; sheet.height=H;
    const brush=sheet.getContext("2d");
    const frame=brush.createImageData(W,H);
    for(let i=0;i<pixels.data.length;i+=4) {
      const y=floor(i/4/W);
      const map=y<horizon?air:water;
      const value=clampColor((pixels.data[i]*.45+pixels.data[i+1]*.45+pixels.data[i+2]*.1-42)/210)*3.999;
      const index=floor(value), part=value-index;
      for(let c=0;c<3;c++) {
        const shift=(2-c)*8;
        frame.data[i+c]=((map[index]>>shift)&255)*(1-part)+((map[index+1]>>shift)&255)*part;
      }
      frame.data[i+3]=255;
    }
    brush.putImageData(frame,0,0);
    g=brush;
    if(skies.length===2) {
      const rand=randomStream(445);
      for(let i=0;i<W*.44;i++) rect(rand()*W,rand()*horizon*.81,1,1,i%3?"#e4fff9a3":white);
      oval(sunX,horizon*.64,15*unit,15*unit,"#f2fff1");
      oval(sunX+6*unit,horizon*.64-5*unit,13*unit,13*unit,"#335f9f");
    } else {
      oval(sunX,horizon*.64,15*unit,15*unit,"#fff9b4");
      for(let i=0;i<4;i++) rect(sunX-15*unit,horizon*.64+4*i*unit,31*unit,1,"#ffb674");
    }
    skies.push(sheet);
  }
  g=ctx;
}
function clampColor(v) {return max(0,min(v,1));}
function paintSky(stage,t) {
  const index=floor(stage)%3, amount=stage-floor(stage);
  g.drawImage(skies[index],0,0);
  if(amount) {
    g.globalAlpha=amount;
    g.drawImage(skies[(index+1)%3],0,0);
    g.globalAlpha=1;
  }
  const night=index===2?1-amount:index===1?amount:0;
  if(night>0) {
    g.globalAlpha=night;
    const aurora=g.createLinearGradient(0,-horizon*.46,0,0);
    aurora.addColorStop(0,"#5397f300");
    aurora.addColorStop(.7,"#47f7cd40");
    aurora.addColorStop(.96,"#85ffb986");
    aurora.addColorStop(1,"#26dfe300");
    for(let x=0;x<W;x+=2) {
      const y=round(horizon*(.38+.13*sin(x/W*9+t*.62)+.054*cos(x/W*16-t*.7)) + 2*sin(x*1.5));
      g.save(); g.translate(x,y);rect(0,-horizon*.47,2,horizon*.47,aurora);g.restore();
    }
    for(let i=0;i<11;i++) if(sin(t*3+i)>.1) star((71*i+18)%W,(37*i+17)%(horizon*.71),2);
    g.globalAlpha=1;
  }
}
function trail(x,y,len,t) {
  const colors=["#fb5073","#ff9833","#ffe757","#54faac","#5ceeff","#cc83ff"];
  const alpha=g.globalAlpha;
  for(let i=0;i<len;i+=2) {
    const cy=y+sin(t*13+i*.2)*unit*2;
    g.globalAlpha=alpha*(1-i/len)*.91;
    colors.forEach((c,j)=>rect(x-i,cy+(j-3)*2*unit,2,2*unit+1,c));
  }
  g.globalAlpha=alpha;
}
function spring(x,y,w,squash) {
  const h=round((9-5*squash)*unit), r=round(min(17*unit,w*.4));
  rect(x-r,y-2,2*r,4,ink);
  for(let i=-1;i<=1;i++) {
    rect(x+i*r*.60-2,y-h,5,h,ink);
    rect(x+i*r*.60-1,y-h,2,h,"#91dcfd");
  }
  rect(x-r,y-h-3*unit,2*r,6*unit,ink);
  rect(x-r+1,y-h-2*unit,2*r-2,4*unit,"#fa385a");
  rect(x-r+2,y-h-2*unit,2*r-4,1,"#ff9e88");
  for(let i=-1;i<=1;i++) rect(x+i*r*.55-2,y-h-2*unit,4,4*unit,"#ffec72");
  if(!squash) for(let j=0;j<2;j++) for(let i=-4;i<=4;i++) {
    const b=y-(20+j*6-abs(i)+sin(clock*6))*unit;
    rect(x+i,b-1,1,5,ink);rect(x+i,b,1,3,"#ffe648");
  }
}
function driftArrows(x,y,w) {
  for(const sign of [-1,1]) for(let i=0;i<5;i++) {
    const a=x+sign*(w*.5+5+sin(clock*5)*2+i);
    rect(a,y-5+i,sign,11-i*2,ink);rect(a,y-3+i,sign,7-i*2,"#fff682");
  }
}
function starRing(x,y) {
  const pulse=sin(clock*4);
  y+=pulse*2*unit;
  for(const [size,color] of [[25,"#89fff42f"],[22,"#f1ffff65"],[19,ink],[17,"#945aff"],
    [15,"#61fff6"],[13,white],[12,"#343289"],[10,"#6344c8"]]) {
    oval(x,y,size*unit,size*unit,color);
  }
  for(let i=0;i<4;i++) {
    const a=clock*2+i*PI/2;
    star(x+cos(a)*17*unit,y+sin(a)*17*unit,3,white);
    star(x+cos(-a)*24*unit,y+sin(-a)*24*unit,2,"#fff992");
  }
  for(const [r,c] of [[10,ink],[8,"#ffb11f"],[6,"#fff575"],[3,white]]) {
    const pts=[];
    for(let j=0;j<10;j++) {
      const a=j*PI/5+pulse*.15, d=r*unit*(j%2?.53:1);
      pts.push([x+sin(a)*d,y-cos(a)*d]);
    }
    poly(pts,c);
  }
}
function chargeMeter() {
  const rush=flyingMode && flight.rush>0;
  const total=flyingMode?rushCost:jumpCapacity();
  const fraction=rush?flight.rush/flight.rushDuration:min(energy,total)/total;
  const active=rush || energy>=(flyingMode?rushCost:jumpCost);
  g.save();
  g.translate(round(W/2),round(meterY()));
  g.scale(unit,unit);
  if(flyingMode) sprite(fishArt,-40,-6);
  else for(let j=0;j<3;j++) {
    rect(-38+j*2,-5+j*3,14-j*3,5,ink);
    rect(-37+j*2,-4+j*3,12-j*3,2,active?white:"#9bcced");
  }
  rect(-21,-5,62,10,ink);
  rect(-20,-4,60,8,"#43618e");
  const fill=round(60*fraction);
  rect(-20,-4,fill,8,active?"#39dfcc":"#ffa520");
  rect(-20,-4,fill,3,active?"#dbffff":"#fff586");
  for(let i=1;i<total;i++) {
    if(!flyingMode && i===jumpCost) {
      rect(-23+i*60/total,-6,4,12,ink);
      continue;
    }
    const major=!flyingMode || i%5===0;
    rect(-20+i*60/total-(major?1:0),-4,major?2:1,8,ink);
  }
  if(active) star(-21+fill,round(sin(clock*6)*2),3);
  g.restore();
}

// Both courses get a short gap, then rising odds and a limit on long dry spells.
function ringGap(earliest,latest,chance,increase) {
  for(let gap=earliest;gap<latest;gap++) {
    if(Math.random()<chance) return gap;
    chance+=increase;
  }
  return latest;
}
const flightRingGap=()=>ringGap(6,24,.075,.009);
function ringLane(previous) {
  // Leave the center open and avoid a full-height dive from the previous safe lane.
  const upper=previous<.4 || (previous<=.6 && Math.random()<.5);
  const offset=.15+Math.random()*.11;
  return upper ? .5-offset : .5+offset;
}
let flight;
function flightReset() {
  flight={y:.48,vy:-.35,glide:.5,distance:0,rows:[],next:.46,lane:.46,column:0,
    nextRing:flightRingGap()-1,nextCharm:2+floor(Math.random()*3),spell:0,safeUntil:0,rush:0,impacts:[],pickups:[],dead:false};
  addRows();
}
function addRows() {
  const f=flight;
  while(f.next-f.distance<1.3) {
    const i=f.column++, ring=i>=f.nextRing && !f.rush;
    if(ring) f.nextRing=i+flightRingGap();
    const lane=ring ? ringLane(f.lane) : ([.47,.58,.40][i]??max(.31,min(.71,f.lane+(Math.random()-.5)*.43)));
    const dangers=ring?[]:[lane+(lane<.5 ? .22 : -.22)];
    if(!ring && f.distance>1.3 && Math.random()<.57) dangers.push(lane+(lane<.5?-.21:.21));
    const row={x:f.next,lane,ring,dangers,caught:false,passed:false};
    if(!ring && !f.rush && !f.spell && i>=f.nextCharm) {
      row.charm=chooseCharm(true);
      row.charmY=lane+(lane<.5 ? .19 : -.19);
      dangers.length=0;
      f.nextCharm=i+5+floor(Math.random()*6);
    } else if(i>=4 && steps>=5 && !ring && !f.spell && !f.rows.at(-1)?.gate
        && Math.random()<.18+.36*level()) {
      dangers.length=0;
      row.lane=max(.38,min(.60,lane));
      row.gate={half:.202-.056*level(),drift:.035+.033*level(),phase:Math.random()*PI*2};
    }
    enchantRow(row);
    f.rows.push(row);
    f.next+=.33+Math.random()*.045;
    f.lane=ring ? .5 : row.lane;
  }
}
function flap() {
  if(phase!=="soar" || flight.rush>0) return;
  flight.glide=0;
  flight.vy=-.62;
  tone(340,650,.14,0,"triangle");
}
function startRush(skill=false) {
  if(skill && flight.rush>0) {
    flight.rush+=rushTime;
    flight.rushDuration+=rushTime;
    tone(520,1300,.32);
    return;
  }
  flight.rush=flight.rushDuration=rushTime;
  flight.vy=flight.glide=0;
  // Defer approaching rings until steering resumes.
  for(const row of flight.rows) {
    if(row.ring && !row.passed) {
      row.ring=false;
      flight.nextRing=flight.column;
    }
  }
  if(!skill) energy-=rushCost;
  tipUntil=0;
  sweepScreen();
  tone(85,540,.72,0,"triangle");
  tone(220,60,.28);
  [550,730,880,1100].forEach((hz,i)=>tone(hz,hz*1.16,.22,i*.08));
}
const hazardY=(row,h)=>h+.039*sin(clock*3.4+row.x*9);
const laneY=row=>row.gate ? row.lane+row.gate.drift*sin(clock*2.65+row.gate.phase) : row.lane;
// Advance the bird within the viewport, then let the camera catch up before steering resumes.
const rushAge=left=>(flight.rushDuration??rushTime)-left;
const flightX=left=>focus+.39*ease(clamp(rushAge(left)/.58))*ease(clamp(left/1.1));
const rushSpeed=left=>(.34+.66*ease(clamp(rushAge(left)/2.65)))*ease(clamp(left/.62));
function sweepScreen() {
  const f=flight;
  let hits=0;
  for(const row of f.rows) {
    const x=row.x-f.distance;
    if(x>1+14*unit/W || x< -14*unit/W) continue;
    if(row.gate) {
      row.lane=laneY(row);
      for(const sign of [-1,1]) {
        f.impacts.push({x,y:row.lane+sign*row.gate.half,time:clock,ice:true});
      }
      row.gate=null;
      hits++;
    }
    for(const h of row.dangers) {
      f.impacts.push({x,y:hazardY(row,h),time:clock,ice:false});
      hits++;
    }
    row.dangers.length=0;
  }
  if(hits) {
    award(3*hits);
    tone(185,56,.16,0,"triangle");
    tone(690,1240,.12,.03);
  }
}
function collectFish(row,y) {
  award(fishValue());
  const pitch=625+energy*33;
  tone(pitch,pitch*1.45,.19);
  if(flight.rush) {
    flight.pickups.push({x:row.x-flight.distance,y,time:clock});
  } else {
    energy++;
    if(energy>=rushCost) startRush();
  }
}
function updateFlight(dt) {
  const f=flight;
  const rushing=f.rush>0;
  const previousX=f.distance+flightX(f.rush);
  f.distance+=dt*(.30+min(.2,f.distance*.009));
  if(rushing) {
    f.distance+=min(dt,f.rush)*rushSpeed(f.rush-dt/2);
    sweepScreen();
  }
  while(f.impacts.length && clock-f.impacts[0].time>.48) f.impacts.shift();
  while(f.pickups.length && clock-f.pickups[0].time>.2) f.pickups.shift();
  const playerX=flightX(max(0,f.rush-dt));
  if(!rushing) {
    if(f.glide>0) f.glide=max(0,f.glide-dt);
    else {
      f.vy+=dt*1.72;
      f.y+=f.vy*dt;
    }
    if(f.y<.13) { f.y=.13;f.vy=max(0,f.vy); }
    if(f.y>.84) {
      if(charms.whale || blockHit()) {
        f.y=.84;
        f.vy=-.96;
        if(charms.whale) callWhale(camera,(f.y-.669)*H/unit+16);
        f.safeUntil=clock+.7;
      } else f.dead="落水了";
    }
  }
  for(const row of f.rows) {
    if(f.dead) break;
    const dx=abs(row.x-f.distance-playerX)*W;
    const center=laneY(row), dy=abs(f.y-center)*H;
    if(row.gate && dx<23*unit && dy+11*unit>=row.gate.half*H) {
      if(!f.rush && clock>=f.safeUntil && !blockHit()) {
        f.dead="撞上冰门";
        break;
      }
      burst(camera+row.x-f.distance-focus,(center+Math.sign(f.y-center)*row.gate.half-.669)*H/unit,22,false);
      row.lane=center;
      row.gate=null;
      tone(174,720,.23);award(3);
    }
    if(row.ring && !row.caught && !f.dead && !f.rush && Math.hypot(dx,dy)<26*unit) {
      row.caught=true;
      startShift();
      return;
    }
    if(row.charm && !f.dead && Math.hypot(dx,(f.y-row.charmY)*H)<24*unit) {
      takeCharm(row.charm,camera+row.x-f.distance-focus,(row.charmY-.669)*H/unit);
      row.charm=null;
    }
    // Include rows crossed between frames at peak speed, regardless of altitude.
    const inReach=dx<24*unit || (rushing && previousX<=row.x && row.x<=f.distance+playerX);
    if(!row.ring && !row.caught && inReach && (f.rush || dy<23*unit)) {
      row.caught=true;
      collectFish(row,center);
    }
    if(row.bonusFish && inReach) {
      row.bonusFish=row.bonusFish.filter(y=>{
        if(!f.rush && abs(f.y-y)*H>=23*unit) return true;
        collectFish(row,y);
        return false;
      });
    }
    if(dx<22*unit) {
      row.dangers=row.dangers.filter(h=>{
        if(Math.hypot(dx,(f.y-hazardY(row,h))*H)>21*unit) return true;
        if(!f.rush && clock>=f.safeUntil && !blockHit()) { f.dead="撞上河豚";return true; }
        tone(174,720,.23); award(3);return false;
      });
    }
    if(!f.dead && !row.passed && row.x-f.distance<playerX) {
      if(charms.ghost && !f.dead && !row.ring && !row.caught && !f.rush) {
        sendGhost(camera,(center-.669)*H/unit);
        row.caught=true;
        collectFish(row,center);
      }
      row.passed=true;steps++;award(1);
    }
  }
  // Count only frames that started in rush.
  if(rushing) {
    f.rush-=dt;
    if(f.rush<1e-9) {
      f.rush=0;
      if(progress.active==="rush") {
        startShift();
        return;
      }
      f.safeUntil=max(f.safeUntil,clock+.3);
    }
  }
  if(f.dead) {
    lose(f.dead,camera,(f.y-.669)*H/unit);
    return;
  }
  while(f.rows[0].x-f.distance<-.12) f.rows.shift();
  addRows();
}
function puffer(x,y,t) {
  const r=11*unit;
  for(let i=0;i<10;i++) {
    const angle=i*PI*.2;
    for(let k=0;k<5;k++) {
      const d=(10+k+sin(t*6))*unit;
      const w=round((5-k)*unit);
      rect(x+cos(angle)*d-w/2,y+sin(angle)*d-w/2,w,w,ink);
    }
  }
  oval(x,y,r,r,ink);
  oval(x,y,r-1,r-1,"#cb305f");
  oval(x-1,y-2,r-2,r-3,"#ff675c");
  oval(x,y+r*.6,r*.65,r*.26,"#ffb88c");
  for(let i of [-1,1]){
    oval(x-2+i*4*unit,y-unit,3*unit,3*unit,white);
    rect(x-4+i*4*unit,y-2*unit,2*unit,3*unit,ink);
    for(let j=0;j<4;j++) rect(x-2+i*(j+1)*unit,y-(3+j*.5)*unit,2,2,ink);
  }
  rect(x-4*unit,y+3*unit,4*unit,2*unit,ink);
}
function crystals(x,y,w,dir) {
  const count=max(2,round(w/(8*unit))), r=w/(2*count);
  for(let i=0;i<count;i++) {
    const cx=x-w/2+(2*i+1)*r, tip=y+dir*(i%2?12:9)*unit;
    poly([[cx-r-1,y-dir*2],[cx,tip],[cx+r+1,y-dir*2]],ink);
    poly([[cx-r,y],[cx,tip-dir*3],[cx+r,y]],"#e52757");
    poly([[cx-r,y],[cx,tip-dir*3],[cx,y]],"#ff937a");
    rect(cx-1,tip-dir*4,2,2,"#ffefb4");
  }
}
function drawGate(x,center,half) {
  const r=12*unit;
  for(const dir of [-1,1]) {
    const y=center-dir*(half+12*unit);
    const top=dir===1 ? 0 : y, h=dir===1 ? y : H*.89-y;
    rect(x-r,top,2*r,h,ink);
    rect(x-r+2,top,2*r-4,h,"#2081ca");
    rect(x-r+2,top,r*1.2,h,"#59d4ed");
    rect(x-r+4,top,3*unit,h,"#b8fffa");
    for(let d=8*unit;d<h;d+=22*unit) {
      const cy=y-dir*d;
      rect(x-r+2,cy,2*r-4,2*unit,"#1467b5");
      rect(x-r+2,cy+2*unit,2*r-4,unit,"#c0fbff");
      star(x+4*unit,cy-dir*6*unit,2);
    }
    rect(x-r-2,y-4*unit,2*r+4,8*unit,ink);
    rect(x-r,y-3*unit,2*r,6*unit,"#de2854");
    rect(x-r,y-2*unit,2*r,2*unit,"#ff9a75");
    crystals(x,y+dir*3*unit,2*r,dir);
  }
}
function rushSky(f) {
  const age=rushAge(f.rush), power=rushSpeed(f.rush), y=f.y*H;
  g.save();
  g.globalAlpha=clamp(f.rush/.48);
  const tint=g.createLinearGradient(0,0,0,H);
  tint.addColorStop(0,"#240a81ce");
  tint.addColorStop(f.y,"#0e69c649");
  tint.addColorStop(1,"#10095dd9");
  g.fillStyle=tint;g.fillRect(0,0,W,H);
  const rand=randomStream(316);
  for(let i=0;i<78;i++) {
    const cy=rand()*H, z=rand(), len=(.04+z*.21)*W*(.48+power*.7);
    const x=W-((rand()+f.distance*(1.3+z*2.4))%1)*(W+len);
    const c=i%5===0?"#ffd468":i%2?"#8afbff":"#fffaff";
    g.globalAlpha=clamp(f.rush/.48)*(.2+.57*z)*min(1,abs(cy-y)/(55*unit));
    rect(x,cy,len,1+floor(z*1.3),c);
    if(i%6===0) star(x,cy,3,white);
  }
  if(age<.2) {
    g.globalAlpha=.42*(1-age/.2);
    rect(0,0,W,H,"#ceffff");
  }
  g.restore();
}
function shockRing(x,y,rx,ry,thick,color) {
  g.beginPath();
  g.ellipse(x,y,rx,ry,0,0,PI*2);
  g.strokeStyle=color;
  g.lineWidth=thick;
  g.stroke();
}
function drawImpact(hit,drift=.34) {
  const p=(clock-hit.time)/.48;
  if(p>=1) return;
  const x=min(.985,hit.x)*W-p*W*drift, y=hit.y*H;
  const c=hit.ice?"#57faff":"#ff9648";
  g.save();
  g.globalAlpha=1-p;
  const r=(7+p*39)*unit;
  shockRing(x,y,r,r,(1-p)*4*unit,c);
  if(p<.42) {
    const s=(1-p/.42)*unit;
    oval(x,y,17*s,17*s,"#fff9bb");
    rect(x-42*s,y-2*s,84*s,4*s,white);
    rect(x-2*s,y-32*s,4*s,64*s,white);
  }
  for(let i=0;i<15;i++) {
    const a=i*2.4, d=(8+(1-(1-p)**3)*(18+i%5*9))*unit;
    const px=x+d*cos(a), py=y+d*sin(a);
    rect(px,py,(6+p*18)*unit,2*unit,i%2?c:white);
    if(i%3===0) {
      const s=unit*(1-p);
      if(hit.ice) {
        poly([[px-6*s,py],[px+3*s,py-7*s],[px+5*s,py+5*s]],"#238ddf");
        poly([[px-6*s,py],[px+3*s,py-7*s],[px,py+2*s]],"#beffff");
      } else {
        rect(px-4*s,py-4*s,8*s,8*s,"#d52a58");
        rect(px-3*s,py-3*s,6*s,5*s,"#ff7259");
        rect(px-3*s,py-3*s,3*s,2*s,"#fff2be");
      }
    } else if(i%3===1) star(px,py,4,"#fff380");
  }
  g.restore();
}
function drawComet(f,x,y) {
  const age=rushAge(f.rush);
  const power=rushSpeed(f.rush);
  g.save();
  g.globalAlpha=clamp(f.rush/.28);
  const jet=g.createLinearGradient(0,y-36*unit,0,y+36*unit);
  for(const [at,c] of [[0,"#673bff00"],[.21,"#a345ffb0"],[.36,"#32faff"],[.5,white],
    [.64,"#32faff"],[.79,"#466bffba"],[1,"#673bff00"]]) jet.addColorStop(at,c);
  g.fillStyle=jet;g.fillRect(0,y-36*unit,x,72*unit);
  trail(x,y,x,clock);
  const rand=randomStream(92);
  for(let i=0;i<24;i++) {
    const p=(rand()+f.distance*1.7)%1;
    const cy=y+(i%2?1:-1)*(9+rand()*18)*unit;
    const px=x*(1-p);
    rect(px,cy,min(x-px,(9+rand()*29)*unit),unit*2,i%3?white:"#ffe351");
    if(i%4===0) star(px,cy,4,white);
  }
  if(age<.56) {
    const p=age/.56,r=(.06+.95*p)*max(W,H);
    g.globalAlpha=(1-p)**2;
    shockRing(focus*W,y,r,r,7*unit,white);
    shockRing(focus*W,y,r*.91,r*.91,3*unit,"#6effff");
  }
  for(let i=0;i<3;i++) {
    const p=(f.distance*1.25+i/3)%1;
    const r=(20+p*37)*unit;
    g.globalAlpha=clamp(f.rush/.28)*(1-p);
    shockRing(x+(11-p*118)*unit,y,r*.42,r,2*unit,"#e5ffff");
  }
  g.globalAlpha=clamp(f.rush/.28);
  const r=(26+power*4+sin(clock*14))*unit;
  oval(x,y,r,r,"#77faff92");
  shockRing(x,y,r,r,3*unit,"#42fbff");
  shockRing(x,y,r-2*unit,r-2*unit,2*unit,white);
  for(let i=0;i<6;i++) {
    const a=clock*4+i*PI/3;
    star(x+cos(a)*r,y+sin(a)*r,4,i%2?"#fff368":white);
  }
  g.restore();
}
function drawFlight() {
  const f=flight;
  const water=H*.89;
  for(let x=0;x<W;x+=3) {
    const y=water+sin(x*.14+clock*5)*2;
    rect(x,y,3,H-y+1,"#0a437bd4");
    rect(x,y,3,2,"#74e4ff");
    if(sin(x*.3+clock)>0) rect(x,y-1,3,1,white);
  }
  if(f.rush) rushSky(f);
  for(const row of f.rows) {
    const x=(row.x-f.distance)*W;
    if(x>W+26*unit) continue;
    const center=laneY(row)*H;
    if(row.gate) drawGate(x,center,row.gate.half*H);
    if(!row.caught) {
      if(row.ring) starRing(x,center);
      else fish(x,center,clock+row.x);
    }
    if(row.charm) drawCharm(row.charm,x,row.charmY*H);
    if(row.bonusFish) for(const y of row.bonusFish) {
      fish(x,y*H,clock+row.x);
      star(x+10*unit,y*H-6*unit,3,"#ff96ec");
    }
    for(const h of row.dangers) puffer(x,hazardY(row,h)*H,clock+row.x);
  }
  for(const hit of f.impacts) drawImpact(hit);
  if(!f.dead && phase!=="shift") {
    const x=flightX(f.rush)*W, y=f.y*H;
    if(f.rush) drawComet(f,x,y);
    for(const pickup of f.pickups) {
      const p=ease(clamp((clock-pickup.time)/.2));
      const px=pickup.x*W+(x-pickup.x*W)*p+sin(p*PI)*20*unit;
      const py=pickup.y*H+(y-pickup.y*H)*p;
      fish(px,py,clock);
      star(px+9*unit,py-5*unit,4,"#fff88c");
    }
    drawGhost(x,y);
    if(!f.rush) drawShield(x,y);
    penguin(x,y+16*unit,clock,0,true,sin(clock*12)*.8);
  }
}
