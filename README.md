# naborschik

Read this in [Russian](README.ru.md).

Obsidian plugin that converts a Markdown article into native blocks for vc.ru and into HTML for Dzen and Smartlab. It parses the current selection, or the whole note when nothing is selected, and copies the result for the chosen platform to the clipboard: vc.ru gets `text/plain` with blocks such as `[text:{...}]` and `[header:{...}]` (a single block is copied as readable text), Dzen and Smartlab get `text/html` with a readable `plain` fallback. The article title is not copied; paste it into the title field manually.

The plugin is desktop only (Obsidian 1.5.1 or newer, `isDesktopOnly: true`) and does not upload images to the platforms. Dzen and Smartlab receive images as data URIs, vc.ru keeps the `![[...]]` embed as plain text.

## Installation

The plugin runs in desktop Obsidian 1.5.1 and newer, the live run was on 1.15.0. There is no mobile build: the manifest sets `isDesktopOnly: true`. Images are not uploaded to the platforms, see below.

### From a release

1. Open the [latest release](https://github.com/skushnarev/naborschik/releases/latest).
2. Download `main.js` and `manifest.json`.
3. Put both files into `<vault>/.obsidian/plugins/naborschik`. Create the folder if it does not exist.
4. In Obsidian open Settings, then Community plugins, turn off Restricted mode and enable `Naborschik`.

### With BRAT

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat) from Community plugins and enable it.
2. Run `BRAT: Add a beta plugin for testing` from the command palette.
3. Paste `https://github.com/skushnarev/naborschik` and pick a version.
4. Enable `Naborschik` in the plugin list.

BRAT downloads the same `main.js` and `manifest.json` from the GitHub Release and can update the plugin. The plugin is not in the Community catalog yet: it is being prepared for submission.

### From source

```bash
npm install
make plugin-link VAULT=/path/to/vault
```

The target builds the plugin into `dist/` and symlinks `<vault>/.obsidian/plugins/naborschik` to that folder. Then enable community plugins and `naborschik` in Obsidian. After edits run `make build` or keep `make dev` running, then reload the plugin or press `Cmd+R`.

The commands `Копировать для vc.ru`, `Копировать для Дзена` and `Копировать для Смартлаба` are in the command palette, and in the editor menu they are grouped into a submenu. If Obsidian cannot do submenus, flat items appear instead. A selection wins over the whole note: an empty selection takes the whole file. Frontmatter and H1 are dropped, the article title is pasted into the title field by hand.

## Release

release-please owns the version, `CHANGELOG.md`, the tag and the GitHub Release. It collects changes from Conventional Commits, opens a release PR with the new version in `package.json`, `package-lock.json` and `manifest.json`, and after the merge pushes a tag without the `v` prefix and creates the release. `make version-check` compares the version across the three files, and with `ARGS="0.1.6"` also against the tag. The check is part of `make check`.

A manual bump is no longer needed: the version changes only in the release PR. The setup lives in `release-please-config.json` and `.release-please-manifest.json`. After a release the workflow `.github/workflows/release.yml` builds `dist/`, runs `make check` and attaches `main.js` and `manifest.json` to the release, plus `styles.css` if the build has one. `dist/` is not committed.

Release files carry GitHub artifact attestations: the workflow signs `main.js` and `manifest.json` through Sigstore and binds them to the repository, the commit and the workflow. To verify a downloaded file, use GitHub CLI: `gh` must be installed and logged in through `gh auth login`.

```bash
gh attestation verify main.js -R skushnarev/naborschik
gh attestation verify manifest.json -R skushnarev/naborschik
```

The command compares the SHA-256 of the file with the attestation and fails if the file was not built by this repository. The attestation is created only in the run where release-please shipped a release (`release_created`), not on every push to `main`. The job holds `id-token: write` and `attestations: write` for it. The repository is public, so signing goes through public Sigstore.

A release appears on `feat` and `fix`: `feat` bumps the minor version, `fix` the patch. `chore`, `docs`, `test`, `build` and `ci` do not reach the changelog and do not create a release.

To let the release PR run checks, add a personal GitHub token with the scoped rights `contents: write`, `pull-requests: write` and `issues: write` to the `RELEASE_PLEASE_TOKEN` secret. Without it the workflow runs on `GITHUB_TOKEN`, but a PR created by that token does not trigger other workflows. Without a PAT, enable Allow GitHub Actions to create and approve pull requests in Settings → Actions → General: the release PR is created, but without checks.

The check workflow `.github/workflows/ci.yml` runs `npm ci` and `make check` on push to `main` and on pull requests. If Actions are off in the repository, enable them in Settings → Actions → General. Default permissions can stay read-only: release jobs ask for what they need. The repository must be public, otherwise the release cannot be downloaded without authorization. release-please creates the tag, there is no need to push it by hand.

Installation from a release and through BRAT is described in Installation. The Community catalog submission follows the requirements of community.obsidian.md.

## Three outputs

| Platform | Clipboard format | Result |
|---|---|---|
| vc.ru | `text/plain` | Blocks `[text:{...}]`, `[header:{...}]`, `[list:{...}]`, `[quote:{...}]`, `[code:{...}]`, `[delimiter:{...}]` separated by a blank line. A single block goes out as readable text. |
| Dzen | `text/html` and `plain` | H2 and H3 as is, code as a quote, a table as a list of pairs, a delimiter as a paragraph. |
| Smartlab | `text/html` and `plain` | H2 as h3, H3 as h4, code in `pre` without `code`, a table as a table. |

In the HTML outputs `plain` stays readable text without tags: it is needed when rich paste is unavailable. Images are not uploaded to the platforms but are read from the vault: Dzen and Smartlab get an `img` with a data URI and width, vc.ru gets the `![[...]]` line as text, replaced by hand. A missing file keeps the text and raises a warning. An empty note does not overwrite the clipboard and shows the notice `Нечего копировать`. A successful copy shows the number of characters and warnings, the first reason and the `Подробнее` link explain what to fix. Warning details still go to the console.

## Privacy

The plugin only writes the finished payload to the clipboard and never reads it, so what you copied in another app stays untouched. Data does not leave your machine: no network requests, no telemetry, no image uploads to the platforms. Image files are read from the vault locally, Dzen and Smartlab get an `img` with a data URI, vc.ru gets the `![[...]]` embed as text. The article text stays in the vault and in the clipboard; moving it further is up to you.

The web version works the same way: a local `public/index.html` with no server and no network requests, and selected images live only in the memory of the tab.

## Web converter

```bash
make public
```

Builds `public/index.html`: one self-contained file with styles and scripts inlined. It opens with a double click, without Obsidian, a server or network requests. Inside are the same `parse` and `PLATFORMS` as in the plugin: a Markdown field, three platforms, a block preview, the payload and copy. The article title is not part of the payload. Images are picked with the `Добавить картинки` and `Папка` buttons or by dropping them onto the page: files are read into memory and matched to `![[...]]` by path and by unique name. Dzen and Smartlab get an `img` with a data URI, vc.ru keeps the line as text. Duplicate names raise a warning and are not substituted, missing embeds stay text. After a reload the files must be picked again: Markdown is not saved either. The built `public/` is not committed, the repository holds only the `web/` sources. Hosting and deploy is `WEB-03`.

## Adapter contract

Parsing and the adapters do not import Obsidian, so they are tested in Node. The boundary runs along two seams: `parse` turns Markdown into a `Document`, an adapter's `convert` turns the document into a `ClipboardPayload`.

```ts
interface PlatformAdapter {
  id: string;
  title: string;
  forWhom: string;
  icon: string;
  convert(doc: Document, ctx: ConvertContext): Promise<ClipboardPayload>;
}
```

The source of truth for types is `src/core/types.ts`. Only the adapter boundary is shown here; `Document`, `ClipboardPayload`, `ConvertContext`, `Warning` and `ImageResolver` are described there.

- `plain` is required and is what actually lands in `text/plain`: tool blocks for vc.ru or readable text without tags for Dzen and Smartlab. `html` is filled only for platforms that accept markup.
- `forWhom` is the form for the phrase `Копировать для ...` and for the notice, `title` and `icon` go to the menu.
- `convert` is async: uploading images to a platform will stay async. Reading files from the vault is done by the wrapper before parsing, so `parse` is synchronous.
- Degradations and unresolved images go to `ctx.warnings`. An empty result is not a warning: the wrapper checks the document before converting.
- `Block` is described in `src/core/types.ts`. A new block type is mandatory in every adapter, otherwise the invariant test fails.

## Adding a platform

1. Create `src/platforms/<id>.ts` and export a `PlatformAdapter` object.
2. Add the adapter to the ordered `PLATFORMS` registry in `src/platforms/index.ts`. The menu and the palette are built from it, no separate registration is needed.
3. Create `test/<id>.test.ts` with a golden output and run a document with all block types through the new adapter. `make golden` builds the platform fixtures: the generator takes platforms from `PLATFORMS`.
4. Add the platform id to the expected list in `test/platforms.test.ts`: this test pins the menu order and fails on a new platform.
5. Add a hint for the platform in `hintFor` in `web/main.ts` if one is needed. The web converter takes the platform list from `PLATFORMS` itself.
6. Run `make check`. Parsing and the registry do not change, registration lives in the registry and the registry test.

## Layout

```text
src/
  main.ts                 plugin: load, commands, menu event
  plugin/menu.ts          submenu and flat fallback
  plugin/clipboard.ts     writing the payload to the clipboard
  plugin/images.ts        reading images from the vault
  plugin/warning-summary.ts  short reason and warning groups
  plugin/warning-modal.ts    modal with warning details
  plugin/obsidian.d.ts    types of the undocumented API
  core/types.ts           Document, Block, ClipboardPayload, Warning
  core/parse.ts           Markdown to Document
  core/images.ts          embed targets, data URIs and image width
  core/image-size.ts      width from png, gif, jpeg, webp and bmp bytes
  core/html.ts            escaping and tag stripping
  core/lang.ts            code block language detection
  platforms/index.ts      ordered platform registry
  platforms/vcru.ts       Document to tool blocks
  platforms/dzen.ts       Document to HTML for Dzen
  platforms/smartlab.ts   Document to HTML for Smartlab
  platforms/shared/       shared renders of lists, images and readable plain
web/
  index.html              page template, styles and script are inlined on build
  styles.css              web converter styles
  main.ts                 UI: input, images, platforms, blocks, payload, copy
  convert.ts              parse and PLATFORMS wired for the browser
  images.ts               matcher of selected images: path, name, ambiguity
  sample.ts               embedded star.png for the sample mode
test/
  fixtures/               input articles and golden outputs
dist/                     main.js, manifest.json and styles.css if present; gitignored
manifest.json             source, copied into dist
LICENSE                   MIT license text
release-please-config.json      version, changelog and tag setup
.release-please-manifest.json   last version for release-please
CHANGELOG.md                    release history, maintained by release-please
```

The rest of the repository:

- `docs/` - processes, decisions and the undocumented API rule.
- `.scratch/` - specs and epic tasks.
- `bin/` - task, documentation, core purity and version checks, golden and web builds.
- `.github/workflows/` - CI and release in GitHub Actions.
- `.agents/` - skills and slash commands.

## Tasks

Tasks and specs are markdown files in `.scratch/`. One feature or epic is one directory, the spec is `spec.md`, tasks are in `issues/`. Status lives in the task front matter, not in the document text.

```bash
make status
make status ARGS="--all"
make status ARGS="--area vc-converter"
make status ARGS="--check"
```

Rules and format: `docs/agents/issue-tracker.md`.

## Checks

```bash
npm install
make docs-check
make core-check
make version-check
make lint
make test
make check
make hooks
```

`make test` runs the plugin and web build tests. `make core-check` verifies that the core, the adapters and the web converter do not import Obsidian. `make version-check` compares the version in `package.json`, `package-lock.json` and `manifest.json`. `make lint` runs the recommended `eslint-plugin-obsidianmd` set on `src/`, `web/`, `test/` and the root `package.json`, `manifest.json`, `LICENSE`; with `ARGS="src/core/parse.ts"` it checks a single file. It runs with `--max-warnings 0`, so warnings fail the target too. In `web/` the `prefer-active-doc` rule is off (no Obsidian there), in tests `no-floating-promises` (`node:test` awaits promises itself). `make check` runs everything together: documentation, core purity, version, types, linter, tests and build. `make hooks` installs a pre-commit hook with `make check`.

`docs-check` validates front matter, links and blocking cycles, and forbids checklists and status tables in narrative documents. `make golden` rebuilds golden fixtures from `src/`: run it after editing `article.md` or a deliberate change of outputs.

Why TypeScript 6 is pinned for type checking and the linter instead of 7: `docs/adr/0001-typescript-6-for-eslint.md`.

## Skills

Skills live in `.agents/skills/`, commands in `.agents/commands/`. OpenCode reads the commands through the symlink `.opencode/commands -> ../.agents/commands`, created by one command after cloning:

```bash
make agents
```

Source and update order: `docs/skills/ADOPTION.md`.

## License

MIT. Full text in `LICENSE`.
