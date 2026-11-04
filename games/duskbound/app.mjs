import { createRun, tick, chooseUpgrade, setPaused, stats, UPGRADES, supportTargets, lootReplacement, uniqueSummary, ACTIVE_SKILLS, SUPPORT_GEMS, WAVE_MODIFIERS, nextWave, continueEndless, finishRun, resolveLoot as resolveModernLoot, useLifeFlask, dash, interact, nearestInteractable, BIOMES, getAdaptedNotableStats } from './core.mjs';
import {UNIQUE_IDS,makeUnique} from './uniques.mjs';
import {renderForge,renderCharms,renderCollection,renderRunSummary,encounterRewardNotice} from './relics-ui.mjs';
import { drawMinimap } from './minimap.mjs';
import { renderStarterPicker, renderGemBuild, renderInventory, unequipButton } from './overhaul-ui.mjs';
import { Renderer, drawPortrait } from './render.mjs';
import { SLOT_NAMES, renderItemCard, renderEquipmentDelta } from './item-ui.mjs';
import { spawnPoeEnemy } from './encounters.mjs';
import { Soundscape } from './audio.mjs';
import { readProfile, saveProfile, discoveryIds } from './profile.mjs';
import { CLASSES, getAscendancies as originalAscendancies, getNotables as originalNotables, classSummary, chooseAscendancy, chooseAscendancyNode, allocateAttribute, finishAscendancy, openAscendancy } from './classes.mjs';

import russianTree from './data/poe-russian-source.json' with { type: 'json' };

const localizedClasses = new Map(russianTree.classes.map(item => [item.id, item]));
const localizedAscendancies = new Map(russianTree.classes.flatMap(item => item.ascendancies.map(asc => [asc.id, asc])));
const fixSourceTypo = text => text.replaceAll('Lарует', 'Дарует');
const className = id => localizedClasses.get(id)?.name || id;
const ascendancyName = id => localizedAscendancies.get(id)?.name || id;
const ascendancyDescriptions = {
  Juggernaut: 'Непоколебимая защита, броня, меткость и восстановление после ударов.', Berserker: 'Ярость, сокрушительные атаки и похищение жизни ценой уязвимости.', Chieftain: 'Огонь, сопротивления и взрывы поверженных врагов.',
  Raider: 'Ожог, шок и заморозка. Высвободи накопленную силу стихий.', Deadeye: 'Дальние залпы, дополнительные снаряды и рикошеты.', Pathfinder: 'Флаконы, восстановление зарядов и смертоносное отравление.',
  Occultist: 'Проклятия, холод, хаос и взрывы нечестивой силы.', Elementalist: 'Стихийные состояния и разрушительная магия огня и холода.', Necromancer: 'Призраки, подношения и сила павших врагов.',
  Slayer: 'Критические удары, добивание и неутолимое похищение жизни.', Gladiator: 'Кровотечение, блок и кровавые взрывы.', Champion: 'Стойкость, провокация и пронзание. Подавляй врагов вблизи.',
  Inquisitor: 'Критические заклинания и освящённая земля под ногами.', Hierophant: 'Энергощит, тайный всплеск и боевые тотемы.', Guardian: 'Могучий страж, защитные ауры и восстановление.',
  Assassin: 'Смертельные критические удары, неуловимость и яд.', Trickster: 'Скорость, энергощит и восстановление за поверженных врагов.', Saboteur: 'Ослепление, урон по области и возвращающиеся снаряды.',
  Ascendant: 'Соедини пути других классов и получи дополнительные пассивные очки.', Reliquarian: 'Воплоти свойства легендарных реликвий в собственных пассивных умениях.', Luminary: 'Усиливай наёмника и вместе владейте силой найденных реликвий.'
};
const getAscendancies = id => originalAscendancies(id).map(item => ({ ...item, name: ascendancyName(item.id), description: ascendancyDescriptions[item.id] || '' }));
const getNotables = (id, currentRun) => originalNotables(id, currentRun).map(item => {
  const translated = russianTree.nodes[String(item.id)];
  return { ...item, name: translated?.name || item.name, stats: currentRun?.mode === 'waves' ? getAdaptedNotableStats(currentRun, item).map((line,index) => line === item.stats[index] ? fixSourceTypo(translated?.stats?.[index] || line) : line) : (translated?.stats || item.stats).map(fixSourceTypo),
    originalPathNodeNames: item.prerequisiteIds?.map(nodeId => russianTree.nodes[String(nodeId)]?.name).filter(Boolean) };
});
const $ = id => document.getElementById(id);
let storage; try { storage = window.localStorage; } catch { storage = null; }
const profile = readProfile(storage,UNIQUE_IDS);
const renderer = new Renderer($('arena'));
const audio = new Soundscape(profile.sound);
renderer.lowEffects = profile.lowEffects || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
$('lowEffects').checked = renderer.lowEffects;
let selectedClass = profile.classId, run = null, preview, screen = 'menu', helpReturn = 'menu', buildReturn = 'playing';
let selectedStarter = 'bolt', expandedMap = false;
let lastEncounterNotice=null;
let pendingSupport = null, lastFrame = 0, lastHUD = 0, lastKills = 0, lastHP = 0, lastXP = 0, lastWave = 0, noticeUntil = 0, savedRun = false;
const keys = new Set(), stick = { x: 0, y: 0, pointer: null };
const overlayIds = { collection:'collectionScreen', starter: 'starterScreen', wave: 'waveScreen', victory: 'victoryScreen', upgrade: 'upgradeScreen', pause: 'pauseScreen', result: 'resultScreen', help: 'helpScreen', loot: 'lootScreen', build: 'buildScreen', ascendancy: 'ascendancyScreen' };
const classLabels = Object.fromEntries(russianTree.classes.map(item => [item.id, item.name]));
const starterSkills = { marauder: 'nova', ranger: 'lightning', witch: 'bolt', shadow: 'orbit', duelist: 'orbit', templar: 'minion', scion: 'bolt' };
const slotNames = SLOT_NAMES;
const formatTime = time => `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
const gemFrames = { bolt: 10, orbit: 9, nova: 8, lightning: 11, minion: 9 };
function paintIcon(element, frame) {
  element.classList.add('painted-icon'); element.style.setProperty('--art-x', `${frame % 4 * 100 / 3}%`); element.style.setProperty('--art-y', `${Math.floor(frame / 4) * 100 / 3}%`);
}
function paintGemIcon(element,id) {
  if (Object.hasOwn(gemFrames,id)) {paintIcon(element,gemFrames[id]);return;}
  const def=ACTIVE_SKILLS[id]; element.classList.add('faceted-gem');element.style.setProperty('--gem-color',def.color);
  const mark=document.createElement('span');mark.className='gem-mark';mark.textContent=def.icon;element.replaceChildren(mark);
}
function itemFrame(item) {
  return ({ Nebulis: 0, 'Cloak of Flame': 1, 'Dying Sun': 2, Mageblood: 3, Headhunter: 4, 'Death Rush': 15 })[item.name] ?? ({ weapon: 7, body: 6, flask: 2, lifeFlask:2, belt: 4, ring: 15, helmet: 6, shield: 13, offhand: 7, quiver: 7, amulet: 5 })[item.slot] ?? 5;
}
const persist = () => saveProfile(storage, profile);
function persistDiscoveries(){if(!run?.expedition)return;const ids=discoveryIds([...profile.discoveredUniqueIds,...run.expedition.discoveredUniqueIds],UNIQUE_IDS);if(ids.length!==profile.discoveredUniqueIds.length){profile.discoveredUniqueIds=ids;persist();}}
const announce = text => { $('announcer').textContent = text; };

function resetInput() {
  keys.clear(); stick.x = stick.y = 0; stick.pointer = null; $('joystickThumb').style.transform = '';
}
function syncScreens(focus = true) {
  $('menu').hidden = screen !== 'menu';
  $('hud').hidden = !run || ['menu', 'starter'].includes(screen) || (screen === 'help' && helpReturn === 'menu');
  for (const [name, id] of Object.entries(overlayIds)) $(id).hidden = name !== screen;
  $('pauseButton').hidden = !run || screen === 'menu'; $('buildButton').hidden = !run || screen === 'menu';
  const locked = !run || !['playing', 'paused', 'intermission'].includes(run.phase);
  $('pauseButton').disabled = locked; $('buildButton').disabled = locked;
  $('game').classList.toggle('in-run', Boolean(run && screen !== 'menu'));
  $('actionBar').hidden = screen !== 'playing'; $('minimapPanel').hidden = !['playing', 'pause'].includes(screen);
  $('joystick').hidden = !run || screen !== 'playing' || !(innerWidth <= 700 || matchMedia('(pointer: coarse)').matches);
  if (screen !== 'playing') resetInput();
  if (focus) {
    const first = screen === 'menu' ? $('startButton') : overlayIds[screen] ? $(overlayIds[screen]).querySelector('button:not([disabled])') : $('arena');
    first?.focus({ preventScroll: true });
  }
}
function updateSound() {
  $('soundButton').textContent = audio.enabled ? '♫' : '♪';
  $('soundButton').setAttribute('aria-label', audio.enabled ? 'Выключить звук' : 'Включить звук');
  $('soundButton').title = audio.enabled ? 'Выключить звук' : 'Включить звук';
  $('soundButton').setAttribute('aria-pressed', String(audio.enabled));
}
function makePreview() {
  preview = createRun({ seed: 14, classId: selectedClass }); preview.phase = 'paused';
  preview.enemies = [];
  for (const [kind,x,y] of [['drowned',-115,-140],['goatman',155,80],['ancientArcher',105,-125],['flameSentinel',-120,135],['rhoa',187,-95]]) spawnPoeEnemy(preview,kind,{x,y});
  preview.gems = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i * 1.1) * (70 + i * 4), y: Math.sin(i * 1.1) * (70 + i * 3), value: 1, radius: 4 }));
}
function updateMenu() {
  const hero = CLASSES.find(h => h.id === selectedClass) || CLASSES[0];
  const attrs = hero.baseAttributes;
  $('heroName').textContent = `${className(hero.id)} · ${hero.name}`;
  $('heroDescription').textContent = `Первый камень выбирается отдельно · Восхождения: ${getAscendancies(hero.id).map(a => a.name).join(', ')}`;
  $('heroCount').textContent = `0${CLASSES.indexOf(hero) + 1} / 07`;
  $('baseAttributes').replaceChildren(...[['СИЛ', attrs.strength], ['ЛОВ', attrs.dexterity], ['ИНТ', attrs.intelligence]].map(([name, value]) => { const span = document.createElement('span'); span.textContent = `${name} ${value}`; return span; }));
  $('personalBest').textContent = profile.runs ? `Твой рекорд: ${formatTime(profile.bestTime)} · ${profile.bestKills} повержено${profile.wins ? ` · побед: ${profile.wins}` : ''}` : 'Первый рассвет начинается с одного шага';
  $('heroOptions').replaceChildren(...CLASSES.map(item => {
    const button = document.createElement('button'); button.type = 'button'; button.className = `hero-option${item.id === selectedClass ? ' selected' : ''}`;
    button.setAttribute('aria-label', `${classLabels[item.id]} — ${item.name}`); button.setAttribute('aria-pressed', String(item.id === selectedClass));
    const portrait = document.createElement('canvas'); portrait.setAttribute('aria-hidden', 'true'); drawPortrait(portrait, item.id);
    const label = document.createElement('span'); label.textContent = className(item.id); button.append(portrait, label);
    button.onclick = () => { selectedClass = item.id; profile.classId = selectedClass; persist(); updateMenu(); makePreview(); };
    return button;
  }));
}
function showStarter() {
  selectedStarter = starterSkills[selectedClass]; screen = 'starter';
  persistDiscoveries();
  $('starterClass').textContent = `${className(selectedClass)} · любое из ${Object.keys(ACTIVE_SKILLS).length} умений доступно каждому классу`;
  const paint = () => { renderStarterPicker($('starterGrid'), selectedStarter, id => {selectedStarter=id; paint();}); $('starterConfirmButton').textContent = `Начать с ${ACTIVE_SKILLS[selectedStarter].name} →`; };
  paint(); syncScreens();
}
function startRun() {
  resetInput(); audio.unlock(); audio.play('start');
  run = createRun({ mode: 'waves', seed: Date.now() >>> 0, classId: selectedClass, startingSkill: selectedStarter });
  expandedMap = false; $('minimapPanel').classList.remove('expanded');
  screen = 'playing'; pendingSupport = null; savedRun = false; lastKills = lastXP = lastWave = 0; lastHP = run.player.hp;
  lastEncounterNotice=null;
  noticeUntil = 4; $('waveNotice').textContent = 'Пусть ночь запомнит твоё имя';
  $('firstTip').style.opacity = '1'; syncScreens(); updateHUD(); announce('Забег начался. Собирай кристаллы опыта.');
}
function returnMenu() {
  persistDiscoveries();$('collectionButton').textContent=`Коллекция реликвий · ${profile.discoveredUniqueIds.length} / ${UNIQUE_IDS.length}`;
  run = null; screen = 'menu'; resetInput(); updateMenu(); makePreview(); syncScreens();
}
function pauseRun() {
  if (!run || run.phase !== 'playing') return;
  setPaused(run, true); screen = 'pause'; syncScreens(); announce('Игра на паузе.');
}
function resumeRun() {
  if (!run || run.phase !== 'paused') return;
  setPaused(run, false); screen = 'playing'; syncScreens(); announce('Забег продолжен.');
}
function renderWeaponBar() {
  $('weaponBar').replaceChildren(...Object.entries(run.upgrades).filter(([id, level]) => level && UPGRADES[id] && (UPGRADES[id].type === 'weapon' ? run.activeSkills.includes(id) : UPGRADES[id].type !== 'support')).map(([id, level]) => {
    const def = UPGRADES[id], slot = document.createElement('div'); slot.className = `weapon-slot${def.type === 'passive' ? ' passive' : ''}`;
    slot.style.setProperty('--slot-color', def.color); slot.title = `${def.name} · уровень ${level}`; slot.setAttribute('aria-label', slot.title);
    if (def.type === 'weapon') paintGemIcon(slot,id); else slot.append(document.createTextNode(def.icon));
    const number = document.createElement('small'); number.textContent = level; slot.append(number);
    const count = Object.keys(run.links?.[id] || {}).length;
    if (count) { const links = document.createElement('span'); links.className = 'slot-links'; links.textContent = '◆'.repeat(count); slot.append(links); }
    return slot;
  }));
}
function updateHUD() {
  if (!run) return;
  const p = run.player;
  $('healthText').textContent = `${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}`; $('healthFill').style.width = `${Math.max(0, p.hp / p.maxHp * 100)}%`;
  $('lifeGlobeFill').style.height = `${Math.max(0, p.hp / p.maxHp * 100)}%`; $('lifeGlobeText').textContent = `${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}`;
  $('shieldGlobeFill').style.height = `${Math.max(0, Math.min(100, (p.energyShield || 0) / (p.maxEnergyShield || 1) * 100))}%`; $('shieldGlobeText').textContent = `${Math.ceil(p.energyShield || 0)} / ${Math.ceil(p.maxEnergyShield || 0)}`;
  $('flaskText').textContent = `${Math.floor(run.lifeFlask.charges)} / ${run.lifeFlask.maxCharges}${run.lifeFlask.remaining > 0 ? ' · лечение' : ''}`;
  $('flaskButton').disabled = run.phase !== 'playing' || p.hp >= p.maxHp || run.lifeFlask.charges < 1 || run.lifeFlask.remaining > 0;
  $('dashText').textContent = `${run.dash.charges} / ${run.dash.maxCharges}`; $('dashButton').disabled = run.phase !== 'playing' || run.dash.charges < 1;
  const landmark=nearestInteractable(run);
  $('shrineButton').disabled = run.phase !== 'playing' || !landmark;
  $('interactLabel').textContent=`E · ${landmark?.label||'ВЗАИМОДЕЙСТВИЕ'}`;
  $('shrineButton').setAttribute('aria-label',landmark?`${landmark.label} — E`:'Взаимодействие — E');
  $('biomeLabel').textContent=`${BIOMES[run.expedition?.biomeId]?.name||'РУИНЫ'} · TAB`;
  renderCharms($('charmHUD'),run);
  const encounter=run.expedition?.encounter;
  $('encounterHUD').textContent=encounter&&encounter.state!=='complete'?`${encounter.kind==='breach'?'◌ Разлом':'▣ Ларец'} · ${encounter.state==='dormant'?'E рядом: призвать стражей ради награды':encounter.state==='warning'?'Засада!':`Стражей: ${encounter.guardIds.filter(id=>run.enemies.some(e=>e.id===id&&e.hp>0)).length} · ещё ${encounter.pending}`}`:'';
  $('timer').textContent = formatTime(run.time); $('killCount').textContent = run.kills;
  $('xpFill').style.width = `${Math.min(100, run.xp / run.xpNeeded * 100)}%`; $('levelLabel').textContent = `УРОВЕНЬ ${run.level}`;
  const wave = run.wave.number; $('waveLabel').textContent = `ВОЛНА ${wave}${run.wave.endless ? ' · БЕСКОНЕЧНОСТЬ' : ' / 12'}`;
  if (wave !== lastWave) { lastWave = wave; $('waveNotice').textContent = `${BIOMES[run.expedition?.biomeId]?.name||'Руины'} · Волна ${wave} · ${run.wave.budget} врагов`; noticeUntil = run.time + 4; }
  const reward=encounterRewardNotice(encounter);
  if(reward&&reward.id!==lastEncounterNotice){lastEncounterNotice=reward.id;$('waveNotice').textContent=reward.text;noticeUntil=run.time+6;announce(reward.text);}
  $('waveNotice').style.opacity = run.time < noticeUntil ? '1' : '0';
  $('firstTip').style.opacity = run.time > 22 ? '0' : '1';
  const body = run.enemies.find(e => e.kind === 'boss' && e.hp > 0);
  const boss = body?.invulnerable ? run.enemies.find(e => e.kind === 'heart' && e.hp > 0) || body : body;
  $('bossPanel').hidden = !boss;
  if (boss) { $('bossFill').style.width = `${Math.max(0, boss.hp / boss.maxHp) * 100}%`; $('bossHealthText').textContent = `${Math.ceil(boss.hp)} / ${Math.ceil(boss.maxHp)}`; $('bossName').textContent = boss.name || 'Хранитель бездны'; $('bossPhase').textContent = `${boss.kind === 'heart' ? 'Уничтожь сердце' : boss.phase === 2 ? 'Вторая форма' : 'Первая форма'} · Боссы ${run.encounters?.defeatedBosses.length || 0}/4`; }
  const combat = run.classState?.combat;
  const uniques = uniqueSummary(run);
  const statuses = [];
  if (run.shrineBuff) statuses.push(`Святилище: ${{damage:'урон +25%',movement:'скорость +20%',recharge:'перезарядка ES +50%'}[run.shrineBuff.type]} · ${Math.ceil(run.shrineBuff.remaining)}с`);
  if (uniques.flask.name) statuses.push(`◉ ${Math.floor(uniques.flask.charges)}/${uniques.flask.capacity}${uniques.flask.active ? ` · ${Math.ceil(uniques.flask.remaining)}с` : ''}`);
  if (uniques.stolenModifiers.length) statuses.push(`Присвоено свойств: ${uniques.stolenModifiers.length}`);
  if (combat?.adrenalineUntil > run.time) statuses.push(`Адреналин ${Math.ceil(combat.adrenalineUntil - run.time)}с`);
  if (combat?.onslaughtUntil > run.time) statuses.push(`Боевой раж ${Math.ceil(combat.onslaughtUntil - run.time)}с`);
  if (p.ailments?.corruptedBlood?.until > run.time) statuses.push(`Осквернённая кровь ×${p.ailments.corruptedBlood.stacks}`);
  for (const [id, label] of [['rage', 'Свирепость'], ['power', 'Энергия'], ['frenzy', 'Ярость'], ['endurance', 'Выносливость']]) if (combat?.[id] > 0) statuses.push(`${label} ${Math.floor(combat[id])}`);
  $('combatStatus').textContent = statuses.join(' · ');
  renderWeaponBar();
}
function upgradeCard(id, index, targetMode = false) {
  const def = ACTIVE_SKILLS[id] || SUPPORT_GEMS[id] || UPGRADES[id], current = run.upgrades[id] || 0, button = document.createElement('button');
  button.className = 'upgrade-card'; button.type = 'button'; button.dataset.upgrade = id;
  const number = document.createElement('span'); number.className = 'card-number'; number.textContent = index + 1;
  const icon = document.createElement('span'); icon.className = 'upgrade-icon'; icon.textContent = def.icon; icon.style.color = def.color;
  if (def.type === 'support') {paintIcon(icon,12);icon.textContent='';} else if (def.type === 'weapon') paintGemIcon(icon,id);
  const libraryOnly = !current && def.type === 'weapon' && run.activeSkills.length >= 4;
  const type = document.createElement('span'); type.className = 'upgrade-type'; type.textContent = targetMode ? 'СВЯЗАТЬ ПОДДЕРЖКУ' : def.type === 'weapon' ? current ? 'УЛУЧШЕНИЕ УМЕНИЯ' : libraryOnly ? 'НОВЫЙ КАМЕНЬ · В БИБЛИОТЕКУ' : 'НОВЫЙ КАМЕНЬ УМЕНИЯ' : def.type === 'support' ? 'КАМЕНЬ ПОДДЕРЖКИ' : 'ПАССИВНЫЙ ДАР';
  const title = document.createElement('h3'); title.textContent = def.name;
  const description = document.createElement('p'); description.textContent = targetMode ? `${UPGRADES[pendingSupport].name} изменит только это умение.` : def.description.replace(/^(Адаптация: |Наш баланс: )/, '') + (libraryOnly ? ' Активируй в сборке вместо одного из четырёх умений.' : '');
  const level = document.createElement('div'); level.className = 'upgrade-level';
  const levelText = document.createElement('span'); levelText.textContent = targetMode ? `${UPGRADES[pendingSupport].name}` : def.type === 'support' ? 'ВЫБОР СВЯЗАННОГО УМЕНИЯ →' : `УРОВЕНЬ ${current} → ${current + 1}`;
  const detail = document.createElement('span'); detail.textContent = targetMode ? 'СВЯЗАТЬ →' : def.type === 'support' ? '◆—◆' : `ИЗ ${def.max}`;
  level.append(levelText, detail); button.append(number, icon, type, title, description, level);
  button.onclick = () => {
    if (targetMode) { if (chooseUpgrade(run, pendingSupport, id)) finishChoice(); }
    else if (def.type === 'support') { pendingSupport = id; showUpgrades(true); }
    else if (chooseUpgrade(run, id)) finishChoice();
  };
  return button;
}
function showUpgrades(targetMode = false) {
  screen = 'upgrade';
  $('upgradeTitle').textContent = targetMode ? 'Свяжи камни' : 'Выбери дар';
  $('upgradeScreen').querySelector('.dialog-subtitle').textContent = targetMode ? `К какому умению добавить ${UPGRADES[pendingSupport].name}?` : 'Ночь подождёт. Какой станет твоя магия?';
  const ids = targetMode ? supportTargets(run, pendingSupport) : run.offered;
  $('upgradeCards').replaceChildren(...ids.map((id, i) => upgradeCard(id, i, targetMode)));
  if (targetMode) {
    const back = document.createElement('button'); back.className = 'text-button support-back'; back.textContent = '← Вернуться к выбору дара'; back.onclick = () => { pendingSupport = null; showUpgrades(); };
    $('upgradeCards').append(back);
  }
  syncScreens();
}
function finishChoice() {
  pendingSupport = null; audio.play('choose');
  routeRunPhase(); updateHUD();
}

function itemCard(target, item) {
  renderItemCard(target,item,{modern:run?.mode === 'waves',fallbackIcon:(element,gear)=>paintIcon(element,itemFrame(gear))});
}
function showLoot() {
  if (!run.pendingItem) return;
  screen = 'loot'; $('lootError').textContent = '';
  const replacement=lootReplacement(run),removed=(replacement.items||[replacement]).filter(entry=>entry.item),current=$('currentItem');
  current.classList.toggle('replacement-stack',removed.length>1);
  if(removed.length>1){
    current.replaceChildren(...removed.map(entry=>{const card=document.createElement('div');card.className='item-card replaced-item-card';itemCard(card,entry.item);return card;}));
  }else itemCard(current,removed[0]?.item);
  $('replacementCaption').textContent=removed.length>1?'БУДЕТ СНЯТО':'НАДЕТО';
  itemCard($('newItem'), run.pendingItem);renderEquipmentDelta($('equipmentDelta'),run,run.pendingItem);
  syncScreens(); announce(`Найден предмет ${run.pendingItem.name}.`);
}
function resolveLoot(action) {
  if (!run || run.phase !== 'loot') return;
  if (!resolveModernLoot(run, action)) { $('lootError').textContent = run.actionError || 'Недостаточно места в инвентаре. Освободи ячейки или оставь предмет.'; return; }
  $('lootError').textContent = ''; audio.play('choose');
  persistDiscoveries();
  routeRunPhase(); updateHUD();
}
function showBuild(focus = true) {
  if (!run || !['playing', 'paused', 'intermission'].includes(run.phase)) return;
  if (screen !== 'build') buildReturn = screen;
  if (run.phase === 'playing') setPaused(run, true);
  $('buildCloseButton').textContent = buildReturn === 'pause' ? 'Назад к паузе' : buildReturn === 'wave' ? 'К передышке' : 'Вернуться в ночь';
  screen = 'build'; const skills = $('buildSkills'); skills.replaceChildren();
  renderCharacterSheet();
  renderGemBuild(run, skills, () => refreshBuild());
  const values = stats(run), attributes = document.createElement('p'); attributes.className = 'build-attributes';
  attributes.textContent = `База урона: ${Math.round(values.damage)} · Скорость: ${Math.round(values.speed)} · Восстановление: ${values.regen.toFixed(1)}/с`; skills.append(attributes);
  const uniqueEffects = uniqueSummary(run);
  if (uniqueEffects.flask.name) {
    const label = document.createElement('p'); label.className = 'build-attributes';
    label.textContent = `${uniqueEffects.flask.name}: ${Math.floor(uniqueEffects.flask.charges)}/${uniqueEffects.flask.capacity} зарядов · расход ${uniqueEffects.flask.chargesUsed}${uniqueEffects.flask.active ? ` · действует ещё ${Math.ceil(uniqueEffects.flask.remaining)}с` : ' · набирает заряды'}`; skills.append(label);
  }
  for (const effect of uniqueEffects.stolenModifiers) {
    const label = document.createElement('p'); label.className = 'build-attributes'; label.textContent = `✦ ${effect.name} · ${Math.ceil(effect.remaining)}с — ${effect.description}`; skills.append(label);
  }
  $('buildEquipment').replaceChildren(...Object.keys(slotNames).map(slot => {
    const wrapper = document.createElement('div'), caption = document.createElement('div'); caption.className = 'item-caption'; caption.textContent = slotNames[slot];
    const card = document.createElement('div'); card.className = 'item-card compact'; itemCard(card, run.equipment?.[slot]); wrapper.append(caption, card); if (run.equipment?.[slot]) wrapper.append(unequipButton(run,slot,refreshBuild,$('inventoryError'))); return wrapper;
  }));
  if (run.mercenary) {
    const companion = document.createElement('div'); companion.className = 'companion-loadout';
    const title = document.createElement('h3'); title.textContent = 'СНАРЯЖЕНИЕ НАЁМНИКА';
    const life = document.createElement('p'); life.className = 'build-attributes'; life.textContent = `Жизнь: ${Math.ceil(run.mercenary.hp)} / ${Math.ceil(run.mercenary.maxHp)}`;
    companion.append(title, life);
    const items = Object.values(run.mercenary.equipment || {}).filter(Boolean);
    if (!items.length) { const hint = document.createElement('p'); hint.className = 'build-attributes'; hint.textContent = 'Уникальные реликвии для наёмника откроются на его пути восхождения.'; companion.append(hint); }
    for (const item of items) { const card = document.createElement('div'); card.className = 'item-card compact'; itemCard(card, item); companion.append(card); }
    $('buildEquipment').append(companion);
  }
  renderInventory(run,{grid:$('inventoryGrid'),inspection:$('inventoryInspection'),title:$('inventoryTitle'),filter:$('inventoryFilter'),sort:$('inventorySort'),error:$('inventoryError')},refreshBuild);
  renderForge($('forgePanel'),run,refreshBuild);
  skills.append(Object.assign(document.createElement('p'),{className:'build-attributes',textContent:'Пределы восстановления Duskbound: реген 8% жизни/с; непрерывное восстановление 25%/с; мгновенное 10%/с. Лечебный флакон действует отдельно.'}));
  syncScreens(focus);
}
function refreshBuild() {
  const previous = buildReturn, focusKey=document.activeElement?.dataset.uiFocus; showBuild(false); buildReturn = previous; updateHUD();
  if(focusKey){const target=[...$('buildScreen').querySelectorAll('[data-ui-focus]')].find(node=>node.dataset.uiFocus===focusKey&&!node.disabled);(target||$('forgePanel').querySelector('select:not([disabled])')||$('buildCloseButton')).focus({preventScroll:true});}
}
function renderCharacterSheet() {
  const summary = classSummary(run);
  $('buildTitle').textContent = `${classLabels[summary.classId] || summary.className}${summary.ascendancyName ? ` · ${ascendancyName(run.classState.ascendancyId)}` : ''}`;
  $('characterSheet').replaceChildren(...[['УРОВЕНЬ', run.level], ['СИЛА', summary.strength], ['ЛОВКОСТЬ', summary.dexterity], ['ИНТЕЛЛЕКТ', summary.intelligence], ['ЗДОРОВЬЕ', Math.round(summary.life)], ['МЕТКОСТЬ', Math.round(summary.accuracy)], ['УКЛОНЕНИЕ', Math.round(summary.evasion)], ['БРОНЯ', Math.round(summary.armour)], ['ЭНЕРГОЩИТ', Math.round(summary.energyShield)], ['СОПР. ОГНЮ', `${Math.round(summary.fire * 100)}%`], ['СОПР. ХОЛОДУ', `${Math.round(summary.cold * 100)}%`], ['СОПР. МОЛНИИ', `${Math.round(summary.lightning * 100)}%`], ['СОПР. ХАОСУ', `${Math.round(summary.chaos * 100)}%`]].map(([name, value]) => { const block = document.createElement('div'); const number = document.createElement('strong'); number.textContent = value; const label = document.createElement('span'); label.textContent = name; block.append(number, label); return block; }));
  const actions = $('attributeActions');
  const focusedAttribute = actions.contains(document.activeElement) ? document.activeElement.dataset.attribute : null;
  actions.replaceChildren();
  const points = document.createElement('span'); points.textContent = `Очки пассивных умений: ${summary.passivePoints}`; actions.append(points);
  for (const [id, label] of [['strength', '+10 силы'], ['dexterity', '+10 ловкости'], ['intelligence', '+10 интеллекта']]) {
    const button = document.createElement('button'); button.className = 'secondary-button'; button.textContent = label; button.disabled = summary.passivePoints < 1; button.dataset.attribute = id;
    button.onclick = () => { allocateAttribute(run, id); renderCharacterSheet(); updateHUD(); }; actions.append(button);
  }
  if (summary.ascendancyPoints > 0) {
    const button = document.createElement('button'); button.className = 'secondary-button asc-points-button'; button.textContent = `Восхождение · ${summary.ascendancyPoints} очк.`;
    button.onclick = () => { openAscendancy(run); if (run.phase === 'ascendancy') showAscendancy(); }; actions.append(button);
  }
  const allocated = new Set(summary.allocatedNodeIds.map(String));
  $('allocatedAscendancy').replaceChildren(...(run.classState.ascendancyId ? getNotables(run.classState.ascendancyId, run).filter(node => allocated.has(String(node.id))).map(node => {
    const block = document.createElement('div'); block.className = 'allocated-node'; const title = document.createElement('strong'); title.textContent = node.name; const text = document.createElement('span'); text.textContent = node.stats.join(' · '); block.append(title, text); return block;
  }) : []));
  if (focusedAttribute) {
    const nextButton = actions.querySelector(`[data-attribute="${focusedAttribute}"]:not([disabled])`);
    (nextButton || $('buildCloseButton')).focus();
  }
}
function showAscendancy() {
  screen = 'ascendancy'; const selected = run.classState.ascendancyId, summary = classSummary(run);
  $('ascendancyTitle').textContent = selected ? ascendancyName(selected) : 'Выбери восхождение';
  $('ascendancyDescription').textContent = selected ? 'Узлы PoE 1 с адаптацией для Duskbound: мана заменена энергощитом, восстановление ограничено. Малые узлы на пути выделяются вместе с ключевым.' : `${classLabels[summary.classId] || summary.className}. Этот путь определит твою силу до конца забега.`;
  $('ascendancyPoints').textContent = `ОЧКОВ ВОСХОЖДЕНИЯ: ${summary.ascendancyPoints} / 8`;
  const nodes = selected ? getNotables(selected, run) : getAscendancies(summary.classId);
  $('ascendancyOptions').classList.toggle('choosing-class', !selected);
  const allocated = new Set(summary.allocatedNodeIds.map(String));
  $('ascendancyOptions').replaceChildren(...nodes.map((node, index) => {
    const button = document.createElement('button'); button.className = `ascendancy-card${allocated.has(String(node.id)) ? ' allocated' : ''}`; button.type = 'button';
    const icon = document.createElement('span'); icon.className = 'ascendancy-sigil'; icon.textContent = node.icon || ['✧', '♜', '❖', '✦'][index % 4];
    const title = document.createElement('h3'); title.textContent = node.name;
    const description = document.createElement('p'); description.textContent = selected ? '' : node.description;
    button.append(icon, title, description);
    if (selected) {
      const effects = document.createElement('ul'); for (const stat of node.stats) { const item = document.createElement('li'); item.textContent = stat; effects.append(item); } button.append(effects);
      const cost = document.createElement('small'); const pointCost = node.pointCost ?? 2;
      cost.textContent = allocated.has(String(node.id)) ? 'ВЫДЕЛЕНО' : `${pointCost} ОЧК. · ${node.originalPathNodeNames?.join(' → ') || 'ВМЕСТЕ С УЗЛАМИ НА ПУТИ'}`;
      button.append(cost); button.disabled = allocated.has(String(node.id)) || pointCost > summary.ascendancyPoints;
    }
    button.onclick = () => {
      if (!selected) { chooseAscendancy(run, node.id); audio.play('choose'); showAscendancy(); }
      else { chooseAscendancyNode(run, node.id); audio.play('choose'); if (run.phase === 'ascendancy') showAscendancy(); else routeRunPhase(); }
      updateHUD();
    };
    return button;
  }));
  $('ascendancyContinue').textContent = selected ? 'Сохранить очки и продолжить →' : 'Выбрать позже →'; syncScreens();
}
function routeRunPhase() {
  if (run.phase === 'upgrade') showUpgrades(); else if (run.phase === 'loot') showLoot(); else if (run.phase === 'ascendancy') showAscendancy();
  else if (run.phase === 'intermission') showWave(); else if (run.phase === 'victory') {screen = 'victory'; syncScreens();}
  else if (run.phase === 'dead' || run.phase === 'won') showResults(); else { screen = 'playing'; syncScreens(); }
}
function closeBuild() {
  if (buildReturn === 'wave') { showWave(); return; }
  if (buildReturn === 'playing') { setPaused(run, false); screen = 'playing'; } else screen = 'pause';
  syncScreens();
}
function showResults() {
  persistDiscoveries();renderRunSummary($('runSummary'),run);
  screen = 'result'; const won = run.phase === 'won' || run.wave?.campaignWon;
  const record = run.score > profile.bestScore;
  if (!savedRun) {
    profile.runs++; if (won) profile.wins++;
    profile.bestScore = Math.max(profile.bestScore, Math.round(run.score)); profile.bestKills = Math.max(profile.bestKills, run.kills); profile.bestTime = Math.max(profile.bestTime, Math.floor(run.time));
    persist(); savedRun = true;
  }
  $('resultRune').textContent = won ? '☀' : '☾'; $('resultKicker').textContent = won ? 'ТЫ ВЕРНУЛ РАССВЕТ' : 'КАЖДАЯ НОЧЬ УЧИТ';
  $('resultTitle').textContent = won ? 'Тьма отступила' : 'До следующей искры';
  $('resultDescription').textContent = run.phase === 'dead' && run.wave?.campaignWon ? `Рассвет завоёван. Бесконечный поход завершён на волне ${run.wave.number}; победа за 12 волн засчитана.` : won ? 'Brutus, Merveil, Dominus и Kitava повержены. Руины снова увидят солнце.' : 'Твоя магия ещё не угасла. Попробуй другую связку камней и вернись сильнее.';
  $('resultTime').textContent = formatTime(run.time); $('resultKills').textContent = run.kills; $('resultLevel').textContent = run.level;
  $('recordBanner').hidden = !record; audio.play(won ? 'won' : 'dead'); syncScreens(); announce(won ? 'Победа! Все четыре босса повержены.' : `Забег окончен. Прожито ${formatTime(run.time)}.`);
}

$('startButton').onclick = showStarter; $('retryButton').onclick = showStarter;
$('restartButton').onclick = showStarter;
$('starterConfirmButton').onclick = startRun; $('starterBackButton').onclick = returnMenu; $('resumeButton').onclick = resumeRun;
$('menuButton').onclick = returnMenu; $('resultMenuButton').onclick = returnMenu;
$('pauseButton').onclick = () => screen === 'pause' ? resumeRun() : pauseRun();
$('pauseBuildButton').onclick = showBuild; $('buildButton').onclick = showBuild; $('buildCloseButton').onclick = closeBuild;
$('equipButton').onclick = () => resolveLoot('equip'); $('stashItemButton').onclick = () => resolveLoot('inventory'); $('skipItemButton').onclick = () => resolveLoot('leave');
$('inventoryFilter').onchange = refreshBuild; $('inventorySort').onchange = refreshBuild;
$('flaskButton').onclick = () => { useLifeFlask(run); updateHUD(); };
$('dashButton').onclick = () => { dash(run,movementInput()); updateHUD(); };
$('shrineButton').onclick = () => { interact(run); updateHUD(); };
$('collectionButton').textContent=`Коллекция реликвий · ${profile.discoveredUniqueIds.length} / ${UNIQUE_IDS.length}`;
$('collectionButton').onclick=()=>{screen='collection';$('collectionCount').textContent=`Найдено ${profile.discoveredUniqueIds.length} / ${UNIQUE_IDS.length}`;renderCollection($('collectionGrid'),profile.discoveredUniqueIds,UNIQUE_IDS.map((id,index)=>makeUnique(id,-index-1)));syncScreens();};
$('collectionCloseButton').onclick=returnMenu;
$('mapButton').onclick = toggleMap;
$('waveBuildButton').onclick = showBuild;
$('endlessButton').onclick = () => {if(continueEndless(run)) {routeRunPhase();updateHUD();}};
$('finishButton').onclick = () => {if(finishRun(run)) routeRunPhase();};
$('ascendancyContinue').onclick = () => { finishAscendancy(run); routeRunPhase(); updateHUD(); };
$('soundButton').onclick = () => { audio.enabled = !audio.enabled; profile.sound = audio.enabled; audio.unlock(); audio.play('choose'); updateSound(); persist(); };
$('lowEffects').onchange = event => { renderer.lowEffects = event.target.checked; profile.lowEffects = renderer.lowEffects; persist(); };
$('helpButton').onclick = () => {
  if (!['menu', 'playing', 'pause'].includes(screen)) return;
  helpReturn = screen; if (run?.phase === 'playing') setPaused(run, true); screen = 'help'; syncScreens();
};
$('helpCloseButton').onclick = () => { if (helpReturn === 'playing') { screen = 'pause'; } else screen = helpReturn; syncScreens(); };

document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (event.key === 'Tab' && overlayIds[screen]) {
    const focusable = [...$(overlayIds[screen]).querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), summary')].filter(e => e.tabIndex >= 0 && e.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (!focusable.includes(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
    else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  if (key === 'escape' || key === 'p') {
    if (screen === 'playing') pauseRun(); else if (screen === 'pause') resumeRun(); else if (screen === 'help') $('helpCloseButton').click(); else if (screen === 'build') closeBuild();else if(screen==='collection')returnMenu();
    event.preventDefault(); return;
  }
  if (event.key === 'Tab' && screen === 'playing') {event.preventDefault(); if(!event.repeat) toggleMap(); return;}
  if (screen === 'playing' && !event.repeat && ['q','й',' ','e','у'].includes(key)) {event.preventDefault();if(key==='q'||key==='й')useLifeFlask(run);else if(key===' ')dash(run,movementInput());else interact(run);updateHUD();return;}
  if ((key === 'b' || key === 'i' || key === 'и' || key === 'ш') && screen === 'playing') { showBuild(); event.preventDefault(); return; }
  if (screen === 'upgrade' && /^[1-5]$/.test(key) && !event.repeat) {
    $('upgradeCards').querySelectorAll('.upgrade-card')[Number(key) - 1]?.click(); event.preventDefault(); return;
  }
  if (screen === 'playing' && ['w', 'a', 's', 'd', 'ц', 'ф', 'ы', 'в', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(key)) { event.preventDefault(); keys.add(key); }
});
document.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => { resetInput(); if (screen === 'playing') pauseRun(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { resetInput(); if (screen === 'playing') pauseRun(); } });

function updateStick(event) {
  const rect = $('joystick').getBoundingClientRect(), max = rect.width * .36;
  const dx = event.clientX - rect.left - rect.width / 2, dy = event.clientY - rect.top - rect.height / 2;
  const length = Math.hypot(dx, dy), scale = length > max ? max / length : 1;
  stick.x = dx * scale / max; stick.y = dy * scale / max;
  $('joystickThumb').style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
}
$('joystick').addEventListener('pointerdown', event => {
  if (screen !== 'playing' || stick.pointer !== null) return;
  stick.pointer = event.pointerId; $('joystick').setPointerCapture(event.pointerId); updateStick(event); event.preventDefault();
});
$('joystick').addEventListener('pointermove', event => { if (event.pointerId === stick.pointer) updateStick(event); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) $('joystick').addEventListener(name, event => {
  if (event.pointerId === stick.pointer) { stick.pointer = null; stick.x = stick.y = 0; $('joystickThumb').style.transform = ''; }
});
window.addEventListener('resize', () => { renderer.resize(); syncScreens(false); });
$('arena').tabIndex = 0;

function toggleMap() {
  expandedMap = !expandedMap; $('minimapPanel').classList.toggle('expanded',expandedMap); $('mapButton').setAttribute('aria-pressed',String(expandedMap));
}
function movementInput() {
  const has=(...values)=>values.some(value=>keys.has(value));
  return {x:(has('d','в','arrowright')?1:0)-(has('a','ф','arrowleft')?1:0)+stick.x,y:(has('s','ы','arrowdown')?1:0)-(has('w','ц','arrowup')?1:0)+stick.y};
}
function showWave() {
  screen = 'wave'; $('waveTitle').textContent = `Волна ${run.wave.number} зачищена`;
  $('waveSummary').textContent = `${run.kills} повержено · уровень ${run.level} · следующий рубеж ${run.wave.number+1}${run.classState.ascendancyPoints > 0 ? ` · Восхождение: ${run.classState.ascendancyPoints} очк.` : ''}`;
  $('waveBuildButton').textContent = run.classState.ascendancyPoints > 0 ? `Сборка и Восхождение · ${run.classState.ascendancyPoints} очк.` : 'Камни и инвентарь';
  $('waveChoices').replaceChildren(...['normal',...(run.wave.offeredModifiers||[])].map(id=>{
    const def=WAVE_MODIFIERS[id]||{name:'Обычная волна',description:'Без дополнительного риска.'};
    const button=document.createElement('button');button.type='button';button.className='wave-choice';
    const title=document.createElement('strong');title.textContent=def.name;const copy=document.createElement('span');copy.textContent=def.description;button.append(title,copy);
    button.onclick=()=>{if(nextWave(run,id)){routeRunPhase();updateHUD();}};return button;
  }));syncScreens();
}

function frame(now) {
  const dt = lastFrame ? Math.max(0, Math.min(.05, (now - lastFrame) / 1000)) : 0; lastFrame = now;
  if (run && screen === 'playing') {
    tick(run, dt, movementInput());
    if (run.kills > lastKills) { audio.play('kill'); lastKills = run.kills; }
    if (run.player.hp < lastHP - 1) audio.play('hurt'); lastHP = run.player.hp;
    if (run.xp > lastXP) audio.play('pickup'); lastXP = run.xp;
    if (run.phase !== 'playing') { updateHUD(); if (run.phase === 'upgrade' || run.phase === 'ascendancy') audio.play('level'); routeRunPhase(); }
    if (now - lastHUD > 100) { updateHUD(); lastHUD = now; }
  }
  const inMenu = !run || screen === 'menu' || (screen === 'help' && helpReturn === 'menu');
  renderer.render(inMenu ? preview : run, { menu: inMenu, clock: now / 1000, character: inMenu ? selectedClass : run.classState?.classId || run.character });
  if (run && !$('minimapPanel').hidden) drawMinimap($('minimap'),run,expandedMap);
  requestAnimationFrame(frame);
}
updateSound(); updateMenu(); makePreview(); syncScreens(false); requestAnimationFrame(frame);
