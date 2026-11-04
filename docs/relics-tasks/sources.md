# Rifts & Relics — источники и ограничения адаптации

Страницы ниже действительно открыты и прочитаны в браузере в этой исследовательской сессии. PoEDB / PoE2DB — общественные базы игровых данных, **не официальная документация GGG**; используются прямые страницы объектов, а не поисковые сниппеты. Единственный официальный источник в списке — историческая страница Breach 2.5.0. Это проверка семантики и имен, не гарантия соответствия установленному клиенту последнего патча. В просмотренной PoE2DB есть навигация Runes of Aldur v0.5 и история Flame Wall 0.5.5d; в PoEDB Death's Oath — история 3.29.0. Эти сигналы нельзя превращать в утверждение о текущей версии всей игры.

Баланс Duskbound (урон, цены, длительности, вероятность, лимиты, награды) выбирается отдельно и должен называться **локальной адаптацией**. Нативные числа ниже записаны только там, где непосредственно прочитан соответствующий текст. Никаких утверждений о популярности или силе в метагейме.

## Умения

В таблице перечислены отображаемые теги гемов, а не скрытые внутренние типы. Shared означает подтвержденное наличие имени в обеих играх, а не идентичное поведение.

| Имя / источники | Проверенная семантика и совместимость | Риск при адаптации |
|---|---|---|
| Frost Bomb — [PoE1](https://poedb.tw/us/Frost_Bomb), [PoE2](https://poe2db.tw/us/Frost_Bomb) | PoE1: Spell, AoE, Duration, Cold, Orb; пульсирующий кристалл ослабляет регенерацию и накладывает Cold Exposure, затем взрывается. PoE2: Spell, AoE, Cold, Duration, Orb, Remnant; пульсы накладывают **Elemental Exposure**, затем отложенная детонация и Cold Infusion. | Не переносить Cold-only Exposure из PoE1 в описание PoE2. Заморозка не гарантирована каждым применением. Четко отделить установку, пульсы и финальный взрыв. |
| Flame Wall — [PoE1](https://poedb.tw/us/Flame_Wall), [PoE2](https://poe2db.tw/us/Flame_Wall) | PoE1: Spell, AoE, Duration, Fire; burning damage в стене, вторичный burning debuff; проходящие дружественные projectiles получают fire damage и накладывают вторичный debuff при попадании. PoE2: Spell, AoE, Fire, Duration, Repeatable; стена ignites, усиливает дружественные projectiles; может потребить Lightning Infusion для добавочного lightning damage. | Burning damage и Ignite — разные понятия. История PoE2 0.3.0 прямо говорит, что прохождение через стену больше не заставляет projectile ignite. Не делать стену непроходимой без отдельного локального правила. |
| Orb of Storms — [PoE1](https://poedb.tw/us/Orb_of_Storms), [PoE2](https://poe2db.tw/us/Orb_of_Storms) | PoE1: Lightning, Spell, AoE, Chaining, Orb; стационарная сфера, лучи split, новая заменяет старую; дополнительный удар при Lightning Skill рядом. PoE2: Spell, AoE, Sustained, Lightning, Duration, Chaining, Orb, Remnant, Repeatable; chaining bolts, дополнительный bolt при **Spell** рядом; оставляет Lightning Infusion Remnant после истечения. | В PoE2 условие страницы шире Lightning Skill. Не рисовать перемещающийся projectile: сфера и Ball Lightning должны визуально различаться. |
| Ball Lightning — [PoE1](https://poedb.tw/us/Ball_Lightning), [PoE2](https://poe2db.tw/us/Ball_Lightning) | PoE1: Spell, Projectile, AoE, Lightning; медленный снаряд многократно поражает окружающих молниями. PoE2: Spell, AoE, Projectile, Sustained, Lightning, Duration, Chaining, Repeatable; **сам снаряд не Hit**, поражают его bolts. Fire Infusion меняет движение, создает Ignited Ground и финальный fire explosion. | Не считать столкновение сферы отдельным hit. Projectile-tag не означает bow Attack. Нативная PoE2 цепочка с Fire Infusion не обязательна для локальной упрощенной версии. |
| Comet — [PoE2](https://poe2db.tw/us/Comet) | Spell, AoE, Cold, Repeatable; ледяная масса падает в выбранную точку; близкая цель заставляет персонажа отпрыгнуть при касте. Fire Infusion дает ice-and-fire blast. | Не называть обычную версию огненным метеором. Отдельно обозначить область и задержку удара; близкая цель не должна выглядеть как ошибка позиционирования. |
| Ice Strike — [PoE2](https://poe2db.tw/us/Ice_Strike) | **Attack**, AoE, Melee, Strike, Cold; **Requires Quarterstaves**. Три применения подряд дают более медленный и сильный третий удар. Физический урон частично конвертируется в cold. | Не Spell, не универсальное умение под bow/one-hand mace. Если в Duskbound разрешено иное оружие, явно обозначить локальную совместимость. Freeze не следует обещать безусловно. |

## Уникальные предметы — именно PoE1

Обычные версии ниже не следует смешивать с показанными на тех же страницах Foulborn, Vestigial или Replica вариантами.

| Предмет / прямая страница | Проверенная идентичность | Практическое ограничение |
|---|---|---|
| [Goldrim](https://poedb.tw/us/Goldrim) | Leather Cap, Helmets; evasion, item rarity, all Elemental Resistances, небольшой physical reflect melee attackers. | Elemental Resistances не включают Chaos. Не превращать в heavy armour helmet по одному золотому мотиву. |
| [Astramentis](https://poedb.tw/us/Astramentis) | Onyx Amulet; all Attributes = Strength, Dexterity, Intelligence; уменьшение physical damage from Attack Hits. | All Attributes не означает all stats / все виды урона. Отдельный слот amulet. |
| [Quill Rain](https://poedb.tw/us/Quill_Rain) | Short Bow; высокая attack speed / projectile speed, mana per enemy hit; явный компромисс **30% less Damage**. | Bow, не staff; повышенная скорость не равна безусловному росту урона. Совместимость с Ice Strike требует локального исключения. |
| [Lycosidae](https://poedb.tw/us/Lycosidae) | Rawhide Tower Shield; armour/life/block; Your hits can't be Evaded; cold damage to **Retaliation Skills**. | Can't be Evaded не значит нельзя block или невозможно получить урон. С 3.25 история заменяет Counterattacks на Retaliation; старый термин устарел. Bow + shield не выдавать за нативный комплект. |
| [Mjölner](https://poedb.tw/us/Mj%C3%B6lner) | Gavel, One Hand Maces; Trigger a **Socketed Lightning Spell on Hit**, cooldown 0.25s; triggered socketed lightning spells have no cost; lightning damage и chain. | Сохранять ö в отображаемом имени. Не все spells, не любой cold attack, не бесконечная рекурсия trigger. Высокие attribute requirements — часть исходного предмета; локальные требования можно упростить явно. |
| [Death's Oath](https://poedb.tw/us/Deaths_Oath) | Astral Plate, Body Armours; triggers Death Aura when Equipped; chaos self-damage после kill; attributes, life, armour, attack speed, attack leech. | Не путать активную Death Aura с любым spell в сокете; не убирать tradeoff из описания, сохранив обещание «как в PoE». Урон ауры и self-damage не физические. |

Дополнительно прочитана [Death Aura](https://poedb.tw/us/Death_Aura): Spell, AoE, Aura, Chaos, Trigger; наносит Chaos Damage over Time окружающим врагам, triggers when gained, не может кастоваться Totems. Число урона не переносится в локальный баланс.

## Валюта: одинаковые имена, разные операции

| Имя / источники | PoE1, непосредственно прочитанный текст | PoE2, непосредственно прочитанный текст |
|---|---|---|
| Orb of Transmutation — [1](https://poedb.tw/us/Orb_of_Transmutation), [2](https://poe2db.tw/us/Orb_of_Transmutation) | Normal → Magic. | Normal → Magic с 1 modifier. |
| Orb of Alchemy — [1](https://poedb.tw/us/Orb_of_Alchemy), [2](https://poe2db.tw/us/Orb_of_Alchemy) | Normal → Rare. | **Normal или Magic → Rare с 4 random modifiers; текущие не сохраняются.** |
| Chaos Orb — [1](https://poedb.tw/us/Chaos_Orb), [2](https://poe2db.tw/us/Chaos_Orb) | Reforges Rare с новыми random modifiers. | Удаляет **один** random modifier и добавляет **один** новый random modifier на Rare. |
| Exalted Orb — [1](https://poedb.tw/us/Exalted_Orb), [2](https://poe2db.tw/us/Exalted_Orb) | Добавляет random modifier на Rare; до 6 random modifiers. | Добавляет random modifier на Rare; до 6 random modifiers. |

Для Duskbound обязательно выбрать одну семантику каждого действия. До траты валюты показывать допустимый rarity/slot и результат операции. Отклонение недопустимой цели не должно тратить валюту. Не применять обычные операции Normal/Magic/Rare к Unique без отдельного локального правила. Не обещать изменение числового roll, если операция меняет modifier.

## Руны PoE2

Все пять точных имен присутствуют. На страницах указано: empty **Augment Socket** в Weapon/Armour; вставленный augment **нельзя извлечь, но можно заменить** другим Augment. Это не skill/support gem и не пассивная руна инвентаря. Есть Lesser/обычный/Greater варианты; ниже обычные.

| Имя / источник | Martial Weapon | Wand or Staff | Armour |
|---|---|---|---|
| [Iron Rune](https://poe2db.tw/us/Iron_Rune) | 16% increased Physical Damage | 25% increased Spell Damage | 16% increased Armour, Evasion and Energy Shield |
| [Desert Rune](https://poe2db.tw/us/Desert_Rune) | Adds 7–11 Fire Damage | Gain 8% Damage as Extra Fire | +14% Fire Resistance |
| [Glacial Rune](https://poe2db.tw/us/Glacial_Rune) | Adds 6–10 Cold Damage | Gain 8% Damage as Extra Cold | +14% Cold Resistance |
| [Storm Rune](https://poe2db.tw/us/Storm_Rune) | Adds 1–20 Lightning Damage | Gain 8% Damage as Extra Lightning | +14% Lightning Resistance |
| [Body Rune](https://poe2db.tw/us/Body_Rune) | Leeches 4% Physical Damage as Life | +40 maximum Energy Shield | +45 maximum Life |

Это исходные прочитанные числа, не рекомендуемый баланс. Отдельные **Bonded** строки на страницах дают иные эффекты: их нельзя автоматически суммировать с основной таблицей. Например, elemental runes имеют Bonded Ignite/Freeze Buildup/Shock эффекты для оружия, а Armour Bonded дает life/mana. В локальном интерфейсе нужен явный выбранный тип цели; Body Rune нельзя без оговорки описывать как universal life bonus на любое оружие.

## Charms PoE2

В страницах первой открывается вкладка buff; item-вкладки Ruby/Sapphire/Staunching прочитаны отдельно. Нативные charms автоматически используются при условии, держат charges в belt и пополняются у Wells / от убийств. Локальный ручной hotkey или cooldown вместо charges — самостоятельная адаптация.

| Имя / источник | Подтвержденное действие |
|---|---|
| [Ruby Charm](https://poe2db.tw/us/Ruby_Charm) | +25% Fire Resistance на 4s; auto при получении Fire damage **from a Hit**; тратит 20 из 40 charges. |
| [Sapphire Charm](https://poe2db.tw/us/Sapphire_Charm) | +25% Cold Resistance на 4s; auto при получении Cold damage **from a Hit**; тратит 20 из 40 charges. |
| [Thawing Charm](https://poe2db.tw/us/Thawing_Charm) | Прочитанная buff-вкладка: весь Freeze удален, нельзя быть Frozen. Отдельная вкладка chill immunity существует, но ее содержание не прочитано; не утверждать иммунитет ко всем cold ailments. Item-вкладка не переключилась в этой сессии: trigger/charges/duration **не подтверждены**. |
| [Staunching Charm](https://poe2db.tw/us/Staunching_Charm) | Bleeding снимается и не может накладываться во время immunity; 3s, auto when you start Bleeding, тратит 30 из 40 charges. |

Ruby/Sapphire — resistance, а не immunity; hit-trigger не включает произвольный DoT. Staunching не следует называть очищением всех physical debuffs или Corrupted Blood без отдельного подтверждения. Thawing нельзя превращать в постоянную freeze immunity только из-за имени.

## Strongbox / Breach

- [Strongbox — PoE Wiki](https://www.poewiki.net/wiki/Strongbox): special chest; при открытии выпускает ambushing monsters, loot после убийства всех **прямо призванных** guards. Есть rarity/modifiers, идентификация и currency crafting. Не утверждать официальный spawn rate: страница прямо сообщает, что он не опубликован; старое исследование 2016 не годится как текущая вероятность.
- [Strongbox — PoE2DB](https://poe2db.tw/us/Strongbox): прочитаны modifiers с guard packs, freeze/ignite, explosions, elemental spells, caustic ground. Это перечень возможных модов, не гарантия, что любой Strongbox имеет каждый эффект. Локальная последовательность «предупреждение → guard wave → награда один раз» хорошо сохраняет смысл, но ее timing задается Duskbound.
- [Breach — официальный GGG, исторический 2.5.0](https://www.pathofexile.com/breach): разрывы реальности; kill внутри поддерживает Breach открытым; Splinters и Breachlord Domains. Использовать как подтвержденный **исторический PoE1 образ**, не текущую спецификацию PoE2.
- [Breach — PoE2DB](https://poe2db.tw/us/Breach): прочитаны современные названия Breach Tablet, Breachstone, Breach Splinter, Breachlord Sac, Xesht, а также Otherworldy Breach, Hiveborn waves, Unstable Breaches и Stabilised. Старую PoE1 модель нельзя выдавать за исчерпывающее современное поведение PoE2. Для Duskbound достаточно явно названной адаптации временного rift encounter.

## Визуальная семантика для локальной реализации — предложения, не копия оригинальных ассетов

- Шесть skills должны различаться геометрией: Frost Bomb — установленный пульсирующий кристалл и финальный круг; Flame Wall — огненная линия; Orb of Storms — стационарная сфера с ветвящимися лучами; Ball Lightning — движущаяся сфера с radial bolts; Comet — падающий лед и impact circle; Ice Strike — ближняя дуга с подчеркнутым третьим ударом.
- Уникальные предметы различать силуэтом и слотом: cap / pendant / bow / shield / one-hand mace / chest armour. Общая золотая рамка не заменяет предметную идентичность. Death's Oath chaos-аура должна отличаться от fire/bleed VFX.
- Руна — глиф/socket augment; charm — отдельный belt trinket с состоянием готовности/заряда; currency — предмет действия. Не давать всем трем одинаковый diamond icon без подписи.
- Desert/Glacial/Storm можно кодировать огнем/льдом/молнией, Iron — металлом, Body — жизнью; цвет дублировать глифом и текстом. Ruby/Sapphire — элементальная защита; Thawing — снятие льда; Staunching — остановка кровотечения. Это дизайн-предложения Duskbound, не утверждения об оригинальных иконках.
- Strongbox: закрытый сундук → засада → открытый/исчерпанный. Breach: разрыв/граница области → активные волны → закрытие. Награды и расходуемые ресурсы не должны применяться повторно после завершения/повторного клика.

## Неподтвержденное и границы

- Полный changelog и live-клиент не проверены; нельзя писать «точная последняя версия PoE».
- Не проверены фильмы/видео и покадровый timing; локальная анимация не воспроизводит доказанный оригинальный тайминг.
- Thawing item trigger/charges/duration остаются не подтвержденными; эффект Freeze подтвержден buff-текстом.
- Альтернативная страница `https://www.poe2wiki.net/wiki/Thawing_Charm` показала Anubis anti-bot вместо статьи; защита не проходилась, содержимое статьи не считается прочитанным.
- Удаленных/переименованных объектов среди запрошенных имен не найдено: все прямые DB-страницы существуют. Это наличие в базе, не гарантия текущей доступности дропа.
- Попытка открыть `https://www.pathofexile.com/ascendancy/strongboxes` вернула Resource Not Found; **не используется как доказательство**. Strongbox семантика опирается на прочитанные страницы Wiki/DB выше.
- Файлы исходных JSON, production-код и баланс этим исследованием не менялись.
