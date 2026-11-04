import {startExpeditionWave,encounterBlocksClear} from './relics-expedition.mjs';
import {canEquipCharm,discoverItem} from './relics-items.mjs';
import {ACTIVE_SKILLS,SUPPORT_GEMS} from './gem-catalog.mjs';
import {spawnPoeEnemy,startBossEncounter} from './encounters.mjs';
export const WAVE_MODIFIERS=Object.freeze({normal:{id:'normal',name:'Обычная волна',description:'Без дополнительного риска.'},dense:{id:'dense',name:'Плотные стаи',description:'+25% врагов и опыта.'},fortified:{id:'fortified',name:'Укреплённые',description:'+30% здоровья врагов и редкости добычи.'},empowered:{id:'empowered',name:'Усиленные',description:'+15% урона врагов, +30% шанса зарядов.'}});
const mutable=run=>run.mode==='waves'&&run.player.hp>0&&['paused','intermission','loot','upgrade','ascendancy'].includes(run.phase);
const fail=(run,message)=>{run.actionError=message;return false;};
const ok=run=>{run.actionError=null;return true;};
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function initializeWaveSystems(run,startingSkill){
 run.mode='waves';run.inventory=[];run.activeSkills=[startingSkill];run.supportLibrary={};run.shrines=[];run.actionError=null;
 run.equipment.lifeFlask=null;
 run.lifeFlask={charges:3,maxCharges:3,remaining:0,recoveryTotal:0,recoveryRemaining:0};
 run.dash={charges:2,maxCharges:2,rechargeRemaining:0,invulnerable:0};
 run.wave={number:1,spawned:0,budget:18,active:true,cleared:false,campaignWon:false,endless:false,modifier:'normal',offeredModifiers:[],bossSpawned:false,bossDefeated:false};
 run._waveSpawnTimer=.3;
}
export function setActiveSkill(run,id,slot){
 if(!mutable(run)||!ACTIVE_SKILLS[id]||!(run.upgrades[id]>0)||!Number.isInteger(slot)||slot<0||slot>=4||slot>run.activeSkills.length)return fail(run,'Нельзя активировать этот камень сейчас.');
 if(run.activeSkills.includes(id))return fail(run,'Этот камень уже активен.');
 run.activeSkills[slot]=id;return ok(run);
}
export function linkSupport(run,skill,support){
 if(!mutable(run)||!run.upgrades[skill]||!SUPPORT_GEMS[support]?.compatible.includes(skill)||!(run.supportLibrary[support]>0))return fail(run,'Поддержка недоступна или несовместима.');
 const links=run.links[skill]||{};if(!links[support]&&Object.keys(links).length>=5)return fail(run,'Можно связать не больше пяти поддержек.');
 for(const existing of Object.values(run.links))delete existing[support];
 (run.links[skill]||={})[support]=Math.min(3,run.supportLibrary[support]);return ok(run);
}
export function unlinkSupport(run,skill,support){if(!mutable(run)||!run.links[skill]?.[support])return fail(run,'Связь недоступна.');delete run.links[skill][support];return ok(run);}
export function nextWave(run,modifier='normal'){
 if(run.mode!=='waves'||run.phase!=='intermission'||!run.wave.cleared||run.player.hp<=0)return false;
 if(modifier!=='normal'&&!run.wave.offeredModifiers.includes(modifier))return fail(run,'Модификатор не предлагался.');
 const w=run.wave;w.number++;w.modifier=modifier;w.spawned=0;w.budget=Math.min(120,Math.ceil((18+6*(w.number-1))*(modifier==='dense'?1.25:1)));w.active=true;w.cleared=false;w.offeredModifiers=[];w.bossSpawned=false;w.bossDefeated=false;
 run.phase='playing';run._waveSpawnTimer=.3;run.shrines=[];startExpeditionWave(run);
 if(w.number%2===0)run.shrines.push({id:run._nextId++,x:run.player.x+120,y:run.player.y+80,type:['damage','movement','recharge'][(w.number/2-1)%3],used:false});
 return ok(run);
}
export function continueEndless(run){if(run.mode!=='waves'||run.phase!=='victory'||!run.wave.campaignWon||run.player.hp<=0)return false;run.wave.endless=true;run.phase='intermission';run.wave.cleared=true;return nextWave(run);}
export function finishRun(run){if(run.mode!=='waves'||run.phase!=='victory'||!run.wave.campaignWon||run.player.hp<=0)return false;run.phase='won';return true;}
export function tickWaveDirector(run,dt,api){
 const w=run.wave;if(!w?.active)return;
 run._waveSpawnTimer-=dt;
 if(run._waveSpawnTimer>1e-8)return;run._waveSpawnTimer+=1.2;
 const alive=run.enemies.filter(e=>e.hp>0&&e.kind!=='boss'&&e.kind!=='heart').length;
 const count=Math.min(3+Math.floor(w.number/4),w.budget-w.spawned,Math.max(0,30-alive));
 const roster=['drowned','rhoa','goatman','ancientArcher','flameSentinel','evangelist','carrionQueen','tentacleMiscreation'].slice(0,Math.min(8,w.number));
 for(let i=0;i<count;i++){
  const a=api.random()*Math.PI*2,radius=600+api.random()*160;
  const e=spawnPoeEnemy(run,roster[Math.floor(api.random()*roster.length)],{x:run.player.x+Math.cos(a)*radius,y:run.player.y+Math.sin(a)*radius});if(!e)break;
  const n=w.spawned++;if(w.number>=3&&(n===0||w.number>=8&&n===Math.floor(w.budget/2))){e.elite=true;e.hp*=3;e.maxHp=e.hp;e.radius*=1.2;e.xp*=3;e.damage*=1.2;api.assignRareModifiers?.(e,api.random);}
 }
 if(w.number%3===0&&!w.bossSpawned&&w.spawned>=Math.min(w.budget,9)){
  const boss=['brutus','merveil','dominus','kitava'][(Math.floor(w.number/3)-1)%4];
  const e=startBossEncounter(run,boss,{x:run.player.x+320,y:run.player.y});if(e)w.bossSpawned=true;
 }
}
export function checkWaveClear(run){
 const w=run.wave;if(!w?.active||run.phase!=='playing'||run.player.hp<=0||w.spawned<w.budget||encounterBlocksClear(run)||run.enemies.some(e=>e.hp>0)||w.number%3===0&&!w.bossDefeated)return false;
 w.active=false;w.cleared=true;if(run.expedition)run.expedition.metrics.wavesCleared++;
 if(run.classState&&[2,5,8,11].includes(w.number)){run.classState.ascendancyPoints+=2;run.classState.trialsCompleted++;}
 w.offeredModifiers=w.number%3===0?['dense','fortified','empowered'].filter((_,i)=>i!==(Math.floor(w.number/3)-1)%3):[];
 if(w.number===12&&!w.endless){w.campaignWon=true;run.phase='victory';}else run.phase='intermission';
 return true;
}
export function useLifeFlask(run){
 const f=run.lifeFlask,p=run.player;
 if(run.mode!=='waves'||run.phase!=='playing'||p.hp<=0||p.hp>=p.maxHp||f.charges<1||f.remaining>1e-8)return false;
 f.charges--;f.remaining=2;f.recoveryTotal=p.maxHp*({1:.3,2:.4,3:.5}[run.equipment.lifeFlask?.tier]||.3);f.recoveryRemaining=f.recoveryTotal;return true;
}
export function dash(run,input={}){
 const p=run.player,s=run.dash;if(run.mode!=='waves'||run.phase!=='playing'||p.hp<=0||s.charges<1)return false;
 let x=Number.isFinite(input.x)?input.x:0,y=Number.isFinite(input.y)?input.y:0;let length=Math.hypot(x,y);if(!length){x=p.facingX||1;y=p.facingY||0;length=Math.hypot(x,y);}p.x+=x/length*160;p.y+=y/length*160;p.facingX=x/length;p.facingY=y/length;s.charges--;if(!s.rechargeRemaining)s.rechargeRemaining=3;s.invulnerable=.18;p.invulnerable=Math.max(p.invulnerable,.18);return true;
}
export function activateShrine(run,id){
 if(run.mode!=='waves'||run.phase!=='playing'||run.player.hp<=0)return false;
 const s=run.shrines.find(s=>!s.used&&(id===undefined||id===s.id)&&d(s,run.player)<=65);if(!s)return false;s.used=true;run.shrineBuff={type:s.type,remaining:20};return true;
}
export function tickRunSystems(run,dt){
 const p=run.player,f=run.lifeFlask,s=run.dash;
 s.invulnerable=Math.max(0,s.invulnerable-dt);
 if(s.charges<s.maxCharges){s.rechargeRemaining=Math.max(0,s.rechargeRemaining-dt);if(s.rechargeRemaining<=1e-8){s.charges++;s.rechargeRemaining=s.charges<s.maxCharges?3:0;}}
 if(p.hp>0&&f.remaining>0){const elapsed=Math.min(dt,f.remaining),gain=Math.min(f.recoveryRemaining,f.recoveryTotal/2*elapsed);p.hp=Math.min(p.maxHp,p.hp+gain);f.recoveryRemaining=Math.max(0,f.recoveryRemaining-gain);f.remaining=Math.max(0,f.remaining-elapsed);if(f.remaining<1e-8){f.remaining=0;f.recoveryRemaining=0;}}
 if(run.shrineBuff){run.shrineBuff.remaining-=dt;if(run.shrineBuff.remaining<=0)run.shrineBuff=null;}
 run.chargePickups=(run.chargePickups||[]).filter(drop=>{if(d(drop,p)>40)return true;f.charges=Math.min(f.maxCharges,f.charges+drop.charges);return false;});
}
export function resolveLoot(run,action,{replacement,refresh}={}){
 if(run.mode!=='waves'||run.phase!=='loot'||!run.pendingItem||!['equip','inventory','leave'].includes(action)||run.player.hp<=0)return false;
 const item=run.pendingItem;
 if(action==='equip'){
  if(!Object.hasOwn(run.equipment,item.slot))return fail(run,'Неизвестный слот предмета.');
  const replaced=replacement(run,item);if(!canEquipCharm(run,item,replaced.slot))return fail(run,'Этот тип charm уже надет.');const displaced=replaced.items;if(run.inventory.length+displaced.length>60)return fail(run,'Недостаточно места для снятой экипировки.');
  for(const old of displaced){run.inventory.push(old.item);run.equipment[old.slot]=null;}if(item.charm)item.slot=replaced.slot;run.equipment[item.slot]=item;refresh?.(run,item.slot);
 }else if(action==='inventory'){if(run.inventory.length>=60)return fail(run,'Инвентарь полон (60/60).');run.inventory.push(item);}
 else run.loot.push({...run._pendingDrop,x:run._pendingDrop?.x??run.player.x,y:run._pendingDrop?.y??run.player.y,item,pickupAt:run.time+1.5});
 if(action!=='leave')discoverItem(run,item);
 run.pendingItem=null;run._pendingDrop=null;run.phase=run._lootResumePhase||'playing';run._lootResumePhase=null;return ok(run);
}
export function equipInventory(run,itemId,{replacement,refresh}={}){
 if(!mutable(run))return false;const index=run.inventory.findIndex(i=>i.id===itemId);if(index<0)return fail(run,'Предмет не найден.');const item=run.inventory[index];if(!Object.hasOwn(run.equipment,item.slot))return false;
 const replaced=replacement(run,item);if(!canEquipCharm(run,item,replaced.slot))return fail(run,'Этот тип charm уже надет.');const displaced=replaced.items;if(run.inventory.length-1+displaced.length>60)return fail(run,'Недостаточно места для снятой экипировки.');
 run.inventory.splice(index,1);for(const old of displaced){run.equipment[old.slot]=null;run.inventory.push(old.item);}if(item.charm)item.slot=replaced.slot;run.equipment[item.slot]=item;discoverItem(run,item);refresh?.(run,item.slot);return ok(run);
}
export function unequipItem(run,slot,{refresh}={}){if(!mutable(run)||!run.equipment[slot])return false;if(run.inventory.length>=60)return fail(run,'Инвентарь полон (60/60).');run.inventory.push(run.equipment[slot]);run.equipment[slot]=null;refresh?.(run,slot);return ok(run);}
export function dropInventory(run,itemId){if(!mutable(run))return false;const i=run.inventory.findIndex(item=>item.id===itemId);if(i<0)return false;const [item]=run.inventory.splice(i,1);run.loot.push({x:run.player.x+35,y:run.player.y,item,pickupAt:run.time+1.5});return ok(run);}

export function equipCharm(run,itemId,index,hooks={}){
 if(!mutable(run)||!Number.isInteger(index)||index<0||index>2)return fail(run,'Выберите charm-слот 1–3.');
 const i=run.inventory.findIndex(item=>item.id===itemId),item=run.inventory[i],slot='charm'+(index+1);if(!item?.charm||!canEquipCharm(run,item,slot))return fail(run,'Предмет не charm или этот тип уже надет.');
 const old=run.equipment[slot];if(run.inventory.length-1+(old?1:0)>60)return fail(run,'Инвентарь полон.');run.inventory.splice(i,1);if(old)run.inventory.push(old);item.slot=slot;run.equipment[slot]=item;hooks.refresh?.(run,slot);return ok(run);
}
