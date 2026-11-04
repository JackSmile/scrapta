### Spec Compliance

- ❌ Найдены два Important-нарушения: Ruby не реагирует на полученный после conversion Fire Hit (`games/duskbound/classes.mjs:415`); уже начатый трёхсекундный self-chaos drawback Death's Oath прекращается при снятии предмета (`games/duskbound/relics-combat.mjs:18`). Требуется исправление перед приёмкой Task1.
- ✅ В просмотренном model diff присутствуют требуемые шесть distinct skills, пять рун, четыре charm, четыре craft operations, encounter budgets/ownership/rewards, биомы и summary. Контракты: `games/duskbound/core.mjs:1`, `games/duskbound/relics-skills.mjs:4`, `games/duskbound/relics-items.mjs:2`, `games/duskbound/relics-expedition.mjs:7`.
- ✅ Новый баланс помечен локальной адаптацией и отделён от исходного типа/sourceStats: `games/duskbound/relics-uniques.mjs:11`, `games/duskbound/relics-items.mjs:1`. Изменение старых aggregate expectations 20→26 / 17→23 / 48→54 соответствует approved scope; timed pool по diff не получает новые шесть uniques.
- ⚠️ По task diff невозможно независимо подтвердить весь неизменённый исходный JSON, исходные 7/21/84 и все ранее существовавшие recovery ceilings; это не заявлено повторной проверкой. Координатору остаются итоговая byte/hash проверка источников и whole-feature review. UI/render/profile, браузер и публикация за границами этого model review.

### Strengths

- `games/duskbound/relics-items.mjs:32`: craft/rune actions проверяют phase, ownership, currency и допустимость до первого RNG/изменения; метаданные разделяют base/affixes/runes. `tests/duskbound-relics.test.mjs:40` проверяет отклонение с сохранением RNG, предметов и ресурсов.
- `games/duskbound/core.mjs:112`: summary записывает фактическую потерю HP с ограничением overkill. `tests/duskbound-relics.test.mjs:19` проверяет 1 HP вместо номинального урона, detached read и отсутствие RNG/state mutation.
- `games/duskbound/relics-expedition.mjs:47`: optional encounter хранит pending budget и непосредственно помечает guards; `tests/duskbound-relics.test.mjs:52` проверяет награду независимо от постороннего живого врага и отсутствие повторной награды.
- `tests/duskbound-relics.test.mjs:12`, `tests/duskbound-relics.test.mjs:38`: есть содержательные проверки rune replacement/no-heal и полного замораживания persistent state в меню. Skill tests проверяют реальные HP loss, actual impacts и очереди, а не только каталоги/metadata.

### Issues

#### Critical (Must Fix)

- Не найдено.

#### Important (Should Fix)

1. **Ruby пропускает Fire Hit, возникший из physical damage taken as fire.** `games/duskbound/classes.mjs:415` передаёт `charmHit` исходную `incoming`, хотя conversion уже создала реальные fire portions в mitigation stage. С Cloak of Flame физическое попадание содержит полученный fire damage, но `incoming.fire` остаётся нулём: Ruby не тратит заряд и не даёт следующий defensive buff. Это противоречит trigger «actual non-self Fire Hit», а существующая проверка `tests/duskbound-relics.test.mjs:21` охватывает только изначально fire hit.

   Воспроизведённый focused probe (без правок checkout):

   ```js
   import * as core from './games/duskbound/core.mjs';
   import {classIncomingDamage} from './games/duskbound/classes.mjs';
   const r = core.createRun({mode:'waves', classId:'witch', startingSkill:'arc', seed:123});
   r.wave.active = false;
   r.equipment.body = core.makeUnique('cloak-of-flame', 900);
   r.equipment.charm1 = core.makeCharm('ruby', 901);
   const taken = classIncomingDamage(r, 20, {type:'physical', spell:true, random:()=>1});
   console.log(taken, r.equipment.body.mods.physicalTakenAsFire, r.equipment.charm1.charm);
   ```

   Фактически: `taken=14.96`, conversion `.4`, Ruby `charges=40`, `activeUntil=0`, `lastHitSerial=1`. Ожидается срабатывание Ruby после первого hit (`charges=20`, срок `time+4`), без ретроактивной защиты первого hit. Передавать в trigger реально принятые типизированные damage portions после conversion/mitigation и добавить regression с Cloak of Flame; сохранить запрет block/evade/self/DoT/zero-damage triggers.

2. **Снятие Death's Oath отменяет уже применённый self-DoT.** `games/duskbound/relics-combat.mjs:18` возвращает управление при отсутствии надетого предмета, до обработки `deathOathUntil` на строке23. Требование задаёт трёхсекундный nonstacking self-chaos DoT от personal kill; условие наличия предмета необходимо ауре и новым применениям drawback, но сейчас оно также отменяет существующий эффект. Можно убить врага, открыть паузу, снять тело и убрать остаток tradeoff. Deadline при этом остаётся активным в state.

   Воспроизведённый focused probe с настоящим personal kill и публичными equip/unequip actions:

   ```js
   import * as core from './games/duskbound/core.mjs';
   const r = core.createRun({mode:'waves', classId:'witch', startingSkill:'arc', seed:123});
   r.wave.active = false; r.activeSkills = []; r.terrain = []; r.phase = 'paused';
   r.inventory.push(core.makeUnique('deaths-oath', 900));
   core.equipInventory(r, 900); core.setPaused(r, false);
   r.enemies.push({id:r._nextId++, kind:'fixture', x:60, y:0, hp:.5, maxHp:.5,
     radius:10, speed:0, damage:0, xp:1, evasion:0, telegraph:0});
   r.player.hp = 40; core.tick(r, .05);
   const before = r.player.hp;
   core.setPaused(r, true); core.unequipItem(r, 'body'); core.setPaused(r, false);
   core.tick(r, .05);
   console.log({kills:r.kills, until:r.expedition.deathOathUntil, before,
     after:r.player.hp, time:r.time});
   ```

   Фактически: `{kills:1, until:3.05, before:40.015, after:40.03, time:0.1}` — идёт только regen, активный self-DoT не наносит урон. Обрабатывать существующий deadline независимо от текущей экипировки; отдельно ограничить aura наличием надетого Death's Oath. Дополнить `tests/duskbound-relics.test.mjs:49` снятием во время активного drawback и подтвердить, что пауза по-прежнему останавливает время/урон.

#### Minor (Nice to Have)

- `tests/duskbound-relics.test.mjs:18`: название обещает проверку Faster Casting pulse cadence, но тест не устанавливает Faster Casting и не сравнивает pulse times/hit counts. Реализация cadence видна в `games/duskbound/relics-skills.mjs:51`, однако эта часть требования остаётся без заявленной конкретной regression assertion. Добавить сравнение реального времени/числа автоматических bolts на фиксированном интервале с support и без него; называть существующий тест согласно его фактическому охвату.

### Assessment

**Task quality:** Needs fixes.

**Reasoning:** Основная модель связная, действия и state разделены по ответственности, тесты в основном наблюдают реальную симуляцию. Два воспроизведённых edge-case дефекта нарушают конкретные source-inspired triggers/tradeoffs и блокируют приёмку.

### Review evidence and limits

- Прочитаны brief, frozen report, binding design/source digest и Task1 plan; применён `task-reviewer-prompt.md`. Reviewed base: `b9d438db2ef2a9b21ab839a99069a800f87cb62a`; head — frozen uncommitted model из пакета `/tmp/duskbound-relics-model-review.diff`.
- Первый общий tool output был обрезан. Недоставленные диапазоны diff затем прочитаны адресно; координатор дополнил пакет недостающими NEW `relics-combat.mjs` и несколькими test/bot hunks без изменения модели. Полный diff не перечитывался. Для номеров строк использованы адресные `rg -n`.
- Дополнительное чтение окружающего кода ограничено конкретными рисками: typed incoming conversion/trigger и class damage pipeline (`classes.mjs`), minion less-damage exclusion и support native-DoT integration (`classes.mjs`, `gem-catalog.mjs`), actual cast notification call sites (`core.mjs`, `expanded-skills.mjs`), class chaos modifiers (`classes.mjs`, точный `poe-classes-source.json`), rawGear flask gating (`uniques.mjs`). Это контекст, отсутствовавший/обрезанный в hunks, не обзор остального проекта.
- Помимо двух подтверждённых дефектов выполнены два коротких новых probes для опровержения конкретных сомнений: class chaos node `31316` действительно меняет Aura loss `1.1→1.21` через live `classHit` (`classes.mjs:509`); превращение due Comet repeat в impact при 63 остальных jobs сохраняет ровно64 jobs. Эти два риска не являются findings.
- Полная suite и уже заявленные smoke не перезапускались. Указанные в model-report `560/560` и smoke результаты остаются отчётом implementer, а не независимым прогоном reviewer. Новые probes — `node --input-type=module` из корня `scrapta`, все завершились exit0; дефекты установлены по фактическим наблюдениям, не по падающим assert-тестам.
- Код, тесты, index, HEAD, ветки, browser и remote не изменялись; создан только этот запрошенный review artifact.

## Re-review — frozen model fix wave

### Spec Compliance

- ✅ **Spec compliant в scope fix wave.** Оба ранее найденных Important и cadence Minor закрыты; этот verdict заменяет `Needs fixes` выше для трёх перечисленных замечаний. Повторный scope: `/tmp/duskbound-relics-model-fix-review.diff`, current classes incoming change, полный актуальный `relics-combat.mjs` и три новые regression-проверки. Неизменённые области и UI повторно не ревьюились.
- ✅ **Ruby conversion:** `games/duskbound/classes.mjs:384`, `games/duskbound/classes.mjs:399`, `games/duskbound/classes.mjs:421` — trigger получает накопленные после conversion/mitigation реальные типы, приведённые к конечному damage после последующих общих корректировок. Charm вызывается до ES absorption, а сопротивления текущего hit были рассчитаны до его активации: эффект первого hit не пересчитывается задним числом.
- ✅ **Death's Oath remainder:** `games/duskbound/relics-combat.mjs:19` — equipment guard ограничивает только ауру; `games/duskbound/relics-combat.mjs:26` — существующий deadline обрабатывается и после unequip. Сохранены elapsed-overlap граница, текущий maxHP, chaos/self/DoT context; новые применения drawback остаются в прежнем kill-handler с equipment condition.
- ✅ **Faster Casting coverage:** `tests/duskbound-relics.test.mjs:73` сравнивает реальные моменты HP-loss pulses, их число и суммарный урон на фиксированном интервале. Старый тест на строке18 переименован в соответствии с фактическим scope.
- ⚠️ Итоговая fresh full suite и whole-feature gate остаются координатору; этот re-review их не подменяет. Ранее описанные границы проверки источников/неизменённых global constraints сохраняются.

### Strengths

- `tests/duskbound-relics.test.mjs:54`: независимые численные expectations для первого/следующего converted hit (`14.96` / `14`), проверка charges/duration и отрицательные self/DoT варианты закрывают исходную причину Ruby.
- `tests/duskbound-relics.test.mjs:64`: реальный aura kill, публичное снятие тела, exact first-frame/full-duration loss, пауза и отсутствие урона постороннему врагу одновременно проверяют сохранение drawback и прекращение aura.
- `tests/duskbound-relics.test.mjs:73`: cadence fixture выключает critical chance симметрично в обеих orb snapshots, что изолирует именно проверяемый timing; production crit logic не изменена.

### Issues

#### Critical (Must Fix)

- Не найдено в fix-wave scope.

#### Important (Should Fix)

- Оба предыдущих Important закрыты. Новых не найдено в fix-wave scope.

#### Minor (Nice to Have)

- Предыдущий cadence Minor закрыт. Новых не найдено в fix-wave scope.

### Assessment

**Task quality:** Approved в scope повторной проверки.

**Reasoning:** Исправления устранены в точках возникновения дефектов: типы полученного урона отделены от исходных components, а жизненный цикл уже применённого drawback отделён от жизненного цикла экипированной ауры. Новые проверки наблюдают реальные последствия и учитывают границы/отсутствие побочных эффектов.

### Re-review evidence and limits

- Независимо прочитал изменённые участки входящего pipeline и актуальный полный combat module, сопоставил их с новыми assertions и append к model-report. Сначала общий вывод пакета был обрезан: недоставленный combat block прочитан адресным диапазоном; номера актуальных строк сверены `rg -n`.
- Новых нерешённых сомнений, требующих runtime probe, при чтении исправлений не возникло. Не повторял reported RED/GREEN, covering `191/191`, full suite или smoke. `191/191` — фактически заявленный implementer результат из append model-report, а не мой повторный запуск.
- Ветка, index, HEAD, product code, tests, UI/browser/remote не изменялись. Дописан только этот review artifact.
