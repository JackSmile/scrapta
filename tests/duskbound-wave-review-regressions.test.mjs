import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../games/duskbound/core.mjs';
import {classHit,classIncomingDamage,classStats,refreshClassResources,getAdaptedNotableStats} from '../games/duskbound/classes.mjs';
import {tickExpandedSkills} from '../games/duskbound/expanded-skills.mjs';
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} != ${expected}`);
const make=id=>{const r=core.createRun({mode:'waves',classId:'witch',startingSkill:id,seed:123});r.wave.active=false;r.terrain=[];return r;};
function target(r,x=60,y=0){const e={id:r._nextId++,kind:'fixture',x,y,hp:1e6,maxHp:1e6,radius:18,speed:0,damage:0,xp:1,evasion:0,accuracy:0,telegraph:0};r.enemies.push(e);return e;}
const hit=(r,e,skill)=>classHit(r,e,skill.damage,{...skill,type:skill.damageType,critical:false,random:()=>.5});

test('review Arc damages four distinct targets with three native chains and adds support/class chains',()=>{
 const r=make('arc'),enemies=[60,150,240,330].map(x=>target(r,x));core.tick(r,.05);assert.equal(core.skillStats(r,'arc').chain,3);for(const e of enemies){const damage=e.maxHp-e.hp;assert.ok(Math.abs(damage-37.24)<1e-7||Math.abs(damage-55.86)<1e-7);}
 r.links.arc={chain:1};r.classState.allocatedTreeNodeIds.push('61627');assert.equal(core.skillStats(r,'arc').chain,5);
 const invulnerable=make('arc');const a=target(invulnerable),b=target(invulnerable,150),c=target(invulnerable,240);b.invulnerable=true;core.tick(invulnerable,.05);assert.ok(a.hp<a.maxHp);assert.equal(b.hp,b.maxHp);assert.ok(c.hp<c.maxHp);
});
test('review SRS owns movement/lifetime/fire bites once and emits no unlearned projectile',()=>{
 const r=make('spirits'),enemy=target(r,300);enemy.resistances={fire:.5};core.tick(r,.05);const spirit=r.skillMinions[0];assert.equal(spirit.life,5);assert.equal(r.projectiles.length,0);r.activeSkills=[];
 for(let i=0;i<20;i++)core.tick(r,.05);close(spirit.life,4);assert.ok(spirit.x>200);assert.equal(r.projectiles.length,0);
 let sawBite=false;for(let i=0;i<10;i++){core.tick(r,.05);sawBite||=r.effects.some(e=>e.variant==='spiritBite');}assert.ok(enemy.hp<enemy.maxHp);close(enemy.maxHp-enemy.hp,11);assert.ok(sawBite);assert.equal(r.projectiles.length,0);
 for(let i=0;i<80;i++)core.tick(r,.05);assert.equal(r.skillMinions.length,0);
});
test('review SRS retains nearby defensive aura and action-speed inhibition without revival',()=>{
 const r=make('spirits');r.classState.allocatedTreeNodeIds.push('42264','36017');target(r,300);core.tick(r,.05);const spirit=r.skillMinions[0];r.activeSkills=[];core.tick(r,.05);assert.ok(spirit.maxEnergyShield>0);assert.ok(spirit.energyShield>0);
 const x=spirit.x;spirit.freezeUntil=100;core.tick(r,.05);close(spirit.x,x);spirit.hp=0;core.tick(r,.05);assert.equal(r.skillMinions.length,0);
});
test('review typed gear bonuses affect each new elemental hit without boosting an unrelated component',()=>{
 // Independent base gem numbers and Witch INT32→6.4% spell damage, with all criticals disabled.
 for(const [id,type,base]of [['fireball','fire',42],['trap','fire',38],['iceNova','cold',44],['arc','lightning',35],['brand','lightning',70],['spark','lightning',18],['strike','lightning',29]]){
  const r=make(id),e=target(r);e.resistances={fire:.5,cold:.5,lightning:.5};const before=hit(r,e,core.skillStats(r,id));r.equipment.ring={id:'typed',slot:'ring',mods:{[type+'Damage']:1}};const after=hit(r,e,core.skillStats(r,id));close(after-before,base*.5);
 }
 const mixed=make('fireball'),e=target(mixed);e.resistances={fire:.5,lightning:.75};mixed.equipment.ring={id:'mix',slot:'ring',mods:{addedSpellLightning:10}};const first=core.skillStats(mixed,'fireball');close(first.components.fire,44.688);close(first.components.lightning,10.64);
 mixed.equipment.ring.mods.fireDamage=1;const fire=core.skillStats(mixed,'fireball');close(fire.components.fire,86.688);close(fire.components.lightning,10.64);close(hit(mixed,e,fire)-hit(mixed,e,first),21);
 mixed.equipment.ring.mods.lightningDamage=1;const both=core.skillStats(mixed,'fireball');close(both.components.fire,86.688);close(both.components.lightning,20.64);close(hit(mixed,e,both)-hit(mixed,e,fire),2.5);
});
test('review saved typed small nodes affect matching new hits and native Fire Trap DoT',()=>{
 for(const [id,node,base]of [['fireball','9971',42],['iceNova','43242',44]]){const r=make(id),e=target(r),before=hit(r,e,core.skillStats(r,id));r.classState.allocatedTreeNodeIds.push(node);close(hit(r,e,core.skillStats(r,id))-before,base*.1);}
 const r=make('trap'),before=core.skillStats(r,'trap').dotDamage;r.equipment.ring={id:'fire',slot:'ring',mods:{fireDamage:1,addedSpellLightning:999}};close(core.skillStats(r,'trap').dotDamage-before,38*.7);
});
test('review spikes retain quarter-sized physical/fire/lightning mixture through actual resistance',()=>{
 const r=make('slam');r.links.slam={added_fire:1,added_lightning:1};r.activeSkills=[];const e=target(r,130);e.resistances={fire:.5,lightning:.75};r.skillJobs=[{kind:'slam',skillId:'slam',x:60,y:0,remaining:0,skill:core.skillStats(r,'slam')}];
 const api={damageEnemy(enemy,damage,context){enemy.hp-=classHit(r,enemy,damage,{...context,critical:false,random:()=>.5});},nearest:()=>e,skillStats:id=>core.skillStats(r,id),skillUsed(){},projectile(){}};
 tickExpandedSkills(r,.05,api);assert.deepEqual(r.skillJobs[0].skill.components,{physical:16.25,fire:3.25,lightning:3.25});const hp=e.hp;tickExpandedSkills(r,.25,api);close(hp-e.hp,16.25+3.25*.5+3.25*.25);assert.equal(r.skillJobs.length,0);
});
test('review Hierophant922 advertises retained ES bonuses and no fictitious extra hit share',()=>{
 const r=make('arc'),original=core.skillStats(r,'arc').damage;r.equipment.body={id:'es',slot:'body',mods:{energyShield:100}};r.classState.allocatedTreeNodeIds.push('922');refreshClassResources(r);assert.ok(classStats(r).energyShield>130);assert.ok(core.skillStats(r,'arc').damage>original);
 const text=getAdaptedNotableStats(r,{id:'922',stats:[]}).join(' ');assert.ok(!/10%/.test(text));assert.match(text,/не да[её]т дополнительного|без дополнительного/);for(const es of [0,10,50,100,200]){r.player.energyShield=es;close(classIncomingDamage(r,100,{type:'chaos',hit:false}),Math.max(0,100-es));close(r.player.energyShield,Math.max(0,es-100));}
});

test('review typed bonuses also scale support-added components without changing the physical main hit',()=>{
 const r=make('knives'),e=target(r);e.resistances={fire:.5};r.links.knives={added_fire:1};const base=core.skillStats(r,'knives');r.equipment.ring={id:'fire',slot:'ring',mods:{fireDamage:1}};const fire=core.skillStats(r,'knives');close(fire.components.physical,base.components.physical);close(fire.components.fire-base.components.fire,4.4);close(hit(r,e,fire)-hit(r,e,base),2.2);
 const f=make('fireball');f.links.fireball={added_lightning:1};const before=core.skillStats(f,'fireball');f.equipment.ring={id:'fire',slot:'ring',mods:{fireDamage:1}};const after=core.skillStats(f,'fireball');close(after.components.fire-before.components.fire,42);close(after.components.lightning,before.components.lightning);
});

function nativeDotPulse(id,{mods={},links={}}={}){
 const r=make(id),e=target(r);r.equipment.ring={id:'native-dot-fixture',slot:'ring',mods};r.links[id]={...links};
 for(let i=0;i<12;i++)core.tick(r,.05);const atSixTenths=e.hp;r.activeSkills=[];
 for(let i=0;i<4;i++)core.tick(r,.05);
 return {run:r,earlyLoss:e.maxHp-atSixTenths,nativeLoss:atSixTenths-e.hp,enemy:e};
}
test('review Toxic Rain native chaos DoT ignores hit additions and elemental increases through actual ticks',()=>{
 const baseline=nativeDotPulse('toxic');close(baseline.earlyLoss,9.45);close(baseline.nativeLoss,12.6);
 for(const mods of [{addedFire:100},{addedLightning:100},{addedFire:100,addedLightning:100},{fireDamage:10,coldDamage:10,lightningDamage:10,elementalDamage:10}]){
  const sample=nativeDotPulse('toxic',{mods});close(sample.earlyLoss,9.45);close(sample.nativeLoss,12.6);for(const ground of sample.run.skillGrounds)assert.equal(ground.context.type,'chaos');
 }
 const r=make('toxic');r.phase='paused';for(const id of ['added_fire','added_lightning','controlled','elemental_focus']){r.supportLibrary[id]=3;assert.equal(core.linkSupport(r,'toxic',id),false);}
 const invalidLinks=nativeDotPulse('toxic',{links:{added_fire:3,added_lightning:3,controlled:3,elemental_focus:3}});close(invalidLinks.nativeLoss,12.6);
 close(nativeDotPulse('toxic',{mods:{damage:.5}}).nativeLoss,18.9);
 close(nativeDotPulse('toxic',{links:{concentrated:1}}).nativeLoss,15.12);
});
test('review all native DoT emitters use the isolated DoT value rather than total hit damage',()=>{
 close(nativeDotPulse('trap',{mods:{fireDamage:1}}).nativeLoss,10.98048);
 // Four .05s ticks after all hit/landing events; no repeated casts occur in this window.
 for(const [id,expected,genericBonus]of [['trap',5.66048,2.66],['drain',4.17088,1.96],['toxic',12.6,6.3]]){
  const base=nativeDotPulse(id);close(base.nativeLoss,expected);
  const added=nativeDotPulse(id,{mods:{addedFire:100,addedLightning:100,addedSpellFire:100,addedSpellLightning:100}});close(added.nativeLoss,expected);
  close(nativeDotPulse(id,{mods:{damage:.5}}).nativeLoss,expected+genericBonus);
 }
});

test('final review Essence Drain Volley emits and hits with all three/seven attributable projectiles',()=>{
 for(const [rank,count,hitDamage]of [[1,3,25.3232],[3,7,18.296012]]){
  const r=make('drain');r.phase='paused';r.supportLibrary.volley=rank;assert.equal(core.linkSupport(r,'drain','volley'),true);core.setPaused(r,false);
  const enemies=[target(r,300)];for(let i=0;i<count;i++){const angle=(i-(count-1)/2)*.14;if(Math.abs(angle)<1e-9)continue;enemies.push(target(r,Math.cos(angle)*330,Math.sin(angle)*330));}
  core.tick(r,.05);assert.equal(r.projectiles.length,count);for(const shot of r.projectiles){close(shot.damage,hitDamage);assert.equal(shot.skillId,'drain');assert.equal(shot.context.applyDrain,true);assert.equal(shot.context.actor.kind,'player');assert.equal(shot.type,'chaos');}
  r.activeSkills=[];for(let i=0;i<16;i++)core.tick(r,.05);for(const e of enemies){assert.ok(e.hp<e.maxHp);assert.ok(e.essenceDrain,'a side projectile never applied native DoT');assert.equal(e.essenceDrain.context.actor.kind,'player');assert.equal(e.essenceDrain.context.type,'chaos');}
 }
 const r=make('drain');target(r,300);r.equipment.ring={id:'projectile-gear',slot:'ring',mods:{projectiles:2}};r.classState.allocatedTreeNodeIds.push('26067');core.tick(r,.05);assert.equal(r.projectiles.length,5);
});
test('final review modern Vitality grants exactly25 HP once independently of gear refresh and recovery caps',()=>{
 const r=make('arc');r.player.hp=10;r.phase='upgrade';r.offered=['vitality'];r._instantRecovery=[{time:r.time,amount:r.player.maxHp*.1}];core.chooseUpgrade(r,'vitality');assert.equal(r.player.maxHp,82);assert.equal(r.player.hp,35);assert.equal(r.upgrades.vitality,1);
 core.chooseUpgrade(r,'vitality');assert.equal(r.player.hp,35);assert.equal(r.upgrades.vitality,1);refreshClassResources(r);assert.equal(r.player.hp,35);
 const full=make('arc');full.phase='upgrade';full.offered=['vitality'];core.chooseUpgrade(full,'vitality');assert.equal(full.player.hp,full.player.maxHp);assert.equal(full.player.hp,82);
 for(const phase of ['playing','paused','loot','intermission','victory','dead']){const invalid=make('arc');invalid.phase=phase;invalid.player.hp=10;invalid.offered=['vitality'];const before=JSON.stringify(invalid);core.chooseUpgrade(invalid,'vitality');assert.equal(JSON.stringify(invalid),before);}
 const dead=make('arc');dead.player.hp=0;dead.phase='upgrade';dead.offered=['vitality'];const before=JSON.stringify(dead);core.chooseUpgrade(dead,'vitality');assert.equal(JSON.stringify(dead),before);
 const capped=make('arc');capped.upgrades.vitality=5;refreshClassResources(capped);capped.player.hp=10;capped.phase='upgrade';capped.offered=['vitality'];core.chooseUpgrade(capped,'vitality');assert.equal(capped.player.hp,10);assert.equal(capped.upgrades.vitality,5);
});
