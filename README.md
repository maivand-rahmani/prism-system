# Maivand Design Systems

Монорепозиторий, в котором **дизайн-системы создаются и проверяются отдельно от
продуктов**, а затем подключаются в реальные продукты как обычный npm-пакет.

Простыми словами: здесь живёт «внешний вид» (цвета, шрифты, отступы, состояния,
анимации), а не бизнес-логика продукта. Продукт берёт готовую дизайн-систему и
собирает из неё свои экраны.

## Как это устроено

- `@prism-system/ui-core` — **фундамент и правила**. Он описывает единственный
  текущий контракт компонентов: **29 обязательных компонентов и 31 дополнительный
  контракт** (`contractVersion: 4`). Цветов, отступов и стилей в нём нет.
- `@prism-system/ui-system-a` / `@prism-system/ui-system-b` — **готовые наборы
  внешнего вида**: смысловые токены, CSS, варианты, состояния, анимации. Каждая
  система реализует все 29 обязательных компонентов и объявляет в манифесте только
  те дополнительные, которые действительно реализовала: у System A это `Grid`,
  `Section`, `Fieldset`, `Alert`, `Progress`, `Skeleton`, `Toast`, `Accordion`,
  `Avatar`, `Breadcrumbs`, `Pagination`, `Table`, `Metric`, `DescriptionList`,
  `Timeline`, `Meter`, `EmptyState`, `Popover`, `AlertDialog`, `ToggleGroup`,
  `Toolbar`, `TagGroup`, `ListBox`, `TreeView`, `TimeField`, `SearchField`,
  `CheckboxGroup`, `RangeSlider`, `DateRangePicker`, `Spinner`, `FileDropzone`,
  у System B — `Section`, `Alert`, `Skeleton`, `Toast`, `Avatar`, `Breadcrumbs`,
  `Metric`, `Timeline`, `EmptyState`.
  System B дополнительно поставляет самостоятельные расширения вне общего контракта:
  `KeyboardScene` и `InteractiveWorkflowMap` в собственных публичных входах.
  Внешний вид A и B разный, а обязательная часть публичного API — взаимозаменяемая.
- `@prism-system/ui-system-plr` — **система Plan Like Rahmani** для веба, а
  `@prism-system/ui-system-plr-native` — та же система для React Native из того же источника
  токенов.
- `@prism-system/contract` — **общий словарь** веба, native, Studio, CLI и MCP: имена
  компонентов и иконок, правила токенов и манифестов. Интерфейса в нём нет.
- `apps/showcase` — **витрина**: живой каталог зарегистрированных систем,
  Foundations и компонентов по маршруту `/showcase/<id>`, страница каждого компонента,
  рецепты и Studio (`/studio`) — редактор токенов с живым просмотром.
- `apps/reference-app` — **тестовая комната**. Один и тот же интерфейс собирается
  то на System A, то на System B, чтобы различия были видны честно.
- Продукт — **покупатель**. Он устанавливает пакет и пользуется готовым внешним
  видом, а не переделывает его у себя.

## Структура

```text
design-systems/
├── apps/
│   ├── showcase/          # витрина компонентов, рецепты и Studio
│   ├── reference-app/     # тестовая сборка интерфейса
│   └── native-gallery/    # галерея компонентов React Native (Expo)
├── packages/
│   ├── contract/          # @prism-system/contract — общий словарь и правила
│   ├── core/              # @prism-system/ui-core — «фундамент» веба без стилей
│   ├── native-core/       # @prism-system/native-core — «фундамент» React Native
│   ├── system-a/          # @prism-system/ui-system-a — дизайн-система A
│   ├── system-b/          # @prism-system/ui-system-b — дизайн-система B
│   ├── system-plr/        # @prism-system/ui-system-plr — Plan Like Rahmani, веб
│   ├── system-plr-native/ # @prism-system/ui-system-plr-native — она же, React Native
│   ├── recipes/           # @prism-system/recipes — готовые экраны для копирования
│   ├── tools/             # @prism-system/tools — инструмент потребителя (prism-ds)
│   └── mcp/               # @prism-system/mcp — MCP-сервер для coding-агентов
├── examples/habit-kit/        # пример собственных компонентов проекта
├── quality/                   # проверки в браузере и упакованных пакетов
├── templates/design-system/   # шаблон для новых дизайн-систем
├── fixtures/consumer-product/ # пример продукта-потребителя
├── skills/                # инструкции для coding-агентов (create/modify/use/switch)
├── scripts/               # детерминированные команды (ds:*)
├── ops/                   # запуск на своём сервере (ops/prism)
├── config/                # реестр дизайн-систем
├── schemas/               # JSON-схемы манифестов и конфигов
└── docs/
    ├── guide.md           # руководство для человека
    ├── v4/                # текущая спецификация, рецепты и критерии качества
    └── archive/           # исторические материалы разработки
```

## Требования

- Node.js `>= 20.19.0`
- pnpm `>= 10` (в репозитории зафиксирован `pnpm@10.34.5`)

## Первый запуск

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm lint
```

## Свой сервер

Витрину можно держать на своём сервере с любым доменом: `ops/prism start` в клоне
репозитория собирает и запускает её в Docker. От клона до домена и HTTPS:
[ops/README.md](ops/README.md).

## Контракт

Текущий контракт один — **версия 4**; в runtime его отмечает числовое поле
`contractVersion: 4`. Он состоит из:

- **29 обязательных компонентов** — их обязана реализовать каждая система:

  ```text
  Button, Input, Textarea, Card, Badge, Checkbox, RadioGroup, Switch, Select,
  Tabs, Dialog, DropdownMenu, Tooltip, Separator, Heading, Text, Link, Container,
  Stack, FormField, Center, Cluster, Sidebar, AspectRatio, Combobox, DatePicker,
  NumberField, Slider, FileUpload
  ```

- **31 дополнительный контракт** — система реализует только те, которые
  действительно умеет, и объявляет их в своём descriptor и манифесте:

  ```text
  Grid, Section, Fieldset, Alert, Progress, Skeleton, Toast, Accordion,
  Avatar, Breadcrumbs, Pagination, Table, Metric, DescriptionList, Timeline,
  Meter, EmptyState, Popover, AlertDialog, ToggleGroup, Toolbar, TagGroup, ListBox,
  TreeView, TimeField, SearchField, CheckboxGroup, RangeSlider, DateRangePicker,
  Spinner, FileDropzone
  ```

Фактический набор конкретной системы публикует сгенерированный манифест
`design-system.json` (`schemaVersion: 5`, `contractVersion: 4`; публичный путь
`<package>/manifest`). Доступность контрактного компонента определяет только
наличие ключа в `components` манифеста; верхнеуровневый `capabilities.categories`
(`composition`, `forms`, `data-display`) — канонический перечень принадлежности
категориям, одинаковый у всех систем, а не второй список доступности, и категории
покрывают не все контракты. Манифест также публикует `entrypoints` с требованиями
зависимостей по каждому публичному входу и необязательные `extensions` —
самостоятельные публичные API системы с эффектами, документацией и примером.
Package-owned descriptor `design-system.source.json` теперь `schemaVersion: 4` и
служит только входом генератора; блок `capabilities` в него не добавляют и не
повторяют. Дополнительный компонент — это настоящая возможность, а не заглушка;
если имени нет в манифесте, компонент недоступен. Форма манифеста одна:
читатели schema 4 и более старых схем обновляются вместе с системой — текущий
`prism-ds` требует schema 5 и отклоняет schema 4, а читатель schema 4 не прочитает
schema-5 манифест. Даже старые читатели schema 5 отклоняют неизвестные им имена
дополнительных компонентов: перед установкой или обновлением системы с новыми
компонентами сначала обновите `prism-ds`. Подробности — в
[текущей спецификации](docs/v4/README.md).

Иконки — отдельный необязательный каталог из 50 смысловых имён, не компоненты и не
capability-категория. Core владеет только словарём и типами (`ICON_NAMES`,
`IconProps`, `${Name}Icon`), а система публикует реальные иконки из входа `./icons`;
в манифесте доступность — это проверенный `publicApi["./icons"]`. Добавление только
иконок не мешает старому читателю schema 5, хотя он не показывает каталог иконок;
новые имена компонентов требуют обновлённого читателя, как указано выше. System PLR
поставляет все 50, шаблон новой системы — тоже; System A поставляет все 50,
System B иконок не объявляет. Подробности и точное соответствие Lucide — в
[каталоге иконок](docs/v4/icons.md).

## Состояние

- обе тестовые системы реализуют контракт версии 4 и зарегистрированы в
  `config/design-systems.json`;
- System PLR реализует полный контракт и поставляет все 50 иконок из `./icons`;
  System A реализует полный дополнительный набор (31 контракт) и поставляет все 50 иконок,
  System B иконок не объявляет — это корректное состояние;
- Showcase и Reference App собираются из реестра и переключают системы без
  изменения интерфейса; Showcase показывает каталог иконок выбранной системы;
- версии пакетов ведутся через Changesets и синхронизируются командой
  `pnpm ds:sync-versions`; публикация в npm остаётся отдельным ручным шагом и
  локальными командами не выполняется;
- материалы завершённых этапов разработки лежат в
  [`docs/archive/`](docs/archive/README.md) и не являются текущей документацией.

## Команды

| Команда                                | Что делает                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm install`                         | Установить зависимости workspace                                                |
| `pnpm dev`                             | Запустить все dev-цели через Turborepo                                          |
| `pnpm build`                           | Собрать все пакеты (сначала зависимости)                                        |
| `pnpm typecheck`                       | Проверить типы во всех пакетах                                                  |
| `pnpm lint`                            | Запустить линтер                                                                |
| `pnpm test`                            | Node-регрессии (запускать после сборки)                                         |
| `pnpm format`                          | Отформатировать репозиторий Prettier                                            |
| `pnpm ds:create <id>`                  | Создать новую дизайн-систему; `--platforms web,native` — для сайта и приложения |
| `pnpm ds:create <id> --tokens <файл>`  | То же, но с токенами из экспорта Studio                                         |
| `pnpm ds:register <id>`                | Зарегистрировать систему и синхронизировать приложения                          |
| `pnpm ds:check <id>`                   | Проверить пакет дизайн-системы                                                  |
| `pnpm ds:manifest <id> [--write]`      | Проверить или пересобрать `design-system.json`                                  |
| `pnpm ds:sync-versions [id] [--check]` | Синхронизировать версии (runtime / манифест / реестр)                           |
| `pnpm ds:release <id> --approved`      | Подготовить релиз (никогда не версионирует и не публикует)                      |
| `pnpm ds:check-tools`                  | Проверить `prism-ds` и манифесты на упакованных артефактах                      |
| `pnpm ds:check-docs`                   | Проверить активную документацию и её локальные ссылки                           |
| `pnpm ds:check-all`                    | Полный приёмочный прогон по собранным и упакованным артефактам                  |
| `pnpm ds:connect --cwd <root>`         | Настроить продукт-потребитель (обёртка над `prism-ds connect`)                  |
| `pnpm ds:check-usage --cwd <root>`     | Проверить строгое использование системы в продукте (обёртка)                    |
| `pnpm changeset`                       | Описать изменение для следующего релиза                                         |

### Инструмент для продукта (npm): `@prism-system/tools`

Команды `ds:create`, `ds:register`, `ds:check`, `ds:manifest`, `ds:sync-versions`,
`ds:release`, `ds:check-tools`, `ds:check-docs` и `ds:check-all` — это **инструменты
мейнтейнера** этого репозитория. Они не публикуются и не нужны, чтобы пользоваться
уже выпущенной дизайн-системой.

Потребительская часть жизненного цикла публикуется отдельным пакетом
[`@prism-system/tools`](packages/tools/README.md) с исполнимым файлом `prism-ds`.
Продукт устанавливает его обычным способом и работает без доступа к этому репозиторию:

```bash
npm install --save-dev @prism-system/tools
npm install @prism-system/ui-system-a

# найти и изучить опубликованные системы (сеть, только чтение)
npx prism-ds search "calm editorial"
npx prism-ds info @prism-system/ui-system-a --json

# явно установить и подключить (install/use/upgrade меняют зависимости продукта)
npx prism-ds use @prism-system/ui-system-a --cwd . --check-usage

# каталог установленной системы (офлайн, только манифест)
npx prism-ds components Button --cwd .
npx prism-ds tokens color --cwd .

# обычный CSS и мост к Tailwind v4 (офлайн; меняется только указанный файл)
npx prism-ds setup-tailwind --cwd . --css app/globals.css --check

# отчёт о состоянии продукта и офлайн-диагностика
npx prism-ds check --cwd .
npx prism-ds connect @prism-system/ui-system-a --cwd .
npx prism-ds config --cwd .                     # где хранится конфигурация (только чтение)
npx prism-ds config design-system --cwd . --dry-run
npx prism-ds check-usage --cwd .
npx prism-ds doctor --cwd .

# обновление до точной версии с диффом манифеста
npx prism-ds upgrade @prism-system/ui-system-a <exact-version> --cwd . --dry-run

# переход на другую систему: сначала предпросмотр совместимости, затем подтверждение
npx prism-ds switch @prism-system/ui-system-b --cwd . --dry-run

# удаление прежней системы отдельным явным действием, когда она больше не используется
npx prism-ds remove @prism-system/ui-system-a --cwd . --dry-run

# инструкции для агентов: официальные Prism и курированные design-скиллы
npx prism-ds skills list --cwd .
npx prism-ds skills add use-design-system --cwd . --agent opencode --dry-run

# обновление самого CLI (отдельно от upgrade дизайн-системы)
npx prism-ds self-update --check

# восстановление состояния проекта: офлайн-советы, действие только по подтверждению
npx prism-ds recover --cwd .
npx prism-ds recover --cwd . --action <id> --dry-run
```

Запуск `npx prism-ds` без аргументов из корня продукта открывает встроенный
интерактивный TUI: он работает с текущим каталогом (без `--cwd`) и не запускает
дочерний терминал. Главный экран показывает состояние проекта, каталог и проверки, а
раздел `m` Manage группирует смену и удаление системы, скиллы, обновление самого CLI и
восстановление. Подсказки действий и клавиш — в нижней строке; `Esc` — назад или
отмена, `q`/`Ctrl+C` — выход. Любое изменение выполняется только после предпросмотра
только для чтения (точная версия, команда менеджера, планируемые файлы) и явного
подтверждения `y`/Enter; `Esc`/`n` отменяет план.

Границы возможностей `prism-ds`:

- `search` и `info` — **явная сеть, только чтение**: они ничего не устанавливают, не
  пишут в продукт и не трогают этот репозиторий;
- `install`, `use`, `upgrade`, `switch` и `remove` — **единственные команды, которые
  меняют зависимости продукта**. Они сначала проверяют точную версию в реестре, затем
  запускают фиксированную команду npm/pnpm с `--ignore-scripts` и без пользовательских
  аргументов, после чего проверяют установленный пакет (у `upgrade` — ещё и
  сравнивают манифесты). `switch` сохраняет прежнюю зависимость и применяет только
  проверенные буквальные замены импортов/CSS; `remove` удаляет её отдельным явным
  действием и только когда активных ссылок не осталось;
- `connect`, `config`, `components`, `tokens`, `check`, `check-usage`, `doctor`,
  `setup-tailwind` и `recover` без `--action` — **офлайн**: не устанавливают пакеты,
  не меняют зависимости и не копируют исходники. `connect` и `config` пишут только
  конфигурацию продукта — поле `designSystem` в `package.json` или
  `.design-system/config.json` в расширенной раскладке (обе локации равнозначны,
  перемещает `config`, `connect` сохраняет активную) — и управляемую секцию в корневом
  `AGENTS.md`; `setup-tailwind` меняет только явно указанный CSS-файл, `check`/`doctor`/
  каталоги ничего не пишут, `recover` по умолчанию только читает состояние и предлагает
  подходящие действия;
- объявленные сетевые исключения: стартовый проверочный запрос TUI (однократный, только
  чтение, не блокирует запуск, отключается `PRISM_DS_UPDATE_CHECK=0`), `self-update`
  (проверка или явная установка самого CLI отдельно от `upgrade`) и
  `skills add/update/remove` (могут загрузить закреплённый `npx skills@1.7.0`);
  `skills list` остаётся офлайн;
- `skills` управляет двумя независимыми типами инструкций: официальные Prism
  (`use`, `switch`, `create`, `modify`) и курированные design-скиллы. Область
  (проект/глобально) и агент выбираются явно; установка скилла — это только инструкции,
  она не выполняет их и не ставит Three.js/GSAP или другие зависимости продукта;
- `self-update` обновляет только сам `prism-ds`; `recover` превращает диагностику в
  применимые действия, а завершение действия не означает, что проблема уже устранена.

Публичный контракт для продукта — это конфигурация (`designSystem` в `package.json` или
`.design-system/config.json` в расширенной раскладке), управляемая секция в корневом
`AGENTS.md`, манифест `<package>/manifest` и `AGENTS.md` установленного
пакета. Команды `pnpm ds:connect`
и `pnpm ds:check-usage` — это совместимые обёртки над тем же кодом.

`pnpm version-packages-and-sync` и `pnpm version-packages` — это **автоматизация
для CI**, а не обычная команда для начинающего. Их запускает workflow, когда
готовит version PR.

## Версионирование и публикация

Версионирование и публикация пакетов в npm остаются **ручными шагами,
управляемыми человеком** через [Changesets](https://github.com/changesets/changesets):

1. автор добавляет Changeset (`pnpm changeset`);
2. CI готовит version PR (в нём версии синхронизируются);
3. после ревью PR сливается;
4. публикация запускается отдельным workflow в защищённом окружении.

Локальные команды (`ds:release`, `ds:check`, `ds:check-tools`, `ds:check-docs`,
`ds:check-all`) **никогда не публикуют и не версионируют** пакеты сами. Подробнее —
в [`docs/guide.md`](docs/guide.md) и [`.changeset/README.md`](.changeset/README.md).

## Что почитать дальше

- **Новый продукт от идеи до сайта и приложения:** [`docs/new-product.md`](docs/new-product.md)
- **Подробный гайд для человека:** [`docs/guide.md`](docs/guide.md)
- **Правила для coding-агентов:** [`AGENTS.md`](AGENTS.md)
- **Текущая спецификация:** [`docs/v4/README.md`](docs/v4/README.md)
- **Рецепты экранов:** [`docs/v4/recipes.md`](docs/v4/recipes.md)
- **Критерии качества и проверки CI:** [`docs/v4/quality.md`](docs/v4/quality.md)
- **Пакеты:** [`packages/core/README.md`](packages/core/README.md),
  [`packages/system-a/README.md`](packages/system-a/README.md),
  [`packages/system-b/README.md`](packages/system-b/README.md),
  [`packages/tools/README.md`](packages/tools/README.md)
- **Приложения:** [`apps/showcase/README.md`](apps/showcase/README.md),
  [`apps/reference-app/README.md`](apps/reference-app/README.md)
- **Skills:** [`skills/create-design-system/SKILL.md`](skills/create-design-system/SKILL.md),
  [`skills/modify-design-system/SKILL.md`](skills/modify-design-system/SKILL.md),
  [`skills/use-design-system/SKILL.md`](skills/use-design-system/SKILL.md),
  [`skills/switch-design-system/SKILL.md`](skills/switch-design-system/SKILL.md)
- **Архив истории:** [`docs/archive/README.md`](docs/archive/README.md)
- **Пример продукта-потребителя:**
  [`fixtures/consumer-product/README.md`](fixtures/consumer-product/README.md)

## Author

Built by **[Maivand Rahmani](https://maivand.dev)**.

- Portfolio: [maivand.dev](https://maivand.dev)
- GitHub: [@maivand-rahmani](https://github.com/maivand-rahmani)
