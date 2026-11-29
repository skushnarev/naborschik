// Кэш задач в `.cache/tasks.json`.
//
// Нужен только для быстрых `list` и `show`: любая запись обновляет одну
// задачу, а `--refresh` и `sync` перечитывают всё. Файл в `.gitignore`.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Task } from "./tasks-github.ts";
import { repoInfo } from "./github-api.ts";

export type TaskCache = {
  repo: string;
  fetchedAt: string;
  tasks: Task[];
};

export function cachePath(root: string): string {
  return join(root, ".cache", "tasks.json");
}

export function readCache(root: string): TaskCache | null {
  const path = cachePath(root);
  if (!existsSync(path)) return null;

  try {
    const data = JSON.parse(readFileSync(path, "utf8")) as TaskCache;
    if (!Array.isArray(data.tasks)) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeCache(root: string, tasks: Task[]): void {
  const { owner, name } = repoInfo();
  const data: TaskCache = {
    repo: `${owner}/${name}`,
    fetchedAt: new Date().toISOString(),
    tasks
  };
  const path = cachePath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

export function upsertCache(root: string, task: Task): void {
  const cache = readCache(root);
  if (!cache) return;

  const index = cache.tasks.findIndex((item) => item.number === task.number);
  if (index >= 0) cache.tasks[index] = task;
  else cache.tasks.push(task);

  cache.tasks.sort((left, right) => left.number - right.number);
  const path = cachePath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(cache, null, 2)}\n`);
}

export function clearCache(root: string): void {
  rmSync(cachePath(root), { force: true });
}
