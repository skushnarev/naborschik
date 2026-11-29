# Triage labels

Скиллы говорят в терминах пяти канонических ролей. В этом репозитории роль сводится к меткам GitHub, состоянию issue и нативным блокировкам.

| Роль в mattpocock/skills | Что ставим | Значение |
| --- | --- | --- |
| `needs-triage` | `status:todo`, нет `blockedBy` | Задачу нужно разобрать |
| `needs-info` | `status:blocked`, `blocked:human` | Ждём ответа человека |
| `ready-for-agent` | `status:todo`, нет открытых `blockedBy`, есть спека и приёмка | Можно брать в работу |
| `ready-for-human` | `status:blocked`, `blocked:human` | Нужен человек: доступы, площадки, решения |
| `wontfix` | issue закрыт, `resolution:wontfix` | Осознанно не делаем |

Отдельных ярлыков `needs-triage` и `ready-for-agent` нет: статус, тип, область и блокировки уже лежат в метках и связях. `triage` читает эту таблицу, чтобы не искать внешний трекер.

Команды:

```bash
node bin/tasks.mjs ready                 # ready-for-agent
node bin/tasks.mjs claim 78              # взять в работу
node bin/tasks.mjs block 78 --human      # needs-info / ready-for-human
node bin/tasks.mjs done 78 --resolution wontfix
```
