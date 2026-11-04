import test from 'node:test';
import assert from 'node:assert/strict';
import {RelicVFX,drawBiome} from '../games/duskbound/relic-vfx.mjs';
function canvas(){const calls=[];const gradient={addColorStop(){}};return {calls,context:new Proxy({},{get:(_,key)=>key==='createRadialGradient'?()=>gradient:(...args)=>{for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value),`${String(key)} has invalid geometry`);calls.push([key,...args]);},set:()=>true})};}
test('reduced effects retain actual bomb, stationary orb and comet area warnings',()=>{
 const {calls,context}=canvas();const run={time:7,relicSkills:{bombs:[{x:10,y:20,radius:100,remaining:.5}],walls:[],stormOrb:{x:30,y:40,radius:220,remaining:4},ballOrbs:[{x:70,y:80,radius:90,remaining:2}],jobs:[{kind:'comet',x:50,y:60,radius:105,remaining:.4}]}};
 const vfx=new RelicVFX(context);vfx.begin(run,run.time,true,()=>true);vfx.ground();vfx.actors();
 for(const expected of [[10,20,100],[30,40,220],[50,60,105],[70,80,90]])assert.ok(calls.some(([method,x,y,r])=>method==='arc'&&x===expected[0]&&y===expected[1]&&r===expected[2]),`missing model warning ${expected}`);
});
test('presentation is repeatable at paused simulation time and does not change combat state',()=>{
 const {calls,context}=canvas();const run={time:5,relicSkills:{bombs:[],walls:[],jobs:[],ballOrbs:[{x:2,y:3,remaining:1}],stormOrb:null},expedition:{biomeId:'stormtemple',pickups:[],encounter:{kind:'breach',state:'active',x:30,y:50,elapsed:4}}};const before=structuredClone(run),vfx=new RelicVFX(context);
 vfx.begin(run,5,false,()=>true);vfx.ground();vfx.actors();drawBiome(context,run,{x:0,y:0,width:200,height:200},5,false);const first=structuredClone(calls);calls.length=0;
 vfx.ground();vfx.actors();drawBiome(context,run,{x:0,y:0,width:200,height:200},5,false);assert.deepEqual(calls,first);assert.deepEqual(run,before);
});
