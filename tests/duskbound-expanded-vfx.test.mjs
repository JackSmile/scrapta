import test from 'node:test';
import assert from 'node:assert/strict';
import {ExpandedVFX} from '../games/duskbound/expanded-vfx.mjs';
test('pending ground attack indicators retain actual supported damage radii in reduced effects',()=>{
 for(const [kind,radius,expected]of [['slam',110,176],['spike',35,56],['bladefall',48,76.8]]){
  const arcs=[];const c={save(){},restore(){},beginPath(){},arc(x,y,r){arcs.push(r);},stroke(){},translate(){},rotate(){},fill(){},moveTo(){},lineTo(){},closePath(){}};
  const vfx=new ExpandedVFX(c);vfx.begin({skillJobs:[{kind,x:10,y:20,remaining:.2,skill:{radius,area:1.6}}],enemies:[]},0,true,()=>true);vfx.ground();
  assert.ok(arcs.some(value=>Math.abs(value-expected)<1e-8),`${kind}: missing actual ${expected} radius; got ${arcs}`);
 }
});
