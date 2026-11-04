import { createRun, tick, UPGRADES, ACTIVE_SKILLS } from './core.mjs';
import { Renderer } from './render.mjs';

const $ = id => document.getElementById(id);
const renderer = new Renderer($('previewCanvas'));
const combinations = {
  all: ['arc','spark','iceNova','brand'],
  blades: ['knives','orbit','bladefall','flicker'],
  embers: ['fireball','trap','nova','spirits'],
  plague: ['drain','toxic','minion','cyclone'],
  winter: ['frostBomb','comet','iceStrike','iceNova'],
  conduit: ['flameWall','ballLightning','stormOrb','spark'],
};
const skills = [
  ...Object.values(ACTIVE_SKILLS).map(skill => [skill.id, skill.tags.slice(0,3).join(' · ').toUpperCase(), skill.description]),
  ['all','4 УМЕНИЯ · ГРОЗА','Arc + Spark + Ice Nova + Penance Brand.'],
  ['blades','4 УМЕНИЯ · СТАЛЬ','Ethereal Knives + Blade Vortex + Bladefall + Flicker Strike.'],
  ['embers','4 УМЕНИЯ · ПЛАМЯ','Fireball + Fire Trap + Righteous Fire + Summon Raging Spirit.'],
  ['plague','4 УМЕНИЯ · СКВЕРНА','Essence Drain + Toxic Rain + Raise Spectre + Cyclone of Tumult.'],
  ['winter','4 УМЕНИЯ · ВЕЧНАЯ ЗИМА','Frost Bomb + Comet + Ice Strike + Ice Nova. Exposure подготавливает ледяной удар.'],
  ['conduit','4 УМЕНИЯ · ПРОВОДНИК','Flame Wall + Ball Lightning + Orb of Storms + Spark. Стена усиливает снаряды; сфера реагирует на заклинания.'],
];
let selected = 'bolt', run, paused = false, lastFrame = 0;

function resetScene() {
  run = createRun({ mode:'waves', classId: 'witch', startingSkill: combinations[selected]?.[0] || selected, seed: 1027 });
  run.wave.active=false; run.expedition.encounter=null; run.activeSkills = combinations[selected] || [selected];
  run.upgrades = Object.fromEntries(run.activeSkills.map(id => [id, 4]));
  // Stationary preview targets keep actual attacks visible without progression or meaningful incoming damage.
  $('previewMetrics').dataset.damage='false';
  run._spawnTimer = Infinity; run._nextElite = Infinity; run.xpNeeded = Infinity; run.terrain = [];
  run.enemies = Array.from({ length: 9 }, (_, index) => {
    const angle = index * Math.PI * 2 / 9, radius = index % 3 === 0 ? 156 : 86;
    return { id: run._nextId++, kind: 'ghoul', x: Math.cos(angle) * radius, y: Math.sin(angle) * radius,
      radius: 15, hp: 1e6, maxHp: 1e6, speed: 0, damage: .0001, xp: 0, shotTimer: Infinity, telegraph: 0, regen: 0 };
  });
}

function updateSelection() {
  for (const button of $('skillPicker').children) button.setAttribute('aria-pressed', String(button.dataset.skill === selected));
  const definition = skills.find(item => item[0] === selected);
  $('previewTitle').textContent = combinations[selected] ? 'Сила связки' : UPGRADES[selected].name;
  $('previewDescription').textContent = definition[2];
  if(combinations[selected]) $('previewDescription').textContent += ' Четыре активных умения, как в забеге.';
  $('previewAnnouncer').textContent = $('previewTitle').textContent;
  resetScene();
}

for (const [id, tag] of skills) {
  const button = document.createElement('button'); button.type = 'button'; button.dataset.skill = id;
  button.append(document.createTextNode(combinations[id] ? ({all:'Гроза',blades:'Сталь',embers:'Пламя',plague:'Скверна',winter:'Вечная зима',conduit:'Проводник'}[id]) : UPGRADES[id].name));
  const label = document.createElement('span'); label.textContent = tag; button.append(label);
  button.onclick = () => { selected = id; updateSelection(); };
  $('skillPicker').append(button);
}

function updatePause() {
  $('previewPause').textContent = paused ? 'Продолжить' : 'Пауза';
  $('previewPause').setAttribute('aria-pressed', String(paused));
}
$('previewPause').onclick = () => { paused = !paused; updatePause(); };
$('previewLowEffects').checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
renderer.lowEffects = $('previewLowEffects').checked;
$('previewLowEffects').onchange = () => { renderer.lowEffects = $('previewLowEffects').checked; };
window.addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden) { paused = true; updatePause(); } });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !event.repeat) { paused = !paused; updatePause(); } });

function frame(now) {
  const dt = lastFrame ? Math.min(.05, Math.max(0, (now - lastFrame) / 1000)) : 0; lastFrame = now;
  if (!paused) {
    const moving = $('previewMovement').checked;
    tick(run, dt, moving ? { x: Math.cos(run.time * .7) * .07, y: Math.sin(run.time * .7) * .07 } : {});
    if (run.time > 24) resetScene();
  }
  // This isolated visual preview omits floating damage numbers so the skill silhouettes remain visible.
  run.texts.length = 0;
  renderer.render(run, { character: 'witch' });
  const casts=Object.values(run._skillCasts||{}).reduce((sum,n)=>sum+n,0),damage=run.enemies.reduce((sum,e)=>sum+e.maxHp-e.hp,0);
  $('previewMetrics').textContent = `Срабатываний: ${casts} · Урон манекенам: ${Math.round(damage)} · ${paused?'пауза':run.time.toFixed(1)+' с'}`;
  $('previewMetrics').dataset.damage=String(damage>0);
  requestAnimationFrame(frame);
}
updateSelection(); updatePause(); requestAnimationFrame(frame);
