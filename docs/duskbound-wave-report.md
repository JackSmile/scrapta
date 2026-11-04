# Duskbound: волны, камни и инвентарь — 04.11.2026

Состав:20 умений с выбором стартового после класса,22поддержки,4активныхслота×5связей, библиотека изученных камней,60ячеек сумки, пауза добычи с Надеть/В инвентарь/Оставить, лечебный флакон, отсутствие маны,12волн с бесконечным продолжением, миникарта, рывок, святилища и риск/награда.7классов/21Восхождение/84ключевыхузла и17PoEуников сохранены.

## Подтверждённые проверки текущего обновления

- Полный Node suite: `node --test tests/*.test.mjs` —513/513, fail/skipped/cancelled0, лог `/tmp/duskbound-wave-final-full.tap`.
-20starter smoke по120simulationseconds, seed2304:20живы, волны3–6, no turnguards. Реальные public decisions без invulnerability/подменыHP: `final-starter-smoke.json` в `overhaul-tasks`.
-21Ascendancy play paths по900simulationseconds, seed2304:14 достигли victory после12волн,7остались playing на волнах3–12,0погибших и0turnguards. Итог: `overhaul-tasks/final-ascendancy-smoke.json`. Все21пути были выбраны по ходу игры; не все84ключевыхузла были куплены в этих прогонах. Это одна политика и seed, не доказательство баланса всех сборок.
- Scoped independent model review:5Important найдены и закрыты через actual damage/actor/lifetime/DoT regression tests; final APPROVED в `overhaul-tasks/model-review.md`. UI review:3Important закрыты, APPROVED в `overhaul-tasks/ui-review.md`.
- Браузер: настоящий класс→выборArc/Flicker/RF→бой; повышение уровня→новоеумение; FasterAttacks→выборполучателя→переносмеждуумениями; атрибуты; передышка→сборка→передышка; первое Восхождение послеwave2; Brutus наwave3; Tab и Space; меню/пауза. Реальная добыча элиты: магические перчатки→paused loot→В инвентарь→bag1→inspect/filter/sort→Надеть→bag0/slotgloves; снять→drop→повторныйpickup; Оставить→повторныйpickupчерез1.5simulationseconds→Надеть. На всём диалоге время не двигалось между инструментальными наблюдениями; Leave возобновил01:20→01:22. Четыре активныхумения достигнуты реальными levelup choices.
- Галерея:20 отдельных навыков и4сочетания нанесли реальный урон манекенам. Spark сначала дал0урона/12.8с; targeted regression и изменение реальных траекторий исправили случай; браузерный rerun70урона/.4с. Console errors/warnings пусты в прочитанных логах.
- Настоящие внутренние viewport390×844 и844×390 проверяются через явно обозначенную source-fixture `tests/browser-fixtures/duskbound-responsive.html`. Внешний viewport capability не изменил фактические1280×720, поэтому не считается мобильным доказательством. В iframe состояние и HP не подменяются. Найденный negative-overflow mobile starter исправлен: верх доступен, список прокручивается отдельно, кнопкастарта видна. Большая карта portrait: y250–563; кнопки действий y606.5–728 и joystick y634–725, пересечения нет. Landscape844×390: карта y113–280.2, действия y301.5–368, пересечения нет; firstTip/waveNotice скрываются на большой карте. При боссе landscape-карта уходит вправо, полоса босса ограничена55%ширины. Эти последние правила проверены чтениемCSS; реальная мобильнаявстреча сбоссом отдельно не проигрывалась.

## Найденные и устранённые причины

Leech instances не имели общего потолка; instant split происходил до ограничения instance. Перенадевание max-resource gear лечило на deltaMax и давало бесконечное восстановление в паузе. Исправлены ceilings и порядок, сохранено явное level-up лечение. После review исправлены native Arc chains, SRS double owner/чужой cold bolt/двойной lifetime, профильные элементальные бонусы новыхумений, типы secondary spikes и hit-only leakage в native DoT. Поддержки проверяются не только по изменению metadata, но и по фактическому типизированному урону.

## Адаптации и ограничения

Это самостоятельная2Dадаптация, не полная симуляцияPoE. Исходные sourceJSON сохранены. Числа современных supports, радиусы, автоматизация, recovery ceilings и мана→ES — наш баланс и явно описаны. Дополнительный10%mana-share Hierophant удалён как избыточный: текущий ES уже поглощает все типы урона; retained30%maxES/ESdamage отражены честно, бесплатногоDR нет.

В новых15VFX проверены механики/теги по Wiki, но не заявлено покадровое соответствие исходным3Dанимациям или просмотр новых видео. Отдельные галереи — source fixtures с неподвижными целями, основнойbrowser run — реальное управление. Один seed и один бот не доказывают баланс всех сборок. Реальные устройства, Safari/Firefox и полное ручное прохождение12волн не заявляются. Тиминговый legacy path сохранён ради исторических контрактов; основнойUI явно запускает waves.

Final whole-feature review: APPROVED после двух дополнительных исправлений (Drain Volley реально испускает3/7снарядов; Vitality отдельно лечит25HP). Исходные независимые probes2/2RED→2/2GREEN. Все блокеры закрыты; отчёт `overhaul-tasks/final-review.md`. Выпускные import maps и22fingerprintedmoduleURLs проверены подlocalhost и /scrapta, генератор идемпотентен. Minor подписи закрытия сборки исправлен сохранением buildReturn при refresh. Публикация проверяется отдельно после доставки.

Повторная загрузка fingerprintedrelease в браузере: выбрано EssenceDrain, открыт pausedbuild, фильтрUnique обновилпанель, подпись осталась «Назад к паузе», возврат далpauseScreen. Console errors/warnings0 в прочитанномлоге. Статика:8HTML/26localhref-src/22modulesyntax/JSON/импорты/CSSbraces/diffwhitespace — без ошибок; sourceJSONdiff отfea83b4 пуст.
