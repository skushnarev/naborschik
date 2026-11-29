#!/usr/bin/env node
// Переносит задачи из `.scratch/<эпик>/issues/*.md` в GitHub Issues.
//
// Скрипт самодостаточен: старый парсер не импортирует, поэтому его можно
// удалить сразу после миграции. Повторный запуск пропускает уже созданные
// задачи по меткам `legacy:<ID>` и `epic:<feature>`.
//
//   node bin/tasks-import.mjs --dry-run
//   node bin/tasks-import.mjs

import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import {
  epicFeatureOf,
  isEpic,
  legacyIdOf
} from "./lib/tasks-github.ts";
import {
  addBlockedBy,
  addSubIssue,
  closeTask,
  createTask,
  ensureLabel,
  ensureTracker,
  fetchIssues,
  fetchTask,
  repoInfo
} from "./lib/github-api.ts";

const root = resolve(import.meta.dirname, "..");
const dryRun = process.argv.includes("--dry-run");
const skipInit = process.argv.includes("--skip-init");
const KIND_MAP = {
  feature: "feature",
  bug: "bug",
  refactor: "refactor",
  chore: "chore",
  verification: "verification",
  docs: "chore",
  test: "chore",
  experiment: "feature",
  improvement: "refactor"
};

const { tasks, features } = loadOldTasks(root);

if (dryRun) {
  plan();
  process.exit(0);
}

await migrate();

function plan() {
  const done = tasks.filter((task) => task.status === "done").length;
  console.log(`Эпики: ${features.length}`);
  console.log(`Задачи: ${tasks.length}, из них done: ${done}`);
  for (const feature of features) {
    const count = tasks.filter((task) => task.feature === feature.feature).length;
    console.log(`  ${feature.feature}: ${count}`);
  }
  console.log("Пробный прогон: ничего не создано.");
}

async function migrate() {
  if (!skipInit) {
    const result = ensureTracker();
    console.log(`Метки: ${result.labels}, вехи: ${result.milestones}`);

    for (const feature of features) {
      ensureLabel({
        name: `epic:${feature.feature}`,
        color: "3e4b9e",
        description: `Эпик ${feature.feature}`
      });
    }
  }

  const existing = fetchIssues();
  const byLegacy = new Map();
  const byEpic = new Map();
  for (const task of existing) {
    const legacy = legacyIdOf(task);
    if (legacy) byLegacy.set(legacy, task);
    if (isEpic(task)) {
      const feature = epicFeatureOf(task);
      if (feature) byEpic.set(feature, task);
    }
  }

  const epics = new Map();
  for (const feature of features) {
    const featureTasks = tasks.filter((task) => task.feature === feature.feature);
    let epic = byEpic.get(feature.feature);

    if (!epic) {
      const title = `Эпик: ${epicName(feature.feature, feature.spec)}`;
      const area = dominant(featureTasks.map((task) => task.area)) ?? "release";
      const milestone = dominant(featureTasks.map((task) => task.milestone)) ?? "next";
      const done = featureTasks.every((task) => task.status === "done");
      const body = [
        `Спека: ${specUrl(feature.spec)}`,
        "",
        `Задач: ${featureTasks.length}. Прогресс виден в подзадачах.`
      ].join("\n");

      const number = createTask({
        title,
        body,
        labels: [
          "epic",
          `epic:${feature.feature}`,
          `status:${done ? "done" : "todo"}`,
          `area:${area}`,
          "kind:chore"
        ],
        milestone
      });
      epic = fetchTask(number);
      byEpic.set(feature.feature, epic);
      console.log(`эпик ${feature.feature} -> #${number}`);
    }
    epics.set(feature.feature, epic);
  }

  let created = 0;
  for (const old of tasks) {
    const epic = epics.get(old.feature);
    if (!epic) throw new Error(`Нет эпика для ${old.feature}`);

    let task = byLegacy.get(old.id);
    if (!task) {
      ensureLabel({
        name: `legacy:${old.id}`,
        color: "ededed",
        description: `Старый ID ${old.id}`
      });

      const number = createTask({
        title: old.title,
        body: `Legacy ID: ${old.id}\n\n${old.body}`,
        labels: labelsFor(old),
        milestone: old.milestone
      });
      task = fetchTask(number);
      byLegacy.set(old.id, task);
      created += 1;
      if (created % 10 === 0) console.log(`задачи: ${created}`);
    }

    if (task.parent !== epic.number) addSubIssue(epic, task);
  }
  console.log(`Создано задач: ${created}, уже было: ${tasks.length - created}`);

  const fresh = fetchIssues();
  const freshByLegacy = new Map();
  for (const task of fresh) {
    const legacy = legacyIdOf(task);
    if (legacy) freshByLegacy.set(legacy, task);
  }

  let links = 0;
  for (const old of tasks) {
    const task = freshByLegacy.get(old.id);
    if (!task) throw new Error(`После создания не найдена задача ${old.id}`);

    for (const blocker of old.blockedBy) {
      if (blocker === "human") continue;
      const blockerTask = freshByLegacy.get(blocker);
      if (!blockerTask) {
        console.warn(`WARN: ${old.id} ссылается на неизвестную задачу ${blocker}`);
        continue;
      }
      if (task.blockedBy.includes(blockerTask.number)) continue;
      addBlockedBy(task, blockerTask);
      links += 1;
    }
  }
  console.log(`Связей blockedBy: ${links}`);

  let closed = 0;
  for (const old of tasks) {
    if (old.status !== "done") continue;
    const task = freshByLegacy.get(old.id);
    if (!task || task.state === "CLOSED") continue;
    closeTask(task, old.resolution || "fixed");
    closed += 1;
  }
  for (const [feature, epic] of epics) {
    const featureTasks = tasks.filter((task) => task.feature === feature);
    if (!featureTasks.every((task) => task.status === "done")) continue;
    const current = fetchTask(epic.number);
    if (current.state === "OPEN") {
      closeTask(current, "fixed");
      closed += 1;
    }
  }
  console.log(`Закрыто: ${closed}`);

  verify(freshByLegacy);
  writeMap(epics, freshByLegacy);
}

function verify(freshByLegacy) {
  const missing = tasks.filter((old) => !freshByLegacy.has(old.id));
  if (missing.length > 0) {
    throw new Error(`Не перенесены: ${missing.map((task) => task.id).join(", ")}`);
  }

  const withoutParent = tasks.filter((old) => {
    const task = freshByLegacy.get(old.id);
    return task && task.parent === null;
  });
  if (withoutParent.length > 0) {
    throw new Error(`Без эпика: ${withoutParent.map((task) => task.id).join(", ")}`);
  }

  console.log(`Проверка: ${tasks.length} задач и ${features.length} эпиков на месте.`);
}

function writeMap(epics, freshByLegacy) {
  const data = {
    generatedAt: new Date().toISOString(),
    repo: `${repoInfo().owner}/${repoInfo().name}`,
    epics: Object.fromEntries([...epics].map(([feature, epic]) => [feature, epic.number])),
    tasks: Object.fromEntries(
      tasks.map((old) => [old.id, freshByLegacy.get(old.id)?.number ?? null])
    )
  };
  const path = join(root, ".cache", "import-map.json");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Карта: ${relative(root, path).split(sep).join("/")}`);
}

function labelsFor(old) {
  const labels = [
    `status:${old.status}`,
    `area:${old.area}`,
    `kind:${KIND_MAP[old.kind] ?? "chore"}`,
    `legacy:${old.id}`,
    `epic:${old.feature}`
  ];
  if (old.severity) labels.push(`sev:${old.severity}`);
  if (old.status === "done") labels.push(`resolution:${old.resolution || "fixed"}`);
  if (old.blockedBy.includes("human")) labels.push("blocked:human");
  return labels;
}

function epicName(feature, specPath) {
  if (!existsSync(specPath)) return feature;
  const first = readFileSync(specPath, "utf8").split(/\r?\n/)[0] ?? "";
  const name = first
    .replace(/^#\s*/, "")
    .replace(/^Спека:\s*/i, "")
    .replace(/`/g, "")
    .trim();
  return name || feature;
}

function specUrl(specPath) {
  const path = relative(root, specPath).split(sep).join("/");
  const { owner, name } = repoInfo();
  return `https://github.com/${owner}/${name}/blob/main/${path}`;
}

function dominant(values) {
  const counts = new Map();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()].sort(
    (left, right) => right[1] - left[1] || left[0].localeCompare(right[0])
  )[0]?.[0] ?? null;
}

// --- чтение старых задач ---------------------------------------------------

function loadOldTasks(base) {
  const scratch = join(base, ".scratch");
  const tasks = [];
  const features = [];

  if (!existsSync(scratch)) return { tasks, features };

  for (const entry of readdirSync(scratch, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;

    const feature = entry.name;
    const featureDir = join(scratch, feature);
    const issuesDir = join(featureDir, "issues");
    const spec = join(featureDir, "spec.md");
    const files = existsSync(issuesDir)
      ? readdirSync(issuesDir)
          .filter((file) => file.endsWith(".md"))
          .sort()
          .map((file) => join(issuesDir, file))
      : [];

    if (files.length === 0) continue;

    features.push({ feature, dir: featureDir, spec, issues: files });

    for (const file of files) {
      const text = readFileSync(file, "utf8");
      const data = parseFrontMatter(text);
      if (!data) continue;

      tasks.push({
        id: String(data.id ?? "").trim(),
        title: String(data.title ?? "").trim(),
        status: String(data.status ?? "").trim(),
        area: String(data.area ?? "").trim(),
        kind: String(data.kind ?? "").trim(),
        severity: String(data.severity ?? "").trim(),
        milestone: String(data.milestone ?? "mvp").trim(),
        blockedBy: Array.isArray(data.blocked_by) ? data.blocked_by : [],
        resolution: String(data.resolution ?? "").trim(),
        feature,
        body: stripFrontMatter(text)
      });
    }
  }

  tasks.sort((left, right) => left.id.localeCompare(right.id, "en", { numeric: true }));
  return { tasks, features };
}

function parseFrontMatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;

  const data = {};
  for (const raw of (match[1] ?? "").split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf(":");
    if (index < 1) continue;

    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();

    if (value.startsWith("[") && value.endsWith("]")) {
      value = value
        .slice(1, -1)
        .split(",")
        .map((item) => unquote(item.trim()))
        .filter(Boolean);
    } else {
      value = unquote(value);
    }
    data[key] = value;
  }
  return data;
}

function unquote(value) {
  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1);
  return value;
}

function stripFrontMatter(text) {
  const match = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  return (match ? text.slice(match[0].length) : text).trim();
}
