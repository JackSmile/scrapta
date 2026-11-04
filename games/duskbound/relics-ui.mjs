import {CURRENCIES,RUNES,CHARMS,ACTIVE_SKILLS,craftItem,socketRune,equipCharm,getRunSummary} from './core.mjs';
import {itemMetadata} from './relics-items.mjs';
import {renderItemCard,paintItemImage,SLOT_NAMES,modifierText} from './item-ui.mjs';

const el=(tag,css,text)=>{const n=document.createElement(tag);if(css)n.className=css;if(text!==undefined)n.textContent=text;return n;};
const button=(text,fn,key)=>{const n=el('button','secondary-button',text);n.type='button';n.onclick=fn;if(key)n.dataset.uiFocus=key;return n;};
export function forgeAvailability(item,currencyId,balance=0){
 if(!item||item.rarity==='unique'||item.charm||['flask','lifeFlask'].includes(item.slot))return false;
 const count=itemMetadata(item).affixes.length;
 return balance>0&&(currencyId==='transmutation'?item.rarity==='normal':currencyId==='alchemy'?['normal','magic'].includes(item.rarity):item.rarity==='rare'&&(currencyId==='chaos'?count>0:currencyId==='exalted'&&count<6));
}
export function runeDescription(item,id){
 const rune=RUNES[id];if(!rune)return '';
 return Object.entries(rune[item?.slot==='weapon'?'weapon':'armour']).map(([key,value])=>modifierText(key,value)).filter(Boolean).join(' · ');
}
export function resourceLines(run){return Object.values(CURRENCIES).map(d=>`${d.icon} ${d.name}: ${run.expedition?.wallet?.[d.id]||0}`);}
export function encounterRewardNotice(encounter){
 if(encounter?.state!=='complete'||!encounter.rewarded)return null;
 return {id:encounter.id,text:encounter.kind==='breach'?'Разлом закрыт · уникальный предмет, Chaos Orb и 3 руны на земле':'Ларец очищен · редкий предмет, Alchemy, Exalted и 2 руны на земле'};
}
let selectedId=null;
export function selectForgeItem(id){selectedId=id;}
export function renderForge(target,run,refresh){
 target.replaceChildren();
 target.append(el('h3','','КУЗНЯ И РУНЫ'),el('p','build-attributes','Валюта и руны живут до конца забега. Каждая операция расходует 1 ресурс. Числа адаптированы для Duskbound.'));
 const resources=el('div','resource-wallet');
 for(const d of Object.values(CURRENCIES)){const n=el('div','resource-token',`${d.icon} ${run.expedition?.wallet[d.id]||0}`);n.title=`${d.name} — ${d.description}`;n.append(el('small','',d.name));resources.append(n);}
 target.append(resources);
 const stash=el('p','rune-stash');stash.textContent=Object.values(RUNES).map(d=>`${d.icon} ${d.name} ×${run.expedition.runes[d.id]||0}`).join(' · ');target.append(stash);
 const mutable=run.player.hp>0&&['paused','intermission'].includes(run.phase);
 const owned=[...Object.entries(run.equipment).filter(([,i])=>i).map(([slot,item])=>({item,label:`Надето · ${SLOT_NAMES[slot]||slot}`})),...run.inventory.map(item=>({item,label:'Сумка'}))].filter(({item})=>!item.charm&&!['flask','lifeFlask'].includes(item.slot));
 const current=owned.find(({item})=>item.id===selectedId)||owned[0];selectedId=current?.item.id??null;
 const label=el('label','forge-label','Предмет для улучшения');const select=el('select','gem-select');select.dataset.uiFocus='forge-item';select.setAttribute('aria-label','Предмет для ковки и рун');
 for(const {item,label}of owned){const o=el('option','',`${label} · ${item.name}`);o.value=String(item.id);o.selected=item.id===selectedId;select.append(o);}
 select.onchange=()=>{selectedId=owned.find(({item})=>String(item.id)===select.value)?.item.id;refresh();};select.disabled=!owned.length;label.append(select);target.append(label);
 if(!current){target.append(el('p','empty-inventory','Подбери снаряжение, чтобы открыть ковку и сокеты.'));return;}
 const item=current.item,meta=itemMetadata(item),preview=el('div','forge-preview');const card=el('div','item-card compact');renderItemCard(card,item,{modern:true});preview.append(card);
 const controls=el('div','forge-controls');controls.append(el('strong','',`${meta.affixes.length} / 6 явных свойств`));
 for(const d of Object.values(CURRENCIES)){
  const b=button(`${d.icon} ${d.name} · 1`,()=>{craftItem(run,item.id,d.id);refresh();},`forge-${d.id}`);b.disabled=!mutable||!forgeAvailability(item,d.id,run.expedition?.wallet[d.id]);
  const row=el('div','forge-operation');row.append(b,el('small','',d.description));controls.append(row);
 }
 if(item.rarity==='unique')controls.append(el('p','build-attributes','Уникальные свойства сохраняются. Для этого предмета доступны только руны.'));
 for(const [index,installed]of meta.runes.entries()){
  const block=el('div','rune-socket');block.append(el('strong','',`Сокет ${index+1} · ${installed?RUNES[installed].name:'пусто'}`));
  const picker=el('select','gem-select');picker.setAttribute('aria-label',`Руна в сокет ${index+1}`);picker.dataset.uiFocus=`rune-picker-${index}`;
  const empty=el('option','','Выбрать руну…');empty.value='';picker.append(empty);
  for(const d of Object.values(RUNES)){const o=el('option','',`${d.icon} ${d.name} ×${run.expedition.runes[d.id]||0} · ${runeDescription(item,d.id)}`);o.value=d.id;o.disabled=!(run.expedition.runes[d.id]>0);picker.append(o);}
  const note=el('small','',installed?'При замене старая руна уничтожается. Извлечь её нельзя.':'Установка расходует одну руну.');
  const apply=button(installed?'Заменить руну':'Установить руну',()=>{if(picker.value){socketRune(run,item.id,picker.value,index);refresh();}},`rune-apply-${index}`);apply.disabled=true;
  picker.onchange=()=>{apply.disabled=!mutable||!picker.value;note.textContent=`${runeDescription(item,picker.value)}. ${installed?'Старая руна будет уничтожена.':'Расход: 1 руна.'}`;};
  block.append(picker,note,apply);controls.append(block);
 }
 if(!meta.runes.length)controls.append(el('p','build-attributes','У этого типа предметов нет сокетов.'));
 preview.append(controls);target.append(preview);
 const error=el('p','action-error',run.actionError||'');error.setAttribute('role','status');target.append(error);
}
export function renderCharms(target,run){
 target.replaceChildren();
 for(let index=0;index<3;index++){
  const item=run.equipment[`charm${index+1}`],c=item?.charm;
  const node=el('div',`charm-status${c?.activeUntil>run.time?' active':''}`);
  node.append(el('strong','',item?`${item.icon} ${item.name}`:`◇ Талисман ${index+1}`));
  node.append(el('small','',c?`${Math.floor(c.charges)} / ${c.maxCharges}${c.activeUntil>run.time?` · ${Math.ceil(c.activeUntil-run.time)} с`:' · авто'}`:'пусто'));target.append(node);
 }
}
export function charmSlotButtons(run,item,refresh){
 const group=el('div','inventory-actions');
 for(let i=0;i<3;i++)group.append(button(`В талисман ${i+1}`,()=>{equipCharm(run,item.id,i);refresh();},`charm-equip-${i}`));
 return group;
}
export function renderCollection(target,ids,catalog){
 const known=new Set(ids);target.replaceChildren();
 for(const item of catalog){
  const discovered=known.has(item.uniqueId),card=el('article',`collection-card${discovered?' discovered':''}`);
  if(discovered){const image=el('span','item-icon');paintItemImage(image,item);card.append(image,el('strong','',item.name),el('small','',SLOT_NAMES[item.slot]||item.slot),el('p','',item.description||'Найдено в походе.'));}
  else card.append(el('span','collection-unknown','?'),el('strong','','Неизвестная реликвия'),el('small','',SLOT_NAMES[item.slot]||item.slot));
  target.append(card);
 }
}
export function renderRunSummary(target,run){
 const data=getRunSummary(run);target.replaceChildren();
 const rows=[['Волн очищено',data.wavesCleared||0],['Событий завершено',data.events?.length||0],['Операций ковки',data.forges||0],['Рун установлено',data.runesInstalled||0]];
 const totals=el('div','summary-totals');for(const [label,value]of rows){const n=el('div','');n.append(el('strong','',value),el('small','',label));totals.append(n);}target.append(totals);
 const skills=Object.entries(data.damageBySkill||{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);const max=skills[0]?.[1]||1;
 const damage=el('div','damage-summary');damage.append(el('h3','','НАНЕСЁННЫЙ УРОН'));
 for(const [id,value]of skills){const row=el('div','damage-row');row.style.setProperty('--damage-share',`${value/max*100}%`);row.append(el('span','',ACTIVE_SKILLS[id]?.name||({'deaths-oath':"Death's Oath",mjolner:'Mjölner'}[id])||id),el('strong','',Math.round(value).toLocaleString('ru-RU')));damage.append(row);}
 if(!skills.length)damage.append(el('p','build-attributes','Попаданий по врагам ещё не было.'));target.append(damage);
 target.append(el('p','build-attributes',Object.values(CURRENCIES).map(d=>`${d.icon} ${d.name}: +${data.resourcesEarned?.[d.id]||0} / −${data.resourcesSpent?.[d.id]||0}`).join(' · ')));
 target.append(el('p','build-attributes','Урон учитывает фактически снятое здоровье врагов, без избыточного урона. Коллекция сохраняет только находки; сила персонажа начинается заново.'));
}
