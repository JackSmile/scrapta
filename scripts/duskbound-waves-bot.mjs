// Reproducible model smoke: real public actions and established visible-warning/pursuit policy. Not a balance oracle.
import * as core from '../games/duskbound/core.mjs';
import * as classes from '../games/duskbound/classes.mjs';
import {smokeInput,takeSmokeLoot} from './duskbound-bot-policy.mjs';
import {pathToFileURL} from 'node:url';
export function simulate({classId='witch',startingSkill,ascendancyId,seed=2304,duration=120}={}){
 const run=core.createRun({mode:'waves',classId,startingSkill,seed});let turns=0;const handledAsc=new Set();
 const peak={enemies:0,hazards:0,projectiles:0,effects:0,jobs:0,grounds:0,bombs:0,walls:0,ballOrbs:0,relicJobs:0};
 while(run.time<duration&&!['dead','victory','won'].includes(run.phase)&&turns++<Math.ceil(duration*50)+1000){
  if(run.phase==='upgrade'){
   const choice=[startingSkill||classes.CLASSES.find(c=>c.id===classId)?.weapon,'might','haste','vitality','regen','bolt','nova','minion','lightning','orbit'].find(id=>run.offered.includes(id))||run.offered[0];
   core.chooseUpgrade(run,choice,core.supportTargets(run,choice)[0]);continue;
  }
  if(run.phase==='loot'){core.resolveLoot(run,takeSmokeLoot(run)?'equip':'inventory');if(run.phase==='loot')core.resolveLoot(run,'leave');continue;}
  if(run.phase==='ascendancy'){
   const asc=ascendancyId||classes.getAscendancies(classId)[0]?.id;
   if(!run.classState.ascendancyId)classes.chooseAscendancy(run,asc);
   const node=classes.getNotables(asc,run).find(n=>n.pointCost<=run.classState.ascendancyPoints&&!run.classState.allocatedNodeIds.includes(n.id));
   if(node)classes.chooseAscendancyNode(run,node.id);
   if(run.phase==='ascendancy')classes.finishAscendancy(run);
   continue;
  }
  if(run.phase==='intermission'){
   if(run.classState.ascendancyPoints){
    // Bot policy bookkeeping is kept outside the simulation by the local handled set.
    if(!handledAsc.has(run.wave.number)){handledAsc.add(run.wave.number);classes.openAscendancy(run);if(run.phase==='ascendancy')continue;}
   }
   core.nextWave(run);continue;
  }
  if(run.player.hp<run.player.maxHp*.55)core.useLifeFlask(run);
  if(run.classState.passivePoints)classes.allocateAttribute(run,'strength');
  const input=smokeInput(run);
  const target=run.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-run.player.x,a.y-run.player.y)-Math.hypot(b.x-run.player.x,b.y-run.player.y))[0];
  if(target&&Math.hypot(target.x-run.player.x,target.y-run.player.y)<target.radius+run.player.radius+3)core.dash(run,{x:run.player.x-target.x,y:run.player.y-target.y});
  core.activateShrine(run);core.tick(run,.05,input);
  for(const [name,array]of [['bombs',run.relicSkills.bombs],['walls',run.relicSkills.walls],['ballOrbs',run.relicSkills.ballOrbs],['relicJobs',run.relicSkills.jobs]])peak[name]=Math.max(peak[name],array.length);
  for(const value of [run.player.hp,run.player.maxHp,run.player.x,run.player.y,run.player.energyShield,...Object.values(run.expedition.wallet),...Object.values(run.expedition.runes)])if(!Number.isFinite(value))throw new Error('Non-finite smoke state');
  if(run.enemies.filter(e=>e.hp>0&&!['boss','heart'].includes(e.kind)).length>180||run.hazards.length>64||run.projectiles.length>500||run.effects.length>250||run.relicSkills.bombs.length>3||run.relicSkills.walls.length>3||run.relicSkills.ballOrbs.length>12||run.relicSkills.jobs.length>64)throw new Error('Smoke entity cap exceeded');
  peak.enemies=Math.max(peak.enemies,run.enemies.length);peak.hazards=Math.max(peak.hazards,run.hazards.length);peak.projectiles=Math.max(peak.projectiles,run.projectiles.length);peak.effects=Math.max(peak.effects,run.effects.length);peak.jobs=Math.max(peak.jobs,run.skillJobs?.length||0);peak.grounds=Math.max(peak.grounds,run.skillGrounds?.length||0);
 }
 return {classId,startingSkill:startingSkill||classes.CLASSES.find(c=>c.id===classId)?.weapon,ascendancyRequested:ascendancyId||null,ascendancy:run.classState.ascendancyId,allocated:run.classState.allocatedNodeIds,time:+run.time.toFixed(2),phase:run.phase,wave:run.wave.number,kills:run.kills,level:run.level,hp:+run.player.hp.toFixed(2),maxHp:run.player.maxHp,peak,turnGuardReached:turns>=Math.ceil(duration*50)+1000};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const duration=Number(process.argv.find(a=>a.startsWith('--duration='))?.split('=')[1]||120);
 const cases=process.argv.includes('--ascendancies')?classes.CLASSES.flatMap(c=>classes.getAscendancies(c.id).map(a=>({classId:c.id,ascendancyId:a.id}))):Object.keys(core.ACTIVE_SKILLS).map(startingSkill=>({startingSkill}));
 console.log(JSON.stringify({kind:process.argv.includes('--ascendancies')?'21-ascendancy-play-paths':'26-starter-smoke',duration,seed:2304,cases:cases.map(c=>simulate({...c,duration}))},null,2));
}
