# Модель Duskbound: wave overhaul

Состояние: модель заморожена для независимого ревью. База fea83b4; browser/UI/gallery не входили в работу исполнителя модели. Коммитов и публикации нет. Оригинальные JSON в games/duskbound/data не изменены: `git diff --exit-code fea83b4 -- games/duskbound/data` завершился с кодом 0.

## Проверки

- Снимок четырёх исходных model modules: `/tmp/duskbound-wave-baseline/`; исходный полный прогон `tests.txt`: 455/455.
- Первые 15 контрактов написаны до реализации: `/tmp/duskbound-wave-baseline/red.txt` — 0/15, отсутствие registry/state/APIs и исходные recovery дефекты.
- Дополнительные реальные RED→GREEN: `red-echo-menu.txt` (BV Echo и вход в ascendancy из intermission), `red-trap-starter.txt` (Fire Trap native DoT scaling, duplicate starter item ID), `red-rarity.txt` (fortified был 390 против 390 high-rarity), `red-utility.txt` (старый utility flask продолжал действовать), `red-equip-recovery.txt` (paused swap лечил 10→110 HP), `red-spark86.txt` (Spark многократно кастовался, но не попадал ни в одну из 9 неподвижных целей на расстояниях 86/156).
- Последний целевой прогон: `node --test tests/duskbound-wave-overhaul.test.mjs` — 41/41; `/tmp/duskbound-wave-baseline/green-41.txt`.
- Последний полный прогон: `node --test tests/*.test.mjs` — **500/500**, без skipped/cancelled; `/tmp/duskbound-wave-baseline/final-full.txt`. В общий набор входят параллельно добавленные родительские тесты.
- `node --check` пройден для восьми model modules и smoke script.
- Единственное изменение старого expectation согласовано родителем: общий каталог теперь 48 записей = 20 умений + 22 поддержки + 6 пассивов вместо 19. Остальные legacy assertions не ослаблялись.

Новые проверки охватывают все 20 реально повреждающих starter skills, все 22 поддержки (observable effect + incompatible rejection), все 21 ascendancy paths для no-Mana, typed hit/DoT и minion ownership, invulnerability/proximity shields, penetration/focus, native DoT без hit-only support leakage, brand/trap/bladefall задержки, bounded repeats, 4 active/5 links/library ranks, paused pickup/60 bag/atomic two-hand swaps, flask/dash/shrine/modal/dead границы, campaign/checkpoint/trials/endless и отдельные encounter reward IDs, caps/rolling instant budgets/combined continuous recovery.

## Публичные контракты

`core.mjs` экспортирует `ACTIVE_SKILLS` (20), `SUPPORT_GEMS` (22), `compatibleSupports(skillId)` (массив support definitions), `WAVE_MODIFIERS` (ID→definition). Definitions имеют id/name/description/icon/type/color/tags/max, supports — compatible IDs. `UPGRADES` остаётся общим каталогом (48); historical timed offers отфильтрованы до прежних 19. Современная применимость/штрафы — в `SUPPORT_GEMS`, а не в старых описаниях первых восьми поддержек.

Современный запуск: `createRun({mode:'waves',classId,startingSkill,seed})`; любой из 20 starter доступен любому из 7 классов, неизвестный starter заменяется class starter. Ровно один активный rank-one skill плюс классовый стартовый passive. Без `mode:'waves'` сохранён timed compatibility path (старые 5 skills/2 links).

Новые действия возвращают boolean, false сохраняет предмет/экипировку/phase; пояснение неудачной inventory/build операции — `run.actionError`. Старые tick/upgrade/paused/equipLoot возвращают run.

- `setActiveSkill(run,skillId,slotIndex)`, `linkSupport(run,skillId,supportId)`, `unlinkSupport(run,skillId,supportId)`; supports перемещаются между связями с сохранением learned rank; удаление связи не уничтожает камень.
- `nextWave(run,modifierId='normal')`, `continueEndless(run)`, `finishRun(run)`. `nextWave` только из intermission; `victory` не продвигается обычным tick; лишь Finish создаёт `won`.
- `resolveLoot(run,'equip'|'inventory'|'leave')`, `equipInventory(run,itemId)`, `unequipItem(run,slot)`, `dropInventory(run,itemId)`. ID сравнивается со стабильным item.id; 2hand displacement хранится целиком; место проверяется до мутации. Leave/drop сохраняют наземный предмет с задержкой повторного pickup 1,5 simulation seconds. Inventory operations доступны только в остановленных меню/intermission, не playing. Utility flask replacement сбрасывает прежнее действие и ограничивает старый запас новой capacity; life flask replacement не заправляет заряды.
- `useLifeFlask(run)`, `dash(run,{x,y})`, `activateShrine(run,optionalShrineId)` — только playing/alive. Space dash фиксированно 160 units, 2 charges/3s, .18s invulnerability; Q flask 3 doses, 30/40/50% HP за 2s, без stacking/full-HP spending.
- `getAdaptedNotableStats(run,node)` → массив строк, без мутации source stats. Guardian/Hierophant/Polymath/Mastermind имеют явные адаптации.

Наблюдаемые поля: `mode`, `wave={number,spawned,budget,active,cleared,campaignWon,endless,modifier,offeredModifiers,bossSpawned,bossDefeated}`, `inventory`, `activeSkills`, `supportLibrary`, `lifeFlask={charges,maxCharges,remaining,recoveryTotal,recoveryRemaining}`, `dash={charges,maxCharges,rechargeRemaining,invulnerable}`, `shrines`, `shrineBuff`, `chargePickups`, `actionError`. `wave.offeredModifiers` — массив IDs dense/fortified/empowered; подписи через WAVE_MODIFIERS. Шкала XP/предметные заряды/utility flask сохранены. State сериализуется JSON; прежний non-enumerable callback `_resumeProgress` сохранён.

VFX читают реальные `expandedSkill` events (`skillId`, `variant`, x/y/targetX/targetY/radius/life/maxLife/color; дополнительные segment/energy/repeat/teleport), projectile.skillId/type/source/context, и живые `skillJobs`, `skillGrounds`, `skillMinions`. Терминальные варианты включают fireballBurst, brandBurst, trapBurst, toxicPod, slamImpact, slamSpikeBurst, bladefallImpact, spiritBite. Classic 5 VFX pipeline сохранён. Spark: первый направленный снаряд + seeded scatter остальных; реальное изменение направления каждые .35s, до 4 отражений от terrain. Паузой замораживается вся симуляция.

## Recovery и локальные адаптации

Источник Leech: https://www.poewiki.net/index.php?title=Leech&oldid=1703625 — базовые 10% maxHP amount/instance, 2% maxHP/s/instance, 20% maxHP/s total. Amount cap применяется **до** instant split. Тест: 10000 physical spell hit, 1% leech, maxHP66, 30% instant → 1.98 HP немедленно и 4.62 remaining, rate1.32. TotalRecovery modifier масштабирует суммарное восстановление, не instance rate/duration. Исправлено и в legacy, где независимые существующие assertions остались зелёными.

Wave-only balance: passive regen ≤8% HP/s; совместно regen/leech ≤25% HP/s; rolling instant/on-kill budget ≤10% HP за simulation second. ES instant/block ≤10% maxES/s, ES leech ≤10%/s, recharge ≤30%/s. Life flask и явное level-up восстановление exempt. Dead не восстанавливается. Gear max-resource changes больше не лечат в paused equip/unequip loop; явный level-up HP gain сохранён.

Spendable Mana и её очереди отсутствуют; summary fields равны0. Flat item mana даёт .2 ES, increased mana → increased ES, mana regen → ES recharge, attack mana leech → bounded ES leech, on-kill mana → .2 ES. INT даёт .2% spell damage/point. Guardian aura без reservation явно использует величину `34+6*level+INT/2`, а не несуществующий spendable pool. Параметры gem supports — наш баланс, не заявленные PoE level20. BV Echo локально добавляет один клинок. Spark не допускает Returning. Native ED/FireTrap DoT отделён от hit-only supports. Fortified локально умножает rare/unique selection thresholds на1.3; forced rarity соблюдается.

## Воспроизводимый smoke

`node scripts/duskbound-waves-bot.mjs` → сохранённый `model-starter-smoke.json`: seed2304, 120s каждого из20 starters, public actions, existing smokeInput/takeSmokeLoot, STR allocations, реальные XP/level choices/loot/nextWave/Q/dash/shrine/asc. Все20 живы к120s, каждый дошёл до waves3–6. Никаких hidden invulnerability, HP boosts или принудительно убитых врагов в этом smoke. Это одна политика/seed, **не** доказательство баланса и не завершение кампании каждым стартером. В тестах отдельные phase/damage fixtures явно программные.

`node scripts/duskbound-waves-bot.mjs --ascendancies --duration=900` запускает21 честный play path; результаты более длинного прогона собирает родитель. `simulate({classId,startingSkill,ascendancyId,seed,duration})` экспортируется, summary включает peaks и turn guard. Browser/gallery/UI и полное ручное прохождение исполнитель модели не проверял.

## SHA-256 замороженного результата

```
371019024c6810d92f98b9225f29f2ffac5f65d6b507932ca2ee20c9ac148d0d  games/duskbound/core.mjs
f58e351503d3beb06f41075b9ab7df864f686788791d9f772e5703ec5589aa32  games/duskbound/classes.mjs
3dfedf03bc1ed3851bb4160984cefb56542c3f9e015e9d2ceb0aeb950325a248  games/duskbound/encounters.mjs
e5cad30b8475637e3e4c6e1d9a851e5d3ee4ce328310dad5041e617aef36a892  games/duskbound/uniques.mjs
7055b8d3d742a8980f5fc6a77fbdcdda4aa718ddc26e5f5d1a5d47f6c31c461f  games/duskbound/gem-catalog.mjs
699bd5f25fe8e19bcc76de9671ec528f5be60aec391b298444793f596118fad3  games/duskbound/expanded-skills.mjs
7f52a37ab2e0eef55352ece213fb5c7945df02b4521cf762cfd8cd8003c5a670  games/duskbound/run-systems.mjs
e5419b1dc03909eb18f4320210656dd088ef5e8452177aeeba26bfdb9a3260b6  games/duskbound/recovery.mjs
6616a741ce4fd2bf061c77b1758da001ab86142f18e1651a6a0fe285d2d2d457  tests/duskbound-wave-overhaul.test.mjs
bba084bce8d990b4a86dd33d1642188574c89e7c1b6016e845a1d0bafa159b89  tests/duskbound.test.mjs
5d9fc7b0fefcc72d4360e4354b8bff789de3be89152c660701bcddf4e351cfe3  scripts/duskbound-waves-bot.mjs
b721ab635a1beb74cc9988cb9b23e886c728233c43ffa9511943efb50b0a2cb8  docs/overhaul-tasks/model-starter-smoke.json
```

## Исправления после независимого model review — повторная заморозка

Четыре Important из `model-review.md` подтверждены самостоятельным запуском неизменённых `/tmp/duskbound-model-review-probes.test.mjs`: **0/4 до правок** (`/tmp/duskbound-model-review-red-confirmed.txt`), **4/4 после**. Восемь устойчивых регрессий добавлены в `tests/duskbound-wave-review-regressions.test.mjs`: первые семь дали 0/7 на прежней модели (`/tmp/duskbound-wave-review-red.txt`), отдельный typed support-component case также показал RED (`/tmp/duskbound-wave-review-support-red.txt`). Финальный совместный targeted run независимых probes и новых регрессий — **12/12**, лог `/tmp/duskbound-wave-review-targeted-green.txt`.

1. Arc сохраняет три врождённые цепи, добавляет классовые и support chains. Реальная первая атака повреждает четыре разные доступные цели; invulnerable промежуточная цель исключается.
2. SRS теперь имеет одного владельца движения, пятисекундного lifetime и огненного melee bite — expanded skill loop. Общий legacy ally loop не запускает для него возврат к герою, второе уменьшение life, respawn или чужой Winter Orb. Ауры, ES, regen, action/movement speed и заморозка применяются через общий defensive refresh в собственном цикле. Регрессия проверяет путь к цели x300, остаток life4 после одной секунды, 11 реального damage против fireResistance50%, отсутствие любых projectiles и удаление духа после истечения life/смерти.
3. Профильные fire/cold/lightning increases выбираются по фактическому damageType, включая новые умения и сохранённые small nodes. Общие и типовые increases разделены при формировании компонентов: усиление fire не раздувает lightning часть смеси. Отдельно исправлены support-added компоненты: получают модификаторы собственного типа, не всей смеси; физический main hit остаётся неизменным. Нативный Fire Trap/Essence Drain DoT использует отдельную основу до hit-only added components и поддержек. Actual-hit checks используют фиксированные critical/random и независимые численные ожидания, в том числе разные resistance по компонентам.
4. Earthshatter spikes сохраняют каждый исходный компонент в масштабе .25. С Added Fire+Lightning rank1 это `{physical:16.25,fire:3.25,lightning:3.25}`; фактическое попадание по fireResistance50%/lightningResistance75% равно18.6875, а не превращает всё в physical.

Решение родителя по node922: стандартный ES модели уже поглощает входящий урон всех типов. Дополнительная ветка share была недостижимой и удалена только для waves. Никакого нового численного DR не добавлено. Сохранены 30% increased maxES и существующее ES-based damage scaling. Adapted description больше не обещает отдельные10%; прямо объясняет отсутствие дополнительного снижения урона. Legacy mana share не изменён. Численные probes на ES0/10/50/100/200 и проверка текста покрывают это решение. Binding spec обновляет родитель.

Charge pickups этим набором не уплотнялись и не удалялись: скрытая потеря зарядов из-за нового cap не введена. Остальные APIs, wave/inventory/recovery contracts и исходные JSON сохранены. `git diff --exit-code fea83b4 -- games/duskbound/data` — код0. Проверки `node --check` четырёх изменённых модулей прошли.

**Повторный полный прогон:** `node --test tests/*.test.mjs` — **509/509**, fail/skipped/cancelled0; `/tmp/duskbound-wave-review-full.txt`. Все прежние 41 wave regression также выполнены в составе набора. Прежний `model-starter-smoke.json` относится к первой заморозке, не выдаётся за повторный 120s smoke после review fixes; browser и длинные play paths повторяет родитель.

Новые SHA-256 заменяют предыдущие значения для этих файлов; четыре остальных model modules не менялись:

```
aa6da09ea240e04cc81756c2dac32190c85280de14e62482cbcf2113d53556ea  games/duskbound/core.mjs
745dc2fb6cbe279fc9e6324d4dcc7853adb361cec77e0ce1716330f3a73baf4a  games/duskbound/classes.mjs
3ccda5e54660811dca16e7083b7c6d30862d2edc515fcbf64d272c3a7ea21530  games/duskbound/gem-catalog.mjs
c752dd2f71a4cbcece88b277e2e8a552d12cd107f1bc114c3f8002749ee3c659  games/duskbound/expanded-skills.mjs
10a7d444cc45cd60c8eb9ec40adf2a9ea3d7b5c655bd4cf954699e08aad9ed50  tests/duskbound-wave-review-regressions.test.mjs
```

## Соседний native DoT дефект после re-review — третья заморозка

Подтвердил Toxic Rain regression: `toxicPod` продолжал формировать native chaos DoT из суммы компонентов попадания, хотя `nativeDotDamage/dotDamage` уже существовали. Воспроизведение реальными `.05s` ticks с attack addedFire100: урон к `.6s` вырос с9.45 до40.95; отдельный modified hit не является частью этого чистого DoT сценария. RED: `/tmp/duskbound-native-dot-red.txt`.

Исправление устраняет дублированный выбор основы: общий `ground` helper Fire Trap/Toxic Rain теперь сам принимает только `skill.dotDamage`, без параметра с произвольным hit damage. Essence Drain использует то же поле из projectile context; fallback `hitDamage*.7` удалён. Поля hit damage/компонентов не менялись.

Две новые actual-tick регрессии добавлены в review test file. Toxic Rain сохраняет9.45 damage за первые `.6s` и12.6 за следующие `.2s` при attack addedFire/addedLightning, elemental damage increases и несовместимых hit-only support links. Положительные случаи: generic damage+.5 даёт18.9 за `.2s`, Concentrated rank1 даёт15.12. Для каждого из трёх native DoT emitters Fire Trap/Essence Drain/Toxic Rain проверен отдельный `.2s` интервал после попаданий/приземлений: соответственно5.66048/4.17088/12.6; hit-only добавки этих чисел не меняют. Generic increases усиливают соответствующую основу, а matching fireDamage усиливает Fire Trap native DoT до10.98048 за тот же интервал.

Affected targeted run `node --test tests/duskbound-wave-review-regressions.test.mjs tests/duskbound-wave-overhaul.test.mjs /tmp/duskbound-model-review-probes.test.mjs`: **55/55**, `/tmp/duskbound-native-dot-green.txt`. `node --check` двух изменённых production modules прошёл. Полный набор по поручению родителя не повторял; итоговый fullsuite выполняет родитель после интеграции.

Обновлённые SHA-256, остальные model modules не менялись:

```
d823ec00237231e4912b11c9de6bc9164dd543d045143381338594833abba1f1  games/duskbound/core.mjs
21caeddf899746d02f656aa5a47e562a3741350a3c11e12a9717fa63884dcd2f  games/duskbound/expanded-skills.mjs
feee6699103a844b528ca5f82ca009dc33026b2e3294444d1fd655f49de037c8  tests/duskbound-wave-review-regressions.test.mjs
```

## Два Important из whole-feature review — четвёртая заморозка

Прочитал `final-review.md` полностью. Оба поведения воспроизведены до правок новыми actual-behaviour tests: Essence Drain Greater Volley rank1 создавал1 снаряд вместо3; Vitality при HP10/max57 оставлял HP10/max82 вместо HP35/max82. Лог RED: `/tmp/duskbound-final-review-red.txt`.

- Essence Drain создаёт весь ограниченный залп `skill.projectiles` (общий cap30 сохраняется), симметричным веером; каждый projectile содержит skillId drain, player actor, chaos type и applyDrain context. Проверены public support linking rank1/rank3 → реально3/7 снарядов с независимо известным hit damage25.3232/18.296012; центральная и боковые неподвижные цели получают попадания и собственный Essence Drain DoT. Дополнительные снаряды экипировки/Восхождения также реально создаются (проверка5 снарядов).
- Vitality восстанавливает ровно25 HP отдельной одноразовой наградой после успешного выбора в waves. Награда не проходит через rolling instant budget, как и другие явные upgrade rewards. Общий resource/gear refresh по-прежнему не лечит. Проверены HP10→35/max57→82, full HP→новый максимум82, повторный выбор, обычный refresh, неподходящие phases, capped rank5 и HP0. Для modern upgrade action добавлен ранний dead guard; восстановление не воскрешает и не запускает upgrade при HP0.

Новые два случая GREEN вместе со всеми прежними review regression tests: **12/12**, `/tmp/duskbound-final-review-green.txt`.

Прицельный covering run `node --test tests/duskbound-wave-review-regressions.test.mjs tests/duskbound-wave-overhaul.test.mjs tests/duskbound.test.mjs tests/duskbound-classes.test.mjs /tmp/duskbound-model-review-probes.test.mjs`: **185/185**, fail/skipped/cancelled0; `/tmp/duskbound-final-review-covering.txt`. Отдельный прежний независимый `/tmp/duskbound-model-rereview-toxic.test.mjs`: **1/1 GREEN**, `/tmp/duskbound-final-review-toxic-probe.txt`. Whole-feature reviewer запускал свои два первоначальных probes через stdin, отдельного пути к ним в отчёте нет; постоянные реальные регрессии теперь находятся в общем review test file. Node syntax checks двух изменённых production modules прошли. Полный suite по поручению родителя не повторял; итоговый fullsuite/browser acceptance остаются у родителя.

Обновлённые SHA-256, остальные model modules не менялись:

```
f5e6c43b15f7df6204249118da38cc0b4a591280e09c47bc5ad23d3f748ad83c  games/duskbound/core.mjs
18ea2e1e5b9dc260327d7ce847831b06d43b7a16479044d2694da6566eb7f6a5  games/duskbound/expanded-skills.mjs
9cfbf9784a0aa8bebf58d1a4e1caa18e0f384048d8263fffe6ebd68982176cf2  tests/duskbound-wave-review-regressions.test.mjs
```
