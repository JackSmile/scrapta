import test from 'node:test';
import assert from 'node:assert/strict';
import { minimapScene } from '../games/duskbound/minimap.mjs';

test('minimap uses real relative world coordinates and distinguishes actual actors', () => {
  const run = {player:{x:100,y:-200},enemies:[{kind:'boss',hp:1,x:500,y:-200},{kind:'ghoul',elite:true,hp:1,x:100,y:200},{kind:'boss',hp:0,x:0,y:0}],loot:[{x:-300,y:-200,item:{id:1}}],shrines:[{id:1,x:100,y:-600,used:false}],terrain:[{x:300,y:0,radius:20}]};
  const scene = minimapScene(run,800);
  assert.deepEqual(scene.markers.map(({kind,x,y})=>({kind,x,y})), [
    {kind:'player',x:.5,y:.5},{kind:'boss',x:.75,y:.5},{kind:'elite',x:.5,y:.75},{kind:'loot',x:.25,y:.5},{kind:'shrine',x:.5,y:.25}
  ]);
  assert.equal(scene.terrain[0].x,.625);
  assert.equal(scene.terrain[0].y,.625);
});
test('off-map markers clamp to inset edges without implying world boundaries', () => {
  const scene=minimapScene({player:{x:0,y:0},enemies:[{kind:'boss',hp:2,x:10000,y:-10000}],loot:[],shrines:[],terrain:[]},800);
  assert.equal(scene.markers[1].x,.97);assert.equal(scene.markers[1].y,.03);assert.equal(scene.markers[1].offscreen,true);
  assert.equal(scene.range,800);
});
