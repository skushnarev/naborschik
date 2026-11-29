#!/usr/bin/env node
// Единственный интерфейс агента к задачам GitHub.
//
// Примеры:
//   node bin/tasks.mjs list
//   node bin/tasks.mjs list --area refactor --all
//   node bin/tasks.mjs show 78
//   node bin/tasks.mjs ready --area refactor
//   node bin/tasks.mjs claim 78
//   node bin/tasks.mjs note 78 "проверил на vc.ru"
//   node bin/tasks.mjs done 78 --resolution fixed --note "готово"
//   node bin/tasks.mjs new --title "..." --area refactor --kind bug --sev P1 --epic 86
//   node bin/tasks.mjs check
//
// Вывод намеренно текстовый и компактный. `--json` нужен скриптам, а не глазу.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  KINDS,
  MILESTONES,
  RESOLUTIONS,
  STATUSES,
  areaOf,
  epicFeatureOf,
  formatJson,
  formatReport,
  formatTable,
  formatTask,
  isDone,
  isEpic,
  isKind,
  isMilestone,
  isResolution,
  isSeverity,
  isStatus,
  matchesRef,
  parseRef,
  replaceSection,
  selectTasks,
  statusOf,
  validate
} from "./lib/tasks-github.ts";
import {
  addBlockedBy,
  addSubIssue,
  closeTask,
  commentTask,
  createTask,
  editTask,
  ensureTracker,
  fetchIssues,
  fetchTask,
  removeBlockedBy
} from "./lib/github-api.ts";
import { readCache, upsertCache, writeCache } from "./lib/tasks-cache.ts";

const root = resolve(import.meta.dirname, "..");
const VALUE_FLAGS = new Set([
  "area",
  "kind",
  "milestone",
  "status",
  "epic",
  "parent",
  "sev",
  "title",
  "section",
  "file",
  "body-file",
  "resolution",
  "note",
  "by",
  "limit",
  "label",
  "add-label",
  "remove-label",
  "add-blocked-by"
]);

const args = process.argv.slice(2);
let command = args.shift() ?? "list";
if (command.startsWith("-")) {
  args.unshift(command);
  command = "list";
}

const flags = new Map();
const positional = [];

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === undefined) break;

  if (arg === "--") {
    positional.push(...args.slice(index + 1));
    break;
  }
  if (arg.startsWith("--")) {
    const body = arg.slice(2);
    const equals = body.indexOf("=");
    if (equals >= 0) {
      flags.set(body.slice(0, equals), body.slice(equals + 1));
      continue;
    }
    const next = args[index + 1];
    if (VALUE_FLAGS.has(body) && next !== undefined && !next.startsWith("--")) {
      flags.set(body, next);
      index += 1;
    } else {
      flags.set(body, true);
    }
    continue;
  }
  positional.push(arg);
}

try {
  switch (command) {
    case "list":
    case "status":
      list();
      break;
    case "show":
      show();
      break;
    case "ready":
      ready();
      break;
    case "claim":
      claim();
      break;
    case "note":
      note();
      break;
    case "block":
      block();
      break;
    case "unblock":
      unblock();
      break;
    case "done":
      done();
      break;
    case "new":
      create();
      break;
    case "edit":
      edit();
      break;
    case "sync":
      sync();
      break;
    case "check":
      check();
      break;
    case "init":
      init();
      break;
    case "help":
    case "-h":
    case "--help":
      usage();
      break;
    default:
      fail(`Неизвестная команда: ${command}. Справка: node bin/tasks.mjs help`, 2);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

function list() {
  const tasks = loadTasks(Boolean(flags.get("refresh")));
  const statuses = parseStatuses(stringFlag("status"));
  const filters = {
    selectors: positional,
    statuses,
    area: stringFlag("area"),
    kind: stringFlag("kind"),
    milestone: stringFlag("milestone"),
    epic: numberFlag("epic"),
    all: Boolean(flags.get("all"))
  };

  if (flags.get("json")) {
    console.log(formatJson(selectTasks(tasks, filters).shown));
    return;
  }
  console.log(formatReport(tasks, filters));
}

function show() {
  const task = resolveRef(requiredRef("show"));
  console.log(formatTask(task));
}

function ready() {
  const tasks = loadTasks(Boolean(flags.get("refresh")));
  const done = new Set(tasks.filter(isDone).map((task) => task.number));
  const area = stringFlag("area");
  const milestone = stringFlag("milestone");
  const limit = numberFlag("limit") ?? 20;

  const matching = tasks
    .filter((task) => task.state === "OPEN" && statusOf(task) === "todo" && !isEpic(task))
    .filter((task) => task.blockedBy.every((number) => done.has(number)))
    .filter((task) => (area ? areaOf(task) === area : true))
    .filter((task) => (milestone ? task.milestone === milestone : true))
    .sort((left, right) => left.number - right.number);

  const shown = matching.slice(0, limit);
  if (shown.length === 0) {
    console.log("Готовых задач нет.");
    return;
  }

  console.log(formatTable(shown));
  console.log("");
  const suffix = matching.length > shown.length ? `, показаны первые ${shown.length}` : "";
  console.log(`Готовы: ${matching.length}${suffix}`);
}

function claim() {
  const task = resolveRef(requiredRef("claim"));
  if (isEpic(task)) fail("Эпик не берут в работу: берите подзадачу.");
  if (task.state === "CLOSED") fail(`#${task.number} уже закрыт.`);

  const tasks = loadTasks();
  const open = openBlockers(task, tasks);
  if (open.length > 0) {
    fail(`#${task.number} заблокирован: ${open.map((item) => `#${item}`).join(", ")}. Сначала закройте блокеры.`);
  }

  editTask(task.number, {
    addLabels: ["status:doing"],
    removeLabels: statusLabels(task).filter((name) => name !== "status:doing"),
    addAssignee: "@me"
  });
  const fresh = fetchTask(task.number);
  upsertCache(root, fresh);
  console.log(formatTask(fresh));
}

function note() {
  const ref = requiredRef("note");
  const task = resolveRef(ref);
  const text = inputFrom(["file", "body-file"]) ?? positional.slice(1).join(" ");
  if (!text.trim()) fail("Пустой комментарий: передайте текст или --file -.");

  commentTask(task.number, text.trim());
  console.log(`#${task.number}: комментарий добавлен`);
}

function block() {
  const task = resolveRef(requiredRef("block"));
  const human = Boolean(flags.get("human"));
  const refs = listFlag("by");
  if (!human && refs.length === 0) fail("Укажите --by #12,#15 или --human.");

  const tasks = loadTasks();
  const blockers = refs.map((ref) => findByRef(tasks, ref));
  if (blockers.some((blocker) => blocker.number === task.number)) {
    fail("Задача не может блокировать сама себя.");
  }

  const add = ["status:blocked"];
  const remove = statusLabels(task).filter((name) => name !== "status:blocked");
  if (human) add.push("blocked:human");
  else if (task.labels.includes("blocked:human")) remove.push("blocked:human");

  editTask(task.number, { addLabels: add, removeLabels: remove });
  for (const blocker of blockers) addBlockedBy(task, blocker);

  const fresh = fetchTask(task.number);
  upsertCache(root, fresh);
  const by = human ? "человека" : blockers.map((item) => `#${item.number}`).join(", ");
  console.log(`#${task.number} заблокирован: ${by}`);
}

function unblock() {
  const task = resolveRef(requiredRef("unblock"));
  const tasks = loadTasks();

  for (const number of task.blockedBy) {
    const blocker = tasks.find((item) => item.number === number) ?? fetchTask(number);
    removeBlockedBy(task, blocker);
  }

  editTask(task.number, {
    addLabels: ["status:todo"],
    removeLabels: ["status:blocked", "blocked:human"]
  });
  const fresh = fetchTask(task.number);
  upsertCache(root, fresh);
  console.log(`#${task.number} разблокирован`);
}

function done() {
  const task = resolveRef(requiredRef("done"));
  if (task.state === "CLOSED") fail(`#${task.number} уже закрыт.`);

  const resolution = stringFlag("resolution") ?? "fixed";
  if (!isResolution(resolution)) {
    fail(`--resolution принимает: ${RESOLUTIONS.join(", ")}.`);
  }

  const text = stringFlag("note") ?? positional.slice(1).join(" ");
  if (text.trim()) commentTask(task.number, text.trim());

  closeTask(task, resolution);
  const fresh = fetchTask(task.number);
  upsertCache(root, fresh);
  console.log(`#${task.number} закрыт: ${resolution}`);
}

function create() {
  const title = required("title");
  const area = required("area");
  const kind = required("kind");
  if (!isKind(kind)) fail(`--kind принимает: ${KINDS.join(", ")}.`);

  const milestone = stringFlag("milestone") ?? "next";
  if (!isMilestone(milestone)) fail(`--milestone принимает: ${MILESTONES.join(", ")}.`);

  const severity = stringFlag("sev");
  if (severity && !isSeverity(severity)) fail("--sev принимает P0..P3.");

  const parentRef = stringFlag("epic") ?? stringFlag("parent");
  let parent = null;
  let feature = null;
  if (parentRef) {
    parent = resolveRef(parentRef);
    if (!isEpic(parent)) fail(`#${parent.number} не эпик: у него нет метки epic.`);
    feature = epicFeatureOf(parent);
  }

  const labels = ["status:todo", `area:${area}`, `kind:${kind}`];
  if (severity) labels.push(`sev:${severity}`);
  if (feature) labels.push(`epic:${feature}`);
  for (const extra of listFlag("label")) labels.push(extra);

  const body = inputFrom(["body-file", "file"]) ?? "";
  const number = createTask({
    title,
    body,
    labels,
    milestone,
    parent: parent?.number ?? null
  });
  const fresh = fetchTask(number);
  upsertCache(root, fresh);
  console.log(`#${number}`);
}

function edit() {
  const task = resolveRef(requiredRef("edit"));
  const change = {};
  let bodyChanged = false;
  let body = task.body;

  const title = stringFlag("title");
  if (title) change.title = title;

  const section = stringFlag("section");
  if (section) {
    body = replaceSection(body, section, requiredInput("section"));
    bodyChanged = true;
  } else if (flags.has("body-file") || flags.has("file")) {
    body = requiredInput("body-file");
    bodyChanged = true;
  }
  if (bodyChanged) change.body = body;

  const addLabels = listFlag("add-label");
  const removeLabels = listFlag("remove-label");
  if (addLabels.length > 0) change.addLabels = addLabels;
  if (removeLabels.length > 0) change.removeLabels = removeLabels;

  const milestone = stringFlag("milestone");
  if (milestone) change.milestone = milestone;
  if (flags.get("remove-milestone")) change.removeMilestone = true;

  editTask(task.number, change);

  const parentRef = stringFlag("parent");
  if (parentRef) addSubIssue(resolveRef(parentRef), task);
  for (const ref of listFlag("add-blocked-by")) addBlockedBy(task, resolveRef(ref));

  const fresh = fetchTask(task.number);
  upsertCache(root, fresh);
  console.log(`#${task.number} обновлён`);
}

function sync() {
  const tasks = fetchIssues();
  writeCache(root, tasks);
  console.log(`Синхронизировано: ${tasks.length}`);
}

function check() {
  const tasks = fetchIssues();
  const { errors, warnings } = validate(tasks);

  if (flags.get("json")) {
    console.log(JSON.stringify({ errors, warnings }, null, 2));
  } else {
    for (const warning of warnings) console.error(`WARN: ${warning}`);
    for (const error of errors) console.error(`ERROR: ${error}`);
  }

  if (errors.length > 0) {
    console.error(`Проверка задач не пройдена: ${errors.length} ошибок`);
    process.exit(1);
  }
  console.log(`Задачи в порядке: ${tasks.length}`);
}

function init() {
  const result = ensureTracker();
  console.log(`Метки: ${result.labels}, вехи: ${result.milestones}`);
}

function loadTasks(refresh = false) {
  if (!refresh) {
    const cache = readCache(root);
    if (cache) return cache.tasks;
  }
  const tasks = fetchIssues();
  writeCache(root, tasks);
  return tasks;
}

function resolveRef(ref) {
  const parsed = parseRef(ref);
  if (!parsed) fail(`Не понимаю ссылку на задачу: ${ref}. Примеры: #12, 12, REL-24.`);
  if (parsed.kind === "range") fail("Диапазон нельзя использовать здесь: нужна одна задача.");

  if (parsed.kind === "number") return fetchTask(parsed.number);

  const tasks = loadTasks(true);
  const task = tasks.find((item) => matchesRef(item, parsed));
  if (!task) fail(`Задача ${ref} не найдена.`);
  return task;
}

function findByRef(tasks, ref) {
  const parsed = parseRef(ref);
  if (!parsed || parsed.kind === "range") fail(`Не понимаю ссылку на задачу: ${ref}.`);
  const task = tasks.find((item) => matchesRef(item, parsed));
  if (!task) fail(`Задача ${ref} не найдена.`);
  return task;
}

function openBlockers(task, tasks) {
  const done = new Set(tasks.filter(isDone).map((item) => item.number));
  return task.blockedBy.filter((number) => !done.has(number));
}

function statusLabels(task) {
  return task.labels.filter((name) => name.startsWith("status:"));
}

function parseStatuses(value) {
  if (value === null) return null;
  const statuses = value.split(",").map((item) => item.trim()).filter(Boolean);
  if (statuses.length === 0 || statuses.some((item) => !isStatus(item))) {
    fail(`--status принимает статусы через запятую: ${STATUSES.join(", ")}.`);
  }
  return statuses;
}

function requiredRef(commandName) {
  const ref = positional[0];
  if (!ref) fail(`Укажите задачу: ${commandName} #12.`);
  return ref;
}

function required(name) {
  const value = stringFlag(name);
  if (!value) fail(`Нужен --${name}.`);
  return value;
}

function stringFlag(name) {
  const value = flags.get(name);
  if (value === undefined || value === true) return null;
  return String(value);
}

function numberFlag(name) {
  const value = stringFlag(name);
  if (value === null) return null;
  const number = Number(value.replace(/^#/, ""));
  if (!Number.isInteger(number) || number <= 0) fail(`--${name} ждёт номер задачи.`);
  return number;
}

function listFlag(name) {
  const value = stringFlag(name);
  if (value === null) return [];
  return value
    .split(/[,\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function inputFrom(names) {
  for (const name of names) {
    const value = flags.get(name);
    if (value === undefined) continue;
    if (value === true) fail(`--${name} требует путь к файлу или -.`);
    if (value === "-") {
      if (process.stdin.isTTY) fail("Нет ввода: передайте текст через stdin или укажите файл.");
      return readFileSync(0, "utf8");
    }
    return readFileSync(resolve(process.cwd(), String(value)), "utf8");
  }
  return null;
}

function requiredInput(name) {
  const text = inputFrom(["file", "body-file"]);
  if (text === null) fail(`Нужен --${name} с файлом или --file -.`);
  return text;
}

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

function usage() {
  console.log(`Использование: node bin/tasks.mjs <команда> [аргументы]

Задачи живут в GitHub Issues. Команды:
  list [фильтры]              таблица задач, по умолчанию без done
  show <ref>                  метаданные и тело одной задачи
  ready [--area A] [--limit N]  открытые, разблокированные, не в работе
  claim <ref>                 status:doing, assignee, печатает задачу
  note <ref> [текст]          комментарий; текст или --file -
  block <ref> --by <refs>     status:blocked и нативные зависимости
  block <ref> --human         status:blocked и blocked:human
  unblock <ref>               снять блокировки и вернуть status:todo
  done <ref> [--resolution R] [--note текст]
  new --title T --area A --kind K [--sev P] [--milestone M] [--epic ref]
  edit <ref> [--title T] [--section H --file -] [--add-label L] [--remove-label L]
  sync                        перечитать все задачи в кэш
  check                       проверить схему, ссылки и циклы
  init                        создать метки и вехи

Фильтры list:
  --all  --area A  --kind K  --milestone M  --status S,S  --epic N  --json  --refresh

Ссылки: #12, 12, REL-24 (старый ID), 12..20 (только list).
Статусы: ${STATUSES.join(", ")}. Типы: ${KINDS.join(", ")}.
Вехи: ${MILESTONES.join(", ")}. Итоги: ${RESOLUTIONS.join(", ")}.

Примеры:
  node bin/tasks.mjs ready --area refactor
  node bin/tasks.mjs show 78
  node bin/tasks.mjs claim 78
  node bin/tasks.mjs done 78 --resolution fixed --note "проверено"
`);
}
