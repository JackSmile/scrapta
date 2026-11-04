import {spawnPoeEnemy} from './encounters.mjs';
import {CURRENCIES,RUNES,CHARMS,charmAilments} from './relics-items.mjs';
export const BIOMES=Object.freeze(Object.fromEntries([
 ['cemetery','Кладбище','#122322','#759a82'],['tidecrypt','Приливный склеп','#102831','#6da4b6'],['stormtemple','Храм грозы','#211c35','#a698d2'],['ashcaldera','Пепельная кальдера','#302019','#bd8e6b'],
].map(([id,name,ground,accent])=>[id,Object.freeze({id,name,ground,accent})])));
const zeros=keys=>Object.fromEntries(Object.keys(keys).map(id=>[id,0]));
export function initializeExpedition(run){run.expedition={wallet:zeros(CURRENCIES),runes:zeros(RUNES),pickups:[],encounter:null,biomeId:'cemetery',discoveredUniqueIds:[],metrics:{wavesCleared:0,events:[],resourcesEarned:zeros(CURRENCIES),resourcesSpent:zeros(CURRENCIES),runesEarned:zeros(RUNES),forges:0,runesInstalled:0,damageBySkill:{},killsBySkill:{},castsBySkill:{}}};for(const slot of ['charm1','charm2','charm3'])run.equipment[slot]=null;startExpeditionWave(run);}
export function startExpeditionWave(run){
 const exp=run.expedition;if(!exp)return;const wave=run.wave.number;exp.biomeId=Object.keys(BIOMES)[Math.floor((wave-1)/3)%4];
 const kind=wave%3===1?'strongbox':wave%3===2?'breach':null;
 exp.encounter=kind?{id:run._nextId++,kind,state:'dormant',x:run.player.x+170,y:run.player.y,remaining:0,elapsed:0,pending:kind==='strongbox'?8:12,spawned:0,guardIds:[],rewarded:false,radius:kind==='strongbox'?24:35,nextPackAt:0,packRemaining:kind==='strongbox'?4:3}:null;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function nearestInteractable(run){
 if(run.mode!=='waves'||run.phase!=='playing'||run.player.hp<=0)return null;
 const landmarks=(run.shrines||[]).filter(s=>!s.used).map(s=>({kind:'shrine',id:s.id,label:'Активировать святилище',distance:distance(s,run.player)}));
 const e=run.expedition?.encounter;if(e?.state==='dormant')landmarks.push({kind:e.kind,id:e.id,label:e.kind==='strongbox'?'Открыть Strongbox: засада 8 стражей':'Открыть Breach: 12 стражей за 12 с',distance:distance(e,run.player)});
 return landmarks.filter(s=>s.distance<=65).sort((a,b)=>a.distance-b.distance)[0]||null;
}
export function interact(run,activateShrine){const nearest=nearestInteractable(run);if(!nearest){run.actionError='Рядом нет доступного взаимодействия.';return false;}if(nearest.kind==='shrine')return activateShrine(run,nearest.id);const e=run.expedition.encounter;e.state=e.kind==='strongbox'?'warning':'active';e.remaining=e.kind==='strongbox'?1:12;e.elapsed=0;e.nextPackAt=e.kind==='strongbox'?1:0;run.actionError=null;return true;}
export function addResourcePickup(run,kind,resourceId,amount,x,y){
 const exp=run.expedition;if(!exp||!Number.isInteger(amount)||amount<=0)return;
 exp.pickups.push({id:run._nextId++,kind,resourceId,amount,x,y});
 if(exp.pickups.length>256){const groups=new Map();for(const p of exp.pickups){const key=p.kind+':'+p.resourceId,old=groups.get(key);if(old){const sum=old.amount+p.amount;old.x=(old.x*old.amount+p.x*p.amount)/sum;old.y=(old.y*old.amount+p.y*p.amount)/sum;old.amount=sum;}else groups.set(key,{...p});}exp.pickups=[...groups.values()];}
}
export function expeditionKilled(run,enemy,random){
 if(!run.expedition||enemy.kind==='heart')return;
 const keys=Object.keys(CURRENCIES),runes=Object.keys(RUNES),drop=(kind,id,amount=1)=>addResourcePickup(run,kind,id,amount,enemy.x,enemy.y);
 if(enemy.kind==='boss'){drop('currency','chaos');drop('currency','exalted');}else if(enemy.elite)drop('currency','alchemy');else if(random()<.25){const roll=random()*100;drop('currency',keys[roll<55?0:roll<80?1:roll<92?2:3]);}
 if(enemy.elite||random()<.08)drop('rune',runes[Math.floor(random()*runes.length)]);
 const credited=!enemy.killActor||enemy.killActor.ownerId==='player'||enemy.killActor.kind==='player';
 if(credited)for(const item of Object.values(run.equipment)){const c=item?.charm;if(c)c.charges=enemy.kind==='boss'?c.maxCharges:Math.min(c.maxCharges,c.charges+1);}
 if((enemy.killActor?.kind||'player')==='player'&&Object.values(run.equipment).some(i=>i?.mods?.deathsOath))run.expedition.deathOathUntil=run.time+3;
 const skill=enemy.damageSkillId;if(skill)run.expedition.metrics.killsBySkill[skill]=(run.expedition.metrics.killsBySkill[skill]||0)+1;
}
export function recordRelicDamage(run,skillId,damage){if(!run.expedition||!skillId||!(damage>0))return;const m=run.expedition.metrics.damageBySkill;m[skillId]=(m[skillId]||0)+damage;}
export function recordRelicCast(run,id){if(!run.expedition)return;const m=run.expedition.metrics.castsBySkill;m[id]=(m[id]||0)+1;}
export function encounterBlocksClear(run){const e=run.expedition?.encounter;return e&&['warning','active'].includes(e.state);}
export function tickExpedition(run,dt,api){
 const exp=run.expedition;if(!exp)return;
 charmAilments(run);
 exp.pickups=exp.pickups.filter(p=>{if(distance(p,run.player)>40)return true;if(p.kind==='currency'){exp.wallet[p.resourceId]+=p.amount;exp.metrics.resourcesEarned[p.resourceId]+=p.amount;}else{exp.runes[p.resourceId]+=p.amount;exp.metrics.runesEarned[p.resourceId]+=p.amount;}return false;});
 const e=exp.encounter;if(!e||!['warning','active'].includes(e.state))return;
 e.elapsed+=dt;e.remaining=Math.max(0,(e.kind==='strongbox'?1:12)-e.elapsed);
 if(e.kind==='strongbox'&&e.elapsed<1-1e-8)return;e.state='active';e.radius=e.kind==='breach'?35+Math.min(1,e.elapsed/12)*185:24;
 const due=e.kind==='strongbox'?e.elapsed>=e.nextPackAt-1e-8:e.elapsed>=e.nextPackAt-1e-8;
 if(due&&e.pending>0){const alive=run.enemies.filter(m=>m.hp>0&&!['boss','heart'].includes(m.kind)).length;const count=Math.min(e.packRemaining,e.pending,Math.max(0,30-alive));
  for(let i=0;i<count;i++){const angle=api.random()*Math.PI*2;const guard=spawnPoeEnemy(run,['drowned','rhoa','goatman'][i%3],{x:e.x+Math.cos(angle)*100,y:e.y+Math.sin(angle)*100});if(!guard)break;guard.optionalEncounterId=e.id;e.guardIds.push(guard.id);e.spawned++;e.pending--;e.packRemaining--;}
  // Retain a blocked or partial pack; the ordinary wave director never spends this budget.
  const packSize=e.kind==='strongbox'?4:3;if(e.packRemaining===0||!e.pending){e.nextPackAt+=e.kind==='strongbox'?1:3;e.packRemaining=packSize;}
 }
 if(e.pending===0&&!run.enemies.some(m=>m.hp>0&&m.optionalEncounterId===e.id)&&(e.kind!=='breach'||e.elapsed>=12-1e-8)){
  e.state='complete';if(e.rewarded)return;e.rewarded=true;exp.metrics.events.push({id:e.id,kind:e.kind,wave:run.wave.number,time:run.time});
  run.loot.push({x:e.x,y:e.y,item:api.rollItem(e.kind==='strongbox'?'rare':'unique')});
  const drop=(kind,id,amount=1)=>addResourcePickup(run,kind,id,amount,e.x,e.y);
  for(const id of e.kind==='strongbox'?['alchemy','exalted']:['chaos'])drop('currency',id);
  for(let i=0;i<(e.kind==='strongbox'?2:3);i++)drop('rune',Object.keys(RUNES)[Math.floor(api.random()*5)]);
 }
}
export function getRunSummary(run){const m=run.expedition?.metrics||{};return JSON.parse(JSON.stringify({phase:run.phase,wave:run.wave?.number||0,time:run.time,kills:run.kills,...m,discoveredUniqueIds:run.expedition?.discoveredUniqueIds||[]}));}
