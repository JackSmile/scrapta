# Whole-feature review: Duskbound wave overhaul

2026-11-04. **REQUEST CHANGES: 2 Important/P2, Critical не найдено.** Это независимое ревью интеграции; scoped model/UI approvals не заменяют этот verdict. Производственные файлы не менял, браузер и полный suite не запускал.

Проверил общий diff `/tmp/duskbound-overhaul-final-review.diff` от опубликованной базы `fea83b41ab572f8c1dd2d30c150d7522fa503c4d`, binding wave design, текущие model/UI modules, существующие регрессии и отчёты. Также прочитал последующие текущие изменения pause→build, библиотеки/четвёртого слота, подсказок Восхождения, procedural gem glyphs, responsive CSS и state-driven flask/dash/charge/shrine VFX.

## Important 1 — Greater Volley штрафует Essence Drain, но не добавляет снаряды

Место: `games/duskbound/expanded-skills.mjs:29`; связанный контракт `gem-catalog.mjs` (`volley`, `applyGemSupports`).

`drain` — допустимый получатель Greater Volley; интерфейс обещает +2 снаряда/ранг и штраф урона. Но ветка `drain` вызывает `shoot` ровно один раз, игнорируя `skill.projectiles`. Изменение metadata даёт ложное впечатление действующей поддержки, тогда как реально игрок получает только штраф к попаданию. То же игнорирование затрагивает дополнительные снаряды от экипировки/Восхождения.

Независимый probe: waves/witch, starter drain, seed123; директор выключен, terrain пуст, неподвижная цель HP100000 в (300,0). Поддержку rank1 связал через public `linkSupport`, затем public `setPaused(false)` и `tick(.05)`. Ожидаемые 3 реальных снаряда → фактически 1. Отдельное сравнение рангов 0/1/3 дало `skillStats.projectiles` 1/3/7, но actual projectile count всегда 1; damage единственного снаряда 29.792/25.3232/18.296012. Это противоречит обязательному реальному действию валидных supports, а не исходным числам PoE.

Нужна генерация всего залпа Essence Drain с корректными actor/DoT contexts и регрессия по реальным снарядам/попаданиям, включая боковые цели. Проверка только `skillStats` этот дефект не обнаруживает.

## Important 2 — Vitality больше не выполняет обещанное лечение

Место: `games/duskbound/core.mjs:639–640`, подавление deltaMax в `games/duskbound/classes.mjs:206`.

Карточка `UPGRADES.vitality`, которую реально выводит современный `upgradeCard`, обещает «+25 к запасу здоровья и восстановление 25 здоровья». После защиты от лечения при смене вещей `refreshClassResources` в waves не повышает текущие HP. `chooseUpgrade` отдельно запускает только визуальный heal effect, поэтому награда лечения исчезла вместе с нежелательным лечением экипировкой.

Независимый probe: waves/witch/arc, hp10/max57, phase upgrade, offered vitality; public `chooseUpgrade('vitality')` → hp10/max82, phase playing. Должно быть hp35/max82 по явной карточке. Исторический контракт также независимо зафиксирован тестами `tests/duskbound.test.mjs` («vitality adds 25 max HP and heals exactly 25 HP») и `tests/duskbound-classes.test.mjs` («class vitality restores exactly 25 health without double counting»). Binding spec сохраняет явные level-up rewards вне recovery caps; требования убрать это лечение нет.

Нужно восстановить отдельную одноразовую награду Vitality в waves, сохранив запрет лечения при gear/resource refresh. Проверить ровно +25, clamp к максимуму и отсутствие повторного лечения при повторном выборе/обычном refresh.

## Независимые проверки и пределы

- Выполнил два assertion-based Node probes через stdin: **0/2 GREEN, 2/2 RED**, оба падают на поведении (`1 !== 3`, `10 !== 35`), не на импортах или окружении. Фикстуры программные; это не браузерное прохождение.
- Прочитал `/tmp/duskbound-wave-final-full.tap`: действительно **511/511**, fail/skipped/cancelled0. Не запускал его повторно. Зелёные существующие тесты не покрывают эти два modern integration случая.
- По чтению текущих путей не нашёл отдельного доказанного Critical/Important в default UI waves routing, frozen loot/intermission/victory, atomic displaced-item ownership/full-bag projection, finite spawn/clear и endless encounter reward identity, сохранении lifeFlask charges, recovery budgets/death guards, выделении native DoT и SRS actor/lifetime после прошлых fixes. Это вывод ограниченного code review, не доказательство всех возможных сочетаний.
- Render использует `run.time` вне меню; новые jobs/grounds/actors рисуются из симуляции, reduced effects сохраняет предусмотренные boundaries. Прочитал текущий responsive source fixture: он меняет только размер iframe, без подмены gameplay state. Реальный мобильный visual QA, loot dialog и final screenshots остаются у родителя.
- Прочитал завершённый `final-ascendancy-smoke.json`: все 21 случая присутствуют, но Ascendant/Reliquarian имеют 0 allocated nodes, несколько других путей не дошли до всех четырёх. Эти результаты нельзя называть полным игровым покрытием всех 84 notables. Полного ручного прохождения и полноты баланса этот review не заявляет.

Публикация требует закрыть два Important выше и завершить оставшийся browser acceptance. Производственные исправления, commit и push в этом ревью не выполнял.

## Повторное ревью двух исправлений — итоговый verdict

**APPROVED в проверенном whole-feature code scope: оба Important закрыты, незакрытых Critical/Important этого ревью нет.** Эта секция заменяет первоначальный verdict. Browser acceptance и окончательный свежий fullsuite остаются отдельной проверкой родителя; это одобрение кода не утверждает завершение этих действий.

Проверил изменения `expanded-skills.mjs`, `core.mjs` и две новые регрессии, включая соседние ограничения. Hashes совпадают с четвёртой заморозкой `model-report.md`: core `f5e6c43b…`, expanded skills `18ea2e1e…`, review regressions `9cfbf978…`.

- Essence Drain теперь испускает весь фактический залп, ограниченный 30 снарядами. Каждый сохраняет player actor, chaos type, `applyDrain`, penetration/chain/return и отдельный native DoT context через общий projectile helper. Новая регрессия проверяет 3/7 реальных снарядов, численный hit penalty, попадания и DoT центральной/боковых целей, а также 5 снарядов от gear+class modifiers.
- Vitality даёт отдельные +25 HP только после успешного modern выбора, с clamp к новому максимуму. Общий resource refresh по-прежнему не лечит; добавлен early dead guard. Регрессия проверяет независимость награды от instant recovery budget, повторный вызов, full HP, неправильную phase, rank cap, dead и обычный refresh.

Самостоятельно повторил **оба исходных неизменённых stdin probes: 2/2 GREEN**, вместо прежнего 2/2 RED. Затем `node --test --test-name-pattern='final review|all native DoT emitters' tests/duskbound-wave-review-regressions.test.mjs` — **3/3 GREEN**, fail/skipped/cancelled0: две новые регрессии плюс actual-tick проверка изолированного DoT у Fire Trap/Essence Drain/Toxic Rain. В выбранный запуск действительно вошли нужные сценарии; полный suite повторно не запускал.

Новых доказанных blockers в исправлениях и непосредственно соседних путях не обнаружил. Дополнительное browser сообщение родителя про natural loot→stash→equip и мобильные размеры принято как его evidence, самостоятельно браузер не использовал. Исходные ограничения по полноте баланса, 84 notables и ручному прохождению сохраняются.

## Release URL follow-up

Прочитал `scripts/stamp-duskbound-release.mjs`, три сгенерированные HTML import maps и последние UI label/map-tip изменения. **Новых Important/Critical нет; code verdict остаётся APPROVED.** Read-only Node assertions подтвердили 3 страницы × 22 module fingerprints, 9 CSS/root-script fingerprints и 282 разрешения относительных dependency edges для localhost и GitHub Pages `/scrapta/`. Import map стоит до entry module; canonical keys ведут на версии по содержимому, зависимости из query-versioned modules разрешаются в те же canonical keys. JSON provenance/assets не менялись этим выпуском. Сам stamping script не запускал, чтобы сохранить read-only scope; повторную идемпотентность проверил родитель. Настоящую загрузку module graph проверяет родитель в браузере.

Одна неблокирующая Minor/P3: новый текст build close после `refreshBuild` временно вычисляется с `buildReturn='build'` внутри `showBuild(false)` и остаётся «Вернуться в ночь», хотя `previous` затем возвращает реальный путь в pause/wave. Начальное открытие и само закрытие работают правильно; только подпись после фильтра/rewire/equip расходится с целью. Сообщил родителю. CSS скрытия first-tip при expanded map не затрагивает gameplay.
