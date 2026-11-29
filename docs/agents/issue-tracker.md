# Трекер задач: GitHub Issues

Задачи и эпики живут в GitHub Issues репозитория `skushnarev/naborschik`. Спеки остаются в репозитории: `.scratch/<эпик>/spec.md`. Второго источника задач нет, локальные `.scratch/*/issues/` удалены при переезде.

## Модель

- **Задача** это issue. Канонический номер это номер GitHub: `#78`.
- **Эпик** это тоже issue. У него есть метки `epic` и `epic:<feature>`, а задачи эпика привязаны нативными подзадачами (`subIssues`). У эпика есть собственный номер, поэтому спека и планирование могут ссылаться на него в коммите.
- **Спека** это файл `.scratch/<feature>/spec.md`. Эпик ссылается на файл, спека перечисляет задачи по номерам. Спека ревьюится в PR, issue хранит только ссылку и короткий контекст.
- **Статус** это метка `status:todo`, `status:doing`, `status:blocked` или `status:done`. Открыт или закрыт issue решает GitHub, метка и состояние обязаны совпадать.
- **Блокировки** это нативные `blockedBy`. Внешний блокер, то есть человек или доступ, это метка `blocked:human`.
- **Веха** это штатный GitHub milestone: `mvp`, `next` или `later`.
- **Старые ID** вида `REL-24` живут как метка `legacy:REL-24` и строка `Legacy ID: REL-24` в теле. `tasks show REL-24` находит задачу по метке.

## Метки

| Группа | Значения |
| --- | --- |
| Статус | `status:todo`, `status:doing`, `status:blocked`, `status:done` |
| Тип | `kind:feature`, `kind:bug`, `kind:refactor`, `kind:chore`, `kind:verification` |
| Важность | `sev:P0`, `sev:P1`, `sev:P2`, `sev:P3` |
| Область | `area:vc-converter`, `area:obsidian-plugin`, `area:release`, `area:web`, `area:images`, `area:refactor`, `area:cleanup` |
| Итог | `resolution:fixed`, `resolution:wontfix`, `resolution:accepted`, `resolution:duplicate`, `resolution:obsolete` |
| Эпик | `epic`, `epic:<feature>` |
| Блокер | `blocked:human` |
| Наследие | `legacy:<старый ID>` |

У каждой задачи ровно одна метка статуса, одна метка области и одна метка типа. У закрытой задачи есть `resolution:*`, у открытой его нет.

## Интерфейс агента

Единственная точка входа это `node bin/tasks.mjs`. Он печатает компактный текст, а не JSON; `--json` есть только для скриптов. Сырой `gh` и GitHub MCP в основном цикле не используются: они дороже по токенам и не дают одинакового вывода.

```bash
make status                              # list, открытые задачи
make status ARGS="--all"                 # включая done
make status ARGS="--area refactor"       # по эпику
make tasks ARGS="ready --area refactor"  # что можно брать
make tasks ARGS="show 78"                # метаданные и тело
make tasks ARGS="claim 78"               # status:doing, assignee, тело
make tasks ARGS="note 78 'проверил'"     # комментарий
make tasks ARGS="done 78 --resolution fixed --note 'готово'"
make tasks ARGS="check"                  # схема, ссылки, циклы
```

Прямые команды:

| Команда | Что делает |
| --- | --- |
| `list` | таблица, по умолчанию без `done` |
| `show <ref>` | метаданные одной строкой и тело |
| `ready` | открытые, `todo`, без открытых блокеров, не эпики |
| `claim <ref>` | `status:doing`, assignee `@me`, печатает задачу |
| `note <ref> [текст]` | комментарий, текст или `--file -` |
| `block <ref> --by <refs>` | `status:blocked` и нативные зависимости |
| `block <ref> --human` | `status:blocked` и `blocked:human` |
| `unblock <ref>` | снимает зависимости и возвращает `status:todo` |
| `done <ref>` | комментарий, `resolution:*`, `status:done`, закрытие |
| `new` | создаёт задачу, печатает `#N` |
| `edit <ref>` | точечная замена секции или тела, метки, веха, родитель |
| `sync` | перечитывает все задачи в `.cache/tasks.json` |
| `check` | проверяет схему, ссылки и циклы |
| `init` | создаёт метки и вехи, идемпотентно |

Ссылки: `#78`, `78`, `REL-24` (старый ID). Диапазон `12..20` работает только в `list`.

## Тело и комментарии

Тело задачи почти неизменяемое: проблема, что сделать, приёмка, вне рамок. Прогресс, находки и итог идут комментариями: они append-only, не требуют чтения всего тела и не затирают чужие правки.

Если секция устарела, её меняют точечно:

```bash
node bin/tasks.mjs edit 78 --section "Приёмка" --file -
```

Полная перезапись тела это исключение, а не обычный путь.

## Кэш

`.cache/tasks.json` в `.gitignore`. `list`, `show` и `ready` читают кэш; `--refresh` и `sync` перечитывают GitHub. Любая запись обновляет одну задачу в кэше. Кэш можно удалить в любой момент: источник истины это GitHub.

## Живая проверка

Проверка, которую нельзя сделать в Node (вставка в площадку, запуск в хранилище, поведение Electron), идёт отдельной задачей с `kind:verification`. Такая задача держится в `doing`, пока человек не подтвердит результат. Зелёные тесты и готовый код её не закрывают.

## Правила

- Не добавлять в `docs/`, `PLAN.md`, `README.md`, `AGENTS.md`, `GLOSSARY.md` и спеки чеклисты, строки `Status:` и таблицы задач со статусами. Статус читается только из GitHub.
- В прозе ссылаться на номер: `#78`. Старые ID допустимы только в исторических спеках и метках `legacy:*`.
- Новую задачу заводить через `tasks new`, указывая `--area`, `--kind`, `--milestone` и, если есть, `--epic`.
- Не дублировать задачу: если работа уже покрыта, закрыть новую с `resolution:duplicate` и указать исходный номер в теле или комментарии.
- Коммит относится к одной задаче: `fix(core): #78 не терять текст на плейсхолдерах`. Планирование эпика идёт с номером эпика: `docs(refactor): #86 спека рефакторинга`.
- `make check` остаётся офлайн. Схему задач проверяет `make tasks-check` и отдельный job CI с правом `issues: read`.

## Когда скилл говорит «publish to the issue tracker»

Создать задачу через `tasks new`, при необходимости создав спеку в `.scratch/<эпик>/spec.md` и эпик-issue с метками `epic` и `epic:<feature>`. Заполнить тело: проблема, что сделать, приёмка.

## Когда скилл говорит «fetch the relevant ticket»

`node bin/tasks.mjs show <ref>` печатает метаданные и тело. Старый ID тоже работает: `tasks show REL-24`.

## Wayfinder

- **Карта**: `.scratch/<effort>/map.md` (заметки, решения, «туман»).
- **Дочерняя задача**: issue с родителем-эпиком; вопрос в теле.
- **Блокировки**: нативные `blockedBy`. Задача разблокирована, когда все блокеры закрыты.
- **Frontier**: `tasks ready`; выигрывает меньший номер.
- **Claim**: `tasks claim <ref>` до начала работы.
- **Resolve**: `tasks done <ref>` с итогом в `--note`; указатель добавить в `map.md`.
