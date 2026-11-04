// Source-backed leech defaults; the other ceilings are explicit Duskbound wave adaptations.
export const RECOVERY_LIMITS=Object.freeze({leechInstance:.1,leechRate:.02,leechTotal:.2,passiveRegen:.08,continuous:.25,instant:.1,esLeech:.1,esInstant:.1,esRecharge:.3});
export function recoverInstant(run,amount,resource='hp'){
 const p=run.player;if(!(amount>0)||p.hp<=0||run.phase==='dead')return 0;
 const max=resource==='hp'?p.maxHp:p.maxEnergyShield;
 if(run.mode==='waves'){
  const key=resource==='hp'?'_instantRecovery':'_instantESRecovery';
  const history=(run[key]||=[]);while(history.length&&run.time-history[0].time>=1-1e-9)history.shift();
  amount=Math.min(amount,Math.max(0,max*.1-history.reduce((n,e)=>n+e.amount,0)));if(amount>0)history.push({time:run.time,amount});
 }
 const gain=Math.min(amount,Math.max(0,max-p[resource]));p[resource]+=gain;return gain;
}
export function beginRecoveryFrame(run,dt){if(run.mode==='waves')run._continuousRemaining=run.player.maxHp*.25*dt;}
export function recoverContinuous(run,amount){
 if(!(amount>0)||run.player.hp<=0)return 0;
 if(run.mode==='waves'){amount=Math.min(amount,Math.max(0,run._continuousRemaining??Infinity));if(Number.isFinite(run._continuousRemaining))run._continuousRemaining-=amount;}
 const gain=Math.min(amount,run.player.maxHp-run.player.hp);run.player.hp+=gain;return gain;
}
export function tickLeech(run,entries,dt,{resource='hp',multiplier=1,cap=.2}={}){
 const p=run.player,max=resource==='hp'?p.maxHp:p.maxEnergyShield;
 const gains=entries.map(l=>Math.min(l.remaining,l.rate*dt));
 // The modifier scales the combined recovery, never the instance's base rate or duration.
 const base=gains.reduce((n,v)=>n+v,0),allowed=Math.min(base*Math.max(0,multiplier),max*cap*dt);
 for(let i=0;i<entries.length;i++)entries[i].remaining=Math.max(0,entries[i].remaining-gains[i]);
 if(resource==='hp')recoverContinuous(run,allowed);else if(p.hp>0)p.energyShield=Math.min(max,p.energyShield+allowed);
}
