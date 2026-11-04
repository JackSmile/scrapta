import {ACTIVE_SKILLS} from './gem-catalog.mjs';
import {enemyTargetable} from './encounters.mjs';
import {recordRelicCast} from './relics-expedition.mjs';
export const RELIC_BASE=Object.freeze({frostBomb:{damage:70,cooldown:2.1,radius:100,damageType:'cold'},flameWall:{damage:25,cooldown:3.2,radius:80,damageType:'fire'},stormOrb:{damage:26,cooldown:5,radius:220,chain:2,damageType:'lightning'},ballLightning:{damage:16,cooldown:1.5,radius:90,damageType:'lightning'},comet:{damage:95,cooldown:2.4,radius:105,damageType:'cold'},iceStrike:{damage:30,cooldown:.55,radius:75,damageType:'cold'}});
export function initializeRelicSkills(run){run.relicSkills={bombs:[],walls:[],stormOrb:null,ballOrbs:[],jobs:[],iceStrike:{step:0,lastCastAt:-1e9}};}
export function relicSkillBase(run,id,base){const cfg=RELIC_BASE[id];return {damage:cfg.damage*(1+Math.max(0,(run.upgrades[id]||1)-1)*.28)*base.damage/24,cooldown:cfg.cooldown*base.cooldown,radius:cfg.radius,area:base.area,projectiles:1+base.projectiles,pierce:0,chain:cfg.chain||0,critChance:.05,critMultiplier:1.5,damageType:cfg.damageType,skillId:id,isAttack:id==='iceStrike',isMinion:false,actor:{kind:'player',ownerId:'player'},increasedDamageTotal:(run.upgrades.might||0)*.2};}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const context=(skill,extra={})=>({...skill,type:skill.damageType,projectile:false,...extra});
function event(run,id,origin,target,skill,extra={}){const life=extra.life||.4;run.effects.push({kind:'relicSkill',skillId:id,variant:id,x:origin.x,y:origin.y,targetX:target.x,targetY:target.y,radius:skill.radius*skill.area,life,maxLife:life,color:ACTIVE_SKILLS[id].color,...extra});}
function blast(run,api,origin,skill){for(const e of run.enemies)if(enemyTargetable(e)&&dist(e,origin)<=skill.radius*skill.area+e.radius)api.damageEnemy(e,skill.damage,context(skill,{origin:{x:origin.x,y:origin.y}}));}
function scaled(skill,multiplier){return {...skill,damage:skill.damage*multiplier,components:skill.components&&Object.fromEntries(Object.entries(skill.components).map(([k,v])=>[k,v*multiplier])),repeats:0};}
function bolt(run,orb,api,excluded=new Set()){
 let target=api.nearest(orb,orb.radius,excluded),from=orb;const seen=new Set(excluded);let count=0;
 while(target&&count<Math.min(12,1+orb.skill.chain)){api.damageEnemy(target,orb.skill.damage,context(orb.skill,{chained:count>0,origin:{x:orb.x,y:orb.y}}));event(run,orb.skill.skillId,from,target,orb.skill,{variant:'bolt',segment:count});seen.add(target.id);count++;from=target;target=api.nearest(from,300,seen);}
 return [...seen].filter(id=>!excluded.has(id));
}
export function notifyRelicSpellCast(run,id,api,{triggered=false,repeated=false}={}){
 if(run.mode!=='waves')return;recordRelicCast(run,id);
 const orb=run.relicSkills?.stormOrb;
 if(!orb||id==='stormOrb'||triggered||repeated||!ACTIVE_SKILLS[id]?.tags.includes('spell')||ACTIVE_SKILLS[id]?.tags.includes('minion')||dist(run.player,orb)>orb.radius||run.time-(orb.lastExtraAt??-1e9)<.25-1e-8)return;
 orb.lastExtraAt=run.time;bolt(run,orb,api);
}
function cast(run,id,skill,target,api,repeated=false){
 const state=run.relicSkills,p=run.player,point={x:target.x,y:target.y},repeats=skill.repeats;
 if(id==='frostBomb'&&state.bombs.length>=3||id==='flameWall'&&state.walls.length>=3||id==='ballLightning'&&state.ballOrbs.length>=12||id==='comet'&&state.jobs.length>=64)return false;
 run._skillCasts||={};run._skillCasts[id]=(run._skillCasts[id]||0)+1;api.skillUsed(id);notifyRelicSpellCast(run,id,api,{repeated});
 if(id==='frostBomb')state.bombs.push({id:run._nextId++,skillId:id,...point,remaining:1,radius:skill.radius*skill.area,skill:{...skill}});
 else if(id==='flameWall'){
  const angle=Math.atan2(target.y-p.y,target.x-p.x)+Math.PI/2,half=80*skill.area,width=20*skill.area;
  state.walls.push({id:run._nextId++,skillId:id,...point,x1:point.x-Math.cos(angle)*half,y1:point.y-Math.sin(angle)*half,x2:point.x+Math.cos(angle)*half,y2:point.y+Math.sin(angle)*half,width,remaining:3,radius:half,skill:{...skill}});
 }else if(id==='stormOrb')state.stormOrb={id:run._nextId++,skillId:id,x:p.x,y:p.y,remaining:5,radius:skill.radius*skill.area,pulseRemaining:.7*(skill.cooldown/5),lastExtraAt:-1e9,skill:{...skill}};
 else if(id==='ballLightning'){
  const family={id:run._nextId++,cooldowns:{}};for(let i=0;i<Math.min(12-state.ballOrbs.length,skill.projectiles);i++){const angle=Math.atan2(target.y-p.y,target.x-p.x)+(i-(skill.projectiles-1)/2)*.2;state.ballOrbs.push({id:run._nextId++,familyId:family.id,family,skillId:id,x:p.x,y:p.y,vx:Math.cos(angle)*100*(skill.projectileSpeed||1),vy:Math.sin(angle)*100*(skill.projectileSpeed||1),remaining:3,radius:skill.radius*skill.area,skill:{...skill}});}
 }else if(id==='comet')state.jobs.push({id:run._nextId++,kind:'comet',skillId:id,...point,remaining:.75,radius:skill.radius*skill.area,skill:{...skill}});
 else if(id==='iceStrike'){
  if(!repeated){if(run.time-state.iceStrike.lastCastAt>3)state.iceStrike.step=0;const third=state.iceStrike.step===2;skill=scaled(skill,third?1.8:1);if(third)skill.radius*=1.35;state.iceStrike.step=(state.iceStrike.step+1)%3;state.iceStrike.lastCastAt=run.time;run._weaponTimers[id]=skill.cooldown*(third?1.35:1);}
  blast(run,api,p,skill);event(run,id,p,target,skill,{variant:repeated?'repeat':state.iceStrike.step===0?'thirdStrike':'strike',step:state.iceStrike.step});
 }
 if(id!=='iceStrike')event(run,id,p,target,skill,{variant:id==='comet'?'warning':'cast'});
 if(!repeated&&repeats)for(let i=0;i<Math.min(3,repeats)&&state.jobs.length<64;i++)state.jobs.push({id:run._nextId++,kind:'repeat',skillId:id,...point,targetId:target.id,remaining:.15*(i+1),radius:skill.radius*skill.area,skill:scaled(skill,skill.repeatMultiplier||.8)});
 return true;
}
function pointLineDistance(p,w){const dx=w.x2-w.x1,dy=w.y2-w.y1,t=Math.max(0,Math.min(1,((p.x-w.x1)*dx+(p.y-w.y1)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-w.x1-t*dx,p.y-w.y1-t*dy);}
// Called before projectile collisions; the added hit component never changes its native DoT snapshot.
export function crossFlameWalls(run,projectile,oldX,oldY){if(projectile.hostile||!run.relicSkills)return;for(const wall of run.relicSkills.walls){if(projectile.flameWallIds?.includes(wall.id))continue;const steps=Math.max(1,Math.ceil(Math.hypot(projectile.x-oldX,projectile.y-oldY)/5));let crossing=false;for(let i=0;i<=steps;i++){const t=i/steps;if(pointLineDistance({x:oldX+(projectile.x-oldX)*t,y:oldY+(projectile.y-oldY)*t},wall)<=wall.width/2+(projectile.radius||0)){crossing=true;break;}}if(!crossing)continue;(projectile.flameWallIds||=[]).push(wall.id);const ctx=projectile.context||={};ctx.components={...(ctx.components||{[ctx.type||projectile.element||'physical']:projectile.damage})};ctx.components.fire=(ctx.components.fire||0)+8;projectile.damage+=8;}}
export function tickRelicSkills(run,dt,api){
 const state=run.relicSkills;if(!state)return;
 const jobs=state.jobs;state.jobs=[];for(const job of jobs){job.remaining-=dt;if(job.remaining>1e-8){state.jobs.push(job);continue;}if(job.kind==='repeat'){const t=run.enemies.find(e=>e.id===job.targetId&&enemyTargetable(e))||api.nearest(job,650);if(t)cast(run,job.skillId,job.skill,t,api,true);}else{blast(run,api,job,job.skill);event(run,job.skillId,job,job,job.skill,{variant:'impact'});}}
 state.bombs=state.bombs.filter(b=>{for(const e of run.enemies)if(enemyTargetable(e)&&dist(e,b)<=b.radius+e.radius){if(!e.exposure||e.exposure.until<=run.time||e.exposure.amount<=.15)e.exposure={type:'cold',amount:.15,until:run.time+3};e.frostBombRegenUntil=run.time+3;}b.remaining-=dt;if(b.remaining>1e-8)return true;blast(run,api,b,b.skill);event(run,'frostBomb',b,b,b.skill,{variant:'explosion'});return false;});
 state.walls=state.walls.filter(w=>{const elapsed=Math.min(dt,w.remaining);for(const e of run.enemies)if(enemyTargetable(e)&&pointLineDistance(e,w)<=w.width/2+e.radius)api.damageEnemy(e,w.skill.dotDamage*elapsed,context(w.skill,{components:undefined,isDot:true,critChance:0,origin:{x:w.x,y:w.y}}));w.remaining-=elapsed;return w.remaining>1e-8;});
 const orb=state.stormOrb;if(orb){orb.remaining-=dt;orb.pulseRemaining-=dt;if(orb.pulseRemaining<=1e-8){bolt(run,orb,api);orb.pulseRemaining+=Math.max(.06,.7*(orb.skill.cooldown/5));}if(orb.remaining<=1e-8)state.stormOrb=null;}
 state.ballOrbs=state.ballOrbs.filter(o=>{const elapsed=Math.min(dt,o.remaining);const oldX=o.x,oldY=o.y;o.x+=o.vx*elapsed;o.y+=o.vy*elapsed;o.remaining-=elapsed;const crossing={x:o.x,y:o.y,radius:8,damage:o.skill.damage,context:{...o.skill,type:o.skill.damageType},flameWallIds:o.flameWallIds};crossFlameWalls(run,crossing,oldX,oldY);o.flameWallIds=crossing.flameWallIds;o.skill={...o.skill,damage:crossing.damage,components:crossing.context.components};const family=o.family;const candidates=run.enemies.filter(e=>enemyTargetable(e)&&dist(e,o)<=o.radius+e.radius);for(const target of candidates){if((family.cooldowns[target.id]??-Infinity)>run.time+1e-8)continue;const seen=new Set(run.enemies.filter(e=>(family.cooldowns[e.id]??-Infinity)>run.time+1e-8).map(e=>e.id));let current=target,from=o;for(let i=0;current&&i<Math.min(12,1+o.skill.chain);i++){api.damageEnemy(current,o.skill.damage,context(o.skill,{chained:i>0,projectile:true,origin:{x:o.x,y:o.y}}));event(run,'ballLightning',from,current,o.skill,{variant:'bolt',segment:i});seen.add(current.id);family.cooldowns[current.id]=run.time+.3;from=current;current=api.nearest(from,300,seen);}}
  return o.remaining>1e-8;});
 for(const id of Object.keys(RELIC_BASE)){run._weaponTimers[id]=Math.max(0,(run._weaponTimers[id]||0)-dt);if(!run.activeSkills.includes(id)||!run.upgrades[id]||run._weaponTimers[id]>1e-8)continue;const t=api.nearest(run.player,id==='iceStrike'?110:650);if(!t)continue;const skill=api.skillStats(id);run._weaponTimers[id]=skill.cooldown;if(!cast(run,id,skill,t,api))run._weaponTimers[id]=.1;}
}
