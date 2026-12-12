"use strict";

const talents={
  bonus:["凌空得分","每次补跳 +5 分"],
  double:["双重跃迁","3 点补跳，可存 2 次"],
  shield:["坚冰护甲","护盾上限 3 层"],
  sky:["乘风而上","跳板上云概率 20%"],
  gold:["黄金渔场","金鱼得分翻倍"]
};
const skills={
  rush:["彗星冲刺","冲刺 5 秒后回到冰面，可续时 5 秒",[150,125,100]],
  cloud:["云端漫游","进入云端，已在云端则重置计时",[300,250,200]],
  pulse:["潮汐震波","清屏得分，获得 1 秒护盾",[30,25,20]]
};
const badges={
  shield:charmArt.shield, gold:fishArt, sky:charmArt.wand,
  bonus:["      kkk","     kykak","     kwyak"," kkkkyyyyakkkk","kywwyyyyyyyyyak"," kayyyyyyyyyak","  kayyyyyyyak","   kyyaaayyk","  kyyakkkyyak","  kyakk kkayk","  kkk     kkk"],
  double:["      kk","     kttk","    ktwwtk","   ktwvvwtk","  ktwvkkvwtk"," kwvkk  kkvwk","  kk  kk  kk","     kttk","    ktwwtk","   ktwvvwtk","  ktwvkkvwtk"," kwvkk  kkvwk","  kk      kk"],
  rush:["          kkkkk","        kkyaaaak","       kywwyyyaak","  kkkkkkwwwwyyyak","    kyywwwwyyyook"," kkyyyaayyyyaook","    kaaaoooookk"," kkkookkkkkkk","    kk"],
  cloud:["       kkkkk","     kkwwwwwk","    kwwwwwwwwk","  kkkwwwwwwwwkkk"," kwwwwwwwwwwwwwwk","kwwwwwwwwwwwwwwwk","kiiwwwwwwwwwwiiik"," kviiiiiiiiiiivk","  kkkkkkkkkkkkk","     kttk ktk","    kttk ktk","    kkk  kk"],
  pulse:["       kkk","      kyyk","     kywk","    kyywk","   kyywwk","  kyywwwkkkkk"," kyywwwwyyak"," kkkkkyyyak","     kyyak","    kyyak","   kyak","   kak","   kk"],
  hammer:["     kkkkk","    kywwyak","   kywwyyyak","    kyyyaaak","     kaaaakk","     kakk","    kak","   kak","  kak"," kyk"," kk"]
};
function badge(canvas,key) {
  const rows=badges[key];
  const w=max(...rows.map(row=>row.length));
  g=canvas.getContext("2d");
  g.clearRect(0,0,canvas.width,canvas.height);
  sprite(rows,floor((canvas.width-w)/2),floor((canvas.height-rows.length)/2));
  g=ctx;
}
let progress, drafting;
const jumpCapacity=()=>progress.talents.has("double")?6:5;
const fishValue=()=>progress.talents.has("gold")?4:2;
const skillCost=()=>skills[progress.skill][2][min(2,progress.upgrades)];
const skillLimit=()=>skillCost()*(progress.upgrades===3?2:1);
function resetProgress() {
  progress={talents:new Set(),skill:null,upgrades:0,meter:0,active:null,guard:0,pulse:-10};
  jumpCost=5;
  shieldCap=1;
  drafting=false;
  $("#loadout").replaceChildren();
  $("#draft").hidden=true;
  $("#skill").onclick=()=>{$("#skill").blur();castSkill();};
  $("#down").onclick=()=>{$("#down").blur();cloudDown();};
}
function chargeSkill(points) {
  if(progress.skill && !progress.active) progress.meter=min(skillLimit(),progress.meter+points);
}
function gainTalent(key) {
  progress.talents.add(key);
  if(key==="double") jumpCost=3;
  if(key==="shield") shieldCap=3;
  if(!cloudRun) setMode(flyingMode);
  const icon=document.createElement("canvas");
  icon.width=22;
  icon.height=20;
  icon.setAttribute("role","listitem");
  icon.setAttribute("aria-label",talents[key].join("，"));
  badge(icon,key);
  $("#loadout").append(icon);
}
const meterY=()=>H*(progress.talents.size ? (W>H*.7 ? .89 : .91) : .92);
function checkMilestones() {
  if(drafting || dive || phase==="over" || phase==="splash") return;
  if(progress.active==="pulse" && clock-progress.pulse>=1) progress.active=null;
  if(!progress.skill && score>=300) {
    offer("选择主动技能",Object.keys(skills),true);
    return;
  }
  while(progress.skill && progress.upgrades<3 && score>=800+progress.upgrades*500) {
    progress.upgrades++;
    progress.meter=min(progress.meter,skillLimit());
    const effect=progress.upgrades===3?"双次储能":`${skillCost()} 分充能`;
    cue(`${skills[progress.skill][0]} +${progress.upgrades} · ${effect}`,2);
    tone(560,1440,.32);
  }
  if(score<500*(1+progress.talents.size) || progress.talents.size===Object.keys(talents).length) return;
  const pool=Object.keys(talents).filter(key=>!progress.talents.has(key));
  if(pool.length) {
    const picks=[];
    while(pool.length && picks.length<3) picks.push(pool.splice(floor(Math.random()*pool.length),1)[0]);
    offer("选择天赋",picks,false);
  }
}
function offer(title,keys,active) {
  drafting=true;
  $("#pause").disabled=true;
  $("#draftTitle").textContent=title;
  $("#draft").hidden=false;
  const cards=$("#cards");
  cards.replaceChildren();
  keys.forEach(key=>{
    const [name,description,costs]=(active?skills:talents)[key];
    const card=document.createElement("button");
    card.className="tile pick";
    card.innerHTML=`<canvas width="22" height="20"></canvas><strong>${name}</strong>
      <span>${description}</span>${active?`<small>${costs.join(" / ")} 分</small>`:""}`;
    badge(card.firstElementChild,key);
    card.onclick=()=>{
      if(active) progress.skill=key;
      else gainTalent(key);
      $("#draft").hidden=true;
      $("#pause").disabled=drafting=false;
      tone(700,1280,.23);
      checkMilestones();
    };
    cards.append(card);
  });
  tone(440,990,.26);
}

function canCast() {
  if(paused || drafting || dive || !progress.skill || progress.meter<skillCost()) return false;
  // A stored charge may extend a run, even though scores cannot refill it.
  if(progress.active==="rush") return phase==="soar";
  if(progress.active==="cloud") return phase==="cloud";
  return !progress.active && ["ready","charge","flight","fall","slide","stunned","soar","cloud"].includes(phase);
}
function updateSkillUI() {
  const button=$("#skill"), down=$("#down");
  down.hidden=phase!=="cloud" || drafting || paused;
  down.disabled=!cloudRun?.grounded || cloudRun.lift<tierHeight;
  const key=dive?"hammer":progress.skill;
  button.hidden=!key || paused || drafting || home || ["over","splash","surface"].includes(phase);
  if(button.hidden) return;
  if(button.dataset.icon!==key) {
    badge(button.querySelector("canvas"),key);
    button.dataset.icon=key;
  }
  const ready=dive?dive.ammo>0:canCast();
  button.disabled=!ready;
  const cost=dive?1:skillCost();
  const count=dive?dive.ammo:floor(progress.meter/cost);
  const title=dive?"投掷锤子":skills[key][0];
  const status=dive?`剩余 ${count} 把`:`充能 ${progress.meter} / ${cost}`;
  const label=`${title} · ${status}${ready?" · Q 释放":progress.active?" · 释放中":""}`;
  if(button.getAttribute("aria-label")!==label) {
    button.setAttribute("aria-label",label);
    button.title=label;
    button.querySelector("small").textContent=dive || progress.upgrades===3 && count ? count : "";
    // The second charge paints over the full gold ring in cyan.
    const fill=dive?Number(ready):progress.meter/cost;
    button.style.setProperty("--fill",`${100*min(1,fill)}%`);
    button.style.setProperty("--extra",`${100*max(0,fill-1)}%`);
  }
}
function safeIce() {
  if(flight) seaOffset+=flight.distance;
  flight=cloudRun=null;
  setMode(false);
  energy=min(energy,jumpCapacity());
  platform={id:steps,x:camera,h:0,w:.201};
  buildFork(platform);
  control=bonus=jump=null;
  charge=tipUntil=0;
  particles=[];
  setPhase("ready");
}
function castSkill() {
  if(dive) {throwHammer();return;}
  if(!canCast()) return;
  progress.meter-=skillCost();
  progress.active=progress.skill;
  if(progress.active==="pulse") {
    clearScreen();
    return;
  }
  if(progress.active==="rush") {
    if(!flyingMode) {
      safeIce();
      flightReset();
      setMode(true);
      setPhase("soar");
    }
    startRush(true);
  } else if(cloudRun) {
    elapsed=0;
    tone(440,1410,.35);
    cue("云端计时重置",1);
  } else {
    safeIce();
    jump={from:platform,to:{id:steps,x:camera+.56,h:0,w:.2},summoned:true};
    startCloud();
  }
}
function clearScreen() {
  progress.guard=clock+1;
  progress.pulse=clock;
  let fishCount=0, items=0;
  const visible=x=>x>=0 && x<=1;
  if(cloudRun) {
    const run=cloudRun;
    const onScreen=d=>visible(focus+d-run.scroll);
    for(const f of run.school) {
      if(!f.caught && onScreen(f.d)) {f.caught=true;fishCount++;}
    }
    run.walls=run.walls.filter(w=>{
      if(!onScreen(w.d)) return true;
      items++;
      return false;
    });
    for(const deck of run.decks) {
      if(!onScreen(deck.right)) continue;
      const next=run.decks.find(d=>d.height===deck.height && d.left>deck.right);
      if(next) {deck.right=next.left;items++;}
    }
  } else if(flyingMode) {
    for(const row of flight.rows) {
      if(!visible(row.x-flight.distance)) continue;
      if(!row.caught) {
        if(row.ring) items++;
        else fishCount++;
      }
      fishCount+=row.bonusFish?.length??0;
      items+=row.dangers.length+Number(!!row.gate)+Number(!!row.charm);
      row.caught=true;
      row.ring=false;
      row.charm=row.gate=null;
      row.dangers=[];
      row.bonusFish=[];
    }
  } else {
    const islands=new Set([platform,...platform.next,...platform.next.flatMap(p=>p.next)]);
    if(platform.skip) islands.add(platform.skip);
    if(phase==="flight" && jump.to.skip) islands.add(jump.to.skip);
    for(const island of islands) {
      if(!visible(islandX(island)-camera+focus)) continue;
      fishCount+=island.fishCount||0;
      items+=["charm","spikes","ring","spring","moving","limit"].filter(k=>island[k]).length;
      if(island.moving) {
        const landing=phase==="flight" && island===jump.to;
        island.x=islandX(island,landing?jump.time+jump.duration:clock);
      }
      if(island.spring && !(phase==="flight" && island===platform)) {
        island.next=[island.skip];
        delete island.skip;
      }
      island.ring=island.spring=island.moving=island.shattered=false;
      island.charm=null;
      island.limit=island.remaining=island.spikes=island.fishCount=0;
    }
    if(phase==="flight" && jump.spring) {
      fishCount+=jump.fish.length-jump.collected;
      jump.fish.length=jump.collected;
    }
  }
  const points=fishCount*fishValue()+3*items;
  award(points);
  cue(`潮汐震波 +${points}`,1);
  tone(100,1200,.3,0,"triangle");
}
function drawPulse() {
  const t=(clock-progress.pulse)/.48;
  if(t>=1) return;
  const x=cloudRun?cloudPlayerX(cloudRun):flyingMode?flightX(flight.rush)*W:focus*W;
  const y=cloudRun?cloudBase*H-cloudRun.lift*unit:flyingMode?flight.y*H:H*.62;
  g.save();
  g.globalAlpha=(1-t)*.85;
  const r=max(W,H)*t*1.22;
  shockRing(x,y,r,r,8*unit,"#fff697");
  shockRing(x,y,r*.91,r*.91,3*unit,"#8efcff");
  for(let i=0;i<44;i++) star(x+cos(i*2.4)*r,y+sin(i*2.4)*r,4);
  g.restore();
}
