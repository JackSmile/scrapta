import test from 'node:test';
import assert from 'node:assert/strict';
import {displayItemModifiers} from '../games/duskbound/item-ui.mjs';
test('modern item tooltips match flat ES, ES on-kill and capped ES leech conversions without rewriting source',()=>{
 const item={sourceStats:['+35 к максимуму маны','Восстанавливает 10 маны за убитого врага','0.3% урона атак похищается в виде маны','+70 к максимуму здоровья']};
 const source=[...item.sourceStats];
 assert.deepEqual(displayItemModifiers(item,true),['+7 к максимуму энергощита (адаптация)','Восстанавливает 2 энергощита за убитого врага (адаптация)','0.3% урона атак похищается в виде энергощита; предел 10% ES/с (адаптация)','+70 к максимуму здоровья']);
 assert.deepEqual(item.sourceStats,source);assert.deepEqual(displayItemModifiers(item,false),source);
});

import {equipmentProjection} from '../games/duskbound/item-ui.mjs';
import {createRun} from '../games/duskbound/core.mjs';
import {refreshClassResources} from '../games/duskbound/classes.mjs';
test('full bag inventory comparison includes the selected item freed slot when replacing equipment',()=>{
 const run=createRun({mode:'waves',classId:'witch',startingSkill:'arc'});run.phase='paused';run.equipment.body={id:'old',slot:'body',mods:{maxHp:10}};
 const next={id:'new',slot:'body',mods:{maxHp:100}};run.inventory=[next,...Array.from({length:59},(_,i)=>({id:'bag'+i,slot:'ring',mods:{}}))];refreshClassResources(run);
 const before=JSON.stringify(run);const projection=equipmentProjection(run,next);assert.equal(projection.before.life,67);assert.equal(projection.after.life,157);assert.equal(JSON.stringify(run),before);
});
