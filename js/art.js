"use strict";

// The landscape and sprites share a low-resolution pixel grid.
const scene = document.querySelector("#sea");
const ctx = scene.getContext("2d", {alpha:false});
let g = ctx, W, H, horizon, unit, sunX, sky;
const ink = "#112e58", white = "#fffef4";
const {round, floor, sin, cos, min, max, abs, PI} = Math;
function randomStream(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function rect(x,y,w,h,c) {
  g.fillStyle = c;
  g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(x,y,rx,ry,c) {
  for (let i=-floor(ry); i<=ry; i++) {
    const r = round(rx * Math.sqrt(1-i*i/(ry*ry)));
    rect(x-r,y+i,r*2+1,1,c);
  }
}
function poly(points,c) {
  const ys = points.map(p=>p[1]);
  for (let y=round(min(...ys)); y<=max(...ys); y++) {
    const cuts=[];
    points.forEach(([x1,y1],i)=>{
      const [x2,y2] = points[(i+1)%points.length];
      if ((y1>y)!==(y2>y)) cuts.push(round(x1+(x2-x1)*(y-y1)/(y2-y1)));
    });
    cuts.sort((a,b)=>a-b);
    for(let i=0;i<cuts.length;i+=2) rect(cuts[i],y,max(1,cuts[i+1]-cuts[i]),1,c);
  }
}
function gradient(top,bottom,colors) {
  const grad = g.createLinearGradient(0,top,0,bottom);
  colors.forEach(([at,c])=>grad.addColorStop(at,c));
  rect(0,top,W,bottom-top,grad);
}
function star(x,y,r,c=white) {
  rect(x,y-r,1,2*r+1,c);
  rect(x-r+1,y,2*r-1,1,c);
  if(r>=3) rect(x-1,y-1,3,3,c);
}
function cloud(x,y,r,seed) {
  const rand=randomStream(seed);
  const puffs=[];
  for (let i=-4; i<=4; i++) {
    const h = r*(1-abs(i)*.18)*(.7+rand()*.5);
    puffs.push([x+r*i*.48,h]);
  }
  for(const [dy,c] of [[0,"#fffef0"],[.16,"#f3fbff"],[.45,"#d6eeff"],[.7,"#b7ddff"]]) {
    puffs.forEach(([cx,h])=>{
      const ry=h*(1-dy);
      for(let j=0;j<ry;j++) {
        const w = h*.89*Math.sqrt(1-(j/ry)**2);
        rect(cx-w+dy*h*.23,y-j,2*w,1,c);
      }
    });
  }
  rect(x-r*2.26,y-1,r*4.5,2,"#d7efff");
  for(let i=0;i<12;i++) rect(x+(rand()-.55)*r*4.6,y-rand()*r*.19,2+rand()*r*.38,1,"#e6f6ff");
}
function glacier(x,base,w,h,mirror,seed) {
  const rand=randomStream(seed);
  const edge=[[0,.68],[.16,.72],[.29,1],[.37,.98],[.44,.68],[.56,.64],[.66,.34],[.8,.39],[.9,.19],[1,.14]];
  const point=([a,b])=>[x+a*w*mirror, base-b*h];
  function face(nodes,c) { poly(nodes.map(point),c); }
  face([...edge,[1,0],[0,0]],"#7ec9f6");
  for(let i=1;i<edge.length;i++) {
    const [l,t]=edge[i-1], [r,b]=edge[i];
    const color=["#93dfff","#b8efff","#69b7ef","#4d9be0","#78ccff","#569ee1"][i%6];
    face([[l,t],[r,b],[r-.05,0],[l-.04,0]],color);
    face([[l,t],[r,b],[l+(r-l)*.4,t*.23]],"#ffffff34");
    face([[l,t],[r,b],[r,b*.88],[(r+l)/2,min(t,b)*.85],[l,t*.82]],i%3===1?"#c1ecff":"#f3fffe");
    for(let k=0;k<4;k++) {
      const a=l+rand()*(r-l), v=min(t,b)*(.2+rand()*.6);
      face([[a,v],[a+.014,v+.03],[a-.02,v*.26]],"#cff9ff6b");
    }
  }
  rect(min(x,x+w*mirror),base-1,w,2,"#cffdff");
}
function buildSea() {
  const ratio=innerWidth/innerHeight;
  W=round(min(670,max(224,Math.sqrt(ratio*130000))));
  H=round(W/ratio);
  if (H>620) { H=620; W=round(ratio*H); }
  if (H<220) { H=220; W=round(ratio*H); }
  scene.width=2*W; scene.height=2*H;
  ctx.scale(2,2);
  unit=min(H/270,W/278);
  horizon=round(H*(ratio<1?.49:.515));
  sky=document.createElement("canvas");
  sky.width=W; sky.height=H;
  g=sky.getContext("2d");
  gradient(0,horizon,[[0,"#3889f0"],[.45,"#5fc7ff"],[.82,"#a5eeff"],[1,"#fff5ce"]]);
  const rand=randomStream(347);
  sunX=round(W*.785);
  const sunY=round(horizon*.64), radius=round(15*unit);
  for (const [s,c] of [[2.45,"#fffba017"],[1.84,"#ffffb524"],[1.35,"#ffffbf40"],[1.12,"#fff6ae96"],[1,"#fffaba"]])
    oval(sunX,sunY,radius*s,radius*s,c);
  oval(sunX,sunY-1,radius-1,radius-2,"#fffee2");
  for(let i=0;i<33;i++) {
    const x=rand()*W,y=horizon*(.13+.78*rand());
    if(abs(x/W-.5)<.24 && y<horizon*.65) continue;
    rect(x,y,5+rand()*20,1,"#efffff65");
    rect(x+6,y-1,rand()*9,1,"#efffff45");
  }
  cloud(.135*W,horizon*.51,8*unit,23);
  cloud(.942*W,horizon*.41,10*unit,24);
  cloud(.73*W,horizon*.713,5*unit,34);
  cloud(.385*W,horizon*.819,11*unit,61);
  cloud(.63*W,horizon*.893,12*unit,60);
  cloud(.91*W,horizon*.84,26*unit,20);
  cloud(.012*W,horizon*.84,35*unit,10);
  cloud(.21*W,horizon*.87,17*unit,11);
  // Distant snow ridges.
  for(let layer=0;layer<2;layer++) {
    let x=-45;
    while(x<W) {
      const w=(41+rand()*56)*unit, h=(layer?5:9)*unit*(1+rand()*1.35);
      const px=x+w*.55, y=horizon-h;
      poly([[x,horizon],[px-5,y+4],[px,y],[px+5,y+2],[x+w,horizon]],layer?"#8ed9f6":"#b6eafe");
      poly([[px,y],[px-6,y+4],[x,horizon],[px-7,y+7]],"#e4fbff");
      poly([[px,y],[px+5,y+2],[px+w*.25,horizon],[px+4,y+6]],"#cff3ff");
      x+=w*.73;
    }
  }
  gradient(horizon,H,[[0,"#42cce9"],[.09,"#3de5ef"],[.29,"#18c7e0"],[.54,"#118dcf"],[.8,"#1665b9"],[1,"#11458e"]]);
  rect(0,horizon,W,1,"#efffff");
  for(let i=0;i<W*2.6;i++) {
    const z=rand()**1.7, y=horizon+z*(H-horizon), x=rand()*W;
    const pale=rand()>.5;
    rect(x,y,unit*(1+rand()*(6+16*z)),1+floor(z*rand()*3),pale?"#8efbff27":"#184fad1f");
    if(i%3===0) rect(x+4,y-1,rand()*unit*9,1,pale?"#bcffff25":"#104e9322");
  }
  for(let i=0;i<160;i++) {
    const z=rand()**2;
    rect(sunX+(rand()-.5)*(24+z*94)*unit,horizon+z*(H-horizon)*.78,rand()*8+2,1,
      z<.25?"#fffedd91":"#a2ffff3f");
  }
  glacier(-.03*W,horizon+3,.27*W,37*unit,1,144);
  glacier(1.04*W,horizon+4,.24*W,32*unit,-1,213);
  glacier(.295*W,horizon+1,.073*W,9*unit,1,4);
  glacier(.697*W,horizon+1,.074*W,7*unit,-1,88);
  for(let i=0;i<45;i++){
    const x=rand()*W, y=horizon+1+rand()*10;
    rect(x,y,rand()*14+1,1,"#d3ffffa8");
  }
  g=ctx;
  g.imageSmoothingEnabled=false;
  buildSkies();
}

function ocean(t,scroll,stage) {
  paintSky(stage,t);
  const rand=randomStream(80);
  for(let i=0;i<100;i++){
    const z=rand(), y=horizon+z*(H-horizon), a=sin(t*(2+rand()*2)+i);
    const x=((rand()*W+3*a-scroll*(z+.1)*.18)%W+W)%W;
    if (a>.65 && i%7===0) star(x,y,2+(a>.94?1:0),"#e2ffff");
    else if(a>-.25) rect(x,y,1+(a+.3)*rand()*7,1,z>.6?"#72ddff83":"#e4ffffbc");
  }
  for(let i=0;i<5;i++){
    const x=(W+W*(.305+i*.027)+t*2-scroll*.035)%(W+28)-14;
    const y=horizon*.67+sin(i*1.7)*4+sin(t*1.8+i)*1.6;
    for(let side of [-1,1]){
      const flap=round(sin(t*4+i)*1.1);
      rect(x,y,1,1,"#326697");
      rect(x+side*1.6-.5,y-1,2,1,"#326697");
      rect(x+side*3,y-1-flap,1,1,"#326697");
    }
  }
  for(let i=0;i<4;i++){
    const x=(W*10+W*[.08,.83,.87,.92][i]-t*3-scroll*.26)%(W+24);
    const y=H*[.92,.86,.89,.85][i]+sin(i+t*2)*1.4;
    const c="#093b8655";
    oval(x,y,5,2,c);
    poly([[x+4,y],[x+9,y-3],[x+9,y+3]],c);
  }
  for(let i=0;i<13;i++) {
    const z=rand(), x=((rand()*W-scroll*.32)%W+W)%W, y=horizon+(H-horizon)*(.07+z*.9)+sin(i+t)*1.3;
    const w=(3+z*9)*unit;
    rect(x-1,y+1,w+2,1,"#124d9780");
    rect(x,y,w,1+z,"#67c9ee");
    rect(x+1,y-1,w-2,1+z,"#defcff");
  }
}

function floe(cx,y,w,seed) {
  const rand=randomStream(seed*89+7);
  const left=round(cx-w/2), top=round(y), height=round(min(29*unit,w*.46));
  const ice=(x,v)=>[left+round(x*w), top+round(v*height)];
  const face=(pts,c)=>poly(pts.map(p=>ice(...p)),c);
  const bottom=top+height;
  oval(cx,bottom,w*.56,height*.16,"#08338870");
  for(let i=0;i<24;i++) {
    const v=rand();
    rect(left+w*rand()*.84,bottom+v*height*.65,2+rand()*w*.2,1+rand()*2,v>.4?"#064ea94a":"#124c9e84");
  }
  const side=[[0,.14],[1,.14],[.98,.69],[.92,.9],[.78,1],[.21,1.02],[.06,.9],[0,.58]];
  face(side,"#125599");
  face([[.015,.2],[.986,.18],[.945,.7],[.89,.86],[.73,.94],[.18,.93],[.065,.79]],"#2f96df");
  face([[.02,.22],[.51,.28],[.48,.77],[.26,.94],[.09,.82]],"#4fc9f2");
  face([[.6,.32],[.9,.14],[.78,.89],[.68,.93]],"#2179ca");
  face([[.945,.28],[.79,.33],[.9,.83]],"#6ad5fc");
  for(let i=0;i<14;i++) {
    const x=.06+rand()*.88, v=.49+rand()*.39;
    face([[x-.04,.3],[x+.04,.29],[x-.02,v],[x-.045,v-.04]],i%2?"#83eeff83":"#2474c950");
  }
  const cap=[[0,.07],[.095,-.085],[.29,-.15],[.79,-.125],[.94,-.042],[1,.09],[1,.235],[.9,.35],[.74,.39],[.18,.38],[.05,.3],[0,.21]];
  face(cap.map(([a,b])=>[a,b+.085]),"#85dffa");
  face(cap,"#f7ffff");
  face([[0,.09],[.12,-.07],[.27,-.12],[.86,-.09],[.92,.04],[.55,.16],[.18,.16]],"#d4f4ff");
  face([[.08,.13],[.24,-.065],[.56,-.09],[.87,.08],[.76,.18],[.32,.21]],"#efffff");
  for(let i=0;i<10;i++) {
    const [x,b]=ice(.12+rand()*.75,.285);
    rect(x,b,1+rand()*unit*2,unit*(2+rand()*4),"#f7ffff");
  }
  for(let i=0;i<10;i++){
    const [x,b]=ice(.1+rand()*.74,rand()*.22);
    rect(x,b,1+rand()*unit*3,1,"#bdeafb");
  }
  for(let i=0;i<27;i++){
    const a=rand()*2*PI, r=.48+rand()*.14;
    const x=cx+cos(a)*w*r, b=bottom+sin(a)*height*.16;
    if(b<bottom && abs(x-cx)<w*.44) continue;
    rect(x-w*.05,b,1+rand()*w*.13,1,i%3?"#99f8ff":"#f4ffff");
  }
}

const palette={
  k:"#10284d", b:"#1c3864", l:"#345684", i:"#9ad9fb", w:"#ffffff", s:"#d4f6ff",
  y:"#ffda4c", a:"#ff9826", o:"#e25518", p:"#ff9a8e", r:"#f33e42", d:"#b31b3f", h:"#ff7770",
  t:"#39ffeb", v:"#1595df", u:"#3371d5", m:"#ffa2ec", n:"#c559ce", j:"#7643ac", f:"#ffebfb"
};
function sprite(rows,x=0,y=0,colors=palette) {
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(colors[row[i]]) rect(x+i,y+j,1,1,colors[row[i]]);
  });
}
const bird=[
  "        kkkkkkk",
  "      kkbbbbbbbkk",
  "     kbblllbbbbbbk",
  "    kbllbbbbbbbbbbk",
  "   kbllbbbbbbbbbbbbk",
  "   klbbbbbbwwwwbbwwk",
  "  kblbbbbbwwwwwwwwwsk",
  "  kbbbbbbwwwwwwwwwwwk",
  "  kbbbbbwwwkkwwwwwkwk",
  "  kbbbbbwwwkkwwwwwkwk",
  "  kbbbbbwwwkkwwkkkwwk",
  "  kbbbbwwppwwwkyyyyk",
  "  kbbbbbwwwwwwwkaakk",
  "   kbbbbwwwwwwwwwwwk",
  "   kkbbbbwwwwwwwwwkk",
  "  krrkkkkkkkkkkkkkrk",
  "  kdhrrrrrrrrrrrrrdk",
  "  kdddddrrrrrrrrddkk",
  "   kkkkkdddddddkkkwk",
  "   kbbblkkkkkkkwwwwsk",
  "  kbbbbbkwwwwwwwwwwwk",
  "  kbbbbbkkwwwwwwwwwwk",
  "  kbbbbkkwwwwwwwwwwwk",
  "  kbbbkksswwwwwwwwwsk",
  "  kkkkbbsssswwwwwssik",
  "   kbbbbiiisssssiikk",
  "    kkkkkkkkkkkkkkk",
  "    kaaayyk  kaaayykk",
  "    kkkkkkk  kkkkkkkk"
];
const buffer=document.createElement("canvas");
buffer.width=36;
buffer.height=30;
const outfits=[
  {name:"经典红围巾",colors:palette},
  {name:"春日嫩芽",colors:{...palette,b:"#106269",l:"#20a697",r:"#ffad22",d:"#e56220",h:"#ffea6b",G:"#49ce52",L:"#c4ff62"},x:3,y:-8,hat:[
    "           kkkkk",
    " kkkkk   kkLLGGk",
    "kLLLGGk kLLGGGk",
    " kLLGGGkLGGGkk",
    "  kkkGGkGGkk",
    "     kkGGk",
    "      kGk",
    "      kGk",
    "      kGk"
  ]},
  {name:"冰海小王子",colors:{...palette,b:"#542b81",l:"#9453bd",r:"#c452ed",d:"#7c38b1",h:"#f5a2ff"},x:4,y:-7,hat:[
    "       k",
    "k     kyk     k",
    "kyk  kywyk  kyk",
    "kyykkayyyakkayk",
    " kayyyyyyyyyak",
    " kawyyydyyyyak",
    " kywyydhdyyaak",
    " kayyyydyyyaak",
    " kaaaaaaaaaaak",
    " kkkkkkkkkkkkk"
  ]},
  {name:"樱桃猫耳",colors:{...palette,b:"#a33261",l:"#e45c89",r:"#ff7fae",d:"#be3059",h:"#ffd3df"},x:2,y:-5,hat:[
    " kk             kk",
    " klk           klk",
    " klpk         kplk",
    " klppk       kpplk",
    " klpppk     kppplk",
    " klpppbkkkkkbppplk",
    " kllbbbbbbbbbbbblk",
    " klbbbbbbbbbbbbbbk",
    " kbbbbbbbbbbbbbbbk",
    " kbbb        bbbbk"
  ]},
  {name:"星夜巫师",colors:{...palette,b:"#303584",l:"#5754c5",r:"#16d6ef",d:"#158acb",h:"#abfffc"},x:0,y:-10,hat:[
    "    kkkkkkk",
    "   kllbbbbkkk",
    "  klkkllbbbbbk",
    "  kk klbbbbybbk",
    "    klbbbbyyybbk",
    "    klbbbbbybbbk",
    "   klbbbbbbbbbbbk",
    "   kaaaaaayyyyaaak",
    "  kyyyyyyytwtyyyyk",
    "  kbbbbbbbyyybbbbbk",
    " kklllllllllllllllkk",
    "kllllbbbbbbbbbbbbbbbk",
    "kbbbbbbbbbbbbbbbbbbbbk",
    " kkkkkkkkkkkkkkkkkkkk"
  ]}
];
// Reserve extra pixels above the head without moving the feet or changing collision bounds.
const penguinFrame=document.createElement("canvas");
penguinFrame.width=36;
penguinFrame.height=39;
function paintPenguin(outfit,t=0,flying=false,stride=null) {
  const {colors,hat,x,y}=outfit;
  const previous=g;
  g=penguinFrame.getContext("2d");
  g.clearRect(0,0,36,39);
  g.save();
  g.translate(9,10);
  const flap=round(sin(t*8));
  sprite([
    "      kkkk   ",
    "kkk kkrrrhkkk",
    "krrkrrrrrrrrk",
    " kdrrrddkkddk",
    " kddkkk    kk"
  ],-9,14+flap,colors);
  sprite(bird,0,0,colors);
  if(hat) sprite(hat,x,y,colors);
  if(stride!==null) {
    g.clearRect(0,27,24,2);
    for(const side of [-1,1]) {
      const dx=side*round(4+4*sin(stride));
      const lift=max(0,round(side*3*cos(stride)));
      sprite(["kaaayyk","kkkkkkk"],8+dx,27-lift);
    }
  }
  if(!flying && (t+1.5)%3.5<.14) {
    rect(11,8,2,3,white); rect(18,8,1,3,white);
    rect(10,10,3,1,ink);rect(18,10,2,1,ink);
  }
  if(flying) {
    sprite(["kkkk","kbbbk"," kbbbk","  kbbbk","   kbbbk","    kkkk"],-2,17,colors);
    sprite(["   kk","  kbk"," kbk","kkk"],20,16,colors);
  }
  g.restore();
  g=previous;
  return penguinFrame;
}
function penguin(x,y,t,charge,flying,stretch,stride=null) {
  const frame=paintPenguin(outfits[outfitIndex],t,flying,stride);
  const sx=unit*1.32*(1+charge*.14-stretch*.06), sy=unit*1.17*(1-charge*.32+stretch*.09);
  g.drawImage(frame,round(x-20*sx),round(y)-round(39*sy),round(36*sx),round(39*sy));
}
const fishArt=[
  "       kkkk",
  "      kaaakkk   kk",
  "   kkkkyyyyyak kyk",
  "  kayyyyyyyyykkayk",
  " kaywwyyyyyyyyaayk",
  " kyykkyyyyyyyyaak",
  " kyykkyyyyyyyyayk",
  " kyyyyyyaayyykkayk",
  "  kaaaaaaoaak kayk",
  "   kkkkaaakk   kk",
  "       kkk"
];
function fish(x,y,t) {
  const b=y+sin(t*3)*unit*1.6;
  g=buffer.getContext("2d");
  g.clearRect(0,0,36,30);
  sprite(fishArt,9,10);
  star(5,11,2,"#fffc9b");
  star(29,20,2,white);
  if (sin(t*5)>.1) star(23,7,2,"#fff586");
  g=ctx;
  g.drawImage(buffer,round(x-18*unit),round(b-15*unit),round(36*unit),round(30*unit));
}

const digits = [
  "01110 11011 11011 11011 11011 11011 01110",
  "00100 01100 11100 01100 01100 01100 11111",
  "11110 00011 00011 01110 11000 11000 11111",
  "11110 00011 00011 01110 00011 00011 11110",
  "00011 00111 01111 11011 11111 00011 00011",
  "11111 11000 11000 11110 00011 00011 11110",
  "01110 11000 11000 11110 11011 11011 01110",
  "11111 00011 00011 00110 01100 01100 01100",
  "01110 11011 11011 01110 11011 11011 01110",
  "01110 11011 11011 01111 00011 00011 01110"
].map(d=>d.split(" "));
function numberCanvas(canvas,n) {
  const text=String(n);
  canvas.width=text.length*6-1;
  canvas.setAttribute("aria-label",text);
  g=canvas.getContext("2d");
  [...text].forEach((s,i)=>sprite(digits[+s].map(r=>r.replaceAll("1","k")),6*i,0));
  g=ctx;
}
function icon(canvas,rows) {
  g=canvas.getContext("2d");
  g.clearRect(0,0,canvas.width,canvas.height);
  sprite(rows);
  g=ctx;
}
function paintIcons(muted) {
  icon(document.querySelector("#crown"),[
    "       kkk","      kyyyk"," kk   kywyk   kk","kyyk kayyyak kyyk",
    "kyykkayyyyyakkyyk","kyyyyyyyyyyyyyyyk"," kayyyyrrryyyyak ",
    " kayyyyrhryyyyak ","  kayyyrrryyyak","  kaaaaaaaaaaak",
    "  kkkkkkkkkkkkk","  kyyyyyyyyyyyk","  kaaaaaaaaaaak","   kkkkkkkkkkk"
  ]);
  icon(document.querySelector("#pause canvas"),[
    "","","   kkkk  kkkk","   kkkk  kkkk","   kkkk  kkkk","   kkkk  kkkk",
    "   kkkk  kkkk","   kkkk  kkkk","   kkkk  kkkk","   kkkk  kkkk",
    "   kkkk  kkkk","   kkkk  kkkk","   kkkk  kkkk","   kkkk  kkkk"
  ]);
  icon(document.querySelector("#sound canvas"),[
    "","","      kk","     kkk","    kkkk"," kkkkkkk"," kkkkkkk"," kkkkkkk",
    " kkkkkkk"," kkkkkkk"," kkkkkkk","    kkkk","     kkk","      kk"
  ]);
  g=document.querySelector("#sound canvas").getContext("2d");
  sprite(muted?["kk  kk"," kkkk","  kk","  kk"," kkkk","kk  kk"]:
    ["  kk","   kk","k   kk","kk  kk","kk  kk","kk  kk","kk  kk","k   kk","   kk","  kk"],10,muted?5:3);
  g=ctx;
  icon(document.querySelector("#hint canvas"),[
    "  y   y   y","   y     y","     kkk","    kwwwk","yy  kwwwk  yy",
    "    kwwwk","    kwwwkkk","    kwwwkwwkkk"," kk kwwwkwwkwwk",
    "kwwkkwwwkwwkwwkk","kwwwkwwwkwwkwwkwk"," kwwwwwwwwwwwwwik","  kwwwwwwwwwwwwik",
    "  kwwwwwwwwwwwwik","   kwwwwwwwwwwiik","   kwwwwwwwwwiik","    kwwwwwwwiik",
    "     kiiiiiiik","     kkkkkkkkk"
  ]);
}

// Hand-lettered bitmap title. Each tuple is one rectangular ink stroke.
const drops=[[0,1,2,2],[1,2,2,2],[0,6,2,2],[1,7,2,2],[1,11,2,4],[0,14,2,3]];
const letters=[
  [...drops,[6,0,2,5],[4,1,6,2],[4,4,6,7],[6,6,2,1,1],[6,8,2,1,1],
    [6,11,2,6],[4,12,6,2],[11,0,6,2],[11,2,2,12],[10,14,2,3],
    [15,2,2,15],[13,15,2,2],[13,5,2,2],[13,10,2,2]],
  [...drops,[8,0,3,3],[7,2,10,2],[6,3,3,3],[5,5,3,2],[4,6,2,2],
    [14,4,3,3],[13,7,3,2],[12,9,3,2],[11,11,3,1],[9,12,4,2],
    [7,14,4,1],[4,15,5,2],[7,7,2,2],[9,8,2,2],[10,10,2,1]],
  [[0,1,6,7],[2,3,2,3,1],[3,8,2,7],[0,10,2,6],[5,9,2,2],[1,14,5,2],
    [9,0,2,12],[8,12,2,3],[7,14,2,3],[7,2,2,4],[6,7,3,2],
    [12,0,2,17],[14,4,2,2],[15,2,2,3],[14,8,2,2],[15,9,2,2],[14,15,3,2],[15,13,2,2]],
  [[6,0,3,2],[2,2,13,2],[2,4,2,6],[6,5,3,2],[7,6,3,1],[13,4,2,4],[11,6,3,2],
    [3,9,14,2],[15,11,2,6],[13,15,2,2],[0,12,2,5],[5,11,2,6],[10,12,2,5],[2,15,8,2]]
];
function stamp(draw) {
  // Repeated offset silhouettes create stepped outlines with a blue bevel.
  for (const [dy,r,c] of [[2,1,ink],[1,1,ink],[0,1,ink],[2,0,"#2077bb"],[1,0,"#58cafa"],[0,0,white]]) {
    for(let x=-r;x<=r;x++) for(let y=-r;y<=r;y++) draw(x,dy+y,c);
  }
}
function makeTitle() {
  const logo=document.createElement("canvas");
  logo.width=82;logo.height=22;
  g=logo.getContext("2d");
  const dots=[];
  letters.forEach((strokes,index)=>{
    const grid=Array.from({length:17},()=>Array(17).fill(false));
    for(const [x,y,w,h,hole] of strokes) for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) grid[j][i]=!hole;
    grid.forEach((row,y)=>row.forEach((v,x)=>{if(v)dots.push([x+2+index*20,y+1]);}));
  });
  const filled=new Set(dots.map(([x,y])=>x+100*y));
  stamp((dx,dy,c)=>dots.forEach(([x,y])=>{
    if(c!==ink && dy>0 && (filled.has(x+100*(y+dy+1)) || filled.has(x+100*(y+dy+2)))) return;
    rect(x+dx,y+dy,1,1,c===white && y>14?"#cef7ff":c);
  }));
  g=ctx;
  return logo;
}
const titleArt=makeTitle();
function title(t) {
  const size=min(W/124,H/135);
  const y=round(H*.202+sin(t*2)*unit);
  const w=round(82*size);
  g.drawImage(titleArt,round((W-w)/2),y-round(11*size),w,round(22*size));
  for(const s of [-1,1]) {
    const x=round(W/2+s*size*46);
    star(x,y-3*s*size,round(size*3),"#fff98b");
    star(x,y-3*s*size,round(size*1.5),white);
    star(x+size*5*s,y+5*s*size,round(size*1.7),white);
  }
}
function gameScore(n,top=H*.12,size=max(2,round(3.2*unit))) {
  const s=String(n);
  g.save();
  g.translate(round((W-(s.length*6-1)*size)/2),round(top));
  g.scale(size,size);
  stamp((dx,dy,c)=>[...s].forEach((d,i)=>{
    digits[+d].forEach((row,y)=>[...row].forEach((v,x)=>{
      if(v==="1") rect(x+dx+i*6,y+dy,1,1,c);
    }));
  }));
  g.restore();
}
