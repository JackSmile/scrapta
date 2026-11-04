import {ACTIVE_SKILLS} from './gem-catalog.mjs';
import {enemyTargetable} from './encounters.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const EXPANDED_BASE=Object.freeze({knives:{damage:22,cooldown:.8,projectiles:5,damageType:'physical'},brand:{damage:70,cooldown:2.2,radius:100,damageType:'lightning'},cyclone:{damage:14,cooldown:.24,radius:78,damageType:'physical'},trap:{damage:38,cooldown:1.6,radius:84,damageType:'fire'},slam:{damage:65,cooldown:1.8,radius:110,damageType:'physical'},spirits:{damage:22,cooldown:1.3,damageType:'fire'},drain:{damage:28,cooldown:1.3,damageType:'chaos'},flicker:{damage:43,cooldown:1.05,radius:45,damageType:'physical'},arc:{damage:35,cooldown:.85,damageType:'lightning',chain:3},spark:{damage:18,cooldown:.9,projectiles:4,damageType:'lightning'},fireball:{damage:42,cooldown:1.1,radius:66,damageType:'fire'},iceNova:{damage:44,cooldown:1.2,radius:150,damageType:'cold'},strike:{damage:29,cooldown:.85,projectiles:3,damageType:'lightning'},toxic:{damage:30,cooldown:1.45,projectiles:3,radius:50,damageType:'chaos'},bladefall:{damage:23,cooldown:1.7,radius:48,damageType:'physical'}});
export function expandedSkillBase(run,id,base){
 const def=ACTIVE_SKILLS[id],cfg=EXPANDED_BASE[id],rank=run.upgrades[id]||0,minion=def.tags.includes('minion');
 return {damage:cfg.damage*(1+Math.max(0,rank-1)*.28)*(minion?1+(run.upgrades.might||0)*.2:base.damage/24),cooldown:cfg.cooldown*base.cooldown,projectiles:(cfg.projectiles||1)+(minion?0:base.projectiles),area:minion?1:base.area,radius:cfg.radius||0,pierce:0,chain:cfg.chain||0,critChance:.05,critMultiplier:1.5,damageType:cfg.damageType,skillId:id,isAttack:def.tags.includes('attack'),isMinion:minion,actor:{kind:minion?'minion':'player',ownerId:'player'},increasedDamageTotal:(run.upgrades.might||0)*.2};
}
function event(run,id,origin,target,skill,extra={}){const life=extra.life||.35;run.effects.push({kind:'expandedSkill',skillId:id,variant:id,x:origin.x,y:origin.y,targetX:target.x,targetY:target.y,radius:(skill.radius||65)*skill.area,color:ACTIVE_SKILLS[id].color,life,maxLife:life,...extra});}
function ctx(skill,extra={}){return {...skill,type:skill.damageType,projectile:false,...extra};}
function blast(run,api,origin,skill,radius=skill.radius*skill.area,multiplier=1){for(const e of run.enemies)if(enemyTargetable(e)&&dist(e,origin)<=radius+e.radius)api.damageEnemy(e,skill.damage*multiplier,ctx(skill,{origin:{x:origin.x,y:origin.y}}));}
// Every native ground DoT consumes the isolated DoT value; hit totals may contain added elements.
function ground(run,id,origin,skill,duration){const damage=Math.max(0,Number(skill.dotDamage)||0);(run.skillGrounds||=[]).push({id:run._nextId++,skillId:id,x:origin.x,y:origin.y,radius:(skill.radius||60)*skill.area,remaining:duration,damage,context:ctx(skill,{isDot:true,components:undefined,critChance:0,origin:{...origin}})});}
function queue(run,job){(run.skillJobs||=[]).push(job);}
function cast(run,id,skill,target,api,repeated=false){
 const p=run.player,origin={x:p.x,y:p.y},point={x:target.x,y:target.y};run._skillCasts||={};run._skillCasts[id]=(run._skillCasts[id]||0)+1;
 api.skillUsed(id,{repeated});event(run,id,origin,point,skill,{repeat:repeated});
 const shoot=(from,to,extra={})=>api.projectile(from,to,{damage:skill.damage,context:ctx(skill,{projectile:true}),element:skill.damageType,color:ACTIVE_SKILLS[id].color,pierce:skill.pierce,speed:480,...extra});
 if(id==='knives')for(let i=0;i<skill.projectiles;i++)shoot(p,target,{angle:(i-(skill.projectiles-1)/2)*.15});
 else if(id==='brand'){
  // Base Penance Brand: one attached energy buildup followed by one explosion.
  queue(run,{kind:'brand',skillId:id,targetId:target.id,x:target.x,y:target.y,remaining:1,energy:0,skill:{...skill}});
 }else if(id==='cyclone')blast(run,api,p,skill);
 else if(id==='trap')queue(run,{kind:'trap',skillId:id,x:target.x,y:target.y,remaining:3,armedAt:run.time+.2,skill:{...skill}});
 else if(id==='slam'){
  queue(run,{kind:'slam',skillId:id,x:target.x,y:target.y,remaining:.35,skill:{...skill}});
 }else if(id==='spirits'){
  run.skillMinions||=[];if(run.skillMinions.filter(a=>a.hp>0).length<8){const hp=50+15*(run.upgrades.spirits||1);run.skillMinions.push({id:run._nextId++,skillId:id,kind:'minion',ownerId:'player',x:p.x,y:p.y,hp,maxHp:hp,energyShield:0,maxEnergyShield:0,life:5,shotTimer:0,radius:9});}
 }else if(id==='drain'){for(let i=0;i<Math.min(30,skill.projectiles);i++)shoot(p,target,{context:ctx(skill,{projectile:true,applyDrain:true}),angle:(i-(skill.projectiles-1)/2)*.14,radius:7});}
 else if(id==='flicker'){
  // No free teleport onto an invulnerable/out-of-range body.
  p.x=target.x-(target.radius+18)*p.facingX;p.y=target.y-(target.radius+18)*p.facingY;
  api.damageEnemy(target,skill.damage,ctx(skill));event(run,id,origin,p,skill,{teleport:true});
 }else if(id==='arc'){
  let current=target,from=p;const visited=new Set();for(let i=0;i<Math.min(12,1+skill.chain)&&current;i++){api.damageEnemy(current,skill.damage,ctx(skill,{chained:i>0}));event(run,id,from,current,skill,{segment:i});visited.add(current.id);from=current;current=api.nearest(current,300,visited);}
 }else if(id==='spark')for(let i=0;i<skill.projectiles;i++)shoot(p,target,{angle:i===0?0:((api.random?.()??.5)-.5)*Math.PI*2,speed:230,radius:5,context:ctx(skill,{projectile:true,spark:true})});
 else if(id==='fireball')for(let i=0;i<skill.projectiles;i++)shoot(p,target,{angle:(i-(skill.projectiles-1)/2)*.14,splashRadius:skill.radius*skill.area,radius:9});
 else if(id==='iceNova'){blast(run,api,p,skill);for(const e of run.enemies)if(!skill.noElementalAilments&&enemyTargetable(e)&&dist(e,p)<=skill.radius*skill.area+e.radius)e.chill=Math.max(e.chill||0,1);}
 else if(id==='strike'){
  if(dist(p,target)<=100)api.damageEnemy(target,skill.damage,ctx(skill,{melee:true}));for(let i=0;i<skill.projectiles;i++)shoot(p,target,{angle:(i-(skill.projectiles-1)/2)*.22});
 }else if(id==='toxic')for(let i=0;i<Math.min(12,skill.projectiles);i++){const a=i*Math.PI*2/skill.projectiles,offset=skill.projectiles>1?30:0;queue(run,{kind:'toxic',skillId:id,x:point.x+Math.cos(a)*offset,y:point.y+Math.sin(a)*offset,remaining:.4+i*.04,skill:{...skill}});}
 else if(id==='bladefall')for(let i=0;i<5;i++){const direction=Math.atan2(point.y-p.y,point.x-p.x);queue(run,{kind:'bladefall',skillId:id,x:point.x+Math.cos(direction)*(i-2)*30,y:point.y+Math.sin(direction)*(i-2)*30,remaining:.2+i*.12,skill:{...skill}});}
 if(!repeated&&skill.repeats)for(let i=0;i<Math.min(3,skill.repeats);i++)queue(run,{kind:'repeat',skillId:id,targetId:target.id,x:point.x,y:point.y,remaining:.15*(i+1),skill:{...skill,damage:skill.damage*(skill.repeatMultiplier||.8),components:skill.components&&Object.fromEntries(Object.entries(skill.components).map(([k,v])=>[k,v*(skill.repeatMultiplier||.8)])),repeats:0}});
}
export function tickExpandedSkills(run,dt,api){
 // Persistent effects from a replaced gem finish; removing a slot prevents new casts.
 const batch=run.skillJobs||[],remaining=[];run.skillJobs=[];for(const job of batch){
  job.remaining-=dt;const target=run.enemies.find(e=>e.id===job.targetId&&enemyTargetable(e));
  if(job.kind==='brand'&&target){job.x=target.x;job.y=target.y;job.energy=Math.min(20,Math.floor((1-Math.max(0,job.remaining))*20));}
  if(job.kind==='trap'&&run.time>=job.armedAt&&run.enemies.some(e=>enemyTargetable(e)&&dist(e,job)<55)){job.remaining=0;job.triggered=true;}
  if(job.remaining>1e-8){remaining.push(job);continue;}
  if(job.kind==='repeat'){const t=target||api.nearest(job,300);if(t)cast(run,job.skillId,job.skill,t,api,true);}
  else if(job.kind==='trap'){if(job.triggered){event(run,job.skillId,job,job,job.skill,{variant:'trapBurst',life:.5});blast(run,api,job,job.skill);ground(run,'trap',job,job.skill,2.5);}}
  else if(job.kind==='toxic'){event(run,job.skillId,job,job,job.skill,{variant:'toxicPod',life:2.5});ground(run,'toxic',job,job.skill,2.5);}
  else if(job.kind==='brand'){if(target){event(run,job.skillId,job,target,job.skill,{variant:'brandBurst',energy:20,life:.5});blast(run,api,target,job.skill);}}
  else {event(run,job.skillId,job,job,job.skill,{variant:job.kind==='slam'?'slamImpact':job.kind==='spike'?'slamSpikeBurst':'bladefallImpact'});blast(run,api,job,job.skill);
   if(job.kind==='slam')for(let i=0;i<5;i++){const a=i*Math.PI*2/5;queue(run,{kind:'spike',skillId:'slam',x:job.x+Math.cos(a)*70,y:job.y+Math.sin(a)*70,remaining:.25,skill:{...job.skill,radius:35,damage:job.skill.damage*.25,components:job.skill.components&&Object.fromEntries(Object.entries(job.skill.components).map(([type,amount])=>[type,amount*.25]))}});}
  }
 }
 // Jobs created by impacts/repeats are retained after the current processing batch.
 run.skillJobs=remaining.concat(run.skillJobs);
 const grounds=[];for(const area of run.skillGrounds||[]){const elapsed=Math.min(dt,area.remaining);for(const e of run.enemies)if(enemyTargetable(e)&&dist(e,area)<=area.radius+e.radius)api.damageEnemy(e,area.damage*elapsed,area.context);area.remaining-=elapsed;if(area.remaining>1e-8)grounds.push(area);}run.skillGrounds=grounds;
 for(const e of run.enemies){const drain=e.essenceDrain;if(drain&&e.hp>0){const elapsed=Math.min(dt,drain.remaining);api.damageEnemy(e,drain.damage*elapsed,drain.context);drain.remaining-=elapsed;if(drain.remaining<=1e-8)delete e.essenceDrain;}}
 run.skillMinions=(run.skillMinions||[]).filter(a=>a.hp>0&&a.life>0);
 for(const a of run.skillMinions){a.life-=dt;if(a.life<=1e-8)continue;const buffs=api.refreshAlly?.(a)||{movementSpeed:1,actionSpeed:1,castRate:0,regen:0};a.hp=Math.min(a.maxHp,a.hp+(buffs.regen||0)*dt);const t=api.nearest(a,700);if(!t)continue;const distance=dist(a,t),move=Math.min(Math.max(0,distance-t.radius-12),240*dt*buffs.movementSpeed);if(distance){a.x+=(t.x-a.x)/distance*move;a.y+=(t.y-a.y)/distance*move;}a.shotTimer-=dt;if(dist(a,t)<=t.radius+25&&a.shotTimer<=0&&buffs.actionSpeed>0){const skill=api.skillStats('spirits',a);skill.actor={kind:'minion',id:a.id,ownerId:'player'};api.damageEnemy(t,skill.damage,ctx(skill));a.shotTimer=.5/Math.max(.001,(1+buffs.castRate)*buffs.actionSpeed);event(run,'spirits',a,t,skill,{variant:'spiritBite'});}}
 run.skillMinions=run.skillMinions.filter(a=>a.hp>0&&a.life>1e-8);
 for(const id of Object.keys(EXPANDED_BASE)){
  run._weaponTimers[id]=Math.max(0,(run._weaponTimers[id]||0)-dt);if(!run.activeSkills.includes(id)||!run.upgrades[id]||run._weaponTimers[id]>1e-8)continue;
  const range=id==='flicker'?400:id==='cyclone'?150:id==='iceNova'?230:650,target=api.nearest(run.player,range);if(!target)continue;
  const skill=api.skillStats(id);run._weaponTimers[id]=skill.cooldown;cast(run,id,skill,target,api);
 }
}
