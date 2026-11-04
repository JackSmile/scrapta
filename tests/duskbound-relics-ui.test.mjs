import test from 'node:test';
import assert from 'node:assert/strict';
import {forgeAvailability,runeDescription,resourceLines} from '../games/duskbound/relics-ui.mjs';
import {displayItemModifiers} from '../games/duskbound/item-ui.mjs';

test('forge previews expose rarity and six-affix boundaries without changing an item',()=>{
 const normal={slot:'weapon',rarity:'normal',mods:{},id:7};const before=structuredClone(normal);
 assert.equal(forgeAvailability(normal,'transmutation',1),true);
 assert.equal(forgeAvailability(normal,'alchemy',1),true);
 assert.equal(forgeAvailability(normal,'chaos',1),false);
 assert.equal(forgeAvailability(normal,'transmutation',0),false);
 assert.deepEqual(normal,before);
 const full={...normal,rarity:'rare',affixes:Array.from({length:6},(_,i)=>({id:`mod${i}`,value:1}))};
 assert.equal(forgeAvailability(full,'exalted',1),false);assert.equal(forgeAvailability(full,'chaos',1),true);
 assert.equal(forgeAvailability({...normal,rarity:'unique'},'alchemy',1),false);
 assert.equal(forgeAvailability({...normal,charm:{}},'alchemy',1),false);
});
test('rune preview distinguishes weapon and armour effects and keeps source values intact',()=>{
 assert.match(runeDescription({slot:'weapon'},'desert'),/8.*огню/);
 assert.match(runeDescription({slot:'body'},'desert'),/14%.*сопротивления/);
 const item={slot:'helmet',rarity:'unique',sourceStats:['Исходное свойство'],mods:{armour:40},runes:['iron']};const before=structuredClone(item);
 assert.deepEqual(displayItemModifiers(item,true),['Исходное свойство','Руна Iron Rune: +40 брони']);assert.deepEqual(item,before);
});
test('wallet labels use actual run balances without modifying state',()=>{
 const run={expedition:{wallet:{transmutation:2,alchemy:1,chaos:0,exalted:4}}};const before=structuredClone(run);
 assert.deepEqual(resourceLines(run),['◇ Orb of Transmutation: 2','◈ Orb of Alchemy: 1','◉ Chaos Orb: 0','✦ Exalted Orb: 4']);assert.deepEqual(run,before);
});

test('map projects encounters and resources from world positions and hides resolved encounters',async()=>{
 const {minimapScene}=await import('../games/duskbound/minimap.mjs');
 const run={player:{x:100,y:-50},expedition:{encounter:{kind:'breach',state:'active',x:500,y:150},pickups:[{kind:'currency',x:-300,y:-450}]}};
 let scene=minimapScene(run,800);
 assert.deepEqual(scene.markers.find(m=>m.kind==='breach'),{kind:'breach',x:.75,y:.625,offscreen:false});
 assert.deepEqual(scene.markers.find(m=>m.kind==='resource'),{kind:'resource',x:.25,y:.25,offscreen:false});
 run.expedition.encounter.state='complete';assert.equal(minimapScene(run).markers.some(m=>m.kind==='breach'),false);
});

test('completion notice requires the actual rewarded complete state, not just zero visible guards',async()=>{
 const {encounterRewardNotice}=await import('../games/duskbound/relics-ui.mjs');
 assert.equal(encounterRewardNotice({id:'a',kind:'strongbox',state:'active',pending:0,guardIds:[]}),null);
 assert.equal(encounterRewardNotice({id:'a',kind:'strongbox',state:'complete',rewarded:false}),null);
 assert.deepEqual(encounterRewardNotice({id:'b',kind:'breach',state:'complete',rewarded:true}),{id:'b',text:'Разлом закрыт · уникальный предмет, Chaos Orb и 3 руны на земле'});
});

test('adapted unique cards disclose implemented defensive values as local stats',async()=>{
 const {makeUnique}=await import('../games/duskbound/uniques.mjs');
 assert.ok(displayItemModifiers(makeUnique('goldrim',1),true).includes('Duskbound: +40 уклонения'));
 const shield=displayItemModifiers(makeUnique('lycosidae',2),true);
 for(const line of ['Duskbound: +100 брони','Duskbound: +35 здоровья','Duskbound: +20% шанса блока атак'])assert.ok(shield.includes(line),line);
});
