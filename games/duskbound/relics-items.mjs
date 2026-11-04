// Rifts & Relics values are explicit Duskbound adaptations; source tooltips stay immutable.
export const CURRENCIES=Object.freeze(Object.fromEntries([
 ['transmutation','Orb of Transmutation','◇','Обычный → магический: 1 случайное свойство.'],['alchemy','Orb of Alchemy','◈','Обычный/магический → редкий: 4 новых свойства.'],['chaos','Chaos Orb','◉','Редкий: заменить 1 случайное свойство другим.'],['exalted','Exalted Orb','✦','Редкий: добавить 1 свойство, максимум 6.'],
].map(([id,name,icon,description])=>[id,Object.freeze({id,name,icon,description,color:'#d8bc89'})])));
export const RUNES=Object.freeze(Object.fromEntries([
 ['iron','Iron Rune','▣',{physicalDamage:.16,spellDamage:.16},{armour:40}],['desert','Desert Rune','♨',{addedFire:8,addedSpellFire:8},{fireResistance:.14}],['glacial','Glacial Rune','❄',{addedCold:8,addedSpellCold:8},{coldResistance:.14}],['storm','Storm Rune','ϟ',{addedLightning:10,addedSpellLightning:10},{lightningResistance:.14}],['body','Body Rune','♥',{leech:.01},{maxHp:25}],
].map(([id,name,icon,weapon,armour])=>[id,Object.freeze({id,name,icon,weapon,armour,color:'#a6bfcb',description:'Локальная адаптация: оружие / доспехи.'})])));
export const CHARMS=Object.freeze(Object.fromEntries([
 ['ruby','Ruby Charm','♦',20,4,'fire'],['sapphire','Sapphire Charm','◆',20,4,'cold'],['staunching','Staunching Charm','✚',30,3,'bleed'],['thawing','Thawing Charm','❅',20,3,'freeze'],
].map(([id,name,icon,cost,duration,trigger])=>[id,Object.freeze({id,name,icon,color:'#d7bc88',maxCharges:40,cost,duration,trigger,description:id==='ruby'||id==='sapphire'?`После реального ${trigger} попадания: +25% сопротивления на 4 с.`:id==='staunching'?'Снимает/предотвращает Bleed и Corrupted Blood на 3 с (локальное расширение).':'Локальная адаптация: снимает/предотвращает Freeze/Chill на 3 с.'})])));
export const AFFIX_POOL=Object.freeze({damage:[.1,.25],cooldown:[.04,.08],speed:[.03,.08],maxHp:[12,28],regen:[.2,.6],pickup:[20,40],fireResistance:[.1,.2],coldResistance:[.1,.2],lightningResistance:[.1,.2],chaosResistance:[.08,.15],armour:[25,75],evasion:[25,75],energyShield:[8,20],projectiles:[1,1]});
const armourSlots=new Set(['body','helmet','gloves','boots','shield','offhand']);
export function socketCount(item){if(item.charm||['flask','lifeFlask'].includes(item.slot))return 0;return item.slot==='weapon'?(item.twoHanded?2:1):item.slot==='body'?2:armourSlots.has(item.slot)?1:0;}
export function makeCharm(id,itemId){const def=CHARMS[id];if(!def)throw new RangeError('Unknown charm '+id);return {id:itemId,name:def.name,slot:'charm1',rarity:'magic',icon:def.icon,color:'#d7bc88',mods:{},description:def.description,charm:{id,charges:40,maxCharges:40,cost:def.cost,duration:def.duration,activeUntil:0,lastHitSerial:0}};}
export function itemMetadata(item){
 const baseMods={...(item.baseMods||{})},affixes=item.affixes?.map(a=>({...a}));
 // Legacy items have no provenance. Treat unique/local defaults as base; ordinary mods as explicit.
 if(!item.baseMods){if(item.rarity==='unique')Object.assign(baseMods,item.mods);else for(const [id,value]of Object.entries(item.mods||{}))if(!Object.hasOwn(AFFIX_POOL,id))baseMods[id]=value;}
 return {baseMods,affixes:affixes||Object.entries(item.mods||{}).filter(([id])=>item.rarity!=='unique'&&Object.hasOwn(AFFIX_POOL,id)).map(([id,value])=>({id,value})),runes:Array.from({length:socketCount(item)},(_,i)=>item.runes?.[i]||null)};
}
export function rebuildItem(item,metadata=itemMetadata(item)){
 Object.assign(item,metadata);item.mods={...item.baseMods};
 const add=mods=>{for(const [key,value]of Object.entries(mods))item.mods[key]=(item.mods[key]||0)+value;};
 for(const affix of item.affixes)add({[affix.id]:affix.value});
 for(const id of item.runes)if(RUNES[id])add(RUNES[id][item.slot==='weapon'?'weapon':'armour']);
 return item;
}
const fail=(run,error)=>{run.actionError=error;return false;};
const owned=(run,id)=>[...(run.inventory||[]),...Object.values(run.equipment)].find(i=>i?.id===id);
const mutable=run=>run.mode==='waves'&&run.player.hp>0&&['paused','intermission'].includes(run.phase);
const rng=run=>{run._rng=(Math.imul(run._rng,1664525)+1013904223)>>>0;return run._rng/4294967296;};
export function craftItem(run,itemId,currencyId,refresh){
 const item=owned(run,itemId),wallet=run.expedition?.wallet;
 if(!mutable(run)||!CURRENCIES[currencyId]||!(wallet?.[currencyId]>0)||!item||item.rarity==='unique'||item.charm||['flask','lifeFlask'].includes(item.slot))return fail(run,'Ковка доступна живому герою в паузе/между волнами для обычной экипировки.');
 const meta=itemMetadata(item),affixes=meta.affixes;
 const valid=currencyId==='transmutation'?item.rarity==='normal':currencyId==='alchemy'?['normal','magic'].includes(item.rarity):item.rarity==='rare'&&(currencyId!=='chaos'||affixes.length>0)&&(currencyId!=='exalted'||affixes.length<6);
 const available=Object.keys(AFFIX_POOL).filter(id=>!affixes.some(a=>a.id===id));
 if(!valid||(currencyId==='exalted'||currencyId==='chaos')&&!available.length)return fail(run,'Неверная редкость, предел 6 свойств или нет нового свойства.');
 if(currencyId==='alchemy')meta.affixes=[];
 const add=()=>{const pool=Object.keys(AFFIX_POOL).filter(id=>!meta.affixes.some(a=>a.id===id));const id=pool[Math.floor(rng(run)*pool.length)],[min,max]=AFFIX_POOL[id];const value=Number((min+(max-min)*rng(run)).toFixed(4));meta.affixes.push({id,value});};
 if(currencyId==='chaos'){
  const index=Math.floor(rng(run)*affixes.length),id=available[Math.floor(rng(run)*available.length)],[min,max]=AFFIX_POOL[id];meta.affixes.splice(index,1,{id,value:Number((min+(max-min)*rng(run)).toFixed(4))});
 }else for(let i=0;i<(currencyId==='alchemy'?4:1);i++)add();
 item.rarity=currencyId==='transmutation'?'magic':'rare';item.color=item.rarity==='rare'?'#ecd377':'#8faeff';rebuildItem(item,meta);wallet[currencyId]--;run.expedition.metrics.resourcesSpent[currencyId]++;run.expedition.metrics.forges++;run.actionError=null;refresh?.(run,item.slot);return true;
}
export function socketRune(run,itemId,runeId,socketIndex=0,refresh){
 const item=owned(run,itemId),stash=run.expedition?.runes;
 if(!mutable(run)||!item||!RUNES[runeId]||!(stash?.[runeId]>0)||!Number.isInteger(socketIndex)||socketIndex<0||socketIndex>=socketCount(item))return fail(run,'Нет руны, сокета или предмет недоступен.');
 const meta=itemMetadata(item);meta.runes[socketIndex]=runeId;rebuildItem(item,meta);stash[runeId]--;run.expedition.metrics.runesInstalled++;run.actionError=null;refresh?.(run,item.slot);return true;
}
export function charmTargetSlot(run,item){return ['charm1','charm2','charm3'].find(s=>!run.equipment[s])||(/^charm[123]$/.test(item?.slot)?item.slot:'charm1');}
export function canEquipCharm(run,item,slot){return !item.charm||!Object.entries(run.equipment).some(([key,i])=>key!==slot&&i?.charm?.id===item.charm.id);}
export function discoverItem(run,item){if(item?.uniqueId&&run.expedition&&!run.expedition.discoveredUniqueIds.includes(item.uniqueId))run.expedition.discoveredUniqueIds.push(item.uniqueId);}
export function charmResistance(run,type){return Object.values(run.equipment).some(i=>i?.charm?.id===(type==='fire'?'ruby':type==='cold'?'sapphire':'')&&i.charm.activeUntil>run.time)?.25:0;}
function activate(run,charm){if(!charm||charm.activeUntil>run.time||charm.charges<charm.cost)return false;charm.charges-=charm.cost;charm.activeUntil=run.time+charm.duration;return true;}
export function charmHit(run,{fire=0,cold=0}={},serial){
 if(!run.expedition||run.phase!=='playing'||run.player.hp<=0)return;
 for(const item of Object.values(run.equipment)){const c=item?.charm;if(!c||c.lastHitSerial>=serial)continue;c.lastHitSerial=serial;if(c.id==='ruby'&&fire>0||c.id==='sapphire'&&cold>0)activate(run,c);}
}
export function charmAilments(run){
 if(!run.expedition||run.player.hp<=0||run.phase!=='playing')return;
 const p=run.player,a=p.ailments||{};
 for(const item of Object.values(run.equipment)){const c=item?.charm;if(!c)continue;
  if(c.id==='staunching'&&(c.activeUntil>run.time||a.bleed?.until>run.time||a.corruptedBlood?.until>run.time||p.corruptedBlood?.stacks>0||(p.corruptedBlood?.length||0)>0)){if(c.activeUntil>run.time||activate(run,c)){delete a.bleed;delete a.corruptedBlood;delete p.corruptedBlood;}}
  if(c.id==='thawing'&&(c.activeUntil>run.time||a.freeze?.until>run.time||a.chill?.until>run.time||p.chillUntil>run.time)){if(c.activeUntil>run.time||activate(run,c)){delete a.freeze;delete a.chill;p.chillUntil=0;}}
 }
}
export function charmPrevents(run,id){return Object.values(run.equipment).some(i=>i?.charm?.id===id&&i.charm.activeUntil>run.time);}
