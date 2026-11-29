# naborschik

Read this in [Russian](README.ru.md).

Obsidian plugin that turns a Markdown article into native blocks for vc.ru and HTML for Dzen and Smartlab, and copies the result for the chosen platform to the clipboard. It parses the selection, or the whole note when nothing is selected. The copy commands are in the command palette and in the editor menu.

The plugin runs in desktop Obsidian 1.5.1 or newer (`isDesktopOnly: true`); there is no mobile build.

## Installation

### From a release

1. Open the [latest release](https://github.com/skushnarev/naborschik/releases/latest).
2. Download `main.js` and `manifest.json`.
3. Put both files into `<vault>/.obsidian/plugins/naborschik`, create the folder if it does not exist.
4. In Obsidian open Settings, then Community plugins, turn off Restricted mode and enable `Naborschik`.

### With BRAT

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat) from Community plugins and enable it.
2. Run `BRAT: Add a beta plugin for testing` from the command palette.
3. Paste `https://github.com/skushnarev/naborschik` and pick a version.
4. Enable `Naborschik` in the plugin list.

BRAT downloads the same files from the GitHub Release and can update the plugin. The plugin is not in the Community catalog yet.

## Output

| Platform | Clipboard format | Result |
|---|---|---|
| vc.ru | `text/plain` | Tool blocks such as `[text:{...}]` and `[header:{...}]` separated by a blank line; a single block goes out as readable text. |
| Dzen | `text/html` and `plain` | H2 and H3 as is, code as a quote, a table as a list of pairs. |
| Smartlab | `text/html` and `plain` | H2 as h3, H3 as h4, code in `pre`, a table as a table. |

The article title is not copied: paste it into the title field by hand. Images are not uploaded to the platforms: Dzen and Smartlab get an `img` with a data URI and width, vc.ru keeps the `![[...]]` line as text. A missing file keeps the text and raises a warning.

## Privacy

The plugin only writes the finished payload to the clipboard, never reads it, and makes no network requests.

## Web converter

The same converter is available as `public/index.html`: one self-contained file with the same parser and platforms. It opens with a double click, without Obsidian, a server or network requests.

## License

MIT. Full text in `LICENSE`.
