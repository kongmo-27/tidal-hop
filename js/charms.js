"use strict";

let charms;
let shieldCap=1;
function resetCharms() {
  charms={whale:0,ice:0,ghost:0,shield:0,shieldHit:-1,breach:null,fetch:null};
}
function chooseCharm(air) {
  const pool=["whale","ghost",air?"wand":"ice"].filter(key=>!charms[key]);
  if(charms.shield<shieldCap) pool.push("shield");
  return pool.length ? pool[floor(Math.random()*pool.length)] : null;
}
const charmInfo={
  shield:["护盾", "#65ffad", 880],
  whale:["鲸哨 · 落水救援", "#69c5ff", 392],
  ice:["冰晶花 · 冻住浮冰", "#5ffff8", 784],
  ghost:["小幽灵 · 帮忙捡鱼", "#ff9adc", 587],
  wand:["星糖杖 · 河豚变金鱼", "#ffe354", 988]
};
function takeCharm(key,x,h) {
  if(key==="shield") {
    if(charms.shield>=shieldCap) return;
    charms.shield++;
  } else if(key==="wand") {
    flight.spell=4;
    for(const row of flight.rows) enchantRow(row);
  } else {
    charms[key]=key==="whale"?1:3;
  }
  const [name,,note]=charmInfo[key];
  cue(key==="shield"?`${name} · ${charms.shield}/${shieldCap}`:name,1.6);
  burst(x,h,14,true);
  tone(note,note*1.5,.18,0,"triangle");
  tone(note*1.5,note*2,.26,.1);
}
function blockHit() {
  if(progress.guard>clock) progress.guard=0;
  else if(charms.shield) charms.shield--;
  else return false;
  charms.shieldHit=clock;
  tone(1050,330,.19,0,"triangle");
  tone(1450,820,.24,.05);
  return true;
}
function enchantRow(row) {
  if(!flight.spell || !row.dangers.length || row.x<=flight.distance+focus) return;
  row.bonusFish=row.dangers.map(h=>max(.17,min(.79,hazardY(row,h))));
  row.dangers=[];
  flight.spell--;
  if(row.x-flight.distance<1) {
    for(const y of row.bonusFish) burst(camera+row.x-flight.distance-focus,(y-.669)*H/unit,9,true);
  }
}
function sendGhost(x,h) {
  charms.ghost--;
  charms.fetch={x,h,time:clock};
  burst(x,h,10,true);
  tone(780,1440,.21);
}
function callWhale(x,h) {
  charms.whale=0;
  charms.breach={x,h,time:clock};
  burst(x,h,26,false);
  tone(155,510,.37,0,"triangle");
  tone(380,220,.24,.28);
}

const charmArt={
  shield:[
    "      kkk",
    "   kkkwyykkk",
    "kkkyyytttyyykkk",
    "kyytttttttttyyk",
    "kytttwtttttttyk",
    "kytttttwtttttyk",
    "kyttttwwwttttyk",
    "kattwwwwwwwttak",
    " katttwwwtttak",
    " kavtttwtttvak",
    "  kavtttttvak",
    "   kavvtvvak",
    "    kaavaak",
    "      kak",
    "       k"
  ],
  whale:[
    "     k  k",
    "    ktkkwk",
    "      kk",
    "    kkkkkk",
    "  kkiitvvvkk   kk",
    " kiwwvvvvvvkk ktk",
    " ktvvvvvvvuvkktvk",
    "kvvkkvvvvvuuuvuk",
    "kvvkkvvvvvuuuuk",
    "kvpppvvuuuuuvvk",
    " kswwwkvvksssk",
    "  ksssskkiikk",
    "   kkkkkkkk"
  ],
  ice:[
    "      kkk",
    "     kwttk",
    "  kk kwttk kk",
    " kwtkkwtvkkwtk",
    " kwttvtttvwttk",
    "  kvttkkkttvk",
    " kkkvkyyykvkkk",
    "kwtttkayaktvttk",
    " kkkvkaaakvkkk",
    "  kvttkkkttvk",
    " kwttvtwtvtttk",
    " kttkktwtkkttk",
    "  kk ktvvk kk",
    "     ktvvk",
    "      kkk"
  ],
  ghost:[
    "     kkkkk",
    "   kkffffmkk",
    "  kffwwfffmmk",
    " kffwffffffmnk",
    " kffffffffffmk",
    "kmffffkkffkfmk",
    "kmffffkkffkfmk",
    "kmffmmffkkffmmk",
    "knmfffmmffffmk",
    "knmmffffffffmk",
    "kjnmmmmmmmmnnk",
    "knnkkmnnnkkmnk",
    "kkk  kkkk  kkk"
  ],
  wand:[
    "          k",
    "         kyk",
    "         kwk",
    "      kkkkwykkk",
    "       kywwyyk",
    "        kyyak",
    "       kayyyak",
    "      kmkk kkak",
    "     kfnk    kk",
    "    kfnk",
    "   kfnk",
    "  kfnk",
    " kyk",
    "kak",
    " k"
  ]
};
function charmIcon(key,x,y,scale) {
  const art=charmArt[key],size=scale*unit;
  g=buffer.getContext("2d");
  g.clearRect(0,0,36,30);
  sprite(art,key==="whale"?10:11,15-floor(art.length/2));
  g=ctx;
  g.drawImage(buffer,round(x-18*size),round(y-15*size),round(36*size),round(30*size));
}
function drawCharm(key,x,y) {
  const tint=charmInfo[key][1];
  y+=2*unit*sin(clock*3+x/W);
  oval(x,y,14*unit,14*unit,tint+"49");
  charmIcon(key,x,y,1.44);
  for(let i=0;i<3;i++) {
    const angle=clock*1.8+i*PI*2/3;
    star(x+cos(angle)*14*unit,y+sin(angle)*12*unit,2+i%2,i?tint:white);
  }
}
function charmMeter() {
  let x=W/2+57*unit;
  for(const key of ["shield","whale","ghost","ice"]) {
    if(!charms[key] || (key==="ice" && flyingMode)) continue;
    const y=meterY();
    charmIcon(key,x,y,.93);
    if(key!=="whale" && (key!=="shield" || shieldCap>1)) for(let i=0;i<3;i++) {
      const left=x+(i*5-7)*unit;
      rect(left,y+8*unit,5*unit,4*unit,ink);
      if(i<charms[key]) rect(left+unit,y+9*unit,3*unit,2*unit,charmInfo[key][1]);
    }
    x+=21*unit;
  }
}
function drawShield(x,y) {
  const p=clamp((clock-charms.shieldHit)/.4);
  const temporary=progress.guard>clock;
  if(!temporary && !charms.shield && p>=1) return;
  g.save();
  const tint=temporary?"#ffdf57":charmInfo.shield[1];
  if(temporary || charms.shield) {
    const r=(22+.6*sin(clock*4))*unit;
    oval(x,y,r,r,tint+"30");
    shockRing(x,y,r,r,2.5*unit,"#08777daa");
    shockRing(x,y,r,r,1.4*unit,tint);
    for(let i=0;i<charms.shield;i++) {
      const a=clock*1.8+i*2*PI/shieldCap;
      star(x+cos(a)*r,y+sin(a)*r,3,white);
    }
  }
  if(p<1) {
    const r=(22+26*(1-(1-p)**2))*unit;
    g.globalAlpha=1-p;
    shockRing(x,y,r,r,3*unit,white);
    for(let i=0;i<12;i++) {
      const a=i*PI/6, d=r+(i%3)*8*unit*p;
      star(x+cos(a)*d,y+sin(a)*d,4,i%2?tint:white);
    }
  }
  g.restore();
}
function frost(x,y,w) {
  for(const side of [-1,1]) {
    const edge=x+side*w*.47;
    for(let i=0;i<3;i++) {
      const cx=edge-i*side*unit*4, tip=y-unit*(i===1?8:5);
      poly([[cx-3*unit,y+2*unit],[cx,tip],[cx+3*unit,y+2*unit]],"#228ed7");
      poly([[cx-2*unit,y+unit],[cx,tip+unit],[cx+2*unit,y+unit]],"#7dfff9");
    }
    star(edge-4*unit*side,y-(9+sin(clock*4))*unit,3);
  }
}
function drawGhost(x,y) {
  const trip=charms.fetch, t=trip?(clock-trip.time)/.5:1;
  if(!charms.ghost && t>=1) return;
  x-=32*unit;
  y-=(10+3*sin(clock*5))*unit;
  if(t<1) {
    const p=sin(t*PI);
    x+=(xPos(trip.x)-x)*p;
    y+=(H*.669+trip.h*unit-y)*p-13*unit*sin(2*PI*t);
    if(t>.45) fish(x-7*unit,y+7*unit,clock);
  }
  charmIcon("ghost",x,y,1.01);
}
function drawWhale() {
  const breach=charms.breach;
  if(!breach) return;
  const p=(clock-breach.time)/.76;
  if(p>=1) return;
  const x=xPos(breach.x);
  const y=min(H*.669+breach.h*unit,H*.89-18*unit)+(14-18*sin(p*PI)+p*p*33)*unit;
  g.save();
  g.globalAlpha=clamp((1-p)*3);
  charmIcon("whale",x,y,3.65);
  for(let i=0;i<10;i++) {
    const dx=(i%2?1:-1)*(10+40*p+i)*unit;
    const dy=(p*p*105-p*(105+4*i))*unit;
    oval(x+dx,y+dy,2*unit,3*unit,i%3?white:"#64fff5");
  }
  g.restore();
}
