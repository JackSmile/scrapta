import {CURRENCIES,RUNES,BIOMES} from './core.mjs';
const TAU=Math.PI*2;
const circle=(c,x,y,r)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);};
const diamond=(c,x,y,r)=>{c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.55,y);c.lineTo(x,y+r);c.lineTo(x-r*.55,y);c.closePath();c.fill();};
export class RelicVFX{
 constructor(context){this.c=context;}
 begin(run,time,low,visible){this.run=run;this.t=time;this.low=low;this.visible=visible;}
 glow(x,y,r,color){const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
 ring(x,y,r,color,width=1){const c=this.c;c.strokeStyle=color;c.lineWidth=width;circle(c,x,y,r);c.stroke();}
 ground(){
  const c=this.c,s=this.run.relicSkills;c.save();
  for(const b of s?.bombs||[]){if(!this.visible(b))continue;const progress=1-b.remaining;this.ring(b.x,b.y,b.radius,'#a1dfff70');this.ring(b.x,b.y,b.radius*Math.max(.03,progress),'#bcefffac',2);if(!this.low)this.glow(b.x,b.y,45,'#7ad6f24d');c.fillStyle='#163e58';diamond(c,b.x,b.y-13,17);c.fillStyle='#c2f4ff';diamond(c,b.x-3,b.y-17,10);}
  for(const w of s?.walls||[]){if(!this.visible(w))continue;const dx=w.x2-w.x1,dy=w.y2-w.y1;c.strokeStyle='#ff833a47';c.lineWidth=w.width;c.lineCap='round';c.beginPath();c.moveTo(w.x1,w.y1);c.lineTo(w.x2,w.y2);c.stroke();c.strokeStyle='#ffcd878c';c.lineWidth=2;c.stroke();const count=this.low?10:26;for(let i=0;i<=count;i++){const f=i/count,x=w.x1+dx*f,y=w.y1+dy*f,h=8+(1+Math.sin(this.t*10+i*2.1))*9;c.fillStyle=i%3?'#fb8b46bd':'#fff1b4da';c.beginPath();c.moveTo(x-3,y+3);c.quadraticCurveTo(x-7,y-h*.5,x+Math.sin(this.t*9+i)*4,y-h);c.quadraticCurveTo(x+5,y-h*.4,x+3,y+3);c.fill();}}
  const orb=s?.stormOrb;if(orb&&this.visible(orb)){this.ring(orb.x,orb.y,orb.radius,'#a0a6eb44');const steps=this.low?6:12;for(let i=0;i<steps;i++){const a=i*TAU/steps+this.t*.1;c.strokeStyle='#899be66b';c.lineWidth=1;c.beginPath();c.arc(orb.x,orb.y,orb.radius-5,a,a+.08);c.stroke();}}
  for(const job of s?.jobs||[])if(job.kind==='comet'&&this.visible(job)){const f=Math.max(0,1-job.remaining/.75);this.ring(job.x,job.y,job.radius,'#b0e8ffb0',1.5);this.ring(job.x,job.y,job.radius*(.2+.8*f),'#6eb5d866');c.strokeStyle='#c8f2ff8c';c.beginPath();c.moveTo(job.x-8,job.y);c.lineTo(job.x+8,job.y);c.moveTo(job.x,job.y-8);c.lineTo(job.x,job.y+8);c.stroke();}
  this.landmarks();c.restore();
 }
 actors(){
  const c=this.c,s=this.run.relicSkills;c.save();
  const orb=s?.stormOrb;if(orb&&this.visible(orb)){const y=orb.y-30;if(!this.low)this.glow(orb.x,y,45,'#86a8ff55');this.ring(orb.x,y,15,'#cfddffdd',2);c.strokeStyle='#a0b8ff';c.lineWidth=1;for(let i=0;i<4;i++){c.beginPath();c.ellipse(orb.x,y,21,8,this.t*(i%2?1:-1)+i,0,TAU);c.stroke();}c.fillStyle='#f0f6ff';diamond(c,orb.x,y,6);}
  for(const o of s?.ballOrbs||[]){if(!this.visible(o))continue;if(Number.isFinite(o.radius))this.ring(o.x,o.y,o.radius,this.low?'#98b6e04d':'#a5bde02b');if(!this.low)this.glow(o.x,o.y,30,'#adc1ff55');this.ring(o.x,o.y,12,'#bbd0ffcc',2);c.strokeStyle='#dce7ff';c.beginPath();for(let i=0;i<=12;i++){const a=i/12*TAU,r=8+Math.sin(i*2.7+this.t*20)*4;const x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.fillStyle='#fcfcff';circle(c,o.x,o.y,3);c.fill();}
  for(const job of s?.jobs||[])if(job.kind==='comet'&&this.visible(job)){const remaining=Math.max(0,Math.min(1,job.remaining/.75)),x=job.x+remaining*28,y=job.y-remaining*220;c.strokeStyle='#a8dcff77';c.lineWidth=9;c.beginPath();c.moveTo(x+remaining*25,y-80);c.lineTo(x,y);c.stroke();c.fillStyle='#74afcf';diamond(c,x,y,19);c.fillStyle='#e2f9ff';diamond(c,x-3,y-3,11);}
  c.restore();
 }
 landmarks(){
  const c=this.c,e=this.run.expedition?.encounter;
  for(const p of this.run.expedition?.pickups||[]){if(!this.visible(p))continue;const d=(p.kind==='rune'?RUNES:CURRENCIES)[p.resourceId];if(!d)continue;c.save();c.translate(p.x,p.y);c.fillStyle='#0d1619cc';circle(c,0,0,12);c.fill();c.strokeStyle=p.kind==='rune'?'#9dd0d3':'#d1b77f';c.lineWidth=1;circle(c,0,0,11);c.stroke();c.fillStyle=c.strokeStyle;c.font='14px Georgia';c.textAlign='center';c.fillText(d.icon,0,4);if(p.amount>1){c.font='8px sans-serif';c.fillText(`×${p.amount}`,10,12);}c.restore();}
  if(!e||!this.visible(e))return;
  const complete=e.state==='complete',active=e.state==='active';c.save();c.translate(e.x,e.y);c.globalAlpha=complete?.35:1;
  if(e.kind==='strongbox'){
   this.ring(0,0,30,e.state==='warning'?'#f3a769':'#c6a87755',1.5);if(!this.low&&!complete)this.glow(0,-10,45,'#d5a85d27');c.fillStyle='#14191b';c.fillRect(-23,-11,46,29);c.fillStyle='#4a4337';c.fillRect(-22,-19,44,28);c.strokeStyle='#b6a171';c.lineWidth=2;c.strokeRect(-21,-18,42,26);c.fillStyle='#ad956a';c.fillRect(-17,-17,4,25);c.fillRect(13,-17,4,25);c.fillRect(-21,-7,42,3);c.fillStyle=complete?'#45443b':'#f3c77d';diamond(c,0,-4,7);
  }else{
   const radius=active?30+Math.min(1,(e.elapsed||0)/12)*85:36;
   this.ring(0,0,radius,'#c188e87d',1.5);if(!this.low)this.glow(0,-16,52,'#a262cc44');c.save();c.translate(0,-16);c.scale(.45,1);for(let i=0;i<3;i++){c.strokeStyle=['#793ca8','#ad73d7','#eed4ff'][i];c.lineWidth=5-i;c.beginPath();c.ellipse(0,0,23+i*5,30+i*5,Math.sin(this.t*.7)*.12,0,TAU);c.stroke();}c.restore();c.fillStyle='#dbaaf1';diamond(c,0,-14,5);
  }
  c.font='10px sans-serif';c.textAlign='center';c.fillStyle=complete?'#9fada1':'#e4d7b8';c.fillText(complete?'ЗАВЕРШЕНО':e.kind==='strongbox'?'ЛАРЕЦ · E':'РАЗЛОМ · E',0,35);c.restore();
 }
 effect(e){
  if(e.kind!=='relicSkill')return false;if(!this.visible(e))return true;
  const c=this.c,f=Math.max(0,Math.min(1,1-e.life/e.maxLife));c.save();c.globalAlpha=1-f;
  if(e.variant==='bolt'){
   c.strokeStyle='#a5beff66';c.lineWidth=6;c.beginPath();c.moveTo(e.x,e.y);c.lineTo(e.targetX,e.targetY);c.stroke();c.strokeStyle='#e1ebff';c.lineWidth=1.7;c.beginPath();const dx=e.targetX-e.x,dy=e.targetY-e.y,len=Math.hypot(dx,dy)||1;for(let i=0;i<=8;i++){const a=i/8,jitter=i&&i<8?Math.sin(i*6.7+e.x)*7:0;const x=e.x+dx*a-dy/len*jitter,y=e.y+dy*a+dx/len*jitter;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  }else if(e.variant==='impact'||e.variant==='explosion'){
   const r=e.radius*(.25+f*.8);this.ring(e.x,e.y,r,'#d8f3ff',2);if(!this.low)this.glow(e.x,e.y,r,'#73c5ee44');c.fillStyle='#c6edff';for(let i=0;i<(this.low?8:18);i++){const a=i*TAU/(this.low?8:18),x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;c.save();c.translate(x,y);c.rotate(a);diamond(c,0,0,4+(1-f)*9);c.restore();}
  }else if(e.skillId==='iceStrike'){
   const a=Math.atan2(e.targetY-e.y,e.targetX-e.x),third=e.variant==='thirdStrike';c.strokeStyle=third?'#effcff':'#8dd6fc';c.lineWidth=third?8:4;c.beginPath();c.arc(e.x,e.y,e.radius*(.65+f*.35),a-1.2+f*.5,a+.8+f*.5);c.stroke();c.lineWidth=1.5;c.strokeStyle='#d4f3ff';for(let i=0;i<(third?9:4);i++){const angle=a-1+i/(third?8:3)*2,r=e.radius*.9;c.save();c.translate(e.x+Math.cos(angle)*r,e.y+Math.sin(angle)*r);c.rotate(angle);diamond(c,0,0,third?10:6);c.restore();}
  }else{this.ring(e.x,e.y,12+f*12,e.color||'#b0d9ff',1);}
  c.restore();return true;
 }
}
// Palette is chosen by the actual wave biome. This layer is decoration, never collision geometry.
export function drawBiome(c,run,bounds,time,low){
 const id=run.expedition?.biomeId;if(!id||id==='cemetery')return;
 const def=BIOMES[id];if(!def)return;c.save();c.globalAlpha=.43;c.fillStyle=def.ground;c.fillRect(bounds.x,bounds.y,bounds.width,bounds.height);c.globalAlpha=1;
 for(let gx=Math.floor(bounds.x/200);gx<Math.ceil((bounds.x+bounds.width)/200);gx++)for(let gy=Math.floor(bounds.y/200);gy<Math.ceil((bounds.y+bounds.height)/200);gy++){
  const n=Math.sin(gx*127.1+gy*311.7)*43758.5453,seed=n-Math.floor(n),x=gx*200+seed*80,y=gy*200+(1-seed)*90;c.save();c.translate(x,y);
  if(id==='tidecrypt'){c.strokeStyle='#639eae27';c.lineWidth=2;for(let i=0;i<(low?1:3);i++){c.beginPath();c.ellipse(0,0,40+i*13,13+i*5,seed,.2+Math.sin(time*.4)*.1,5);c.stroke();}}
  else if(id==='stormtemple'){c.strokeStyle='#9a85c53d';c.lineWidth=1;c.strokeRect(-25,-25,50,50);c.rotate(Math.PI/4);c.strokeRect(-18,-18,36,36);c.fillStyle='#c9bded55';diamond(c,0,0,3);}
  else{c.strokeStyle='#c765302c';c.lineWidth=3;c.beginPath();c.moveTo(-35,-10);c.lineTo(-9,3);c.lineTo(3,-6);c.lineTo(28,11);c.stroke();if(!low){c.fillStyle='#ffae6155';c.fillRect(Math.sin(time+seed)*6,-(time*8+seed*100)%35,1.5,2);}}
  c.restore();
 }
 c.restore();
}
