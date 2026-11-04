// The arena is open world space: the map is a moving window, never a fictional wall or level outline.
export function minimapScene(run, range = 800) {
  const player=run.player;
  const project=unit=>{const x=.5+(unit.x-player.x)/(range*2),y=.5+(unit.y-player.y)/(range*2);return {x:Math.max(.03,Math.min(.97,x)),y:Math.max(.03,Math.min(.97,y)),offscreen:x<0||x>1||y<0||y>1};};
  const markers=[{kind:'player',...project(player)}];
  for(const enemy of run.enemies||[]) if(enemy.hp>0&&(enemy.kind==='boss'||enemy.kind==='heart'||enemy.elite)) markers.push({kind:enemy.kind==='boss'||enemy.kind==='heart'?'boss':'elite',...project(enemy)});
  for(const drop of run.loot||[]) if(drop.item)markers.push({kind:'loot',...project(drop)});
  for(const shrine of run.shrines||[])if(!shrine.used&&!shrine.consumed)markers.push({kind:'shrine',...project(shrine)});
  const encounter=run.expedition?.encounter;if(encounter&&encounter.state!=='complete')markers.push({kind:encounter.kind,...project(encounter)});
  for(const pickup of run.expedition?.pickups||[])markers.push({kind:'resource',...project(pickup)});
  return {range,markers,terrain:(run.terrain||[]).filter(unit=>Math.abs(unit.x-player.x)<=range&&Math.abs(unit.y-player.y)<=range).map(unit=>({...project(unit),radius:(unit.radius||24)/(range*2)}))};
}
export function drawMinimap(canvas,run,expanded=false){
  const size=expanded?420:160,dpr=Math.min(2,globalThis.devicePixelRatio||1);
  if(canvas.width!==size*dpr){canvas.width=canvas.height=size*dpr;}
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,size,size);
  c.fillStyle=expanded?'#0a1214df':'#0a1214bf';c.fillRect(0,0,size,size);
  const scene=minimapScene(run,expanded?1800:800);
  c.strokeStyle='#c2b78a18';c.lineWidth=1;
  // Grid intersections are anchored in real world coordinates, so scrolling communicates movement.
  const unit=size/(scene.range*2),spacing=200*unit;
  const offsetX=((scene.range-run.player.x)*unit%spacing+spacing)%spacing,offsetY=((scene.range-run.player.y)*unit%spacing+spacing)%spacing;
  c.beginPath();for(let x=offsetX;x<size;x+=spacing){c.moveTo(x,0);c.lineTo(x,size);}for(let y=offsetY;y<size;y+=spacing){c.moveTo(0,y);c.lineTo(size,y);}c.stroke();
  c.strokeStyle='#83938c66';for(const node of scene.terrain){c.beginPath();c.arc(node.x*size,node.y*size,Math.max(2,node.radius*size),0,Math.PI*2);c.stroke();}
  const colors={player:'#e0f5e0',boss:'#f17970',elite:'#f5c778',loot:'#d2a5ff',shrine:'#7be8cb',strongbox:'#efc788',breach:'#d691f5',resource:'#b4bb91'};
  for(const marker of scene.markers){c.fillStyle=colors[marker.kind];const x=marker.x*size,y=marker.y*size,r=marker.kind==='player'?4:marker.kind==='boss'?5:marker.kind==='resource'?1.5:2.5;c.beginPath();if(marker.kind==='loot'||marker.kind==='strongbox'){c.rect(x-2,y-2,4,4);}else{c.arc(x,y,r,0,Math.PI*2);}c.fill();if(marker.kind==='breach'){c.strokeStyle=colors.breach;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.stroke();}if(marker.offscreen){c.strokeStyle=colors[marker.kind];c.strokeRect(x-5,y-5,10,10);}}
  c.font='10px sans-serif';c.fillStyle='#b8c3b5';c.fillText(`${Math.round(run.player.x)}, ${Math.round(run.player.y)} · ±${scene.range}`,7,size-7);
}
