# Scoped UI review — Rifts & Relics

## Spec Compliance

- ❌ Найдены два существенных пропуска Task2: область действия Ball Lightning не показана в reduced effects (`games/duskbound/relic-vfx.mjs:21`), завершение optional encounter не даёт предусмотренного уведомления о награде (`games/duskbound/app.mjs:169`). Требования: design:19 и plan:27 соответственно.
- ⚠️ Этот gate охватывает UI/render/profile/fixtures/stamp integration из `/tmp/duskbound-relics-ui-review.diff`, baseline `b9d438d`, frozen working tree. Модель, балансовые значения, caps, весь набор 26 starter / 21 ascendancy, исходные JSON и delivery/public-byte verification здесь не перепроверялись: это отдельные gates. Наличие UI для этих контрактов не доказывает корректность модели.
- ⚠️ Фактический responsive layout, читаемость telegraphs, modal keyboard paths и браузерные результаты из `ui-report.md` не подтверждал повторным браузерным прогоном: live verification выполняет root. Заявленные ранее тесты и full suite не перезапускал.

## Strengths

- Выбор starter строится по каталогу, текст счётчика также динамический (`games/duskbound/app.mjs:118`, `games/duskbound/overhaul-ui.mjs:7`). В showcase добавлены два настоящих сочетания, а не отдельная декоративная анимация (`games/duskbound/showcase.mjs:11`, `games/duskbound/showcase.mjs:12`).
- Forge показывает текущую валюту, реальные owned items, число explicit affixes и ограничения rarity; расход выполняется публичным model action. Для сокета до клика показаны выбранный эффект и уничтожение старой руны (`games/duskbound/relics-ui.mjs:19`, `games/duskbound/relics-ui.mjs:26`, `games/duskbound/relics-ui.mjs:36`, `games/duskbound/relics-ui.mjs:45`).
- Source/adapted/rune lines разделены, а исходный sourceStats array копируется перед расширением; тест проверяет отсутствие мутации item (`games/duskbound/item-ui.mjs:59`, `tests/duskbound-relics-ui.test.mjs:18`).
- Три charm slots используют реальные charges/activeUntil и simulation time; выбор слота вызывает `equipCharm`, а не меняет equipment из UI (`games/duskbound/relics-ui.mjs:54`, `games/duskbound/relics-ui.mjs:63`).
- Discovery профиль фильтруется по allowlist и дедуплицируется с сохранением прежнего blocked/corrupt-storage поведения (`games/duskbound/profile.mjs:3`, `games/duskbound/profile.mjs:4`, `tests/duskbound-profile.test.mjs:22`). Persistence вызывается после успешного loot action, collection не подаёт бонусы в createRun (`games/duskbound/app.mjs:250`, `games/duskbound/app.mjs:386`).
- Encounter/resource minimap markers проецируются из world coordinates; независимые ожидаемые координаты в тесте осмысленно проверяют геометрию (`games/duskbound/minimap.mjs:9`, `games/duskbound/minimap.mjs:10`, `tests/duskbound-relics-ui.test.mjs:29`).
- Rendering получает run.time вне меню; новые VFX не записывают состояние боя. Тесты явно покрывают повторяемость paused drawing и сохранение bomb/storm/comet radii в reduced effects (`games/duskbound/render.mjs:284`, `tests/duskbound-relics-vfx.test.mjs:5`, `tests/duskbound-relics-vfx.test.mjs:10`).
- Итоги используют публичный getRunSummary и реальные показатели, не генерируя значения для представления (`games/duskbound/relics-ui.mjs:77`). Изолированный workshop явно сообщает о заранее выданных данных и не импортирует profile storage (`tests/browser-fixtures/duskbound-relics.html:1`, `tests/browser-fixtures/duskbound-relics.mjs:1`).

## Issues

### Critical (Must Fix)

Нет подтверждённых.

### Important (Should Fix)

1. **Ball Lightning скрывает реальную область действия, включая reduced effects.** `games/duskbound/relic-vfx.mjs:21`: moving orb рисует только фиксированные body rings радиусом 12 и 3; `o.radius` не используется ни в ground, ни в actors. Модель задаёт реальный reach `skill.radius * skill.area` (`games/duskbound/relics-skills.mjs:33`) и выбирает цели по этому радиусу (`games/duskbound/relics-skills.mjs:52`). В design:19 прямо требуется сохранять видимость damage areas при reduced effects. Игрок видит маленькую сферу, но не её реальный reach, и area-модификатор визуально не отражается. Добавить спокойную границу/читаемую область по `o.radius`, сохранив её при low=true; покрыть независимым radius assertion. Focused probe реального RelicVFX с `radius:90`, low=true записал только `[[100,200,12],[100,200,3]]`; radius90 отсутствует. Существующий тест reduced effects проверяет только три других вида area и этот пробел не ловит (`tests/duskbound-relics-vfx.test.mjs:5`).

2. **Нет предусмотренного сообщения о завершении encounter и его награде.** `games/duskbound/app.mjs:169`: при state=complete encounterHUD сразу становится пустым. В completion branch модель только записывает metrics и создаёт loot/resources (`games/duskbound/relics-expedition.mjs:53`); отдельного toast/text/announce там нет. Canvas меняет подпись самого landmark на «ЗАВЕРШЕНО», но не сообщает награду (`games/duskbound/relic-vfx.mjs:37`). Это пропуск явного `rewardtoasts` в Task2 plan:27: после убийства последнего стража игрок не получает обещанный receipt результата события; screen-reader status также просто очищается. Обрабатывать новое завершённое event.id один раз, показывать завершение и выданную награду без утверждения, что ещё лежащие на земле ресурсы уже попали в wallet. Продолжительность привязать к run.time, сохранить остановку на паузе и исключить повторы при HUD refresh.

### Minor (Nice to Have)

3. **Новые шесть unique icons не получают размеры и atlas-scale на странице бестиария.** `games/duskbound/item-ui.mjs:43` создаёт пустой span с `.relic-item-art` и inline background-image/position, затем возвращается. Нужные background-size и размеры находятся только в `games/duskbound/overhaul.css:23` и `games/duskbound/overhaul.css:27`, но `duskbound-bestiary.html:6` подключает только style.css + bestiary.css. Generic `.item-icon` в `games/duskbound/style.css:13` не задаёт высоту, а bestiary-specific размеры применяются лишь к `.unique-item-art` (`games/duskbound/bestiary.css:31`). Поэтому новый atlas-span в selectedRelic остаётся без высоты и без правильного 2×3 crop. Это портит презентацию новых вещей в галерее; основной inventory с overhaul.css от этого не страдает. Вынести общие item-art стили в общий CSS либо явно подключить необходимые правила бестиарию; проверить все шесть frames, включая mobile. Статически подтверждено; браузерный computed box отдельно не измерял.

4. **Stamp не вставляет importmap в однострочный workshop fixture.** `scripts/stamp-duskbound-release.mjs:16` ищет closing head только в начале строки: `/^[ \t]*<\/head>/m`. Новый `tests/browser-fixtures/duskbound-relics.html:1` содержит `</style></head><body>` внутри одной строки. Несмотря на включение файла в stamp loop (`scripts/stamp-duskbound-release.mjs:11`), вставка ничего не меняет; в frozen fixture карты нет. Импорты fixture .mjs поэтому остаются без согласованных fingerprint URLs, и повторный browser QA может использовать другие cache keys, чем настоящие игровые страницы. Это противоречит конкретной заявке `ui-report.md` об importmap стенда; production pages этим дефектом не затронуты. Сделать вставку устойчивой к этому HTML layout или разбить head и проверять фактическое присутствие карты после stamping. Focused probe точного regex на той же однострочной структуре вернул `importMapPresent:false`; script не запускал, файлов не переписывал.

## Проверки и границы чтения

- Diff прочитан ограниченными диапазонами; первый вывод был усечён инструментом, поэтому недоставленные HTML/context fragments дочитал ограниченным выводом. Большие fingerprint-строки не использовал как доказательство актуальности hashes.
- Помимо diff выполнил только адресные проверки названных интеграционных рисков: world-state wall/ball координаты и радиус в relics-skills; наличие completion notification в relics-expedition и frame/updateHUD; common/bestiary styles для atlas span; форма closing head и stamp regex. Wall-state имеет x/y, поэтому предположение о его пропаже из visible(w) не стало finding.
- Контекст app.mjs за пределами hunk понадобился для проверки существующего notification path, render simulation clock, focus/modal integration и pickup comparison. Проверены только конкретные участки/символы; broader codebase не обходил.
- Выполнил один focused Node probe из двух независимых проверок: реальный RelicVFX radius90 при low=true и точный stamp insertion regex на однострочном head. Результаты приведены выше. Ни reported tests, ни package/full suite не запускал; браузер не открывал. Код и состояние VCS не изменял; записан только этот отчёт.

## Assessment

**Task quality: Needs fixes.**

Основные UI-контракты реализованы в подходящих отдельных presentation helpers с прямыми public model actions; чистые helper tests содержат содержательные assertions. Два явных визуальных/feedback требования Task2 пока не выполнены; ещё два локальных integration дефекта стоит исправить в той же UI-волне перед итоговой браузерной и release-проверкой.

## Re-review — frozen UI fix wave

### Spec Compliance

- ✅ **Четыре замечания закрыты.** Повторный gate ограничен findings 1–4 и непосредственными рисками исправлений из `/tmp/duskbound-relics-ui-fix-review.diff`. Предыдущий Needs fixes выше сохранён как история первого gate; актуальный scoped verdict — Approved.
- ✅ **Finding 1:** Ball Lightning рисует реальное конечное `o.radius` в обеих ветках качества, а не только body radius (`games/duskbound/relic-vfx.mjs:21`). Covering test содержит независимое ожидание `[70,80,90]` и вызывает actors (`tests/duskbound-relics-vfx.test.mjs:6`, `tests/duskbound-relics-vfx.test.mjs:8`). Новая геометрия не записывает состояние боя и использует тот же world origin.
- ✅ **Finding 2:** notice helper принимает только actual complete + rewarded и явно называет лежащие на земле награды (`games/duskbound/relics-ui.mjs:17`). Root показывает и объявляет сообщение один раз для encounter.id, держит его шесть simulation seconds и сбрасывает tracking при новом run (`games/duskbound/app.mjs:128`, `games/duskbound/app.mjs:176`, `games/duskbound/app.mjs:177`). Тест отвергает active/zero-guard и unrewarded-complete (`tests/duskbound-relics-ui.test.mjs:40`, `tests/duskbound-relics-ui.test.mjs:41`); повтор HUD не продлевает notice, поскольку запись lastEncounterNotice предшествует следующему refresh. Это не создаёт фиктивный доход в wallet.
- ✅ **Finding 3:** atlas-scale и обе фиксированные размерности перемещены в общий style.css (`games/duskbound/style.css:62`), уже подключённый бестиарием (`duskbound-bestiary.html:6`). Они более не зависят от подключения overhaul.css. Shared class не совпадает с прежними `.unique-item-art`, поэтому их important размеры не перекрывают новые frames.
- ✅ **Finding 4:** stamp удаляет все существующие marker blocks, включая inline, и вставляет карту перед closing head без привязки к началу строки (`scripts/stamp-duskbound-release.mjs:13`, `scripts/stamp-duskbound-release.mjs:16`). В текущем workshop HTML из review package карта реально присутствует перед closing head и module script (`tests/browser-fixtures/duskbound-relics.html:2`). Ранее обнаруженная причина отсутствующей карты устранена; removal не сохраняет inline первый блок.
- ⚠️ Актуальные claims root о 13/13 covering tests, 4/4 pages × 29 mappings и byte-identical повторном stamp прочитал в `ui-report.md`; повторно их не исполнял. Runtime browser presentation, финальные release hashes и global model invariants остаются за пределами этого scoped re-review, как и в первом gate.

### Strengths

- Исправления закрывают причины, сохраняя границу UI/model: реальная radius, честный rewarded-state, общий presentation CSS и устойчивый head insertion. Никакой model-state инъекции или ослабления assertions в fix package нет (`games/duskbound/relic-vfx.mjs:21`, `games/duskbound/relics-ui.mjs:17`, `tests/duskbound-relics-vfx.test.mjs:8`).
- Дополнительные assertions проверяют отсутствовавший observable outcome и ошибочные близкие состояния; текст награды не выдаёт dropped resources за уже подобранные (`tests/duskbound-relics-ui.test.mjs:40`, `tests/duskbound-relics-ui.test.mjs:42`).

### Issues

- **Critical:** нет новых подтверждённых.
- **Important:** нет открытых в re-review scope.
- **Minor:** нет открытых в re-review scope.

### Assessment

**Task quality: Approved. Spec compliance: Approved в проверенной области.**

Все четыре findings устранены по коду и покрывающим assertions, непосредственных регрессий в исправлениях не нашёл. Это разрешает закрыть scoped UI gate; утверждений о полном feature/release verification этот verdict не делает. Браузер, reported tests, stamp и full suite повторно не запускал; изменил только этот отчёт.
