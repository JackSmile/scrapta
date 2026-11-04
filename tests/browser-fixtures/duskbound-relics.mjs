import {createRun,resolveLoot,equipCharm,stats} from '../../games/duskbound/core.mjs';
import {makeCharm} from '../../games/duskbound/relics-items.mjs';
import {makeUnique,UNIQUE_IDS} from '../../games/duskbound/uniques.mjs';
import {renderForge,renderCharms,renderCollection,charmSlotButtons} from '../../games/duskbound/relics-ui.mjs';
import {renderItemCard} from '../../games/duskbound/item-ui.mjs';
const $=id=>document.getElementById(id);let run;
function refresh(){
 const focus=document.activeElement?.dataset.uiFocus;
 renderForge($('forgePanel'),run,refresh);renderCharms($('charmHUD'),run);$('charmChoices').replaceChildren();
 for(const item of run.inventory.filter(i=>i.charm)){const title=document.createElement('p');title.textContent=item.name;$('charmChoices').append(title,charmSlotButtons(run,item,refresh));}
 const item=run.inventory.find(i=>i.id===101)||run.equipment.weapon;
 $('proof').textContent=`Фаза: ${run.phase} · HP ${run.player.hp} / ${run.player.maxHp} · ${item?.rarity} · явных свойств ${item?.affixes?.length||0}\nКовка: ${run.expedition.metrics.forges} · рун установлено: ${run.expedition.metrics.runesInstalled} · скорость: ${Math.round(stats(run).speed)}\nСумка: ${run.inventory.length} · найдено уников: ${run.expedition.discoveredUniqueIds.length}`;
 $('loot').hidden=run.phase!=='loot';
 renderCollection($('collectionGrid'),run.expedition.discoveredUniqueIds,UNIQUE_IDS.map((id,index)=>makeUnique(id,2000+index)));
 if(focus)[...document.querySelectorAll('[data-ui-focus]')].find(n=>n.dataset.uiFocus===focus)?.focus({preventScroll:true});
}
function reset(){
 run=createRun({mode:'waves',classId:'witch',seed:7001,startingSkill:'comet'});run.phase='paused';run.player.hp=20;
 run.inventory=[{id:101,name:'Клинок для проверки ковки',slot:'weapon',rarity:'normal',icon:'†',color:'#c1c7b0',mods:{},baseMods:{},affixes:[],runes:[null]},...['ruby','sapphire','thawing'].map((id,i)=>makeCharm(id,110+i))];
 for(const id of Object.keys(run.expedition.wallet))run.expedition.wallet[id]=8;for(const id of Object.keys(run.expedition.runes))run.expedition.runes[id]=3;
 refresh();
}
$('reset').onclick=reset;$('find').onclick=()=>{if(run.phase==='loot')return;run.pendingItem=makeUnique('goldrim',run._nextId++);run.phase='loot';renderItemCard($('found'),run.pendingItem,{modern:true});refresh();};
for(const [id,action]of [['equip','equip'],['stash','inventory'],['leave','leave']])$(id).onclick=()=>{resolveLoot(run,action);if(run.phase==='playing')run.phase='paused';refresh();};
reset();
