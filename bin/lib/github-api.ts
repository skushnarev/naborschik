// Тонкая обёртка над `gh`: единственное место, где задачи ходят по сети.
//
// Все команды возвращают разобранные данные, а не JSON-простыни. Ошибки `gh`
// поднимаются как исключения с текстом stderr, чтобы CLI печатал причину, а не
// stack trace.

import { execFileSync } from "node:child_process";
import type { Task } from "./tasks-github.ts";
import { closeReason } from "./tasks-github.ts";

const GH = process.env.GH_BIN || "gh";

export type RepoInfo = {
  owner: string;
  name: string;
};

export type NewTask = {
  title: string;
  body: string;
  labels: string[];
  milestone?: string | null;
  parent?: number | null;
};

export type TaskEdit = {
  title?: string;
  body?: string;
  addLabels?: string[];
  removeLabels?: string[];
  milestone?: string | null;
  removeMilestone?: boolean;
  addAssignee?: string;
  removeAssignee?: string;
};

export type TrackerLabel = {
  name: string;
  color: string;
  description: string;
};

const STATUS_COLOR = {
  todo: "ededed",
  doing: "fbca04",
  blocked: "d73a4a",
  done: "0e8a16"
} as const;

const KIND_COLOR = {
  feature: "1d76db",
  bug: "b60205",
  refactor: "5319e7",
  chore: "cfd3d7",
  verification: "006b75"
} as const;

const SEVERITY_COLOR = {
  P0: "b60205",
  P1: "d93f0b",
  P2: "fbca04",
  P3: "c2e0c6"
} as const;

const RESOLUTION_COLOR = {
  fixed: "0e8a16",
  wontfix: "ffffff",
  accepted: "fbca04",
  duplicate: "cfd3d7",
  obsolete: "ededed"
} as const;

const AREA_COLOR = {
  "vc-converter": "1d76db",
  "obsidian-plugin": "5319e7",
  release: "0e8a16",
  web: "006b75",
  images: "d93f0b",
  refactor: "b60205",
  cleanup: "cfd3d7"
} as const;

export const TRACKER_LABELS: TrackerLabel[] = [
  ...Object.entries(STATUS_COLOR).map(([status, color]) => ({
    name: `status:${status}`,
    color,
    description: `Статус задачи: ${status}`
  })),
  ...Object.entries(KIND_COLOR).map(([kind, color]) => ({
    name: `kind:${kind}`,
    color,
    description: `Тип задачи: ${kind}`
  })),
  ...Object.entries(SEVERITY_COLOR).map(([severity, color]) => ({
    name: `sev:${severity}`,
    color,
    description: `Важность: ${severity}`
  })),
  ...Object.entries(RESOLUTION_COLOR).map(([resolution, color]) => ({
    name: `resolution:${resolution}`,
    color,
    description: `Итог: ${resolution}`
  })),
  ...Object.entries(AREA_COLOR).map(([area, color]) => ({
    name: `area:${area}`,
    color,
    description: `Область: ${area}`
  })),
  { name: "epic", color: "3e4b9e", description: "Эпик: issue с подзадачами" },
  { name: "blocked:human", color: "d73a4a", description: "Ждёт человека, а не другую задачу" }
];

export const TRACKER_MILESTONES = ["mvp", "next", "later"] as const;

const ISSUE_FIELDS = `
  id
  number
  title
  state
  stateReason
  url
  body
  milestone { title }
  labels(first: 100) { nodes { name } }
  assignees(first: 10) { nodes { login } }
  parent { number }
  blockedBy(first: 100) { nodes { number } }
  blocking(first: 100) { nodes { number } }
  subIssues(first: 100) { nodes { number } }
`;

const ISSUES_QUERY = `
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    issues(first: 100, after: $cursor, states: [OPEN, CLOSED], orderBy: { field: CREATED_AT, direction: ASC }) {
      pageInfo { hasNextPage endCursor }
      nodes { ${ISSUE_FIELDS} }
    }
  }
}
`;

const ISSUE_QUERY = `
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    issue(number: $number) { ${ISSUE_FIELDS} }
  }
}
`;

let cachedRepo: RepoInfo | null = null;

function gh(args: string[], input?: string): string {
  try {
    return execFileSync(GH, args, {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      input,
      stdio: input === undefined ? ["ignore", "pipe", "pipe"] : ["pipe", "pipe", "pipe"]
    }).trim();
  } catch (error) {
    const failure = error as { stderr?: string | Buffer; status?: number };
    const stderr = failure.stderr ? failure.stderr.toString().trim() : "";
    throw new Error(stderr || (error instanceof Error ? error.message : String(error)));
  }
}

type GraphqlValue = string | number;

function graphql(query: string, variables: Record<string, GraphqlValue> = {}): unknown {
  const args = ["api", "graphql", "-f", `query=${query}`];
  for (const [key, value] of Object.entries(variables)) {
    args.push(typeof value === "number" ? "-F" : "-f", `${key}=${value}`);
  }

  const parsed = JSON.parse(gh(args)) as {
    data?: unknown;
    errors?: Array<{ message: string }>;
  };
  if (parsed.errors && parsed.errors.length > 0) {
    throw new Error(parsed.errors.map((item) => item.message).join("; "));
  }
  return parsed.data;
}

export function repoInfo(): RepoInfo {
  if (cachedRepo) return cachedRepo;

  const data = JSON.parse(gh(["repo", "view", "--json", "nameWithOwner"])) as {
    nameWithOwner?: string;
  };
  const [owner, name] = (data.nameWithOwner ?? "").split("/");
  if (!owner || !name) throw new Error("Не удалось определить репозиторий через gh repo view");
  cachedRepo = { owner, name };
  return cachedRepo;
}

type IssueNode = {
  id: string;
  number: number;
  title: string;
  state: "OPEN" | "CLOSED";
  stateReason: string | null;
  url: string;
  body: string | null;
  milestone: { title: string } | null;
  labels: { nodes: Array<{ name: string }> };
  assignees: { nodes: Array<{ login: string }> };
  parent: { number: number } | null;
  blockedBy: { nodes: Array<{ number: number }> };
  blocking: { nodes: Array<{ number: number }> };
  subIssues: { nodes: Array<{ number: number }> };
};

function toTask(node: IssueNode): Task {
  return {
    id: node.id,
    number: node.number,
    title: node.title,
    state: node.state,
    stateReason: node.stateReason,
    url: node.url,
    body: node.body ?? "",
    milestone: node.milestone?.title ?? null,
    labels: node.labels.nodes.map((item) => item.name),
    assignees: node.assignees.nodes.map((item) => item.login),
    parent: node.parent?.number ?? null,
    blockedBy: node.blockedBy.nodes.map((item) => item.number),
    blocking: node.blocking.nodes.map((item) => item.number),
    subIssues: node.subIssues.nodes.map((item) => item.number)
  };
}

export function fetchIssues(): Task[] {
  const { owner, name } = repoInfo();
  const tasks: Task[] = [];
  let cursor: string | null = null;

  for (;;) {
    const variables: Record<string, GraphqlValue> = { owner, name };
    if (cursor) variables.cursor = cursor;

    const data = graphql(ISSUES_QUERY, variables) as {
      repository?: {
        issues?: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          nodes: IssueNode[];
        };
      };
    };
    const connection = data.repository?.issues;
    if (!connection) throw new Error("GitHub не вернул список задач");

    tasks.push(...connection.nodes.map(toTask));
    if (!connection.pageInfo.hasNextPage) break;
    cursor = connection.pageInfo.endCursor;
    if (!cursor) break;
  }

  tasks.sort((left, right) => left.number - right.number);
  return tasks;
}

export function fetchTask(number: number): Task {
  const { owner, name } = repoInfo();
  const data = graphql(ISSUE_QUERY, { owner, name, number }) as {
    repository?: { issue?: IssueNode | null };
  };
  const issue = data.repository?.issue;
  if (!issue) throw new Error(`Задача #${number} не найдена`);
  return toTask(issue);
}

export function createTask(input: NewTask): number {
  const args = ["issue", "create", "--title", input.title, "--body-file", "-"];
  for (const name of input.labels) args.push("--label", name);
  if (input.milestone) args.push("--milestone", input.milestone);

  const url = gh(args, input.body);
  const number = Number(url.split("/").pop());
  if (!Number.isInteger(number) || number <= 0) {
    throw new Error(`Не удалось разобрать номер новой задачи из ${url}`);
  }

  if (input.parent) {
    addSubIssue(fetchTask(input.parent), fetchTask(number));
  }
  return number;
}

export function editTask(number: number, change: TaskEdit): void {
  const args = ["issue", "edit", String(number)];

  if (change.title !== undefined) args.push("--title", change.title);
  if (change.body !== undefined) args.push("--body-file", "-");
  for (const name of change.addLabels ?? []) args.push("--add-label", name);
  for (const name of change.removeLabels ?? []) args.push("--remove-label", name);
  if (change.milestone) args.push("--milestone", change.milestone);
  if (change.removeMilestone) args.push("--remove-milestone");
  if (change.addAssignee) args.push("--add-assignee", change.addAssignee);
  if (change.removeAssignee) args.push("--remove-assignee", change.removeAssignee);

  if (args.length === 3) return;
  gh(args, change.body);
}

export function commentTask(number: number, text: string): void {
  gh(["issue", "comment", String(number), "--body-file", "-"], text);
}

export function closeTask(task: Task, resolution: string): void {
  const remove = task.labels.filter((name) => name.startsWith("status:"));
  editTask(task.number, {
    addLabels: [`status:done`, `resolution:${resolution}`],
    removeLabels: remove.filter((name) => name !== "status:done")
  });

  const reason = closeReason(resolution);
  if (reason === "duplicate") {
    graphql(
      `mutation($issueId: ID!) {
        closeIssue(input: { issueId: $issueId, stateReason: DUPLICATE }) { issue { number } }
      }`,
      { issueId: task.id }
    );
    return;
  }

  gh(["issue", "close", String(task.number), "--reason", reason]);
}

export function addSubIssue(parent: Task, child: Task): void {
  graphql(
    `mutation($issueId: ID!, $subIssueId: ID!) {
      addSubIssue(input: { issueId: $issueId, subIssueId: $subIssueId }) { issue { number } }
    }`,
    { issueId: parent.id, subIssueId: child.id }
  );
}

export function addBlockedBy(task: Task, blocker: Task): void {
  graphql(
    `mutation($issueId: ID!, $blockingIssueId: ID!) {
      addBlockedBy(input: { issueId: $issueId, blockingIssueId: $blockingIssueId }) { issue { number } }
    }`,
    { issueId: task.id, blockingIssueId: blocker.id }
  );
}

export function removeBlockedBy(task: Task, blocker: Task): void {
  graphql(
    `mutation($issueId: ID!, $blockingIssueId: ID!) {
      removeBlockedBy(input: { issueId: $issueId, blockingIssueId: $blockingIssueId }) { issue { number } }
    }`,
    { issueId: task.id, blockingIssueId: blocker.id }
  );
}

export function ensureLabel(label: TrackerLabel): void {
  gh([
    "label",
    "create",
    label.name,
    "--color",
    label.color,
    "--description",
    label.description,
    "--force"
  ]);
}

export function ensureMilestone(title: string): void {
  const { owner, name } = repoInfo();
  const existing = JSON.parse(
    gh(["api", `repos/${owner}/${name}/milestones?state=all&per_page=100`])
  ) as Array<{ title: string }>;

  if (existing.some((item) => item.title === title)) return;
  gh(["api", "-X", "POST", `repos/${owner}/${name}/milestones`, "-f", `title=${title}`]);
}

export function ensureTracker(): { labels: number; milestones: number } {
  for (const label of TRACKER_LABELS) ensureLabel(label);
  for (const milestone of TRACKER_MILESTONES) ensureMilestone(milestone);
  return { labels: TRACKER_LABELS.length, milestones: TRACKER_MILESTONES.length };
}
