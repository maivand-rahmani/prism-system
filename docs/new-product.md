# Новый продукт: от идеи до сайта и приложения

Как получить свою дизайн-систему и начать на ней сайт на Next.js, мобильное приложение на
Expo или оба сразу. Каждый шаг можно сделать самому или отдать агенту: готовые тексты для
агента стоят рядом.

Одна система на двух платформах — это **два пакета с одними токенами**. Цвет, шрифт или
радиус вы меняете один раз, а кнопка сайта и кнопка приложения остаются отдельными
реализациями: у телефона нет CSS, наведения и выпадающих списков.

| Шаг                                            | Где                    | Что получается                                |
| ---------------------------------------------- | ---------------------- | --------------------------------------------- |
| [1. Идея](#1-идея)                             | разговор с агентом     | короткий бриф: продукт, экраны, настроение    |
| [2. Studio](#2-studio)                         | браузер                | файл с цветами, шрифтами и формой, по желанию |
| [3. Создание](#3-создание)                     | репозиторий Prism      | два рабочих пакета в нейтральном виде         |
| [4. Доработка](#4-доработка)                   | репозиторий Prism      | ваш внешний вид на обеих платформах           |
| [5. Проверка](#5-проверка)                     | терминал и телефон     | подтверждение, что всё собирается и выглядит  |
| [6. Выпуск](#6-выпуск)                         | npm                    | пакеты, которые ставит любой проект           |
| [7. Сайт на Next.js](#7-сайт-на-nextjs)        | репозиторий сайта      | первая страница на вашей системе              |
| [8. Приложение на Expo](#8-приложение-на-expo) | репозиторий приложения | первый экран на вашей системе                 |

В командах замените `harbor` на имя своей системы: маленькие латинские буквы, цифры и дефис.

Один раз нужны Node.js 22 или новее, pnpm 10 и клон этого репозитория:

```bash
pnpm install
pnpm build
```

## 1. Идея

Нужны ответы на четыре вопроса: что за продукт и для кого, где он живёт (сайт, приложение
из магазина или оба), какие один-три экрана главные, какое настроение нужно и чего в нём
быть не должно. Сайт, открытый в телефоне, — это всё ещё сайт: для него мобильный пакет не нужен.

Отправьте агенту в репозитории Prism:

```text
Прочитай skills/create-design-system/SKILL.md и следуй ему.
Создай дизайн-систему Harbor (id: harbor).
Продукт: <что это и для кого>.
Платформы: сайт на Next.js и мобильное приложение на React Native.
Главные экраны: <один-три экрана>.
Настроение: <три слова>. Нравится: <примеры>. Не хочу: <чего избегать>.
Спрашивай только то, без чего нельзя решить, по одному вопросу за раз.
Перед созданием покажи короткий список решений. Ничего не публикуй.
```

Агент сохранит решения в `design-briefs/harbor.json` и пройдёт шаги 3–5 сам. Дальше
описано, что при этом происходит.

## 2. Studio

Studio нужна, если хочется подобрать цвета, шрифты и скругления самому и сразу видеть их
на настоящих компонентах:

```bash
pnpm --filter @prism-system/showcase dev
```

1. Откройте `http://localhost:3000/studio` и выберите **New system…** в списке систем.
2. Меняйте значения: Studio показывает контраст, обе темы, письмо справа налево и телефон.
3. Нажмите **Export**. Сохраните файл и оставьте включённым **Also make the React Native
   package**, если нужен и мобильный пакет. Studio покажет готовые команды для шага 3.

Черновик живёт только в этом браузере. Просмотр показывает сайт; мобильные компоненты
смотрят на телефоне, это шаг 5.

## 3. Создание

```bash
pnpm ds:create harbor --name "Harbor" --platforms web,native \
  --brief design-briefs/harbor.json \
  --tokens ~/Downloads/harbor.tokens.source.json
pnpm install
```

`--brief` и `--tokens` можно не указывать. Без `--platforms` создаётся только сайт. С
`--dry-run` команда лишь перечислит файлы.

Появятся `packages/harbor` (29 компонентов, CSS и мост Tailwind) и `packages/harbor-native`
(31 компонент React Native), по 50 иконок в каждом. Это рабочие компоненты без заглушек, со
светлой и тёмной темой и тестами. Команда сама подключит систему к витринам. Если что-то
пошло не так, она не оставляет половину: либо оба пакета, либо ни одного.

**Приложение понадобилось позже?** Добавьте его к готовой системе. Имя, бриф и токены
возьмутся из веб-пакета, сам он не изменится:

```bash
pnpm ds:create harbor --platforms native
pnpm install
```

## 4. Доработка

| Что меняем                      | Где                                                               | На что действует  |
| ------------------------------- | ----------------------------------------------------------------- | ----------------- |
| Цвета, шрифты, радиусы, отступы | `packages/harbor/tokens.source.json`                              | сайт и приложение |
| Вид компонента на сайте         | `packages/harbor/src/components`                                  | сайт              |
| Вид компонента в приложении     | `packages/harbor-native/src/components` и `src/internal/color.ts` | приложение        |

После правки токенов пересоберите файлы обеих платформ:

```bash
pnpm ds:manifest harbor --write
```

Текст для агента:

```text
Прочитай skills/modify-design-system/SKILL.md и следуй ему.
В системе harbor сделай <что изменить>. Это для <сайта, приложения или обеих платформ>.
Сначала токены, потом компоненты. Поведение, имена и размер зоны нажатия не меняй.
В конце запусти pnpm ds:check harbor и напиши, что ты посмотрел на экране, а что нет.
```

## 5. Проверка

Одна команда проверяет оба пакета: контракт, файлы, границы платформ, типы, сборку и
поведение мобильных компонентов.

```bash
pnpm ds:check harbor
```

Как система выглядит, команда не знает. Посмотрите сами:

- **сайт:** `pnpm --filter @prism-system/showcase dev`, затем
  `http://localhost:3000/showcase/harbor`;
- **приложение:** поставьте на телефон Expo Go, запустите команду и наведите камеру на QR-код
  ([подробнее](../apps/native-gallery/README.md)):

  ```bash
  pnpm build --filter "./packages/*"
  PRISM_SYSTEM=harbor pnpm --filter @prism-system/native-gallery start
  ```

После просмотра остановите сервер сочетанием `Ctrl+C`.

Перед выпуском полезно собрать пустые проекты из упакованных пакетов. Это ловит то, чего не
видно внутри репозитория:

```bash
node quality/scripts/check-next-consumer.mjs --no-browser
node quality/scripts/check-expo-consumer.mjs --system harbor
```

| Проверка              | Что доказывает                                       | Чего не доказывает     |
| --------------------- | ---------------------------------------------------- | ---------------------- |
| `ds:check`            | пакеты целы, типы и сборка проходят, логика работает | вид на экране          |
| Пустой проект Next.js | сайт собирается из упакованного пакета               | вид в браузере         |
| Пустой проект Expo    | приложение собирается для iOS и Android              | запуск на устройстве   |
| Витрина на телефоне   | вид, жесты и крупный текст на вашем телефоне         | другие модели и версии |

## 6. Выпуск

Продукт ставит систему из npm. Опишите изменение и подготовьте выпуск; обе команды ничего
не публикуют:

```bash
pnpm changeset
pnpm ds:release harbor --approved
```

Пакеты публикует CI после слияния в `main` ([как это устроено](guide.md#11-релиз-и-версионирование-простыми-словами)).

**У новой системы есть один ручной шаг.** Владелец npm-организации заранее заводит имена
`@prism-system/ui-harbor` и `@prism-system/ui-harbor-native`: первая версия вручную и доверие к
`publish.yml` ([порядок](roadmap.md#выпуск)). Сделайте это до слияния: пока npm не знает имя
нового пакета, выпуск всех пакетов репозитория останавливается.

### Попробовать до выпуска

Упакуйте систему в папку рядом с продуктом. Путь нужен полный:

```bash
pnpm --filter "@prism-system/ui-harbor..." --filter "@prism-system/ui-harbor-native..." \
  --filter "@prism-system/tools..." pack --pack-destination /полный/путь/product/prism
```

Дальше всё как в шагах 7 и 8, только вместо имён пакетов ставятся файлы:

```bash
# сайт
npm install ../prism/prism-system-{contract,ui-core,ui-harbor}-[0-9]*.tgz
# приложение
npm install ../prism/prism-system-{contract,native-core,ui-harbor-native}-[0-9]*.tgz
# в обоих
npm install -D ../prism/prism-system-tools-[0-9]*.tgz
```

## 7. Сайт на Next.js

```bash
npx create-next-app@latest site --ts --app --tailwind
cd site
npm install @prism-system/ui-harbor
npm install -D @prism-system/tools
npx prism-ds connect @prism-system/ui-harbor --cwd .
npx prism-ds setup-tailwind --cwd . --css app/globals.css
```

`connect` запишет выбранную систему и правила для агента в `AGENTS.md` сайта.
`setup-tailwind` подключит стили. Без Tailwind вместо последней команды добавьте в
`app/layout.tsx` строку `import "@prism-system/ui-harbor/styles.css";`.

Первая страница, `app/page.tsx`:

```tsx
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  Heading,
  Stack,
  Text,
} from "@prism-system/ui-harbor";

export default function Home() {
  return (
    <main>
      <Container>
        <Stack>
          <Heading level={1}>Harbor</Heading>
          <Card>
            <CardHeader>
              <CardTitle>Book a boat</CardTitle>
            </CardHeader>
            <CardContent>
              <Text>We answer within an hour.</Text>
            </CardContent>
          </Card>
          <Button>See all boats</Button>
        </Stack>
      </Container>
    </main>
  );
}
```

В серверных компонентах части карточки берут отдельными именами (`CardHeader`), а не через
точку (`Card.Header`). Тёмную тему включает атрибут `data-prism-theme="dark"` на `<html>`.

```bash
npx prism-ds check --cwd . --css app/globals.css
npm run build
```

Текст для агента в репозитории сайта:

```text
Прочитай AGENTS.md, раздел про дизайн-систему, и документы, на которые он ссылается.
Сделай экран <какой>. Собирай его из компонентов установленной системы; цвета, радиусы и
тени не придумывай, свои копии кнопок и полей не создавай.
Продумай загрузку, пустое состояние, ошибку и узкий экран.
В конце запусти npx prism-ds check --cwd . --css app/globals.css и npm run build.
Если компонента не хватает, скажи об этом, а не рисуй похожий.
```

## 8. Приложение на Expo

```bash
npx create-expo-app@latest mobile --template blank-typescript
cd mobile
npm install @prism-system/ui-harbor-native @prism-system/native-core
npx expo install react-native-safe-area-context
npm install -D @prism-system/tools
npx prism-ds connect @prism-system/ui-harbor-native --cwd .
```

Для иконок нужны ещё два пакета: `npx expo install react-native-svg` и
`npm install lucide-react-native`.

Первый экран, `App.tsx`:

```tsx
import { PrismProvider, usePrismTheme } from "@prism-system/native-core";
import {
  Button,
  Card,
  Container,
  DesignSystem,
  Heading,
  Stack,
  Text,
} from "@prism-system/ui-harbor-native";
import { ScrollView } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

function Home() {
  const { colors } = usePrismTheme();
  return (
    <ScrollView style={{ backgroundColor: colors.surface.canvas }}>
      <Container>
        <Stack>
          <Heading level={1}>Harbor</Heading>
          <Card>
            <Card.Header>
              <Card.Title>Book a boat</Card.Title>
            </Card.Header>
            <Card.Content>
              <Text>We answer within an hour.</Text>
            </Card.Content>
          </Card>
          <Button onPress={() => {}}>See all boats</Button>
        </Stack>
      </Container>
    </ScrollView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PrismProvider tokens={DesignSystem.tokens} scheme="system">
        <Home />
      </PrismProvider>
    </SafeAreaProvider>
  );
}
```

`scheme="system"` берёт светлую или тёмную тему из телефона. Если система называет свой
шрифт, загрузите его в приложении и передайте в `PrismProvider` как `fonts`; иначе будет
шрифт платформы.

```bash
npx tsc --noEmit
npx prism-ds check --cwd .
npx expo start
```

Текст для агента в репозитории приложения:

```text
Прочитай AGENTS.md, раздел про дизайн-систему, и документы, на которые он ссылается.
Это React Native: CSS и веб-пакета здесь нет, значения берутся из usePrismTheme().
Сделай экран <какой> из компонентов установленной системы.
Продумай загрузку, пустое состояние, ошибку, клавиатуру, крупный текст и безопасные зоны.
В конце запусти npx tsc --noEmit, npx prism-ds check --cwd . и
npx expo export --platform android. Напиши, что ты видел на экране, а что нет.
```

## Что на платформах разное

Имена компонентов, вариантов, иконок и токенов общие. Состав — нет: например, в новом
веб-пакете есть `DropdownMenu`, `Tooltip` и `DatePicker`, а в мобильном `Alert`, `Toast` и
`Skeleton`. Полный список с причинами — в [таблице платформ](v4/platforms.md), а в продукте
его покажет `npx prism-ds components --cwd .`.

## Дальше

- **Готовые экраны:** [рецепты](v4/recipes.md) — исходники, которые копируют в продукт.
  `npx prism-ds recipes --cwd . --available` покажет подходящие вашей системе.
- **Перейти на другую систему:** `npx prism-ds switch <пакет> --cwd . --dry-run`. Сайт
  переходит на веб-пакет, приложение — на пакет с `-native`.
- **Свой компонент продукта:** [раздел гайда](guide.md#10-новый-переиспользуемый-компонент).
