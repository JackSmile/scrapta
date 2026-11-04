# Final whole-feature review — Rifts & Relics

## Assessment

**Ready to merge/publish: No — два Important требуют исправления.**

Основная интеграция соответствует выбранной архитектуре и большей части Task1/Task2: реальная модель эффектов, отдельные ресурсы, атомарные действия инвентаря, косметическая коллекция и честно обозначенные локальные числа. Нашёл два дополнительных межмодульных нарушения: награда Strongbox иногда не имеет обещанной rare-редкости; итоги теряют урон состояний, вызванных известным умением. Оба воспроизвёл короткими focused probes. Critical не нашёл.

Base: `b9d438db2ef2a9b21ab839a99069a800f87cb62a`; reviewed head — frozen working tree из `/tmp/duskbound-relics-final-review.diff`, до исправлений этого final review. Требования: точный design spec и Task1/Task2 плана. Проверка по `superpowers/requesting-code-review/code-reviewer.md`.

## Strengths

- `games/duskbound/relics-items.mjs:32`: ковка и установка рун проверяют phase/ownership/resources до RNG и записи, отдельно хранят base/affixes/runes. `run-systems.mjs` сначала рассчитывает displaced items и вместимость, затем переносит ownership; charm меняет slot только после успешной проверки.
- `games/duskbound/relics-skills.mjs:23`: новые persistent pools ограничены; Comet warning хранится в simulation jobs, а не в обрезаемом cosmetic effects. Ball Lightning имеет общий per-cast cooldown для залпа; повторные эффекты являются отдельными действиями. Native Flame Wall DoT не получает добавленный hit damage.
- `games/duskbound/relics-expedition.mjs:46`: pending guard budget переживает ограничение alive entities, а завершение отслеживает непосредственно своих guards. Dormant encounter не блокирует волну. Merge ресурсов сохраняет количество и взвешенные координаты.
- `games/duskbound/item-ui.mjs:68`: source/adapted/rune строки разделены, исходный массив копируется. Последнее дополнение локальных numeric rows действительно раскрывает Goldrim evasion и Lycosidae armour/life/block; независимые fixed-value expectations присутствуют в UI tests.
- `games/duskbound/profile.mjs:3`, `games/duskbound/app.mjs:62`: discovery проходит allowlist и сохраняется после acquisition; не подаёт силу или unlock requirements в новый run. Новые source identity и локальные числа отделены, спорные Thawing/Corrupted Blood/универсальное оружие явно названы адаптациями.
- Ранее найденные Ruby conversion, Death's Oath after-unequip, Faster Casting cadence и четыре UI integration finding исправлены в просмотренном коде; результаты scoped re-review не выданы здесь за собственный полный прогон.

## Issues

### Critical

Не найдено.

### Important

1. **Strongbox может выдать magic charm вместо гарантированного rare предмета.**

   Место: `games/duskbound/core.mjs:694`; вызов награды — `games/duskbound/relics-expedition.mjs:54`, factory — `games/duskbound/relics-items.mjs:14`.

   Completion вызывает `rollItem(run, 'rare')`, но ветка charms разрешена для любой ненормальной редкости и возвращает `makeCharm`, всегда создающий `rarity:'magic'`. Требование Strongbox задаёт один rare gear; completion notice также обещает редкий предмет. Игрок может завершить событие без обещанной награды, а существующие encounter tests проверяют наличие/однократность loot, не его контракт редкости.

   Focused probe реального completion helper, с явно заданным завершённым guard budget и production `rollItem`:

   ```js
   import * as core from './games/duskbound/core.mjs';
   import {tickExpedition} from './games/duskbound/relics-expedition.mjs';
   const r = core.createRun({mode:'waves', classId:'witch', startingSkill:'arc', seed:8});
   r.activeSkills=[]; r.wave.active=false;
   Object.assign(r.expedition.encounter, {
     state:'active', pending:0, elapsed:3, spawned:8, guardIds:[]
   });
   tickExpedition(r,.05,{random:()=>.5, rollItem:rarity=>core.rollItem(r,rarity)});
   console.log(r.expedition.encounter.state, r.expedition.encounter.rewarded,
     r.loot[0].item.name, r.loot[0].item.rarity);
   ```

   Наблюдение: `complete true Sapphire Charm magic`. Проверка выполнена в Node, без изменения checkout; seed8 найден ограниченным поиском seeds1–100, остановленным на первом нарушении. Это модельный probe completion boundary, не заявление о прохождении всего события пользователем.

   Исправление: обеспечить контракт forced rare reward, не подменяя его magic charm. Отделить optional charm roll от гарантированной rarity либо дать encounter явный подходящий factory policy. Не менять обещание дизайна на более слабое ради зелёного теста. Regression должен проверять фактический тип/редкость награды completion, включая воспроизведённую ветку, и сохранение однократной выдачи.

2. **Damage summary не учитывает реальные Ignite/Poison/Bleed от умения.**

   Место новой интеграции: `games/duskbound/core.mjs:113`, `games/duskbound/relics-expedition.mjs:36`. Причина в handoff состояний: `games/duskbound/classes.mjs:530`, `:537`, `:548`, затем `:704`, `:713`, `:716`.

   Новый recorder требует `context.skillId`. При создании Ignite/Poison/Bleed сохраняется actor, но skillId исходного известного умения теряется; последующие `damageEnemy` из classTick передают actor/type/isDot без skillId. Actual HP loss происходит, но recorder его полностью отбрасывает, а последующий kill таким состоянием также теряет `damageSkillId`. Это нарушает цель полезного damageBySkill по фактически нанесённому урону: состояние, вызванное умением, может быть существенной частью его урона, а не номинальным overkill.

   Выполненный focused probe изолирует реальный Ignite после Ball Lightning; fixture гарантирует Ignite через существующий modifier, затем удаляет emitting orb, чтобы измерить только уже наложенный DoT:

   ```js
   import * as core from './games/duskbound/core.mjs';
   const r=core.createRun({mode:'waves',classId:'witch',startingSkill:'ballLightning',seed:123});
   r.wave.active=false; r.terrain=[];
   r.equipment.ring={id:900,slot:'ring',mods:{addedSpellFire:8,igniteChance:1}};
   const e={id:r._nextId++,kind:'fixture',x:60,y:0,hp:1000,maxHp:1000,
     radius:10,speed:0,damage:0,xp:1,evasion:0,telegraph:0};
   r.enemies.push(e);
   core.tick(r,.05); r.activeSkills=[]; core.tick(r,.05);
   const before={hp:e.hp,damage:core.getRunSummary(r).damageBySkill.ballLightning};
   r.relicSkills.ballOrbs=[];
   for(let i=0;i<10;i++) core.tick(r,.05);
   console.log(before,e.hp,core.getRunSummary(r).damageBySkill.ballLightning);
   ```

   Наблюдение: Ignite существует; до DoT-интервала HP `974.464`, summary `25.536`; после 0.5 simulation seconds HP `970.6336`, summary всё ещё `25.536`. Не учтено `3.8304` реального HP loss. Ignite проверен исполнением; одинаковая потеря provenance для Poison/Bleed подтверждена чтением указанных handoff, отдельно их runtime не прогонял.

   Исправление: сохранять originating skillId у application и передавать его при интегрировании/распространении состояния, сохранив actor/kill ownership. Для эффектов без известного умения не придумывать attribution. Добавить regression реального hit→ailment→damage/kill с независимыми expectations, включая отсутствие overkill; не ограничиваться тестом прямого Arc hit.

### Minor

Дополнительных подтверждённых замечаний не выделяю.

## Scope and verification limits

- Прочитал final brief, exact design, Task1/Task2, source evidence digest, модельные/UI reports и scoped review fixes; использовал предоставленный diff, не пересобирал git diff. Основное чтение — production model/UI integration и covering tests; большие importmap/CSS фрагменты не использованы как доказательство текущих release hashes. Первый объединённый вывод reports и один большой UI-range были усечены; нужные integration/report участки дочитал отдельно ограниченными диапазонами.
- Адресные чтения вне hunks понадобились для forced rarity, classic skillId, native/ailment damage pipeline, minion early return, source identity и shrine state. Это не повторный обзор всех файлов проекта.
- Самостоятельно выполнены только два новых focused Node probes выше. Не запускал reported/full tests, smoke/bot, браузер, stamp или публикацию. Числа 191 focused green, UI14 green и smoke outcomes — evidence авторов в reports, не мой повторный прогон.
- Новые шесть skills, forge/runes/charms, uniqueness/ownership, actor contexts, native DoT, caps/queues, summary/discovery и source/adaptation boundaries оценены по просмотренному коду. Полное численное покрытие всех 26×21 combinations, существующих recovery ceilings и всех исходных JSON этим обзором не заявляю. Source immutability, финальная full suite, browser quality, fingerprint graph/idempotence и public exact bytes остаются отдельными delivery gates координатора.
- Код, tests, VCS, браузер и remote не менял. Записан только этот запрошенный review artifact.

## Recommendations

Исправить оба Important отдельной ограниченной волной, выполнить покрывающие RED→GREEN проверки и scoped re-review. После этого завершить оставшиеся delivery gates из brief. Отсутствие иных findings здесь не заменяет эти gates и не означает доказанную полноту баланса.

## Re-review — final consolidated fix wave

**Spec compliance: Approved в проверенной области. Code quality: Approved. Открытых Critical/Important нет.** Этот verdict заменяет первоначальный `No` выше; исходные findings и probes сохранены как история проверки. Whole-feature review gate закрыт при сохранении отдельных release/verification gates координатора.

### Закрытие замечаний

1. **Forced rare reward — закрыто.** `games/duskbound/core.mjs:682`, `:695`: recognized explicit rarity определяется до случайного выбора и исключает optional charm branch. Поэтому Strongbox больше не может получить factory charm с magic rarity. Unique path остаётся раньше специальных случайных веток. Уточнение к handoff: life-flask branch не отключён, но он сохраняет запрошенную rarity; это явно отражено в model-report и не повторяет найденный дефект. `tests/duskbound-relics.test.mjs:80` воспроизводит seed8 через completion и production rollItem, проверяет реальную rare награду и однократность; дополнительно проверяет сохранение случайного charm drop и forced rarity на seeds1–30.

2. **Known ailment provenance — закрыто.** `games/duskbound/classes.mjs:530`, `:537`, `:548` сохраняют originating skillId при создании Bleed/Poison/Ignite; `:127`, `:709` сохраняют его в старом и текущем bleed interval; `:704`, `:712`, `:716` передают его реальным DoT damage calls. Selected Ignite сохраняет соответствующий ID, Berek копирует его (`:607`), Poison proliferation переносит application целиком (`:590`). Известный ID доходит до существующего actual-HP-loss recorder и kill attribution; unknown origin не восстанавливается догадкой из последнего hit. Actor и прежнее исключение personal kill для owned-minion Ignite не заменяются skillId.

   Новые assertions `tests/duskbound-relics.test.mjs:88`–`:115` проверяют actual hit→DoT→HP loss/summary, независимые численные expectations, .1HP overkill clamp и kills, Berek/Poison propagation, unknown-origin case и два разных originating skills в истории Bleed. Это проверяет исходную межмодульную причину, а не только наличие поля. Поведение strongest-application selection, прежний pruning и damage calculation кодом этой волны не изменены.

### Дополнительный UI scope

- `games/duskbound/item-ui.mjs:68`: local numeric rows оставляют source array копией и вычисляют base+affixes отдельно от rune lines. Fixed-value UI assertions для Goldrim/Lycosidae соответствуют реализованным локальным значениям; эта правка уже входила в первоначальный review.
- `games/duskbound/overhaul.css:27`: новый selector скрывает вспомогательный charm HUD только при expanded minimap, сохраняя DOM/model/input. Это локальное устранение перекрытия, без изменения симуляции или charge timers. Браузерную геометрию сам повторно не проверял; фактическая визуальная проверка остаётся у root.

### Evidence и границы

Прочитал `/tmp/duskbound-relics-final-fix-review.diff` ограниченными релевантными диапазонами, новые regression bodies и append к обоим reports; адресно сверил текущие core/classes и номера строк. Model-report содержит RED исходных defects, GREEN восьми final-review cases и итоговые **306/306** covering tests без failures/skips. Это отчёт исполнителя, не мой повторный запуск; указанные команды и assertions просмотрены.

Новых конкретных сомнений, требующих независимого runtime probe, после чтения исправлений не осталось, поэтому reported tests/probes не повторял. Full suite, browser, stamp/hash graph и public bytes не запускал и не объявляю выполненными этим re-review. Неизменённую остальную feature повторно не ревьюил. Изменил только этот review artifact; implementation/VCS/remote не трогал.
