# Окружение 0.82.14

Совместимо с существующим `livingRegistry`, `livingRoomFixtures`, `livingPaintWorld`. Всё из таблицы чисто визуальное: не имеет новых коллизий, интерактивных условий, источников урона или звуков. Звуки исходных объектов остаются прежними. Используются положения уже зарегистрированных объектов и слоты глав. Весь новый эффект ограничен видимостью и настройками, на аренах масштаб/яркость дополнительно меняются от близости, фазы местного босса и волны.

| Зона | Тип/привязка | Движение | Проверка |
|---|---|---|---|
| Kitchen | lkFan, lkOven, lkBoiler, lkPipe | Заслонки, жар в печи, пар у края котла и сопла | Actual Canvas Chromium/WebKit |
| Basement | indPump, indLeak | Давление прогибает шланг между неподвижными стыками; капли и пар от выхода трубы | Actual Canvas Chromium/WebKit |
| Food Court | indVend, indFountain | Лента из щели терминала; спокойная рябь внутри фонтана | Actual Canvas Chromium/WebKit |
| Factory | indConveyor, indRobot | Возвратная цепь отсечена корпусом; искры у движущегося захвата | Actual Canvas Chromium/WebKit |
| Yard | yardEffigy, liveTree | Качающиеся сухие стебли с фиксированным корнем, приземный туман и листья | Actual Canvas Chromium/WebKit |
| Forest | forestColony, liveTree | Малые побеги раскрываются с задержкой; споры и листья у кроны/грибницы | Actual Canvas Chromium/WebKit |
| 6 арен, коридоры | livingMazeMotif | Кабель, кромка, сетка, щель или корень вместо одинаковых значков; якоря на стенах | 6 карт, та же геометрия |
| Forgotten Pantry | существующий стеллаж | Тепло, струйка пара, пыль запасов | Chromium/WebKit |
| Sealed Maintenance Vault | существующий генератор | Капли и вентиляционный выдох | Chromium/WebKit |
| Closed Service Room | автоматы/панели | Блик сканирующего стекла, отражение у основания | Chromium/WebKit |
| Abandoned Inspection Cell | пресс | Искры и выхлоп в привязке к ходу штока | Chromium/WebKit |
| Nameless Crypt | саркофаг | Свечи и туман, неподвижная кладка | Chromium/WebKit |
| Buried Hollow | существующее ядро и корни | Споры и дыхание света | Chromium/WebKit |
| Ash, Circuit, Mirror, Heart | опоры измерений | Угли, вода, отражения и органические импульсы; маски за боевым полом | Chromium/WebKit |
| 8 кампаний | сюжетные предметы | Привязка к существующим мотивам/главам; финальное стекло Nyx не восстанавливается | 8 × 3, Chromium/WebKit |

Ресурсы: `assets/living/ambient-motion.webp` (7 серий по 12 расположений кадра) и `assets/side-motion.webp` (6 × 8). До 5 новых видимых эффектов на основных аренах, до 2 в Low, ни одного при подавлении эффектов. Тесты, исключения и ограничения в [LIVING_RIOT_QA.md](LIVING_RIOT_QA.md).
