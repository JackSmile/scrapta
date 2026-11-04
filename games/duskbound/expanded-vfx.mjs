const TAU=Math.PI*2;
const noise=(n,s=0)=>{const v=Math.sin(n*127.1+s*311.7)*43758.5453;return v-Math.floor(v);};
function stroke(c,points,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function blade(c,x,y,angle,length=24,color='#dce8d7'){c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();c.moveTo(-3,6);c.lineTo(-2,-length*.65);c.lineTo(0,-length);c.lineTo(3,-length*.5);c.lineTo(2,6);c.closePath();c.fill();stroke(c,[[0,4],[0,-length*.8]],'#ffffffbb');c.restore();}
function ring(c,x,y,r,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,Math.max(1,r),0,TAU);c.stroke();}
function jagged(c,x,y,tx,ty,seed,color='#b5dfff',width=2){const points=[[x,y]],dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy)||1,n=Math.max(3,Math.min(18,Math.ceil(d/18)));for(let i=1;i<n;i++){const z=(noise(i,seed)-.5)*20;points.push([x+dx*i/n-dy/d*z,y+dy*i/n+dx/d*z]);}points.push([tx,ty]);stroke(c,points,color,width);stroke(c,points,'#f5faffaa',.75);}

// All ages, paths and actors come from the simulation. No wall-clock attacks are invented here.
export class ExpandedVFX{
  constructor(context){this.c=context;}
  begin(run,time,low,visible){this.run=run;this.t=time;this.low=low;this.visible=visible;}
  ground(){
    const c=this.c,t=this.t;
    for(const area of this.run.skillGrounds||[]){if(!this.visible(area))continue;c.save();const toxic=area.skillId==='toxic',r=area.radius;c.globalAlpha=Math.min(1,area.remaining*2);c.fillStyle=toxic?'#618c4428':'#c84f1829';c.beginPath();c.arc(area.x,area.y,r,0,TAU);c.fill();ring(c,area.x,area.y,r,toxic?'#a6c87066':'#f1975666',1.2);
      for(let i=0;i<(this.low?7:18);i++){const a=noise(i,area.id)*TAU,q=Math.sqrt(noise(i,4))*r,x=area.x+Math.cos(a)*q,y=area.y+Math.sin(a)*q,p=(t*1.2+noise(i,2))%1;c.fillStyle=toxic?'#b3cf7c65':'#ffb56699';c.beginPath();c.ellipse(x,y-(toxic?p*9:0),toxic?2:2+p*2,toxic?2:4+p*6,Math.sin(i),0,TAU);c.fill();}c.restore();
    }
    for(const drop of this.run.chargePickups||[]){if(!this.visible(drop))continue;c.save();c.translate(drop.x,drop.y);c.fillStyle='#d96562';c.fillRect(-3,-3,6,8);c.fillStyle='#dcc393';c.fillRect(-2,-7,4,4);ring(c,0,1,9,'#f0928d66');c.restore();}
    for(const job of this.run.skillJobs||[]){if(!this.visible(job))continue;c.save();
      if(job.kind==='brand'){const r=12+(job.energy||0)*.6;c.translate(job.x,job.y-25);c.rotate(t*1.5);ring(c,0,0,r,'#b4c9ef99',2);c.strokeStyle='#f1ddbb';c.lineWidth=1.5;c.strokeRect(-7,-7,14,14);for(let i=0;i<4;i++){c.rotate(TAU/4);stroke(c,[[0,-r-7],[0,-r+4]],'#c3e4ff',2);}ring(c,0,0,r+5,'#e6d0a466',1);}
      else if(job.kind==='trap'){c.translate(job.x,job.y);c.strokeStyle='#c09665';c.lineWidth=2;c.strokeRect(-7,-6,14,12);stroke(c,[[-11,-9],[11,9],[-11,9],[11,-9]],'#d7b37b',1.5);ring(c,0,0,15,'#ec9a5366');}
      else if(job.kind==='toxic'){const progress=1-Math.max(0,job.remaining)/.85;stroke(c,[[job.x+20,job.y-150*(1-progress)],[job.x,job.y-10]],'#a6bd5c80',1);blade(c,job.x,job.y-150*Math.max(0,job.remaining),.1,18,'#b4c988');}
      else if(job.kind==='bladefall'){const height=180*Math.min(1,job.remaining/.8);blade(c,job.x,job.y-height,.15,55,'#a5c3adbb');ring(c,job.x,job.y,job.skill.radius*job.skill.area,'#b3c5a333',1);}
      else if(job.kind==='slam'||job.kind==='spike'){ring(c,job.x,job.y,job.skill.radius*job.skill.area,'#d6b48744',1);}
      c.restore();
    }
    for(const enemy of this.run.enemies)if(enemy.hp>0&&enemy.essenceDrain&&this.visible(enemy)){c.save();c.globalAlpha=.65;for(let i=0;i<3;i++){const a=t*2+i*TAU/3;ring(c,enemy.x+Math.cos(a)*9,enemy.y-12+Math.sin(a)*9,8,'#b478d766',2);}c.restore();}
  }
  actors(){
    const c=this.c,t=this.t,p=this.run.player;
    if(this.run.lifeFlask?.remaining>0){ring(c,p.x,p.y,22+Math.sin(t*8)*2,'#b5df9d77',2);}
    if(this.run.dash?.invulnerable>0){ring(c,p.x,p.y,22+(1-this.run.dash.invulnerable/.18)*15,'#e5efdc99',2);}
    for(const ally of this.run.skillMinions||[]){if(!this.visible(ally)||ally.hp<=0)continue;c.save();const bob=Math.sin(t*8+ally.id)*3;c.translate(ally.x,ally.y-16+bob);c.globalAlpha=Math.min(1,ally.life);const flip=Math.sin(t*13+ally.id);c.fillStyle='#f2693055';c.beginPath();c.moveTo(-7,3);c.quadraticCurveTo(-13,-18,flip*5,-30);c.quadraticCurveTo(15,-11,8,4);c.fill();c.fillStyle='#dfba7b';c.beginPath();c.ellipse(0,-3,8,9,0,0,TAU);c.fill();c.fillRect(-5,3,10,5);c.fillStyle='#fa703c';c.fillRect(-5,-6,3,3);c.fillRect(2,-6,3,3);c.fillStyle='#4b2519';c.fillRect(-1,0,2,3);c.restore();}
    for(const shrine of this.run.shrines||[]){if(shrine.used||shrine.consumed||!this.visible(shrine))continue;c.save();c.translate(shrine.x,shrine.y);ring(c,0,0,32,'#8ed9c36b',1);c.fillStyle='#283c35';c.strokeStyle='#a3b78c';c.lineWidth=1.5;c.fillRect(-10,-36,20,34);c.strokeRect(-10,-36,20,34);c.fillStyle='#b8f1d2';c.font='24px Georgia';c.textAlign='center';c.fillText('✦',0,-20+Math.sin(t*2)*3);c.font='9px sans-serif';c.fillStyle='#b9d4b6';c.fillText('E · СВЯТИЛИЩЕ',0,18);c.restore();}
  }
  projectile(shot){
    const id=shot.skillId||shot.context?.skillId;if(shot.hostile||!['knives','drain','spark','fireball','strike'].includes(id))return false;if(!this.visible(shot))return true;
    const c=this.c;c.save();c.translate(shot.x,shot.y);const angle=Math.atan2(shot.vy||0,shot.vx||1);c.rotate(angle);
    if(id==='knives'){blade(c,0,0,Math.PI/2,22);stroke(c,[[-25,0],[-7,0]],'#c1d1b65c',2);}
    else if(id==='drain'){c.fillStyle='#ad74df';c.beginPath();c.ellipse(0,0,8,5,0,0,TAU);c.fill();stroke(c,[[-29,-3],[-16,5],[0,0]],'#9563c69f',4);ring(c,0,0,11,'#bf8bdd66');}
    else if(id==='spark'){jagged(c,-24,0,6,0,shot.id+Math.floor(this.t*14),'#e8dc8e',2);jagged(c,-12,0,-17,-8,shot.id,'#b8c9fc',1);}
    else if(id==='fireball'){c.fillStyle='#ef742b70';c.beginPath();c.moveTo(-38,0);c.quadraticCurveTo(-10,-12,7,0);c.quadraticCurveTo(-10,12,-38,0);c.fill();c.fillStyle='#ffcc72';c.beginPath();c.arc(0,0,7,0,TAU);c.fill();c.fillStyle='#fff3c3';c.beginPath();c.arc(1,-1,3.5,0,TAU);c.fill();}
    else {jagged(c,-28,0,8,0,shot.id,'#8bd8f8',2.5);}
    if(shot.returning){stroke(c,[[-9,-9],[0,-13],[7,-9]],'#c8fff2',1);}c.restore();return true;
  }
  effect(e){
    if(e.kind!=='expandedSkill')return false;const id=e.skillId,variant=e.variant||id;
    if(!this.visible(e)&&!this.visible({x:e.targetX,y:e.targetY}))return true;
    const c=this.c,f=Math.max(0,Math.min(1,1-e.life/(e.maxLife||1))),alpha=1-f,r=e.radius||60,x=e.x,y=e.y,tx=e.targetX??x,ty=e.targetY??y;
    c.save();c.globalAlpha=Math.min(1,alpha*1.5);c.lineCap='round';
    if(id==='arc'){jagged(c,x,y-15,tx,ty-12,Math.floor(f*6)+x,'#bdcfff',this.low?1.5:3);ring(c,tx,ty-12,8+f*18,'#e6d8ae88');}
    else if(id==='iceNova'){const radius=r*(.15+.85*f);ring(c,x,y,radius,'#bce4f7cc',4*alpha+1);ring(c,x,y,radius*.91,'#e2f3ff77',1);for(let i=0;i<(this.low?10:24);i++){const a=i*TAU/(this.low?10:24);blade(c,x+Math.cos(a)*radius,y+Math.sin(a)*radius,a+Math.PI/2,8+alpha*15,'#c9ecf6bb');}}
    else if(id==='cyclone'){for(let i=0;i<3;i++){c.strokeStyle=i?'#b7bfaa88':'#e4ead7bb';c.lineWidth=i?2:4;c.beginPath();c.arc(x,y,r*(.7+i*.1),this.t*17+i*TAU/3,this.t*17+i*TAU/3+1.6);c.stroke();}for(let i=0;i<2;i++){const a=this.t*17+i*Math.PI;blade(c,x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.85,a+Math.PI/2,30);}}
    else if(id==='flicker'){if(e.teleport){ring(c,x,y,24+f*20,'#b6c5da66');stroke(c,[[x-8,y-25],[x,y-36],[x+8,y-25],[x+4,y]],'#b5cbd066',2);}c.strokeStyle='#e2e7ce';c.lineWidth=3*alpha+1;c.beginPath();c.arc(tx,ty-8,30+f*15,-2.4+f*2,-.2+f*2);c.stroke();}
    else if(id==='brand'&&variant==='brandBurst'){ring(c,x,y,r*(.1+.9*f),'#ecddb4bb',3);for(let i=0;i<(this.low?6:12);i++){const a=i*TAU/12;jagged(c,x,y,x+Math.cos(a)*r*f,y+Math.sin(a)*r*f,i,'#c3d6fa',1.5);}}
    else if(id==='slam'&&variant!=='slam'){const radius=r*(.5+.5*f);for(let i=0;i<5;i++){const a=i*TAU/5;const px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius;stroke(c,[[x,y],[x+Math.cos(a+.2)*radius*.5,y+Math.sin(a+.2)*radius*.5],[px,py]],'#d8b590bb',2);c.fillStyle='#b29775';c.beginPath();c.moveTo(px-6,py+3);c.lineTo(px,py-25*alpha);c.lineTo(px+5,py+3);c.fill();}}
    else if(id==='bladefall'&&variant==='bladefallImpact'){for(let i=0;i<(this.low?3:6);i++){const a=noise(i,x)*TAU,q=noise(i,y)*r;blade(c,x+Math.cos(a)*q,y+Math.sin(a)*q,-.2,35*alpha,'#c6d1b6bb');}ring(c,x,y,r*(.2+.8*f),'#b3c3a666');}
    else if(id==='trap'&&variant==='trapBurst'||id==='fireball'&&variant==='fireballBurst'){c.fillStyle='#ec7a2422';c.beginPath();c.arc(x,y,r*(.2+f*.8),0,TAU);c.fill();ring(c,x,y,r*(.2+.8*f),'#ffbe6dcc',3*alpha+1);for(let i=0;i<(this.low?7:18);i++){const a=i*TAU/(this.low?7:18),q=r*f;stroke(c,[[x+Math.cos(a)*q*.5,y+Math.sin(a)*q*.5],[x+Math.cos(a)*q,y+Math.sin(a)*q]],'#f9c278bb',2);}}
    else if(id==='toxic'&&variant==='toxicPod'){c.fillStyle='#698c4677';c.beginPath();c.ellipse(x,y-5,9,13,0,0,TAU);c.fill();ring(c,x,y,11,'#b5c98588',1);}
    else if(id==='strike'){jagged(c,x,y-5,x+(tx-x)*.18,y+(ty-y)*.18,3,'#b5ddff',3);}
    else if(id==='spirits'&&variant==='spiritBite'){ring(c,tx,ty-10,10+f*12,'#ffb96b88',2);}
    // Projectile casts and persistent skills are drawn from their real actors/jobs, not extra fake impacts.
    c.restore();return true;
  }
}
