# V2 · реестр замены от ce6b166

[Галерея](docs/environment-v2/README.md) · [Машиночитаемый реестр](scripts/art/studio-v2/inventory.json) · [Сборка](scripts/art/studio-v2/README.md)

Каждая строка задаёт имя игрового листа в `assets/environment-v2`. Основной материал, дальний вид, верхний и нижний фасады получены из собственных PNG. Второй слой пола служит переходом или следом износа. В комнатах этот участок занимает центральный пролёт. Старый комплект остаётся резервом, в игровой пакет входят только WebP V2 и ранее используемые ресурсы.

| Лист | Новая композиция | Сохранённая привязка |
| --- | --- | --- |
| kitchen | Холодная плитка, участки повреждённой стяжки, медные баки, помещения за раздачей | Линия горячего цеха, печи и вытяжки |
| basement | Мокрая кладка, разводы под плитами, колонны над затопленным проходом | Решётки и насосная группа |
| foodcourt | Стеклянные витрины, угловые магазины, заплаты в орнаментальной плитке | Киоски и лестницы |
| slaughter | Цеха двух масштабов, окисление металла, тёртая разметка | Фундаменты, положение и тень пресса |
| cemetery | Ступени усыпальниц, каменные опоры, осыпавшиеся листья среди плит | Склепы и входные площадки |
| forest | Две кроны с отдельной корневой системой, земляные тропы и мшистый грунт | Деревья с игровыми эффектами |
| room-kitchen | Банки, глубокие полки и дощатый настил | Кладовая |
| room-basement | Мокрая кирпичная кладка и отсек за трубопроводом | Техническая камера |
| room-foodcourt | Шкафчики, тёмный коридор, плитка с шестью гранями | Автомат и табло |
| room-slaughter | Просвет между мостками, настил и пресс | Контрольная камера |
| room-cemetery | Аркада с рассеянным светом, переплетённые каменные плиты | Саркофаг |
| room-forest | Собор из корней, просвет к поверхности, земля и мох | Живое ядро |
| ash | Печь за арками, урны и обожжённый гранит | Огненные чаши и каменная кромка |
| circuit | Уходящие в воду переходы, кабели и утопленные шкафы | Электрические узлы |
| mirror | Гранёный пол, дальние лестницы и разломанные рамы | Кристаллическая кромка |
| heart | Продольные рёбра, сосудистый настил и органические своды | Живые узлы и кромка разлома |

На листе wings двенадцать отдельных силуэтов. После просмотра исключены три черновые маски hood, trunk и tomb. У шкафа circuit отделённый фрагмент убран. В подвале переработан слишком контрастный узор отложений. В восьми воспоминаниях оставлены собственные задники и объекты. Сравнение этих кадров служит контролем совместимости. На миниатюрах выбора карты сохраняется прежняя стилизация.

# Окружение после 0.82.39 · реестр материалов

Исходный коммит `72e1b6a`. Оценка относится к рабочей отрисовке каждой группы. [Парные кадры](docs/environment-review/README.md) и [спецификация](ENVIRONMENT_ART.md).

| Область | Решение | Материал и привязка |
|---|---|---|
| Все арены | KEEP | Геометрия проходов, дальние планы `assets/depth/`, крупные предметы `assets/concept/`, световые карты и существующие опасности |
| Плитка и грунт | REPLACE | Повторяющийся штамп из `directorPaintMaterial` заменён редкими сколами у твёрдых стыков. На грунте виден исходный природный материал |
| Кухня | REDRAW, REFINE | Вместо плоских заплат сделаны глазурованные плитки со стоком и трещинами. `kitchenServiceWall` связывает вытяжку, трубопровод и печи |
| Подвал | REFINE | Коллектор в каменной арке, подводящие трубы, крышки и следы воды над существующим каналом |
| Фудкорт | REDRAW, REFINE | Веера из терраццо на месте квадратных вставок, витрины, направляющие ставней и пороги у киосков |
| Производство | REDRAW, REFINE | Ролики с подшипниками, опорная рама, раскосы, направляющие и стяжки у машин |
| Двор | REDRAW, REFINE | Два ряда выветренных камней, расколотая инкрустация, арки, ограда и ступени. Повторно использованы `yard-moss` и `yard-rubble` |
| Лес | REPLACE, REFINE | Вместо геометрической эмблемы — сгнившая сердцевина, разветвлённые корни и грибница. Переиспользованы `forest-rot`, `forest-root-a/b`, `forest-stones`, `forest-caps`, папоротники |
| Тайники и переходы | REDRAW, ANIMATE | Шесть ниш, следы износа у порога и четыре положения крышки для каждой карты. Вход и выход совпадают с координатами маршрута |
| Порталы | REDRAW, ANIMATE | Кирпичный дымоход, коллектор, разбитые пластины и сосуды у существующих точек четырёх измерений |
| Отрисовка | OPTIMIZE | Статичные стыки запекаются в существующий кэш. В кадре обновляются открытие прохода и видимые детали опор |
| Воспоминания | KEEP | Восемь существующих сцен проверены на совпадение кадров |

Единственный новый игровой атлас — [side-architecture.webp](assets/side-architecture.webp), 960 × 576, lossless WebP с альфа-каналом, 96 336 байт. Исходник — [генератор модулей](scripts/art/side-architecture.py). Для повторной сборки нужен Python с Pillow. Атлас входит в обязательный кэш Service Worker. Листы сравнения в `docs/` не загружаются игрой.

# Дополнение 0.82.16

Дальний план шести основных локаций заменён 20 модулями. Условные дальние примитивы отдельных портальных измерений и другие второстепенные ветки остаются за рамками этой версии. См. [BEYOND_THE_WALL_QA.md](BEYOND_THE_WALL_QA.md).

# Реестр замены окружения 0.82.15 · Железо и корни

База: точная 0.82.14, коммит `b681771`. Статус RUNTIME VERIFIED относится к указанному классу и проверенным сценам, не к визуальной приёмке каждого кадра. Обновлены корпуса, а не только добавлены эффекты. Координаты, освещение игрового слоя, системы урона/сохранений/сетевых данных и тайминги визуально обозначенных опасностей остались штатными.

## Реестр зарегистрированных объектов шести арен

Таблица сформирована из `livingRegistry` при загрузке игры. Дальность, Mount, Level of Detail, аудио и аварийный сценарий читаются тем же регистром. Состояния: фоновый цикл, неподвижное состояние Low/Off/Reduced Motion, реакции на близость или босса где уже разрешено; не все реквизиты интерактивны. Геометрия взята из существующей сетки по тем же ID.

| Локация и ID | Старый путь | Новый слой / движение | Статус |
|---|---|---|---|
| kitchen / `kitchen-wash-drip` | `livingDrawers.lkPipe` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkPipe` | REPLACED |
| kitchen / `kitchen-wash-fan` | `livingDrawers.lkFan` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkFan` | REPLACED |
| kitchen / `kitchen-cold-air` | `livingDrawers.lkFan` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkFan` | REPLACED |
| kitchen / `kitchen-cold-lamp` | `livingDrawers.lkLamp` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkLamp` | REPLACED |
| kitchen / `kitchen-pantry-stock` | `livingDrawers.lkPantry` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkPantry` | REPLACED |
| kitchen / `kitchen-pantry-hooks` | `livingDrawers.lkHooks` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-main-oven` | `livingDrawers.lkOven` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-main-stockpot` | `livingDrawers.lkBoiler` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-main-hooks` | `livingDrawers.lkHooks` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-prep-pans` | `livingDrawers.lkPots` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkPots` | REPLACED |
| kitchen / `kitchen-prep-drive` | `livingDrawers.lkMechanism` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkMechanism` | REPLACED |
| kitchen / `kitchen-service-oven` | `livingDrawers.lkOven` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-service-valve` | `livingDrawers.lkPipe` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-boiler-main` | `livingDrawers.lkBoiler` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-boiler-valve` | `livingDrawers.lkPipe` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| kitchen / `kitchen-boiler-pipes` | `livingDrawers.lkPipe` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkPipe` | REPLACED |
| kitchen / `kitchen-hatch-exhaust` | `livingDrawers.lkFan` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkFan` | REPLACED |
| kitchen / `kitchen-hatch-lamp` | `livingDrawers.lkLamp` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `lkLamp` | REPLACED |
| kitchen / `kitchen-grate-0` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-1` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-2` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-3` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-4` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-5` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-6` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| kitchen / `kitchen-grate-7` | `livingDrawers.lkGrate` | встроенный WebP; металлическая решётка, слабый блик | REPLACED |
| basement / `basement-intake` | `livingDrawers.indPump` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-sump` | `livingDrawers.indLeak` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-switchgear` | `livingDrawers.indSwitch` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-sewer` | `livingDrawers.indLeak` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-service` | `livingDrawers.indFan` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-cistern` | `livingDrawers.indPump` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-quarantine` | `livingDrawers.indSwitch` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-bypass` | `livingDrawers.indLeak` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indLeak` | REPLACED |
| basement / `basement-side-valve` | `livingDrawers.indSwitch` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-vapor-release` | `livingDrawers.indLeak` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indLeak` | REPLACED |
| basement / `basement-generator-alternator` | `livingDrawers.indGenerator` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| basement / `basement-sump-ripples` | `livingDrawers.indWater` | встроенный WebP; кромка лужи и локальная рябь | REPLACED |
| basement / `basement-sewer-ripples` | `livingDrawers.indWater` | встроенный WebP; кромка лужи и локальная рябь | REPLACED |
| basement / `basement-cistern-ripples` | `livingDrawers.indWater` | встроенный WebP; кромка лужи и локальная рябь | REPLACED |
| basement / `basement-overflow` | `livingDrawers.indWater` | встроенный WebP; кромка лужи и локальная рябь | REPLACED |
| foodcourt / `foodcourt-arcade` | `livingDrawers.indMallSign` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-escalator` | `livingDrawers.indEscalator` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-grill` | `livingDrawers.indVend` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-atrium` | `livingDrawers.indFountain` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indFountain` | REPLACED |
| foodcourt / `foodcourt-concourse` | `livingDrawers.indMallDoor` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indMallDoor` | REPLACED |
| foodcourt / `foodcourt-booths` | `livingDrawers.indMallSign` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indMallSign` | REPLACED |
| foodcourt / `foodcourt-delivery` | `livingDrawers.indVend` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-seating` | `livingDrawers.indMallDoor` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indMallDoor` | REPLACED |
| foodcourt / `foodcourt-kiosk` | `livingDrawers.indVend` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-night-counter` | `livingDrawers.indMallSign` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-fault-display` | `livingDrawers.indVend` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| foodcourt / `foodcourt-arcade-reflection` | `livingDrawers.indMallFloor` | встроенный WebP; потёртая плитка и отражение | REPLACED |
| foodcourt / `foodcourt-atrium-reflection` | `livingDrawers.indMallFloor` | встроенный WebP; потёртая плитка и отражение | REPLACED |
| foodcourt / `foodcourt-concourse-reflection` | `livingDrawers.indMallFloor` | встроенный WebP; потёртая плитка и отражение | REPLACED |
| foodcourt / `foodcourt-seating-reflection` | `livingDrawers.indMallFloor` | встроенный WebP; потёртая плитка и отражение | REPLACED |
| slaughter / `slaughter-receiving` | `livingDrawers.indPress` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-utility` | `livingDrawers.indSaw` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-hookline` | `livingDrawers.indChain` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indChain` | REPLACED |
| slaughter / `slaughter-main` | `livingDrawers.indRobot` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indRobot` | REPLACED |
| slaughter / `slaughter-furnace` | `livingDrawers.indConveyor` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-cutting` | `livingDrawers.indSaw` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-dispatch` | `livingDrawers.indConveyor` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-control` | `livingDrawers.indPress` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-press-guard` | `livingDrawers.indPress` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-main-drive` | `livingDrawers.indConveyor` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-shaft` | `livingDrawers.indSaw` | сохранён работающий рисованный риг; упрощённые условные ветви ограничены готовностью ассета | RUNTIME VERIFIED (сохранён) |
| slaughter / `slaughter-flush-drive-0` | `livingDrawers.indFloorBelt` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indFloorBelt` | REPLACED |
| slaughter / `slaughter-flush-drive-1` | `livingDrawers.indFloorBelt` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indFloorBelt` | REPLACED |
| slaughter / `slaughter-flush-drive-2` | `livingDrawers.indFloorBelt` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indFloorBelt` | REPLACED |
| slaughter / `slaughter-flush-drive-3` | `livingDrawers.indFloorBelt` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indFloorBelt` | REPLACED |
| slaughter / `slaughter-flush-drive-4` | `livingDrawers.indFloorBelt` | `indoor-props-835.webp`; закреплённый корпус, локальные детали `indFloorBelt` | REPLACED |
| forest / `forest-living-1-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-2-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-3-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-4-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-5-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-6-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-7-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-8-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| forest / `forest-living-1-forestJaw` | `livingDrawers.forestJaw` | `root-and-stone.webp`; смыкание пасти или веки, основание фиксировано | REPLACED |
| forest / `forest-living-2-forestColony` | `livingDrawers.forestColony` | `root-and-stone.webp`; шляпка и дочерние грибы | REPLACED |
| forest / `forest-living-3-forestColony` | `livingDrawers.forestColony` | `root-and-stone.webp`; шляпка и дочерние грибы | REPLACED |
| forest / `forest-living-4-forestJaw` | `livingDrawers.forestJaw` | `root-and-stone.webp`; смыкание пасти или веки, основание фиксировано | REPLACED |
| forest / `forest-living-5-forestColony` | `livingDrawers.forestColony` | `root-and-stone.webp`; шляпка и дочерние грибы | REPLACED |
| forest / `forest-living-6-forestColony` | `livingDrawers.forestColony` | `root-and-stone.webp`; шляпка и дочерние грибы | REPLACED |
| forest / `forest-living-7-forestJaw` | `livingDrawers.forestJaw` | `root-and-stone.webp`; смыкание пасти или веки, основание фиксировано | REPLACED |
| forest / `forest-living-8-forestColony` | `livingDrawers.forestColony` | `root-and-stone.webp`; шляпка и дочерние грибы | REPLACED |
| forest / `forest-living-9-forestColony` | `livingDrawers.forestColony` | `root-and-stone.webp`; шляпка и дочерние грибы | REPLACED |
| forest / `forest-living-1-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-2-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-3-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-4-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-5-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-6-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-7-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-8-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| forest / `forest-living-9-forestBog` | `livingDrawers.forestBog` | `root-and-stone.webp`; рябь над закреплённой кромкой | REPLACED |
| cemetery / `cemetery-living-1-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-2-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-3-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-4-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-5-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-6-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-7-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-8-liveTree` | `livingDrawers.liveTree` | сохранены уже раздельные корни, ствол и крона | RUNTIME VERIFIED (сохранён) |
| cemetery / `cemetery-living-1-yardBell` | `livingDrawers.yardBell` | `root-and-stone.webp`; колокол, язычок и подвес | REPLACED |
| cemetery / `cemetery-living-2-yardEffigy` | `livingDrawers.yardEffigy` | `root-and-stone.webp`; фонарь, решётка; скульптура неподвижна | REPLACED |
| cemetery / `cemetery-living-3-yardEffigy` | `livingDrawers.yardEffigy` | `root-and-stone.webp`; фонарь, решётка; скульптура неподвижна | REPLACED |
| cemetery / `cemetery-living-4-yardBell` | `livingDrawers.yardBell` | `root-and-stone.webp`; колокол, язычок и подвес | REPLACED |
| cemetery / `cemetery-living-5-yardEffigy` | `livingDrawers.yardEffigy` | `root-and-stone.webp`; фонарь, решётка; скульптура неподвижна | REPLACED |
| cemetery / `cemetery-living-6-yardEffigy` | `livingDrawers.yardEffigy` | `root-and-stone.webp`; фонарь, решётка; скульптура неподвижна | REPLACED |
| cemetery / `cemetery-living-7-yardBell` | `livingDrawers.yardBell` | `root-and-stone.webp`; колокол, язычок и подвес | REPLACED |
| cemetery / `cemetery-living-8-yardEffigy` | `livingDrawers.yardEffigy` | `root-and-stone.webp`; фонарь, решётка; скульптура неподвижна | REPLACED |
| cemetery / `cemetery-living-1-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-2-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-3-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-4-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-5-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-6-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-7-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |
| cemetery / `cemetery-living-8-yardMourning` | `livingDrawers.yardMourning` | туман как отдельный атмосферный слой, не физический реквизит | REFERENCE READY |

## Динамический реквизит и напольные устройства

Встроенный WebP в `paintBreakable` и `paintLivingStations`. Повреждённое тело, разлетающиеся части исходного материала и обломки, исходные заводские ID и HP. Для устройств готовность, взвод и исчерпание остались отдельными состояниями; форма предупреждения и фактический момент срабатывания не менялись. Перечень из одного детерминированного запуска, фильтр стен и конфликтов может менять его в другом забеге.

| Карта | Разбиваемые ID в тестовом запуске | Устройства (координаты привязки) | Статус |
|---|---|---|---|
| kitchen | `crate:0`, `crate:1`, `crate:2`, `crate:3`, `crate:6`, `crate:8`, `crate:9`, `crate:10`, `crate:11`, `crate:12`, `crate:13` | 0: (1280, 720); 1: (2144, 1056) | RUNTIME VERIFIED |
| basement | `junction:0`, `junction:1`, `junction:2`, `junction:3`, `junction:4`, `junction:5`, `junction:7`, `junction:8`, `junction:9`, `junction:10`, `junction:11` | 0: (1120, 272); 1: (1280, 720) | RUNTIME VERIFIED |
| foodcourt | `display:0`, `display:1`, `display:2`, `display:3`, `display:6`, `display:8`, `display:9`, `display:10`, `display:11`, `display:12`, `display:13` | 0: (1248, 240); 1: (1248, 1216) | RUNTIME VERIFIED |
| slaughter | `drum:0`, `drum:1`, `drum:2`, `drum:5`, `drum:7`, `drum:8`, `drum:9`, `drum:10`, `drum:11` | 0: (1168, 240); 1: (1280, 720) | RUNTIME VERIFIED |
| cemetery | `urn:0`, `urn:1`, `urn:2`, `urn:5`, `urn:8`, `urn:9`, `urn:12`, `urn:13` | 0: (416, 1088); 1: (1248, 1184) | RUNTIME VERIFIED |
| forest | `fungus:0`, `fungus:1`, `fungus:2`, `fungus:3`, `fungus:4`, `fungus:7`, `fungus:8`, `fungus:9`, `fungus:10`, `fungus:11`, `fungus:12`, `fungus:13` | 0: (384, 1024); 1: (1056, 1184) | RUNTIME VERIFIED |

## Тайники, порталы и главы

Для тайников: `livingRoomFixtures`, боковые слоты 0, 1, 3, 4 на каждом из шести биомов; центральный слот 2 оставлен с исходным рисованным корпусом. Вход и выход используют раздельный проём, косяк и створки. Отметки коротких проходов привязаны к существующему порогу, не меняют доступность. При загрузке новых атласов активна малогабаритная копия того же рисунка.

| ID семейства | Слои и состояния | Места/варианты | Статус |
|---|---|---|---|
| `chamber:kitchen` | рейки и независимые подвесы; собственный вход/выход | 4 боковых позиции, 2 формы портала, отметка короткого прохода | RUNTIME VERIFIED |
| `chamber:basement` | корпус трубы и колесо вентиля; собственный вход/выход | 4 боковых позиции, 2 формы портала, отметка короткого прохода | RUNTIME VERIFIED |
| `chamber:foodcourt` | витрина и её экран; собственный вход/выход | 4 боковых позиции, 2 формы портала, отметка короткого прохода | RUNTIME VERIFIED |
| `chamber:slaughter` | новый кожух, существующие шток и рабочая плита; собственный вход/выход | 4 боковых позиции, 2 формы портала, отметка короткого прохода | RUNTIME VERIFIED |
| `chamber:cemetery` | опоры, фонарь и арка; собственный вход/выход | 4 боковых позиции, 2 формы портала, отметка короткого прохода | RUNTIME VERIFIED |
| `chamber:forest` | сплетение корней и отдельные боковые корни; собственный вход/выход | 4 боковых позиции, 2 формы портала, отметка короткого прохода | RUNTIME VERIFIED |
| `world:ash` | `ash.webp`: cast brazier, fire above lip | 7 мест на карте | RUNTIME VERIFIED |
| `world:circuit` | `circuit.webp`: flood pump housing, independent impeller, meter | 8 мест на карте | RUNTIME VERIFIED |
| `world:mirror` | `mirror.webp`: plinth, central hanging crystal, left fragment, right fragment | 8 мест на карте | RUNTIME VERIFIED |
| `world:heart` | `heart.webp`: veined rock bed, membrane moving within crust | 10 мест на карте | RUNTIME VERIFIED |
| `world:scar` | `scar.webp`: counter-top ticket rail, loose marked ticket | 3 главы | RUNTIME VERIFIED |
| `world:vesa` | `vesa.webp`: hunting rack, hanging lantern | 3 главы | RUNTIME VERIFIED |
| `world:nyx` | `nyx.webp`: intact frame, intact cracked pane, fractured standing base, left glass, right glass, base glass | 3 главы | RUNTIME VERIFIED |
| `world:pelmage` | `pelmage.webp`: reagent furniture, hanging flask | 3 главы | RUNTIME VERIFIED |
| `world:assassin` | `assassin.webp`: archive cabinet, open cavity, entire drawer | 3 главы | RUNTIME VERIFIED |
| `world:golem` | `golem.webp`: casting frame, shaft, sliding plate | 3 главы | RUNTIME VERIFIED |
| `world:warden` | `warden.webp`: solid vigil altar, central caged lamp, chapter-two side lamp | 3 главы | RUNTIME VERIFIED |
| `world:revenant` | `revenant.webp`: tomb relief, left binding chain, right binding chain | 3 главы | RUNTIME VERIFIED |

## Счётчик и незакрытые позиции

- 122 зарегистрированных мест на основных аренах, из них **65** получили новый корпус: 23 в помещении, 26 на Дворе и в Лесу, 16 напольных вставок. Это число размещений, не число файлов.
- Ещё **62** появившихся в контрольном запуске разбиваемых объектов (6 типов), **12** существующих напольных устройств, **24** боковые позиции тайников, **12** форм входа/выхода, **33** портальные привязки реквизита и **8** тематических объектов кампаний во всех **24** главах. 6 тем отметок коротких путей отдельно; не прибавлять главы и темы к числу уникальных объектов.
- **STATIC BY DESIGN:** 7 групп слоёв: несущие стены; пол; фундаменты и каменные ступени; неподвижные корпуса; опоры/рельсы; статуи; неподвижные наружные кладки. Фиксированный корпус не считается отсутствием анимации, если подвижный узел отделён.
- **LEGACY / не снято с учёта:** часть дальних композитов `dxFar` / `dxArenaBack` (включая отдельные непрозрачные архитектурные фрагменты), второстепенные маркеры и художественная оценка каждого редко видимого резервного пути за пределами внедрённых семейств. Боевой символ «!» и контур заданной опасности не являются временным реквизитом и сохранены. Не заявляется ноль LEGACY по всей игре.
- **BLOCKED (физическое устройство):** нет измерений на реальном iPhone/Android и живой многопользовательской сессии на двух компьютерах. Длинный естественный забег и покадровая оценка каждого места не заменяются автотестами.
- Звуки исходной игры сохранены. Новый арт не вводит дополнительный источник звука/вреда в той же точке. Новых пространственных записей в этом пакете нет.

### 0.82.17 · Кромки

| ID | Охват | Метод | Статус |
|---|---|---|---|
| wallwork-maze-faces | Кухня, Подвал, Фудкорт, Цех, Двор, Чёрный лес | Сегменты материала по существующей сетке, уступы и контактные тени; сохранены рисованные корни леса | STATIC BY DESIGN |
| wallwork-chamber-jambs | Все шесть тайников | Боковые и нижние внешние кромки, тени на сопряжении; дверь, механизм и верхний реквизит сохранены | STATIC BY DESIGN |

### 0.82.18 · Без вклеек

Шесть арен: вмонтированная канализационная решётка; закреплённый фон печей; ниша за оборудованием цеха; низкая клумба в существующих границах фудкорта; пороги склепов и приглушённый цвет у корней дворового дерева; рисованные корни леса без клеточной обрезки. Это изменения рендера, не проходимости.

### 0.82.19 · Районы

Статичные ориентиры: плитка зон кухни, коммуникации и сырые зоны подвала, витрины и мягкие поля мозаики фудкорта, опоры и промышленное покрытие цеха, переходы камня и мха двора, земляные кромки и тропы леса. Новых препятствий нет.
