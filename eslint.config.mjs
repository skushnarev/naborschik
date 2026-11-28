import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

export default defineConfig([
  globalIgnores(["node_modules", "dist", "public", "main.js", "esbuild.config.mjs", "bin"]),
  ...obsidianmd.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    files: ["web/**/*.ts"],
    rules: {
      // Веб-конвертер работает в обычном браузере без Obsidian,
      // поэтому activeDocument здесь недоступен.
      "obsidianmd/prefer-active-doc": "off",
      // REL-06: DOM-помощников createEl, createDiv и createSpan в браузере
      // нет, этот код не запускается внутри Obsidian.
      "obsidianmd/prefer-create-el": "off",
    },
  },
  {
    files: ["test/**/*.ts"],
    rules: {
      // node:test сам дожидается промисов из test(), ждать их вручную не нужно.
      "@typescript-eslint/no-floating-promises": "off",
    },
  },
]);
