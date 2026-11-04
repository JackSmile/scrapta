import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../games/duskbound/core.mjs';
import {CLASSES,classStats,classHit,classTick,classIncomingDamage,refreshClassResources,getNotables,getAscendancies} from '../games/duskbound/classes.mjs';
const make=(opts={})=>core.createRun({mode:'waves',classId:'witch',seed:123,...opts});
const near=(run,x=60,y=0)=>{const e={id:run._nextId++,kind:'fixture',x,y,hp:100000,maxHp:100000,radius:18,speed:0,damage:0,xp:1,evasion:0,accuracy:0,telegraph:0};run.enemies.push(e);return e;};
const step=(run,n=1)=>{for(let i=0;i<n;i++){core.tick(run,.05);if(run.phase==='upgrade')core.chooseUpgrade(run,run.offered.find(id=>core.UPGRADES[id]?.type!=='support')||run.offered[0],core.supportTargets(run,run.offered[0])[0]);}};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('modern registry exposes 20 active/22 support gems with tags and independent rank limits',()=>{
 assert.equal(Object.keys(core.ACTIVE_SKILLS||{}).length,20);assert.equal(Object.keys(core.SUPPORT_GEMS||{}).length,22);
 for(const s of Object.values(core.ACTIVE_SKILLS)){assert.equal(s.max,6);assert.ok(s.tags.length);assert.ok(s.description);}
 for(const s of Object.values(core.SUPPORT_GEMS)){assert.equal(s.max,3);assert.ok(s.compatible.length);}
 assert.ok(!core.compatibleSupports('nova').some(s=>['added_fire','echo','critical'].includes(s.id)));
 assert.ok(!core.compatibleSupports('cyclone').some(s=>s.id==='multistrike'));
 assert.ok(core.compatibleSupports('flicker').some(s=>s.id==='multistrike'));
});
test('every class may select any rank-one starter with no additional default skill',()=>{
 for(const c of CLASSES)for(const id of ['arc','minion','toxic']){const r=make({classId:c.id,startingSkill:id});assert.equal(r.mode,'waves');assert.deepEqual(r.activeSkills,[id]);assert.equal(r.upgrades[id],1);assert.equal(Object.keys(r.upgrades).filter(k=>core.ACTIVE_SKILLS[k]).length,1);assert.equal(r.player.mana,0);assert.equal(r.player.maxMana,0);}
 assert.deepEqual(make({startingSkill:'missing'}).activeSkills,['bolt']);
});
test('learned skills and supports survive four-slot activation and five-link rewiring',()=>{
 const r=make();r.phase='paused';for(const id of ['orbit','nova','arc','knives'])r.upgrades[id]=1;
 assert.equal(core.setActiveSkill(r,'orbit',1),true);assert.equal(core.setActiveSkill(r,'nova',2),true);assert.equal(core.setActiveSkill(r,'arc',3),true);assert.equal(core.setActiveSkill(r,'knives',4),false);
 assert.equal(core.setActiveSkill(r,'knives',0),true);assert.equal(r.upgrades.bolt,1);assert.equal(core.setActiveSkill(r,'knives',2),false);
 for(const id of ['added_fire','added_lightning','pierce','chain','critical','returning'])r.supportLibrary[id]=2;
 for(const id of ['added_fire','added_lightning','pierce','chain','critical'])assert.equal(core.linkSupport(r,'knives',id),true);
 assert.equal(core.linkSupport(r,'knives','returning'),false);assert.equal(core.linkSupport(r,'nova','added_fire'),false);
 assert.equal(core.linkSupport(r,'arc','chain'),true);assert.equal(r.links.knives.chain,undefined);assert.equal(r.links.arc.chain,2);assert.equal(r.supportLibrary.chain,2);
 assert.equal(core.unlinkSupport(r,'arc','chain'),true);assert.equal(r.supportLibrary.chain,2);
 r.phase='playing';assert.equal(core.setActiveSkill(r,'bolt',0),false);assert.equal(core.linkSupport(r,'arc','chain'),false);
});
test('every starter actually damages targets and emits attributable simulation events',()=>{
 for(const id of ['bolt','orbit','nova','lightning','minion','knives','brand','cyclone','trap','slam','spirits','drain','flicker','arc','spark','fireball','iceNova','strike','toxic','bladefall']){
  const r=make({startingSkill:id});r.wave.spawned=r.wave.budget;const e=near(r,id==='orbit'?64:50);step(r,100);assert.ok(e.hp<e.maxHp,id+' did no damage');assert.ok(r._skillCasts?.[id]>0,id+' has no simulation cast');
 }
});
test('new skills retain typed hit, dot and actor semantics and support alterations',()=>{
 const r=make({startingSkill:'fireball'});const base=core.skillStats(r,'fireball');assert.equal(base.damageType,'fire');assert.equal(base.isAttack,false);
 r.links.fireball={area:2,volley:1,echo:1,fire_pen:2,controlled:1};const linked=core.skillStats(r,'fireball');assert.ok(linked.area>base.area);assert.ok(linked.projectiles>base.projectiles);assert.ok(linked.repeats>0);assert.ok(linked.penetration.fire>0);assert.ok(linked.critChance<base.critChance);
 assert.equal(core.skillStats(make({startingSkill:'cyclone'}),'cyclone').isAttack,true);assert.equal(core.skillStats(make({startingSkill:'toxic'}),'toxic').damageType,'chaos');
});
test('wave one is finite with capped live packs, clear pauses, and next-wave is explicit',()=>{
 const r=make();r.upgrades={};r.activeSkills=[];r.player.invulnerable=100000;for(let i=0;i<1000;i++)core.tick(r,.05);
 assert.equal(r.wave.number,1);assert.equal(r.wave.budget,18);assert.equal(r.wave.spawned,18);assert.equal(r.enemies.filter(e=>e.hp>0).length,18);
 for(const e of r.enemies)e.hp=0;core.tick(r,.05);assert.equal(r.phase,'intermission');const before=r.time;core.tick(r,.05);assert.equal(r.time,before);
 assert.equal(core.nextWave(r),true);assert.equal(r.wave.number,2);assert.equal(r.wave.budget,24);assert.equal(r.phase,'playing');assert.equal(core.nextWave(r),false);assert.equal(r.shrines.length,1);
});
test('campaign checkpoint survives ticks; explicit endless keeps inventory and repeats bosses',()=>{
 const r=make();r.wave.number=12;r.wave.spawned=r.wave.budget;r.wave.bossSpawned=true;r.wave.bossDefeated=true;r.inventory.push({id:'kept',slot:'ring',mods:{}});core.tick(r,.05);
 assert.equal(r.phase,'victory');assert.equal(r.wave.campaignWon,true);const clock=r.time;core.tick(r,.05);assert.equal(r.time,clock);assert.equal(core.nextWave(r),false);
 assert.equal(core.continueEndless(r),true);assert.equal(r.wave.number,13);assert.equal(r.wave.endless,true);assert.equal(r.inventory[0].id,'kept');
 const f=make();f.phase='victory';f.wave.campaignWon=true;assert.equal(core.finishRun(f),true);assert.equal(f.phase,'won');
});
test('loot pauses all simulation; leave retains stable ownership and repickup delay',()=>{
 const r=make();const item={id:'loot-one',slot:'ring',name:'Ring',mods:{}};r.loot.push({x:0,y:0,item});core.tick(r,.05);assert.equal(r.phase,'loot');assert.equal(r.pendingItem.id,item.id);
 const snap=JSON.stringify(r);core.tick(r,.05);assert.equal(JSON.stringify(r),snap);assert.equal(core.resolveLoot(r,'leave'),true);assert.equal(r.pendingItem,null);assert.equal(r.loot[0].item.id,item.id);core.tick(r,.05);assert.notEqual(r.phase,'loot');
});
test('full bag two-hand equip failure is atomic; inventory operations preserve every item',()=>{
 const r=make();r.phase='loot';r.pendingItem={id:'twohand',slot:'weapon',twoHanded:true,mods:{}};r.equipment.weapon={id:'old-w',slot:'weapon',mods:{}};r.equipment.shield={id:'old-s',slot:'shield',mods:{}};r.inventory=Array.from({length:59},(_,i)=>({id:'i'+i,slot:'ring',mods:{}}));
 const snap=JSON.stringify({equipment:r.equipment,inventory:r.inventory,pendingItem:r.pendingItem});assert.equal(core.resolveLoot(r,'equip'),false);assert.equal(JSON.stringify({equipment:r.equipment,inventory:r.inventory,pendingItem:r.pendingItem}),snap);
 r.inventory.pop();assert.equal(core.resolveLoot(r,'equip'),true);assert.equal(r.inventory.length,60);assert.equal(r.equipment.shield,null);assert.equal(r.equipment.weapon.id,'twohand');
 r.phase='paused';assert.equal(core.unequipItem(r,'weapon'),false);assert.equal(core.dropInventory(r,'i0'),true);assert.equal(core.unequipItem(r,'weapon'),true);assert.equal(r.inventory.length,60);assert.equal(core.equipInventory(r,'twohand'),true);assert.equal(r.inventory.length,59);r.phase='playing';assert.equal(core.dropInventory(r,'i1'),false);
});
test('life flask has three doses and recovers exactly thirty percent over two active seconds',()=>{
 const r=make();r.wave.spawned=r.wave.budget;near(r,500);r.player.hp=r.player.maxHp*.1;r.upgrades={};r.activeSkills=[];r._bonuses.regen=0;const max=r.player.maxHp;
 assert.equal(core.useLifeFlask(r),true);assert.equal(core.useLifeFlask(r),false);assert.equal(r.lifeFlask.charges,2);r.phase='paused';const left=r.lifeFlask.remaining;core.tick(r,.05);assert.equal(r.lifeFlask.remaining,left);r.phase='playing';step(r,40);close(r.lifeFlask.remaining,0);close(r.lifeFlask.recoveryRemaining,0);assert.ok(r.player.hp>=max*.4);assert.ok(r.player.hp<max*.42);
 r.player.hp=r.player.maxHp;assert.equal(core.useLifeFlask(r),false);r.player.hp=0;assert.equal(core.useLifeFlask(r),false);
});
test('dash moves exactly 160, finite charges recharge only playing, invulnerability expires',()=>{
 const r=make();assert.equal(core.dash(r,{x:3,y:4}),true);close(r.player.x,96);close(r.player.y,128);assert.equal(r.dash.charges,1);assert.equal(core.dash(r,{x:1,y:0}),true);assert.equal(core.dash(r,{x:1,y:0}),false);
 r.phase='paused';step(r,100);assert.equal(r.dash.charges,0);r.phase='playing';r.wave.spawned=r.wave.budget;near(r,1000);step(r,60);assert.equal(r.dash.charges,1);assert.equal(r.dash.invulnerable,0);r.player.hp=0;assert.equal(core.dash(r),false);
});
test('shrine requires proximity; modifiers apply once to next wave; trial points use waves',()=>{
 const r=make();r.phase='intermission';r.wave.number=3;r.wave.cleared=true;r.wave.offeredModifiers=['dense','fortified'];assert.equal(core.nextWave(r,'dense'),true);assert.equal(r.wave.budget,45);assert.equal(r.wave.modifier,'dense');
 r.shrines=[{id:'s',x:100,y:0,type:'damage',used:false}];assert.equal(core.activateShrine(r,'s'),false);r.player.x=100;assert.equal(core.activateShrine(r,'s'),true);assert.equal(core.activateShrine(r,'s'),false);assert.equal(r.shrineBuff.type,'damage');
 const t=make();t.wave.number=2;t.wave.spawned=t.wave.budget;core.tick(t,.05);assert.equal(t.classState.ascendancyPoints,2);assert.equal(t.classState.trialsCompleted,1);
});
test('modern mana conversions are explicit across all21 ascendancies and original stats remain source',()=>{
 let count=0;for(const c of CLASSES)for(const asc of getAscendancies(c.id)){count++;const r=make({classId:c.id});r.classState.ascendancyId=asc.id;r.classState.allocatedTreeNodeIds.push(...asc.nodeIds);refreshClassResources(r);assert.equal(classStats(r).mana,0);assert.equal(classStats(r).maxMana,0);core.tick(r,.05);assert.equal(r.player.mana,0);assert.equal(r.classState.combat.manaLeech,undefined);for(const n of getNotables(asc.id,r))assert.ok(core.getAdaptedNotableStats(r,n).every(s=>!/(?<![a-z])mana|мана|маны/i.test(s)));}assert.equal(count,21);
 const r=make({classId:'templar'});r.equipment.body={id:'es',slot:'body',mods:{energyShield:100,mana:50}};r.classState.allocatedTreeNodeIds.push('922');refreshClassResources(r);assert.ok(classStats(r).energyShield>140);r.player.energyShield=0;assert.ok(classIncomingDamage(r,100,{type:'chaos',hit:false})>=100);
});
test('life leech total is20percent/s; instant instance cap occurs before30percent split',()=>{
 const r=make({classId:'marauder'});r.player.maxHp=100;r.player.hp=1;r.classState.combat.leech=Array.from({length:100},()=>({remaining:10,rate:2}));r.classState.combat.lastHit=r.time;classTick(r,1);close(r.player.hp,21);
 const b=make({classId:'marauder'});b.classState.allocatedTreeNodeIds.push('29630');b.equipment.weapon={id:'leech',slot:'weapon',mods:{leech:.01}};b.player.maxHp=66;b.player.hp=1;classHit(b,near(b),10000,{type:'physical',critical:false,random:()=>0});close(b.player.hp,2.98);close(b.classState.combat.leech[0].remaining,4.62);close(b.classState.combat.leech[0].rate,1.32);
});
test('modern regen and instant recovery are capped; no recovery resurrects',()=>{
 const r=make();r.player.hp=1;r._bonuses.regen=10000;r.wave.spawned=r.wave.budget;near(r,500);const hp=r.player.hp;core.tick(r,.05);close(r.player.hp-hp,r.player.maxHp*.08*.05);
 r.player.hp=0;core.tick(r,.05);assert.equal(r.player.hp,0);assert.equal(r.phase,'dead');
});

test('all support gems change a compatible skill observable stat and reject incompatible assignment',()=>{
 for(const [id,support] of Object.entries(core.SUPPORT_GEMS)){
  const skill=support.compatible[0],r=make({startingSkill:skill});r.phase='paused';r._stationary=1;r.supportLibrary[id]=1;const base=core.skillStats(r,skill);assert.equal(core.linkSupport(r,skill,id),true,id);const boosted=core.skillStats(r,skill);assert.notDeepEqual(boosted,base,id+' is inert');
  const invalid=Object.keys(core.ACTIVE_SKILLS).find(s=>!support.compatible.includes(s));if(invalid){r.upgrades[invalid]=1;assert.equal(core.linkSupport(r,invalid,id),false,id+' accepted invalid');}
 }
});
test('penetration is hit-only and elemental focus suppresses class-forced elemental ailments',()=>{
 const r=make({startingSkill:'fireball'}),enemy=near(r);enemy.resistances={fire:.5};
 close(classHit(r,enemy,100,{type:'fire',critical:false,random:()=>1,penetration:{fire:.2}}),70);
 close(classHit(r,enemy,100,{type:'fire',isDot:true,penetration:{fire:.2}}),50);
 r.classState.allocatedTreeNodeIds.push('53123','27038','40810');classHit(r,enemy,100,{type:'fire',noElementalAilments:true,critical:true,random:()=>0});assert.ok(!(enemy.igniteUntil>0));assert.ok(!(enemy.shockUntil>0));assert.ok(!(enemy.chill>0));
});
test('hit-only supports never increase native Essence Drain DoT',()=>{
 const r=make({startingSkill:'drain'});const base=core.skillStats(r,'drain');r.links.drain={added_fire:3,added_lightning:3,controlled:3};const linked=core.skillStats(r,'drain');assert.ok(linked.damage>base.damage);close(linked.dotDamage,base.dotDamage);
});
test('expanded skills respect targetability and proximity shield for hits while ground DoT bypasses it',()=>{
 for(const id of ['knives','brand','cyclone','trap','slam','spirits','drain','flicker','arc','spark','fireball','iceNova','strike','toxic','bladefall']){
  const r=make({startingSkill:id});r.wave.spawned=r.wave.budget;const target=near(r,60);target.invulnerable=true;step(r,50);assert.equal(target.hp,target.maxHp,id+' damaged invulnerable');assert.ok(!r._skillCasts?.[id],id+' chose untargetable');
 }
});
test('brand explodes once after buildup; trap has delayed hit and lingering fire; bladefall falls in five rows',()=>{
 const b=make({startingSkill:'brand'});b.wave.spawned=b.wave.budget;const e=near(b);step(b,1);const hp=e.hp;step(b,10);assert.equal(e.hp,hp);step(b,12);assert.ok(e.hp<hp);assert.equal(b._skillCasts.brand,1);assert.ok(b.effects.some(e=>e.variant==='brandBurst'));
 const t=make({startingSkill:'trap'});t.wave.spawned=t.wave.budget;const te=near(t);step(t,3);assert.equal(te.hp,te.maxHp);step(t,3);assert.ok(te.hp<te.maxHp);assert.ok(t.skillGrounds.length>0);
 const f=make({startingSkill:'bladefall'});f.wave.spawned=f.wave.budget;near(f);step(f,1);assert.equal(f.skillJobs.filter(j=>j.kind==='bladefall').length,5);step(f,20);assert.equal(f.skillJobs.length,0);
});
test('distinct skill actors retain kill and damage attribution for minions versus DoT',()=>{
 const r=make({startingSkill:'spirits'});r.wave.spawned=r.wave.budget;const target=near(r);target.hp=1;step(r,40);assert.equal(target.killActor?.kind,'minion');assert.equal(target.killActor?.ownerId,'player');assert.equal(target.killCause,'hit');
 const t=make({startingSkill:'toxic'});t.wave.spawned=t.wave.budget;const te=near(t);te.hp=1;step(t,40);assert.equal(te.killActor?.kind,'player');assert.equal(te.killCause,'dot');
});
test('a full ordinary campaign grants exactly eight ascendancy points and checkpoint only once',()=>{
 const r=make();r.activeSkills=[];r.upgrades={};
 for(let wave=1;wave<=12;wave++){
  assert.equal(r.wave.number,wave);r.wave.spawned=r.wave.budget;r.wave.bossSpawned=wave%3===0;r.wave.bossDefeated=wave%3===0;core.tick(r,.05);
  assert.equal(r.phase,wave===12?'victory':'intermission');if(wave<12)assert.equal(core.nextWave(r),true);
 }
 assert.equal(r.classState.ascendancyPoints,8);assert.equal(r.classState.trialsCompleted,4);assert.equal(core.continueEndless(r),true);r.wave.spawned=r.wave.budget;core.tick(r,.05);assert.equal(r.wave.campaignWon,true);assert.equal(r.classState.ascendancyPoints,8);
});
test('director does not clear while adds or invulnerable heart/body remain and never time-wins',()=>{
 const r=make();r.wave.spawned=r.wave.budget;r.wave.number=3;r.wave.bossDefeated=true;r.enemies.push({id:99,kind:'heart',x:999,y:999,hp:1,maxHp:1,radius:10,invulnerable:true});r.time=1000;core.tick(r,.05);assert.equal(r.phase,'playing');r.enemies[0].hp=0;core.tick(r,.05);assert.equal(r.phase,'intermission');assert.notEqual(r.phase,'won');
});
test('inventory store full failure and repeated pending actions cannot duplicate ownership',()=>{
 const r=make();r.phase='loot';r.pendingItem={id:'pending',slot:'ring',mods:{}};r.inventory=Array.from({length:60},(_,i)=>({id:i,slot:'ring',mods:{}}));const item=r.pendingItem;assert.equal(core.resolveLoot(r,'inventory'),false);assert.equal(r.pendingItem,item);assert.equal(r.phase,'loot');assert.equal(core.resolveLoot(r,'nonsense'),false);assert.equal(r.pendingItem,item);assert.equal(core.resolveLoot(r,'leave'),true);assert.equal(core.resolveLoot(r,'leave'),false);assert.equal(r.loot.filter(x=>x.item.id==='pending').length,1);
});
test('modern loot preserves more than twelve ground items; utility and life flasks remain separate',()=>{
 const r=make();r.wave.spawned=r.wave.budget;for(let i=0;i<20;i++){const e=near(r,100+i*2);e.hp=0;e.elite=true;}core.tick(r,.05);assert.equal(r.loot.length,20);const utility=r.equipment.flask;r.lifeFlask.charges=1;r.phase='loot';r.pendingItem={id:'flask2',slot:'lifeFlask',tier:3,mods:{}};assert.equal(core.resolveLoot(r,'equip'),true);assert.equal(r.lifeFlask.charges,1);assert.equal(r.equipment.flask,utility);r.player.hp=1;assert.equal(core.useLifeFlask(r),true);close(r.lifeFlask.recoveryTotal,r.player.maxHp*.5);
});
test('regen+leech combined ceiling and rolling instant HP/ES recovery budgets are enforced',()=>{
 const r=make();r.player.hp=1;r._bonuses.regen=10000;r.wave.spawned=r.wave.budget;near(r,500);r.classState.combat.leech=Array.from({length:100},()=>({remaining:10,rate:r.player.maxHp*.02}));core.tick(r,.05);close(r.player.hp-1,r.player.maxHp*.25*.05);
 const b=make({classId:'marauder'});b.player.hp=1;b.classState.allocatedTreeNodeIds.push('29630');b.equipment.weapon={id:'leech',slot:'weapon',mods:{leech:1}};const enemy=near(b);for(let i=0;i<30;i++)classHit(b,enemy,10000,{type:'physical',critical:false,random:()=>0});close(b.player.hp-1,b.player.maxHp*.1);
 const es=make({classId:'templar'});es.equipment.body={id:'es',slot:'body',mods:{energyShield:100,armour:10000,aegisRecovery:1,block:1}};refreshClassResources(es);es.player.energyShield=0;for(let i=0;i<10;i++){es.classState.combat.blockUntil=0;classIncomingDamage(es,10,{type:'physical',random:()=>0});}close(es.player.energyShield,es.player.maxEnergyShield*.1);
});
test('life flask and dash respect all modal/terminal phases, no zero-distance or invalid-input escape',()=>{
 const r=make();r.player.hp=1;for(const phase of ['paused','loot','upgrade','ascendancy','intermission','victory','won','dead']){r.phase=phase;const snapshot=JSON.stringify({dash:r.dash,flask:r.lifeFlask,player:r.player});assert.equal(core.dash(r,{x:999999,y:1}),false);assert.equal(core.useLifeFlask(r),false);assert.equal(JSON.stringify({dash:r.dash,flask:r.lifeFlask,player:r.player}),snapshot);}
 r.phase='playing';assert.equal(core.dash(r,{x:NaN,y:Infinity}),true);close(Math.hypot(r.player.x,r.player.y),160);
});

test('echo on persistent Blade Vortex adds a blade rather than silently dropping its repeated cast',()=>{
 const r=make({startingSkill:'orbit'});const before=core.skillStats(r,'orbit');r.links.orbit={echo:1};const after=core.skillStats(r,'orbit');assert.equal(after.projectiles,before.projectiles+1);
});
test('ascendancy menu opens and returns to intermission without starting the wave',async()=>{
 const {openAscendancy,finishAscendancy}=await import('../games/duskbound/classes.mjs');const r=make();r.wave.spawned=r.wave.budget;r.wave.number=2;core.tick(r,.05);assert.equal(r.phase,'intermission');openAscendancy(r);assert.equal(r.phase,'ascendancy');finishAscendancy(r);assert.equal(r.phase,'intermission');
});
test('unlearned skills never cast from malformed activation, and repeated casts are bounded',()=>{
 const r=make({startingSkill:'fireball'});r.wave.spawned=r.wave.budget;near(r,50);r.links.fireball={echo:3,unleash:3};step(r,30);assert.ok(r._skillCasts.fireball<=4);assert.ok(r.skillJobs.length<=3);r.upgrades={};r.activeSkills=['slam'];step(r,30);assert.equal(r._skillCasts.slam,undefined);
});

test('native Fire Trap ground scales with spell damage and shrine without hit support leakage',()=>{
 const r=make({startingSkill:'trap'});r.wave.spawned=r.wave.budget;near(r);step(r,6);const base=r.skillGrounds[0].damage;
 const s=make({startingSkill:'trap'});s.wave.spawned=s.wave.budget;s._bonuses.damage=1;s.links.trap={added_fire:3,controlled:3};near(s);step(s,6);assert.ok(s.skillGrounds[0].damage>base*1.8);
});
test('reallocating ascendancy cannot recreate stored starter gear or reserve an absent resource',async()=>{
 const {chooseAscendancy,chooseAscendancyNode}=await import('../games/duskbound/classes.mjs');const r=make({classId:'templar'});r.phase='ascendancy';r.classState.ascendancyPoints=8;chooseAscendancy(r,'Guardian');r.phase='paused';assert.equal(core.unequipItem(r,'weapon'),true);r.phase='ascendancy';const node=getNotables('Guardian',r).find(n=>Number.isFinite(n.pointCost)&&n.pointCost<=8);chooseAscendancyNode(r,node.id);const ids=[...r.inventory,...Object.values(r.equipment).filter(Boolean)].map(i=>i.id);assert.equal(new Set(ids).size,ids.length);
});

test('endless bosses have per-encounter unique rewards; heart never rewards or refills charges',async()=>{
 const {startBossEncounter,recordEncounterKill}=await import('../games/duskbound/encounters.mjs');const r=make();r.wave.number=3;const first=startBossEncounter(r,'brutus');first.hp=0;assert.equal(recordEncounterKill(r,first).uniqueReward,true);assert.equal(recordEncounterKill(r,first).uniqueReward,false);r.enemies=[];r.wave.number=15;const again=startBossEncounter(r,'brutus');assert.ok(again);assert.notEqual(again.encounterId,first.encounterId);again.hp=0;assert.equal(recordEncounterKill(r,again).uniqueReward,true);
 const heart={id:r._nextId++,kind:'heart',bodyId:999,hp:0};r.enemies=[heart];r.lifeFlask.charges=0;const kills=r.kills;core.tick(r,.05);assert.equal(r.lifeFlask.charges,0);assert.equal(r.kills,kills);assert.equal(r.loot.length,0);
});
test('wave director starts bosses3/6/9/12/15 and its finite packs never duplicate timed spawns',()=>{
 for(const [n,boss]of [[3,'brutus'],[6,'merveil'],[9,'dominus'],[12,'kitava'],[15,'brutus']]){
  const r=make();r.wave.number=n;r.wave.budget=30;r.activeSkills=[];r.upgrades={};r.player.invulnerable=1000;
  for(let i=0;i<130;i++)core.tick(r,.05);const actual=r.enemies.filter(e=>e.kind==='boss');assert.equal(actual.length,1);assert.equal(actual[0].bossId,boss);assert.ok(r.wave.spawned<=30);assert.deepEqual(r.encounters.queue,[]);
 }
});
test('leech increased total recovery does not alter the base instance rate or duration',()=>{
 const r=make({classId:'duelist'});r.player.maxHp=100;r.player.hp=1;r.classState.combat.leech=[{remaining:10,rate:2}];
 // Slayer small node contains a source-backed total-recovery modifier; discover its exact original text.
 r.classState.allocatedTreeNodeIds.push('48904');const treeStats=classStats(r).m;assert.equal(treeStats.leechRate,.3);classTick(r,1);assert.equal(r.classState.combat.leech[0].remaining,8);close(r.player.hp,3.6);
});
test('fortified reward has more high-rarity drops, while explicit rarity is honored',()=>{
 let normal=0,fortified=0;
 for(let seed=1;seed<=600;seed++){const n=make({seed:seed*7919}),f=make({seed:seed*7919});f.wave.modifier='fortified';normal+=core.rollItem(n).rarity!=='magic';fortified+=core.rollItem(f).rarity!=='magic';assert.equal(core.rollItem(f,'magic').rarity,'magic');}
 assert.ok(fortified>normal+30,`${fortified} vs ${normal}`);
});

test('inventory replacing utility flask ends old effect and preserves charge capacity',()=>{
 const r=make();r.phase='paused';r.equipment.flask={id:'old',slot:'flask',mods:{speed:1}};r.classState.combat.flaskUntil=100;r.classState.combat.flaskCharges=99;r.inventory=[{id:'new',slot:'flask',mods:{},flask:{capacity:40,chargesUsed:10,duration:3}}];assert.equal(core.equipInventory(r,'new'),true);assert.equal(r.classState.combat.flaskUntil,0);assert.equal(r.classState.combat.flaskCharges,40);assert.equal(r.inventory[0].id,'old');
});
test('wave budget caps at120 and pause freezes live expanded effects, grounds, flask, dash and shrine',()=>{
 const r=make({startingSkill:'trap'});r.wave.number=100;r.wave.cleared=true;r.phase='intermission';assert.equal(core.nextWave(r,'normal'),true);assert.equal(r.wave.budget,120);r.wave.spawned=r.wave.budget;near(r);r.player.hp=1;core.useLifeFlask(r);core.dash(r,{x:1,y:0});r.shrineBuff={type:'damage',remaining:20};step(r,1);r.phase='paused';const snap=JSON.stringify(r);step(r,100);assert.equal(JSON.stringify(r),snap);
});
test('proximity shield blocks distant player hits but not native toxic ground DoT',()=>{
 for(const id of ['arc','toxic']){
  const r=make({startingSkill:id});r.wave.spawned=r.wave.budget;const target=near(r,300);const shield=near(r,300,10);Object.assign(shield,{poeKind:'evangelist',invulnerable:true,shieldUntil:100,shieldRadius:120});step(r,30);
  if(id==='arc')assert.equal(target.hp,target.maxHp);else assert.ok(target.hp<target.maxHp);
 }
});

test('paused gear swaps cannot create HP or ES recovery by repeatedly raising maxima',()=>{
 const r=make();r.phase='paused';r.player.hp=10;r.player.energyShield=0;r.inventory=[{id:'recovery-exploit',slot:'body',mods:{maxHp:100,energyShield:100}}];assert.equal(core.equipInventory(r,'recovery-exploit'),true);assert.equal(r.player.hp,10);assert.equal(r.player.energyShield,0);assert.equal(core.unequipItem(r,'body'),true);assert.equal(core.equipInventory(r,'recovery-exploit'),true);assert.equal(r.player.hp,10);assert.equal(r.player.energyShield,0);
});

test('Spark hits stationary ring targets86units away and scatters other seeded skittering sparks',()=>{
 const r=make({startingSkill:'spark',seed:1027});r.upgrades.spark=4;r.wave.active=false;r.terrain=[];for(let i=0;i<9;i++)near(r,Math.cos(i*Math.PI*2/9)*(i%2?156:86),Math.sin(i*Math.PI*2/9)*(i%2?156:86));const before=r.enemies.reduce((n,e)=>n+e.hp,0);step(r,240);const after=r.enemies.reduce((n,e)=>n+e.hp,0);assert.ok(after<before,'Spark cast repeatedly but missed every stationary target');
});
