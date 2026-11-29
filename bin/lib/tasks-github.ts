// Чистая модель задач GitHub: метки, фильтры, формат вывода и проверка схемы.
//
// Здесь нет ни сети, ни `gh`: модуль принимает уже полученные задачи и
// возвращает строки или ошибки. Поэтому его поведение проверяется Node-тестами
// без токена и без репозитория.

export const STATUSES = ["todo", "doing", "blocked", "done"] as const;
export type Status = (typeof STATUSES)[number];

export const KINDS = ["feature", "bug", "refactor", "chore", "verification"] as const;
export type Kind = (typeof KINDS)[number];

export const SEVERITIES = ["P0", "P1", "P2", "P3"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const RESOLUTIONS = ["fixed", "wontfix", "accepted", "duplicate", "obsolete"] as const;
export type Resolution = (typeof RESOLUTIONS)[number];

export const MILESTONES = ["mvp", "next", "later"] as const;
export type Milestone = (typeof MILESTONES)[number];

export const AREAS = [
  "vc-converter",
  "obsidian-plugin",
  "release",
  "web",
  "images",
  "refactor",
  "cleanup"
] as const;

export type IssueState = "OPEN" | "CLOSED";

export type Task = {
  id: string;
  number: number;
  title: string;
  state: IssueState;
  stateReason: string | null;
  url: string;
  body: string;
  milestone: string | null;
  labels: string[];
  assignees: string[];
  parent: number | null;
  blockedBy: number[];
  blocking: number[];
  subIssues: number[];
};

export type TaskFilters = {
  selectors?: string[];
  statuses?: Status[] | null;
  area?: string | null;
  kind?: string | null;
  milestone?: string | null;
  epic?: number | null;
  all?: boolean;
};

export type TaskSelection = {
  shown: Task[];
  matching: Task[];
  hiddenDone: number;
  hasFilters: boolean;
};

export type TaskRef =
  | { kind: "number"; number: number }
  | { kind: "legacy"; id: string }
  | { kind: "range"; from: number; to: number };

export type Validation = {
  errors: string[];
  warnings: string[];
};

const TABLE_HEADER = ["#", "STATUS", "SEV", "AREA", "MILESTONE", "TITLE"];
// Порядок итога исторический: done в конце, а не на своём месте в STATUSES.
const SUMMARY_STATUSES: Status[] = ["todo", "doing", "blocked", "done"];
const LEGACY_ID = /^[A-Z][A-Z0-9]*-\d{2,}$/;

export function isStatus(value: string | null): value is Status {
  return value !== null && (STATUSES as readonly string[]).includes(value);
}

export function isKind(value: string | null): value is Kind {
  return value !== null && (KINDS as readonly string[]).includes(value);
}

export function isSeverity(value: string | null): value is Severity {
  return value !== null && (SEVERITIES as readonly string[]).includes(value);
}

export function isResolution(value: string | null): value is Resolution {
  return value !== null && (RESOLUTIONS as readonly string[]).includes(value);
}

export function isMilestone(value: string | null): value is Milestone {
  return value !== null && (MILESTONES as readonly string[]).includes(value);
}

/** Значение метки с префиксом: `area:web` -> `web`. */
export function labelValue(task: Task, prefix: string): string | null {
  const label = task.labels.find((item) => item.startsWith(prefix));
  return label ? label.slice(prefix.length) : null;
}

export function statusOf(task: Task): Status {
  const status = labelValue(task, "status:");
  if (isStatus(status)) return status;
  return task.state === "CLOSED" ? "done" : "todo";
}

export function areaOf(task: Task): string | null {
  return labelValue(task, "area:");
}

export function kindOf(task: Task): Kind | null {
  const kind = labelValue(task, "kind:");
  return isKind(kind) ? kind : null;
}

export function severityOf(task: Task): Severity | null {
  const severity = labelValue(task, "sev:");
  return isSeverity(severity) ? severity : null;
}

export function resolutionOf(task: Task): Resolution | null {
  const resolution = labelValue(task, "resolution:");
  return isResolution(resolution) ? resolution : null;
}

export function legacyIdOf(task: Task): string | null {
  return labelValue(task, "legacy:");
}

/** Имя эпика из метки `epic:<feature>`. */
export function epicFeatureOf(task: Task): string | null {
  return labelValue(task, "epic:");
}

export function isEpic(task: Task): boolean {
  return task.labels.includes("epic");
}

export function isDone(task: Task): boolean {
  return statusOf(task) === "done";
}

export function isBlocked(task: Task): boolean {
  return statusOf(task) === "blocked";
}

export function statusLabel(status: Status): string {
  return `status:${status}`;
}

export function label(prefix: string, value: string): string {
  return `${prefix}:${value}`;
}

export function parseRef(input: string): TaskRef | null {
  const text = input.trim();
  if (!text) return null;

  const range = text.match(/^#?(\d+)\s*\.\.\s*#?(\d+)$/);
  if (range) {
    const [, from, to] = range;
    if (!from || !to) return null;
    return { kind: "range", from: Number(from), to: Number(to) };
  }

  const number = text.match(/^#?(\d+)$/);
  if (number) {
    const [, value] = number;
    if (!value) return null;
    return { kind: "number", number: Number(value) };
  }

  if (LEGACY_ID.test(text)) return { kind: "legacy", id: text };
  return null;
}

export function matchesRef(task: Task, ref: TaskRef): boolean {
  switch (ref.kind) {
    case "number":
      return task.number === ref.number;
    case "legacy":
      return legacyIdOf(task) === ref.id;
    case "range":
      return task.number >= ref.from && task.number <= ref.to;
  }
}

export function selectTasks(tasks: Task[], filters: TaskFilters = {}): TaskSelection {
  const {
    selectors = [],
    statuses = null,
    area = null,
    kind = null,
    milestone = null,
    epic = null,
    all = false
  } = filters;

  const refs = selectors.map(parseRef).filter((ref): ref is TaskRef => ref !== null);
  const byRefOrStatus = selectors.length > 0 || statuses !== null;
  const hasFilters =
    byRefOrStatus || area !== null || kind !== null || milestone !== null || epic !== null;

  let matching = tasks;
  if (refs.length > 0) matching = matching.filter((task) => refs.some((ref) => matchesRef(task, ref)));
  if (statuses) matching = matching.filter((task) => statuses.includes(statusOf(task)));
  if (area) matching = matching.filter((task) => areaOf(task) === area);
  if (kind) matching = matching.filter((task) => kindOf(task) === kind);
  if (milestone) matching = matching.filter((task) => task.milestone === milestone);
  if (epic !== null) matching = matching.filter((task) => task.parent === epic);

  // Без --all прячем done, но итог считаем по всей выборке.
  const hideDone = !all && !byRefOrStatus;
  const shown = hideDone ? matching.filter((task) => !isDone(task)) : matching;

  return { shown, matching, hiddenDone: matching.length - shown.length, hasFilters };
}

export function formatReport(tasks: Task[], filters: TaskFilters = {}): string {
  const { shown, matching, hiddenDone, hasFilters } = selectTasks(tasks, filters);
  const lines: string[] = [];

  if (shown.length === 0) {
    lines.push(hiddenDone > 0 ? "Открытых задач нет." : "Задачи не найдены.");
  } else {
    lines.push(formatTable(shown));
  }

  lines.push("");
  lines.push(formatSummary(matching, hasFilters, hiddenDone));
  return lines.join("\n");
}

export function formatTable(tasks: Task[]): string {
  const rows = [
    TABLE_HEADER,
    ...tasks.map((task) => [
      String(task.number),
      statusOf(task),
      severityOf(task) ?? "-",
      areaOf(task) ?? "-",
      task.milestone ?? "-",
      task.title
    ])
  ];
  const widths = TABLE_HEADER.slice(0, -1).map((_, index) =>
    Math.max(...rows.map((cells) => (cells[index] ?? "").length))
  );

  return rows
    .map((cells) =>
      cells
        .map((cell, index) => (index === cells.length - 1 ? cell : cell.padEnd(widths[index] ?? 0)))
        .join(" ")
    )
    .join("\n");
}

function formatSummary(tasks: Task[], narrowed: boolean, hiddenDone: number): string {
  const statuses = Object.fromEntries(SUMMARY_STATUSES.map((status) => [status, 0]));
  const milestones = Object.fromEntries(MILESTONES.map((item) => [item, 0]));

  for (const task of tasks) {
    const status = statusOf(task);
    statuses[status] = (statuses[status] ?? 0) + 1;
    if (task.milestone) milestones[task.milestone] = (milestones[task.milestone] ?? 0) + 1;
  }

  const title = narrowed ? "Итого по выборке" : "Всего";
  const line =
    `${title}: ${tasks.length} - ` +
    SUMMARY_STATUSES.map((status) => `${status} ${statuses[status]}`).join(", ") +
    "; " +
    MILESTONES.map((item) => `${item} ${milestones[item]}`).join(", ");

  return hiddenDone > 0 ? `${line}\nСкрыто done: ${hiddenDone}, добавьте --all` : line;
}

/** Компактная карточка: метаданные одной строкой и тело. */
export function formatTask(task: Task): string {
  const severity = severityOf(task);
  const feature = epicFeatureOf(task);
  const meta = [
    `area: ${areaOf(task) ?? "-"}`,
    `kind: ${kindOf(task) ?? "-"}`,
    severity ? `sev: ${severity}` : null,
    `milestone: ${task.milestone ?? "-"}`,
    feature ? `epic: ${feature}` : null,
    task.parent ? `parent: #${task.parent}` : null
  ]
    .filter(Boolean)
    .join("  ");

  const lines = [`#${task.number} [${statusOf(task)}] ${task.title}`, meta];
  if (task.blockedBy.length > 0) {
    lines.push(`blocked by: ${task.blockedBy.map((number) => `#${number}`).join(", ")}`);
  }
  if (task.assignees.length > 0) lines.push(`assignee: ${task.assignees.join(", ")}`);
  lines.push("", task.body.trim());
  return lines.join("\n").trimEnd();
}

export function formatJson(tasks: Task[]): string {
  return JSON.stringify(
    tasks.map((task) => ({
      number: task.number,
      title: task.title,
      status: statusOf(task),
      state: task.state,
      area: areaOf(task),
      kind: kindOf(task),
      severity: severityOf(task),
      milestone: task.milestone,
      resolution: resolutionOf(task),
      legacy: legacyIdOf(task),
      epic: epicFeatureOf(task),
      parent: task.parent,
      blockedBy: task.blockedBy,
      blocking: task.blocking,
      assignees: task.assignees,
      url: task.url
    })),
    null,
    2
  );
}

export function stripFrontMatter(text: string): string {
  const match = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  return (match ? text.slice(match[0].length) : text).trim();
}

/**
 * Заменяет секцию `## <heading>` в теле, не трогая остальное.
 * Если секции нет, добавляет её в конец.
 */
export function replaceSection(body: string, heading: string, content: string): string {
  const name = heading.replace(/^#+\s*/, "").trim();
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^##\\s+${escaped}\\s*$`, "m");
  const match = pattern.exec(body);
  const block = `## ${name}\n\n${content.trim()}`;

  if (!match || match.index === undefined) {
    return [body.trimEnd(), block].filter(Boolean).join("\n\n");
  }

  const start = match.index;
  const rest = body.slice(start + match[0].length);
  const next = /^##\s+/m.exec(rest);
  const end = next && next.index !== undefined ? start + match[0].length + next.index : body.length;

  return [body.slice(0, start).trimEnd(), block, body.slice(end).trimStart()]
    .filter(Boolean)
    .join("\n\n");
}

/** Причина закрытия GitHub по resolution. */
export function closeReason(resolution: string | null): "completed" | "not planned" | "duplicate" {
  if (resolution === "duplicate") return "duplicate";
  if (resolution === "wontfix" || resolution === "accepted" || resolution === "obsolete") {
    return "not planned";
  }
  return "completed";
}

export function validate(tasks: Task[]): Validation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const byNumber = new Map(tasks.map((task) => [task.number, task]));
  const legacyIds = new Map<string, number>();

  for (const task of tasks) {
    const where = `#${task.number}`;

    if (!task.title.trim()) errors.push(`${where}: пустой заголовок`);
    if (!task.body.trim()) warnings.push(`${where}: пустое тело`);

    const statusLabels = task.labels.filter((item) => item.startsWith("status:"));
    if (statusLabels.length !== 1) {
      errors.push(`${where}: статусных меток ${statusLabels.length}, нужна ровно одна`);
    } else {
      const value = statusLabels[0]?.slice("status:".length) ?? null;
      if (!isStatus(value)) errors.push(`${where}: неизвестный статус ${value ?? "пустой"}`);
    }

    const areaLabels = task.labels.filter((item) => item.startsWith("area:"));
    if (areaLabels.length !== 1) {
      errors.push(`${where}: меток area ${areaLabels.length}, нужна ровно одна`);
    }

    const kindLabels = task.labels.filter((item) => item.startsWith("kind:"));
    if (kindLabels.length !== 1) {
      errors.push(`${where}: меток kind ${kindLabels.length}, нужна ровно одна`);
    } else {
      const value = kindLabels[0]?.slice("kind:".length) ?? null;
      if (!isKind(value)) errors.push(`${where}: неизвестный kind ${value ?? "пустой"}`);
    }

    if (!isMilestone(task.milestone)) {
      errors.push(`${where}: milestone должен быть одним из ${MILESTONES.join(", ")}`);
    }

    const severityLabels = task.labels.filter((item) => item.startsWith("sev:"));
    if (severityLabels.length > 1) errors.push(`${where}: меток sev больше одной`);
    if (severityLabels.length === 1) {
      const value = severityLabels[0]?.slice("sev:".length) ?? null;
      if (!isSeverity(value)) errors.push(`${where}: severity должен быть P0..P3`);
    }

    const resolutionLabels = task.labels.filter((item) => item.startsWith("resolution:"));
    if (resolutionLabels.length > 1) errors.push(`${where}: меток resolution больше одной`);
    if (resolutionLabels.length === 1) {
      const value = resolutionLabels[0]?.slice("resolution:".length) ?? null;
      if (!isResolution(value)) errors.push(`${where}: неизвестный resolution ${value ?? "пустой"}`);
    }

    const status = statusOf(task);
    if (status === "done" && task.state !== "CLOSED") {
      errors.push(`${where}: status done, но issue открыт`);
    }
    if (status !== "done" && task.state === "CLOSED") {
      errors.push(`${where}: issue закрыт, но status ${status}`);
    }
    if (task.state === "CLOSED" && !isEpic(task) && !resolutionOf(task)) {
      errors.push(`${where}: у закрытой задачи нет метки resolution:*`);
    }
    if (task.state === "OPEN" && resolutionOf(task)) {
      errors.push(`${where}: у открытой задачи есть resolution:*`);
    }

    if (status === "blocked" && task.blockedBy.length === 0 && !task.labels.includes("blocked:human")) {
      errors.push(`${where}: blocked без blockedBy и без blocked:human`);
    }
    if (status !== "blocked" && task.labels.includes("blocked:human")) {
      errors.push(`${where}: метка blocked:human только у status:blocked`);
    }

    if (task.blockedBy.includes(task.number)) errors.push(`${where}: задача блокирует сама себя`);
    if (task.parent === task.number) errors.push(`${where}: задача не может быть своим эпиком`);

    for (const blocker of task.blockedBy) {
      if (!byNumber.has(blocker)) warnings.push(`${where}: blockedBy ссылается на #${blocker}, его нет в выборке`);
    }

    if (isEpic(task) && task.subIssues.length === 0) warnings.push(`${where}: эпик без подзадач`);
    if (isEpic(task) && task.parent !== null) errors.push(`${where}: эпик не может быть подзадачей`);
    if (!isEpic(task) && task.parent === null) warnings.push(`${where}: задача без эпика`);

    const legacy = legacyIdOf(task);
    if (legacy) {
      if (legacyIds.has(legacy)) {
        errors.push(`${where}: legacy ${legacy} уже занят в #${legacyIds.get(legacy)}`);
      } else {
        legacyIds.set(legacy, task.number);
      }
    }
  }

  const epicFeatures = new Set<string>();
  for (const task of tasks) {
    if (!isEpic(task)) continue;
    const feature = epicFeatureOf(task);
    if (feature) epicFeatures.add(feature);
  }
  for (const task of tasks) {
    const feature = epicFeatureOf(task);
    if (feature && !epicFeatures.has(feature)) {
      warnings.push(`#${task.number}: нет эпика с меткой epic:${feature}`);
    }
  }

  errors.push(...findCycles(tasks));
  return { errors, warnings };
}

function findCycles(tasks: Task[]): string[] {
  const errors: string[] = [];
  const byNumber = new Map(tasks.map((task) => [task.number, task]));
  const state = new Map<number, "visiting" | "done">();

  function visit(number: number, stack: number[]): void {
    const current = state.get(number);
    if (current === "done") return;
    if (current === "visiting") {
      const cycle = [...stack.slice(stack.indexOf(number)), number]
        .map((item) => `#${item}`)
        .join(" -> ");
      errors.push(`Цикл блокировок: ${cycle}`);
      return;
    }

    state.set(number, "visiting");
    const task = byNumber.get(number);
    if (task) {
      for (const blocker of task.blockedBy) {
        if (byNumber.has(blocker)) visit(blocker, [...stack, number]);
      }
    }
    state.set(number, "done");
  }

  for (const task of tasks) visit(task.number, []);
  return errors;
}
