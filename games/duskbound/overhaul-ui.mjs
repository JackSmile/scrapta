import {ACTIVE_SKILLS,SUPPORT_GEMS,compatibleSupports,setActiveSkill,linkSupport,unlinkSupport,equipInventory,unequipItem,dropInventory} from './core.mjs';
import {renderItemCard,renderEquipmentDelta,paintItemImage,SLOT_NAMES} from './item-ui.mjs';
import {charmSlotButtons,selectForgeItem} from './relics-ui.mjs';

const element=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
const action=(text,handler,className='secondary-button')=>{const button=element('button',className,text);button.type='button';button.onclick=handler;return button;};
export function renderStarterPicker(target,selected,onSelect){
  target.replaceChildren(...Object.values(ACTIVE_SKILLS).map(skill=>{
    const button=action('',()=>onSelect(skill.id),'starter-card');button.dataset.skill=skill.id;button.style.setProperty('--gem-color',skill.color);button.setAttribute('aria-pressed',String(selected===skill.id));
    button.append(element('span','gem-sigil',skill.icon),element('strong','',skill.name),element('small','',skill.description));return button;
  }));
}
export function renderGemBuild(run,target,refresh){
  target.replaceChildren();
  const hint=element('p','build-attributes','4 активных умения · до 5 поддержек на каждом. Изученные камни остаются в библиотеке. Одна поддержка связана с одним умением; перенос снимает прежнюю связь. Числа и ограничения адаптированы для Duskbound.');target.append(hint);
  for(const [index,id] of run.activeSkills.entries()){
    const block=element('div','skill-link-block active-gem'),def=ACTIVE_SKILLS[id];
    block.append(element('h4','',`${index+1}. ${def.icon} ${def.name} · ${run.upgrades[id]||1}`));
    const swap=element('select','gem-select');swap.dataset.uiFocus=`skill-slot-${index}`;swap.setAttribute('aria-label',`Умение в ячейке ${index+1}`);
    for(const gem of Object.values(ACTIVE_SKILLS).filter(gem=>run.upgrades[gem.id]>0)) {const option=element('option','',gem.name);option.value=gem.id;option.selected=gem.id===id;option.disabled=run.activeSkills.includes(gem.id)&&gem.id!==id;swap.append(option);}
    swap.onchange=()=>{setActiveSkill(run,swap.value,index);refresh();};block.append(swap);
    const links=element('div','linked-supports');
    for(const [support,rank]of Object.entries(run.links[id]||{}))links.append(action(`◆ ${SUPPORT_GEMS[support].name} ${rank} ×`,()=>{unlinkSupport(run,id,support);refresh();},'support-chip'));
    links.append(element('span','empty-link',`◇ ${5-Object.keys(run.links[id]||{}).length} свободных гнёзд`));block.append(links);
    const select=element('select','gem-select');select.dataset.uiFocus=`link-slot-${index}`;select.setAttribute('aria-label',`Добавить поддержку к ${def.name}`);const placeholder=element('option','','Связать изученную поддержку…');placeholder.value='';select.append(placeholder);
    const compatible=new Set(compatibleSupports(id).map(gem=>gem.id));
    for(const [support,rank] of Object.entries(run.supportLibrary||{})){
      const gem=SUPPORT_GEMS[support];if(!rank||!gem||run.links[id]?.[support])continue;
      const option=element('option','',`${gem.name} ${rank}${compatible.has(support)?'':' · несовместим'}`);option.value=support;option.disabled=!compatible.has(support);select.append(option);
    }
    select.disabled=Object.keys(run.links[id]||{}).length>=5||select.options.length===1;
    select.onchange=()=>{if(select.value){linkSupport(run,id,select.value);refresh();}};block.append(select);
    const supportInfo=element('details','support-info');supportInfo.append(element('summary','','Совместимость и свойства поддержек'));
    for(const gem of compatibleSupports(id))supportInfo.append(element('p','',`${gem.name}: ${gem.description}`));block.append(supportInfo);target.append(block);
  }
  const library=element('div','gem-library');library.append(element('h4','','Библиотека умений'));
  for(const [id,def]of Object.entries(ACTIVE_SKILLS))if(run.upgrades[id]&&!run.activeSkills.includes(id)){
    library.append(action(`${def.name} · ${run.upgrades[id]}${run.activeSkills.length<4?' · активировать':''}`,()=>{if(run.activeSkills.length<4){setActiveSkill(run,id,run.activeSkills.length);refresh();}},'support-chip'));
  }
  if(library.childElementCount===1)library.append(element('p','build-attributes','Новые камни появятся здесь после выбора при повышении уровня.'));target.append(library);
}
let inspectedId=null;
export function renderInventory(run,{grid,inspection,title,filter,sort,error},refresh){
  const items=run.inventory||[];title.textContent=`ИНВЕНТАРЬ · ${items.length} / 60`;
  const value=filter.value,rarity={unique:3,rare:2,magic:1,normal:0};
  const filtered=items.filter(item=>value==='all'||value==='unique'&&item.rarity==='unique'||value==='weapon'&&['weapon','offhand','quiver'].includes(item.slot)||value==='armour'&&['body','helmet','gloves','boots','shield'].includes(item.slot)||value==='accessory'&&['amulet','ring','belt'].includes(item.slot)||value==='flask'&&['flask','lifeFlask'].includes(item.slot)||value==='charm'&&item.charm);
  if(sort.value==='name')filtered.sort((a,b)=>a.name.localeCompare(b.name));else if(sort.value==='rarity')filtered.sort((a,b)=>(rarity[b.rarity]||0)-(rarity[a.rarity]||0));else filtered.reverse();
  const inspect=item=>{inspectedId=item.id;refresh();};
  grid.replaceChildren(...filtered.map(item=>{const button=action('',()=>inspect(item),'inventory-cell');button.dataset.uiFocus=`item-${item.id}`;button.style.setProperty('--item-color',item.color||'#b7b08d');button.setAttribute('aria-pressed',String(item.id===inspectedId));button.setAttribute('aria-label',`${item.name} · ${SLOT_NAMES[item.slot]||item.slot}`);const icon=element('span','inventory-item-icon');paintItemImage(icon,item);button.append(icon,element('small','',item.name));return button;}));
  if(!filtered.length)grid.append(element('p','empty-inventory',items.length?'Нет вещей по выбранному фильтру.':'Сумка пуста. Подбирай снаряжение и выбирай «В инвентарь».'));
  inspection.replaceChildren();const item=items.find(item=>item.id===inspectedId);
  if(item){
    const card=element('div','item-card');renderItemCard(card,item,{modern:true});const comparison=element('div','equipment-delta');renderEquipmentDelta(comparison,run,item);
    const buttons=element('div','inventory-actions');
    buttons.append(action('Надеть',()=>{if(!equipInventory(run,item.id))error.textContent='Не удалось надеть предмет: проверь место для снятого снаряжения.';else{error.textContent='';inspectedId=null;}refresh();}));
    buttons.append(action('Выбросить на землю',()=>{if(!dropInventory(run,item.id))error.textContent='Не удалось выбросить предмет.';else{error.textContent='';inspectedId=null;}refresh();},'text-button'));
    if(!item.charm&&!['flask','lifeFlask'].includes(item.slot))buttons.append(action('Улучшить в кузне',()=>{selectForgeItem(item.id);refresh();document.getElementById('forgePanel')?.scrollIntoView({block:'start',behavior:'instant'});}));
    inspection.append(card,comparison,buttons);
    if(item.charm)inspection.append(charmSlotButtons(run,item,refresh));
  }
}
export function unequipButton(run,slot,refresh,error){
  const button=action('Снять в инвентарь',()=>{if(!unequipItem(run,slot))error.textContent='В сумке недостаточно места.';else error.textContent='';refresh();},'text-button');return button;
}
