import {rawGear} from './uniques.mjs';
import {classActor,classSkillModifiers,classStats} from './classes.mjs';
import {enemyTargetable} from './encounters.mjs';

export function afterRelicAttackHit(run,first,context,api){
 if(run.mode!=='waves'||run.player.hp<=0||classActor(context).kind!=='player'||!context.isAttack||context.isDot||context.secondary||context.triggered||!rawGear(run,'mjolner')||run.time-(run.expedition.lastMjolnerAt??-1e9)<.25-1e-8)return;
 // Reserve the cooldown before entering the hit pipeline, so embedded spells cannot recurse.
 run.expedition.lastMjolnerAt=run.time;
 const skill=classSkillModifiers(run,'arc',{damage:20*(1+rawGear(run,'damage')+(run.upgrades.might||0)*.2),cooldown:1,area:1,radius:0,projectiles:1,damageType:'lightning',isAttack:false,critChance:0,critMultiplier:1.5,skillId:'mjolner',actor:{kind:'player',ownerId:'player'}});
 let current=first.hp>0?first:api.nearest(first,300),from=run.player;const seen=new Set();
 for(let i=0;current&&i<4;i++){
  api.damageEnemy(current,skill.damage,{...skill,type:'lightning',skillId:'mjolner',triggered:true,chained:i>0,critical:false});
  run.effects.push({kind:'relicSkill',skillId:'mjolner',variant:'bolt',x:from.x,y:from.y,targetX:current.x,targetY:current.y,radius:0,color:'#c5b9ff',life:.3,maxLife:.3});
  seen.add(current.id);from=current;current=api.nearest(from,300,seen);
 }
}
export function tickRelicUniques(run,dt,api){
 if(run.mode!=='waves'||run.player.hp<=0)return;
 if(rawGear(run,'deathsOath')){
 const s=classStats(run),damage=22*(1+rawGear(run,'damage')+(run.upgrades.might||0)*.2+(s.m.damage||0)+(s.m.areaDamage||0)+rawGear(run,'areaDamage')+rawGear(run,'chaosDamage'))*(1-rawGear(run,'lessPlayerDamage'));
 const radius=120*Math.sqrt(1+(s.m.area||0)+rawGear(run,'area'));
 for(const enemy of run.enemies)if(enemyTargetable(enemy)&&Math.hypot(enemy.x-run.player.x,enemy.y-run.player.y)<=radius+enemy.radius)api.damageEnemy(enemy,damage*dt,{type:'chaos',isDot:true,skillId:'deaths-oath',actor:{kind:'player',ownerId:'player'},origin:{x:run.player.x,y:run.player.y}});
 }
 // An applied drawback survives unequip; only the aura requires the item to remain equipped.
 // Include the last fractional frame, independent of the binary representation of run.time.
 const selfElapsed=Math.max(0,Math.min(dt,(run.expedition.deathOathUntil||0)-(run.time-dt)));
 if(selfElapsed>0)api.damagePlayer(run.player.maxHp*.02*selfElapsed,{type:'chaos',hit:false,selfHit:true});
}
