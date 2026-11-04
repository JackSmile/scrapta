# Независимое ревью модели wave overhaul

Вердикт: **REQUEST CHANGES — 4 Important блокера**. Critical не обнаружил. Модель пока нельзя считать соответствующей требованиям о разных исполняемых механиках всех 20 умений, сохранении типизированного урона и действующих бонусов. Производственные файлы не менял.

Проверил `model-brief.md`, binding design, Task1 плана, `model-report.md`, `/tmp/duskbound-overhaul-model-review.diff`, соответствующие реализации и новые тесты. SHA-256 всех восьми model modules совпали с замороженным отчётом. UI/browser не входят в это ревью.

## Important 1 — Arc теряет собственные цепи

Место: `games/duskbound/classes.mjs:307`; связанный код `expanded-skills.mjs:4,33`.

`expandedSkillBase` задаёт Arc базовые 3 цепи, но `classSkillModifiers` безусловно заменяет `values.chain`: для любого умения без tag `projectile` получается 0. Arc имеет tag `chain`, но не `projectile`, поэтому без поддержки Chain вообще не перескакивает. Даже с поддержкой получается только число поддержанных цепей, без собственной базы.

Основание: binding spec требует отдельную реальную chain-механику; registry описывает Arc как молнию, перескакивающую между разными целями.

Воспроизведение: wave run, witch, starter `arc`, seed123; директор выключен, terrain пуст; четыре доступные неподвижные цели с HP100000 в x=60/150/240/330, y=0. После одного `tick(.05)` урон `[37.24,0,0,0]`, `skillStats(...,'arc').chain === 0`. Все четыре находятся в радиусе выбора следующего звена.

Нужно сохранить врождённые цепи при добавлении классовых/поддерживающих модификаторов и проверить фактическое попадание по нескольким разным целям.

## Important 2 — SRS обрабатывается двумя боевыми циклами и стреляет Winter Orb

Место: `games/duskbound/classes.mjs:720–725,746–764`; второй обработчик — `expanded-skills.mjs:63–64`.

Новые `skillMinions` добавлены в старый общий цикл союзников. Его ранний выход предусмотрен только для `run.minions`; временный SRS продолжает исполнение, притягивается назад к позиции героя, ещё раз теряет `life`, а затем попадает в fallback с `skillStats(run,'bolt',ally)`. Это реальный холодный projectile, хотя герой знает только SRS. Духи также используют общий `shotTimer` для укусов и старой стрельбы.

Основание: binding spec требует разные исполнения призывов; catalog обещает временных огненных духов, преследующих и кусающих врага. Чужой cold skill вместо этого меняет как тип урона, так и применимость связанной поддержки.

Воспроизведение: witch, единственный starter `spirits`, seed123; одна неподвижная цель x=300. Уже после первого `tick(.05)` есть projectile `{skillId:'bolt',type:'cold',source:'minion',actor:{kind:'minion',id:2,ownerId:'player'}}`. За 5s цель получает урон от посторонних снарядов; духи притягиваются примерно к x83 и не достигают дистанции укуса у цели x300. У первого духа спустя 2.5 simulation seconds остаётся `life≈.05` из начальных 5: срок жизни уменьшается двумя циклами.

Нужен один владелец движения, времени жизни и атаки SRS. Общую защиту/ауры можно применять без запуска старой стрельбы.

## Important 3 — Новые элементальные умения игнорируют профильные damage-бонусы

Место: `games/duskbound/classes.mjs:267,271,316`.

Типизированные увеличения main damage всё ещё выбираются только по старым ID `bolt`/`nova`. Новые Fireball/Fire Trap/brand/Arc/Spark/Ice Nova/Lightning Strike имеют правильный `damageType`, но соответствующий `fireDamage`/`coldDamage`/`lightningDamage` из экипировки и small modifiers не добавляется к их основному урону. Общие elemental/spell modifiers работают, поэтому общий smoke этого не выявляет.

Основание: требования сохранить классы/84 notables/предметные эффекты, типизированный боевой контекст и действующие бонусы; названный fire damage должен усиливать fire hit, независимо от ID умения. Это не предложение о новых числах баланса.

Воспроизведение: fresh witch run, seed123, соответствующий starter; добавить кольцо с одним modifier `fireDamage:1`, `coldDamage:1` или `lightningDamage:1`. До/после:

| Умение | Modifier | damage до | damage после |
| --- | --- | ---: | ---: |
| Fireball | fireDamage:1 | 44.688 | 44.688 |
| Ice Nova | coldDamage:1 | 46.816 | 46.816 |
| Arc | lightningDamage:1 | 37.24 | 37.24 |

Те же неизменные значения подтвердил через `classHit` с отключённым critical и фиксированным random. Нужна типовая обработка всех компонентов с сохранением legacy path; регрессии должны проверять не только metadata.

## Important 4 — Earthshatter spikes превращают added fire/lightning в physical

Место: `games/duskbound/expanded-skills.mjs:56`.

Вторичные spike jobs сохраняют суммарный `damage`, но явно удаляют `components`. При попадании `classHit` восстанавливает единственный компонент по `damageType:'physical'`. Поэтому поддержка Added Fire/Added Lightning и типизированные добавки предметов исчезают как тип, продолжая наносить весь добавленный объём физическим уроном. Меняются resistance/armour, ailments и взаимодействия с типовыми эффектами.

Основание: binding spec требует proper typed hit contexts и реальные эффекты поддержек, включая вторичные ограниченные исполнения.

Воспроизведение: rank1 slam + rank1 Added Fire. Исходный удар содержит `{physical:65,fire:13}`, всего78. Созданный spike содержит `damage:19.5`, `damageType:'physical'`, `components:undefined`; фактический callback попадания также получает только physical context. При текущем коэффициенте spike .25 ожидается сохранить смесь `{physical:16.25,fire:3.25}`, а не изменить тип этих 3.25 единиц.

## Отдельная неразрешённая адаптация 922

`classes.mjs:408–409`: после стандартного поглощения ES выполняется дополнительное `min(p.energyShield, damage*.1)`. Эта величина **всегда нулевая**: либо урон уже стал0, либо ES уже стал0. Проверил hit100 при ES0/10/50/100/200 с node922 и без него, с одинаковыми max resources: HP damage и оставшийся ES идентичны во всех случаях. Пустой ES действительно не даёт бесплатной защиты, но заявленная отдельная 10% share-механика не исполняется ни при каких ресурсах.

Binding spec и adapted description требуют явную замену исходного mana share. Однако обычный ES в этой модели уже поглощает все типы входящего урона. Простая перестановка этих двух операций также не создаст отдельного эффекта. Поэтому не придумываю новый численный результат: нужно согласовать содержательную адаптацию этого пункта либо явно принять его избыточность и честно описать её. Это дополнительный spec gap, отдельный от четырёх воспроизведённых блокеров выше.

## Проверки и пределы вывода

- Прочитал `/tmp/duskbound-wave-baseline/final-full.txt`: действительно 500/500, fail/skipped/cancelled0. Сам полный набор не повторял по условию задания.
- Независимые targeted checks: `node --test /tmp/duskbound-model-review-probes.test.mjs`. Все четыре сценария выше падают assertion-ошибками на замороженной модели, а не ошибками импорта/среды. Лог: `/tmp/duskbound-model-review-probes.txt`. Это ожидаемый RED с доказательством дефектов, не заявка на исправление.
- Дополнительные изолированные probes подтвердили реальный cold projectile SRS, двойное уменьшение life, неизменность typed hit и нулевой share922. Фикстуры программные, с неподвижными целями и выключенным директором; это не полноценное прохождение.
- По чтению wave/recovery/inventory кода не нашёл отдельного доказанного Important в finite budget/checkpoint/endless encounter identity, отсутствии timed spawner, caps recovery, paused loot и atomic displacement. Это ограниченный вывод review, а не независимое повторное прохождение всех их тестов.
- Текущие проверки `каждый starter наносит какой-либо урон` и `поддержка меняет хотя бы одно поле skillStats` недостаточны: SRS проходит первой проверкой за счёт чужого bolt, а исходная chain-механика Arc вовсе не проверяется. All21 no-Mana case проверяет нулевую Mana и тексты, но не полезный observable эффект каждого преобразованного свойства. Нужны регрессии конкретных механик и typed взаимодействий после исправлений.

Производственные исправления/рефакторинг не выполнял. Повторный verdict возможен после устранения четырёх Important и targeted регрессий; исходные 500/500 сами по себе эти нарушения не исключают.

## Повторное ревью исправлений — итог второй заморозки

**REQUEST CHANGES: исходные четыре Important закрыты, найден один соседний Important (Toxic Rain).** Эта секция заменяет первоначальный вердикт для текущей заморозки.

Проверил новые hashes: `core` aa6da09e…, `classes` 745dc2fb…, `gem-catalog` 3ccda5e5…, `expanded-skills` c752dd2f…, новые регрессии 10a7d444… — совпадают с повторным implementation report. Прочитал обновлённую binding spec. Самостоятельно выполнил `node --test /tmp/duskbound-model-review-probes.test.mjs tests/duskbound-wave-review-regressions.test.mjs`: **12/12 GREEN**, без skipped/cancelled. Восемь новых регрессий проверяют реальные hits, resistances, lifetime, движение, aura/freeze и отсутствие чужого skill, а не только изменение metadata.

Исходные замечания:

- Arc сохраняет три собственные цепи, добавляет классовые/support chains, пропускает invulnerable цели; проверка реального урона четырём целям проходит.
- SRS исключён из второго legacy attack/lifetime цикла; его собственный обработчик учитывает defensive refresh, regen, movement/action speed. Проверки движения к x300, fire bite11 после fireResistance50%, пятисекундной жизни и отсутствия projectiles проходят.
- Typed increases теперь выбираются по фактическому типу. Смешанные gear/support компоненты получают собственные типовые бонусы без усиления несвязанной части. Проверки с независимыми численными ожиданиями проходят.
- Earthshatter spikes сохраняют .25 каждого компонента; реальный hit по разным fire/lightning resistance проходит.

Вопрос922 **закрыт согласно уточнённой spec**, без нового численного бонуса: недостижимой waves share-ветки больше нет, сохранены30% maxES и ES-based damage scaling, adapted text прямо не обещает дополнительного damage reduction. Legacy share остаётся. Это соответствует согласованному уточнению, а не первоначальному обещанию отдельного10% эффекта.

### Новый Important — Toxic Rain конвертирует flat elemental hit damage в chaos DoT

Место: `games/duskbound/expanded-skills.mjs:53`; правильная отдельная DoT-основа уже вычисляется в `classes.mjs`/`gem-catalog.mjs`.

Toxic pod создаёт ground из `job.skill.damage*.7`, хотя `damage` после формирования hit components включает `addedFire`/`addedLightning` экипировки. Затем ground удаляет components и объявляет весь результат `type:'chaos',isDot:true`. В отличие от исправленного Fire Trap, Toxic Rain не использует `job.skill.dotDamage`. Это нарушает typed damage и отделение native DoT от добавленных hit components, без какого-либо явно разрешённого преобразования fire/lightning→chaos.

Независимое воспроизведение через реальные `core.tick`: waves/witch/toxic, seed123; директор выключен, terrain пуст; цель HP100000, x300; 12 ticks по.05s. Кольцо без mods даёт pod damage21/s, typechaos, HP цели99990.55. То же кольцо с единственным `addedFire:100` либо `addedLightning:100` даёт pod damage91/s, всё ещё typechaos, HP99959.05. При этом в обоих вариантах `skillStats(...,'toxic').nativeDotDamage===30` и `.dotDamage===21`: рассчитанная корректная основа просто не используется.

Проверка `/tmp/duskbound-model-rereview-toxic.test.mjs` воспроизводит **RED1/1**, assertion `91 !== 21`; проверка выполняется и падает на поведении, не на среде. Нужна передача отдельного native DoT в Toxic ground и регрессия для actual ground/hit, а также сохранение действующих area/number modifiers. Нельзя закрыть дефект только assertion на `.dotDamage`, поскольку это поле уже правильно и сейчас.

Прочитал `/tmp/duskbound-wave-review-full.txt`: **509/509**, fail/skipped/cancelled0; сам полный набор повторно не запускал. Browser/UI не проверял, production не менял. Остальные исходные границы ревью сохраняются. Текущий единственный найденный незакрытый блокер — Toxic Rain выше.

## Третья заморозка — финальный verdict модельного ревью

**APPROVED в проверенном scope: все пять найденных Important закрыты, незакрытых блокеров этого ревью нет.** Эта секция заменяет предыдущие текущие verdict; она не является общим browser/UI или whole-feature approval.

Перепроверил оставшийся Toxic Rain дефект и общий native DoT путь, без расширенного повторного аудита. `ground` теперь сам берёт только `skill.dotDamage`; оба вызова Trap/Toxic не передают альтернативный hit total. Essence Drain также берёт отдельный `context.dotDamage`, fallback на `hit damage*.7` удалён. Контекст остаётся native fire/chaos DoT без added hit components. Area/number mechanics не удалены, Concentrated продолжает усиливать корректную DoT-основу.

Самостоятельно выполнил прежний независимый RED probe `/tmp/duskbound-model-rereview-toxic.test.mjs`: **GREEN1/1**. Затем целевой запуск `node --test --test-name-pattern='Toxic Rain|all native DoT emitters' /tmp/duskbound-model-rereview-toxic.test.mjs tests/duskbound-wave-review-regressions.test.mjs`: **3/3**, fail/skipped/cancelled0. В выбранный запуск действительно вошли независимый probe и две новые actual-tick регрессии. Они проверяют отрицательные случаи flat fire/lightning, elemental increases, невалидные links и положительные generic/Concentrated modifiers, а также отдельный интервал native damage Trap/Drain/Toxic. Ожидаемые12.6/.2s Toxic,5.66048/.2s Trap и4.17088/.2s Drain проходят; extra elemental hit damage их не меняет.

SHA-256 текущих изменённых файлов совпадают с третьей заморозкой implementation report: core `d823ec00237231e4912b11c9de6bc9164dd543d045143381338594833abba1f1`, expanded skills `21caeddf899746d02f656aa5a47e562a3741350a3c11e12a9717fa63884dcd2f`, review regressions `feee6699103a844b528ca5f82ca009dc33026b2e3294444d1fd655f49de037c8`.

Production не менял; полный набор и браузер не запускал. Финальный свежий fullsuite и whole-feature review выполняет родитель. Исходные ограничения этого модельного review сохраняются.
