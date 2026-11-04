import { equipLoot, equipInventory, resolveLoot, ACTIVE_SKILLS, lootReplacement, skillStats, stats } from './core.mjs';
import { classSummary } from './classes.mjs';
import { itemMetadata, RUNES } from './relics-items.mjs';

export const SLOT_NAMES = Object.freeze({lifeFlask:'ЛЕЧЕБНЫЙ ФЛАКОН',weapon:'ОРУЖИЕ',body:'ДОСПЕХ',flask:'ФЛАКОН',belt:'ПОЯС',ring:'КОЛЬЦО',helmet:'ШЛЕМ',shield:'ЩИТ',offhand:'ВТОРОЕ ОРУЖИЕ',quiver:'КОЛЧАН',amulet:'АМУЛЕТ',gloves:'ПЕРЧАТКИ',boots:'САПОГИ',charm1:'ТАЛИСМАН 1',charm2:'ТАЛИСМАН 2',charm3:'ТАЛИСМАН 3'});
const ART = Object.freeze({
  'Aegis Aurora':'aegis-aurora', "Saffell's Frame":'saffells-frame', "Inpulsa's Broken Heart":'inpulsas-broken-heart', "Daresso's Defiance":'daressos-defiance',
  'Crown of Eyes':'crown-of-eyes','Yoke of Suffering':'yoke-of-suffering','Eye of Innocence':'eye-of-innocence',"Berek's Respite":'bereks-respite',
  Obliteration:'obliteration','Terminus Est':'terminus-est',"Asenath's Gentle Touch":'asenaths-gentle-touch',"Ralakesh's Impatience":'ralakeshs-impatience',
});
const rarities={normal:'ОБЫЧНЫЙ',magic:'МАГИЧЕСКИЙ',rare:'РЕДКИЙ',unique:'УНИКАЛЬНЫЙ'};
const flavour={
  'aegis-aurora':'Блок восстанавливает энергощит. Чем выше броня, тем сильнее восстановление.',
  'saffells-frame':'Защита от чар и повышенные максимумы сопротивлений ценой невозможности блокировать атаки.',
  'inpulsas-broken-heart':'Убитые вами шокированные враги взрываются. Сам взрыв не накладывает шок.',
  'daressos-defiance':'Убийства копят заряды выносливости. Полученное попадание расходует их и дарует усиленный Боевой раж.',
  'crown-of-eyes':'Увеличения и уменьшения урона чар усиливают урон атак со 150% эффективностью.',
  'yoke-of-suffering':'Сочетай разные состояния: каждый тип усиливает получаемый целью урон.',
  'eye-of-innocence':'Каждое наложение поджога наносит вам 100 урона огнём. Наступательные бонусы требуют поджога самого героя.',
  'bereks-respite':'Поджог и шок переходят с убитых врагов на соседей, сохраняя силу и оставшееся время.',
  'obliteration':'Часть физического урона добавляется в виде хаоса. Убитые вами враги могут взрываться.',
  'terminus-est':'Критические попадания дают заряд ярости даже против босса. Двуручный меч занимает обе руки.',
  'asenaths-gentle-touch':'Проклятые трупы ослепляют соседей и превращают новые смерти рядом с ними во взрывы.',
  'ralakeshs-impatience':'Даёт преимущества максимума одного вида зарядов. Сами расходуемые заряды при этом не создаются.',
};
const signed=(value,suffix='')=>`${value>0?'+':''}${value}${suffix}`;
const percent=value=>signed(Math.round(value*100),'%');
const modLabels={damage:v=>`${percent(v)} к урону`,cooldown:v=>`${percent(v)} сокращения перезарядки`,speed:v=>`${percent(v)} скорости`,maxHp:v=>`${signed(Math.round(v))} здоровья`,regen:v=>`${signed(Number(v.toFixed(1)))} здоровья/с`,pickup:v=>`${signed(Math.round(v))} радиуса подбора`,projectiles:v=>`${signed(v)} снарядов`,area:v=>`${percent(v)} радиуса умений`,damageReduction:v=>`${percent(v)} снижения входящего урона`,armour:v=>`${signed(Math.round(v))} брони`,evasion:v=>`${signed(Math.round(v))} уклонения`,energyShield:v=>`${signed(Math.round(v))} энергощита`,block:v=>`${percent(v)} шанса блока атак`,spellBlock:v=>`${percent(v)} шанса блока чар`,leech:v=>`${percent(v)} урона атак похищается в виде здоровья`,poisonChance:v=>`${percent(v)} шанса отравить`,powerChargeChance:v=>`${percent(v)} шанса заряда энергии`,frenzyChargeOnKill:v=>`${percent(v)} шанса заряда ярости при убийстве`};
modLabels.physicalDamage=v=>`${percent(v)} физического урона атак`;
modLabels.spellDamage=v=>`${percent(v)} урона чар`;
Object.assign(modLabels,{
 strength:v=>`${signed(v)} силы`,dexterity:v=>`${signed(v)} ловкости`,intelligence:v=>`${signed(v)} интеллекта`,
 attackSpeed:v=>`${percent(v)} скорости атак`,projectileSpeed:v=>`${percent(v)} скорости снарядов`,
 lessPlayerDamage:v=>`${Math.round(v*100)}% меньше собственного урона (не приспешников)`,
 attackEsOnHit:v=>`${signed(v)} энергощита за попадание своей атаки`,
 itemRarity:v=>`${percent(v)} редкости добычи`,lightningDamage:v=>`${percent(v)} урона молнией`,
 flatAttackPhysicalReduction:v=>`На ${v} меньше физического урона от попаданий атак`,attackLeech:v=>`${percent(v)} урона атак похищается в виде здоровья`,
});
for(const [type,label] of [['fire','огню'],['cold','холоду'],['lightning','молнии'],['chaos','хаосу']]){
  modLabels[`${type}Resistance`]=v=>`${percent(v)} сопротивления ${label}`;
  modLabels[`max${type[0].toUpperCase()+type.slice(1)}Resistance`]=v=>`${percent(v)} максимального сопротивления ${label}`;
  modLabels[`added${type[0].toUpperCase()+type.slice(1)}`]=v=>`${signed(v)} урона ${label}`;
  modLabels[`addedSpell${type[0].toUpperCase()+type.slice(1)}`]=v=>`${signed(v)} урона ${label} чарам`;
}
export const modifierText=(key,value)=>Number.isFinite(value)?modLabels[key]?.(value)||`${key}: ${signed(value)}`:'';
const relicArt={Goldrim:0,Astramentis:1,'Quill Rain':2,Lycosidae:3,'Mjölner':4,"Death's Oath":5};

export function paintItemImage(element,item,fallback){
  element.replaceChildren();
  if(Object.hasOwn(relicArt,item?.name)){
    const frame=relicArt[item.name];element.classList.add('relic-item-art');element.style.backgroundImage=`url("${new URL('./assets/relics-items-atlas.png',import.meta.url).href}")`;element.style.backgroundPosition=`${frame%2*100}% ${Math.floor(frame/2)*50}%`;return;
  }
  const id=ART[item?.name];
  if(!id){
    if(fallback)fallback(element,item);
    else {
      const frame={Nebulis:0,'Cloak of Flame':1,'Dying Sun':2,Headhunter:4,'Death Rush':15}[item?.name];
      if(frame!==undefined){element.classList.add('painted-icon');element.style.setProperty('--art-x',`${frame%4*100/3}%`);element.style.setProperty('--art-y',`${Math.floor(frame/4)*100/3}%`);}
      else element.textContent=item?.icon||'◈';
    }
    return;
  }
  element.classList.add('unique-item-art');
  const image=document.createElement('img'); image.alt='';image.decoding='async';image.src=new URL(`./assets/uniques/${id}.png`,import.meta.url).href;element.append(image);
}

export function displayItemModifiers(item,modern=false){
 const metadata=itemMetadata(item||{}),plainMods={...metadata.baseMods};for(const {id,value}of metadata.affixes)plainMods[id]=(plainMods[id]||0)+value;
 const lines=Array.isArray(item?.sourceStats)?[...item.sourceStats]:Object.entries(plainMods).map(([key,value])=>Number.isFinite(value)?modLabels[key]?.(value):null).filter(Boolean);
 if(Array.isArray(item?.adaptedStats))lines.push(...item.adaptedStats.map(text=>`Duskbound: ${text}`));
 if(item?.adapted&&item?.sourceStats)for(const [key,value]of Object.entries(plainMods))if(modLabels[key]&&Number.isFinite(value))lines.push(`Duskbound: ${modLabels[key](value)}`);
 for(const id of metadata.runes)if(RUNES[id])lines.push(`Руна ${RUNES[id].name}: ${Object.entries(RUNES[id][item.slot==='weapon'?'weapon':'armour']).map(([k,v])=>modifierText(k,v)).join(' · ')}`);
 if(item?.charm)lines.push(`Заряды: ${Math.floor(item.charm.charges)} / ${item.charm.maxCharges} · расход ${item.charm.cost} · эффект ${item.charm.duration} с.`, 'Автоматически при подходящем состоянии; +1 заряд за убитого врага.');
 if(!modern)return [...lines];
 return lines.map(line=>line.replace(/\+([\d.]+) к максимуму маны/g,(_,n)=>`+${Number((Number(n)*.2).toFixed(2))} к максимуму энергощита (адаптация)`).replace(/Восстанавливает ([\d.]+) маны за убитого врага/g,(_,n)=>`Восстанавливает ${Number((Number(n)*.2).toFixed(2))} энергощита за убитого врага (адаптация)`).replace(/([\d.]+)% урона атак похищается в виде маны/g,'$1% урона атак похищается в виде энергощита; предел 10% ES/с (адаптация)'));
}
export function renderItemCard(target,item,{fallbackIcon,modern=false}={}){
  target.replaceChildren();target.style.setProperty('--item-color',item?.color||'#8b9a7d');
  if(!item){const empty=document.createElement('p');empty.className='empty-item';empty.textContent='Пустой слот';target.append(empty);return;}
  const icon=document.createElement('span');icon.className='item-icon';paintItemImage(icon,item,fallbackIcon);
  const rarity=document.createElement('div');rarity.className='item-rarity';rarity.textContent=`${rarities[item.rarity]||'ПРЕДМЕТ'} · ${SLOT_NAMES[item.slot]||''}${item.twoHanded?' · ДВУРУЧНОЕ':''}`;
  const title=document.createElement('h4');title.textContent=item.name;
  const description=document.createElement('p');description.textContent=item.rarity==='unique'?flavour[item.uniqueId]||item.description||'':item.slot==='lifeFlask'?`Восстанавливает ${Math.round((item.recoveryFraction || [.3,.4,.5][(item.tier||1)-1] || .3)*100)}% жизни за 2 секунды. Три применения; замена не пополняет заряды.`:item.slot==='flask'?'Бонусы действуют во время эффекта. Флакон используется автоматически.':item.rarity==='normal'?'Снаряжение изгнанника.':'';
  const mods=document.createElement('ul');
  const lines=displayItemModifiers(item,modern);
  for(const text of lines){const li=document.createElement('li');li.textContent=text;mods.append(li);}
  target.append(icon,rarity,title,description,mods);
}

// Project both sides on independent clones: opening a comparison must not equip, roll or advance the live run.
export function equipmentProjection(run,item){
  const before=structuredClone(run),after=structuredClone(run);
  let canEquip=true;
  if(run.mode==='waves'&&run.inventory?.some(entry=>entry.id===item.id)){after.phase='paused';canEquip=equipInventory(after,item.id);}
  else {after.phase='loot';after.pendingItem=structuredClone(item);if(run.mode==='waves')canEquip=resolveLoot(after,'equip');else equipLoot(after,true);}
  const read=current=>({ ...classSummary(current),speed:stats(current).speed,
    ...Object.fromEntries(Object.keys(current.mode==='waves'?ACTIVE_SKILLS:{bolt:1,orbit:1,nova:1,lightning:1,minion:1}).map(id=>[id,skillStats(current,id).damage])) });
  return {before:read(before),after:read(after),replacement:lootReplacement(run,item),canEquip,error:after.actionError};
}

export function renderEquipmentDelta(target,run,item){
  target.replaceChildren();const {before,after,canEquip,error}=equipmentProjection(run,item);
  const title=document.createElement('strong');title.textContent='СРАЗУ ПОСЛЕ ЭКИПИРОВКИ';target.append(title);
  const list=document.createElement('div');list.className='equipment-deltas';
  const fields=[['life','Жизнь'],['mana','Мана'],['energyShield','Энергощит'],['armour','Броня'],['evasion','Уклонение'],['accuracy','Меткость'],['speed','Скорость'],['fire','Огонь','%'],['cold','Холод','%'],['lightning','Молния','%'],['chaos','Хаос','%']];
  for(const [key,label,unit] of fields.filter(([key])=>run.mode!=='waves'||key!=='mana')){
    const previous=Math.round((before[key]||0)*(unit?100:1)),next=Math.round((after[key]||0)*(unit?100:1));
    if(previous===next)continue;
    const row=document.createElement('span');row.className=next>previous?'gain':'loss';row.textContent=`${label} ${previous}${unit||''} → ${next}${unit||''}`;list.append(row);
  }
  for(const [key,label] of Object.entries(ACTIVE_SKILLS).map(([id,def])=>[id,def.name])){
    if(!run.upgrades[key])continue;
    const a=Math.round(before[key]),b=Math.round(after[key]);if(a===b)continue;
    const row=document.createElement('span');row.className=b>a?'gain':'loss';row.textContent=`${label}: ${a} → ${b} урона`;list.append(row);
  }
  const note=document.createElement('p');note.textContent=!canEquip ? error || 'Недостаточно места в сумке для снятого снаряжения.' : list.childElementCount?'Условные эффекты срабатывают в бою, как указано в свойствах предмета.':'Постоянные характеристики не меняются. Особые эффекты указаны в свойствах предмета.';
  target.append(list,note);
}
