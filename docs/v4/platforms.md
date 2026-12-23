<!-- Создано `pnpm ds:platforms --write`. Не редактируйте вручную. -->

# Поддержка компонентов по платформам

Таблица собрана из манифестов пакетов и из `@prism-system/contract`. На native сейчас
работают 31 из 60 контрактов; пакеты: `@prism-system/ui-system-plr-native`.

Колонка native показывает, где компонент действительно запускали. «Тесты поведения» — это
JavaScript React Native без экрана. Симулятор и эмулятор описаны в [quality.md](quality.md).
Физические телефоны, VoiceOver и TalkBack на слух никто не проверял, поэтому их здесь нет.

| Контракт          | Веб                                     | Native                | Отличие на native                                                                                                   |
| ----------------- | --------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `Button`          | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Input`           | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Textarea`        | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Card`            | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Badge`           | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Checkbox`        | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `RadioGroup`      | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Switch`          | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Select`          | обязателен; все                         | типы, тесты поведения | Opens a native sheet or modal list instead of an anchored listbox; typeahead does not exist on touch.               |
| `Tabs`            | обязателен; все                         | типы, тесты поведения | Selection is by touch or screen-reader action; arrow-key activation and `activationMode` are web-only.              |
| `Dialog`          | обязателен; все                         | типы, тесты поведения | Uses the platform modal. Hardware back closes it on Android; portals and pointer-outside callbacks are web-only.    |
| `DropdownMenu`    | обязателен; все                         | пока нет              | Presented as an action sheet or anchored menu; submenus are web-only.                                               |
| `Tooltip`         | обязателен; все                         | пока нет              | There is no hover. A hint opens on long press and is never the only source of information.                          |
| `Separator`       | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Heading`         | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Text`            | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Link`            | обязателен; все                         | типы, тесты поведения | Opens a URL or calls the product's router; there is no middle click or new-tab behavior.                            |
| `Container`       | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Stack`           | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `FormField`       | обязателен; все                         | типы, тесты поведения | Associates label, help, and error through accessibility props instead of DOM ids.                                   |
| `Center`          | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Cluster`         | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Sidebar`         | обязателен; все                         | пока нет              | Meaningful on tablets and in landscape; phones use a drawer or tab bar owned by the product's navigation.           |
| `AspectRatio`     | обязателен; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Combobox`        | обязателен; все                         | пока нет              | Search and options are shown in a sheet so the keyboard does not cover them.                                        |
| `DatePicker`      | обязателен; все                         | пока нет              | Needs the platform date picker, a native module the application installs.                                           |
| `NumberField`     | обязателен; все                         | типы, тесты поведения | Uses a numeric keyboard; min, max, and step are enforced by the component, not the platform input.                  |
| `Slider`          | обязателен; все                         | типы, тесты поведения | Reports a number through `onValueChange` instead of a DOM change event and exposes increment and decrement actions. |
| `FileUpload`      | обязателен; все                         | пока нет              | Needs a document or image picker, a native module the application installs.                                         |
| `Grid`            | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `Section`         | по желанию; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Fieldset`        | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `Alert`           | по желанию; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Progress`        | по желанию; System A, Plan Like Rahmani | типы, тесты поведения | как в вебе                                                                                                          |
| `Skeleton`        | по желанию; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Toast`           | по желанию; все                         | типы, тесты поведения | Announced through the accessibility API and positioned inside the safe area; there is no hover pause.               |
| `Accordion`       | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `Avatar`          | по желанию; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Breadcrumbs`     | по желанию; все                         | пока нет              | Rarely appropriate on phones, where the navigation header already shows the parent.                                 |
| `Pagination`      | по желанию; System A, Plan Like Rahmani | пока нет              | Lists usually load on scroll; explicit pages remain available.                                                      |
| `Table`           | по желанию; System A, Plan Like Rahmani | пока нет              | React Native has no table semantics. Rows are announced as grouped cells and wide tables scroll horizontally.       |
| `Metric`          | по желанию; все                         | пока нет              | как в вебе                                                                                                          |
| `DescriptionList` | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `Timeline`        | по желанию; все                         | пока нет              | как в вебе                                                                                                          |
| `Meter`           | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `EmptyState`      | по желанию; все                         | типы, тесты поведения | как в вебе                                                                                                          |
| `Popover`         | по желанию; System A, Plan Like Rahmani | пока нет              | Anchored on tablets, presented as a sheet on phones; pointer-outside callbacks are web-only.                        |
| `AlertDialog`     | по желанию; System A, Plan Like Rahmani | пока нет              | Uses the platform modal and never closes on an outside press.                                                       |
| `ToggleGroup`     | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `Toolbar`         | по желанию; System A, Plan Like Rahmani | пока нет              | Roving focus is web-only; actions remain individually focusable by assistive technology.                            |
| `TagGroup`        | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `ListBox`         | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `TreeView`        | по желанию; System A, Plan Like Rahmani | пока нет              | Expansion is exposed through accessibility state; tree keyboard navigation is web-only.                             |
| `TimeField`       | по желанию; System A, Plan Like Rahmani | пока нет              | Needs the platform time picker, a native module the application installs.                                           |
| `SearchField`     | по желанию; System A, Plan Like Rahmani | пока нет              | Submits from the keyboard's search key; the clear control is always a separate target.                              |
| `CheckboxGroup`   | по желанию; System A, Plan Like Rahmani | пока нет              | как в вебе                                                                                                          |
| `RangeSlider`     | по желанию; System A, Plan Like Rahmani | пока нет              | Each bound is a separate adjustable control.                                                                        |
| `DateRangePicker` | по желанию; System A, Plan Like Rahmani | пока нет              | Needs the platform date picker, a native module the application installs.                                           |
| `Spinner`         | по желанию; System A, Plan Like Rahmani | типы, тесты поведения | как в вебе                                                                                                          |
| `FileDropzone`    | по желанию; System A, Plan Like Rahmani | нет по замыслу        | Files cannot be dragged onto a phone screen from another application. Use FileUpload.                               |

## Компоненты проектов

| Компонент    | Владелец    | Веб                   | Native                |
| ------------ | ----------- | --------------------- | --------------------- |
| `WeekStreak` | `habit-kit` | типы, тесты поведения | типы, тесты поведения |
