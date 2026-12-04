# CLI Reference (`curu-os`)

The `curu-os` CLI ships with the engine package and powers standalone scenario repositories as well as engine development.

## Top-Level Commands

```text
curu-os <command> [options]
```

| Command | Description |
| :--- | :--- |
| `curu-os dev` | Start local Vite dev server with live Ink compilation & hot reload |
| `curu-os build` | Compile scenarios and build a standalone static bundle (`./dist`) |
| `curu-os preview` | Preview the built static bundle locally |
| `curu-os compile` | Compile `.ink` stories to `.json` in the scenarios directory |
| `curu-os validate` | Validate `index.json`, `scenario.json` manifests, Ink scripts, and asset paths |
| `curu-os i18n <subcommand>` | Extract `# ID:` keys, inspect translation status, and export/import `strings.json` |
| `curu-os voice <subcommand>` | Export voice scripts, import/convert audio clips, and audit voice assets |
| `curu-os init [dir]` | Scaffold a new standalone scenario repository |
| `curu-os sync-skill` | Refresh Antigravity authoring skill & constraints rule from the installed engine |

### Common Options

- `--scenarios <dir>` — Path to scenarios directory (defaults to `./scenarios` or `$CURU_SCENARIOS_DIR`)
- `--out <dir>` — Output directory for `build` / `preview` (default: `./dist`)
- `--port <number>` — Server port (default: `5173` for `dev`, `4173` for `preview`)
- `--host [addr]` — Bind host address (pass `--host` for `0.0.0.0`)
- `--base <path>` — Base public URL path for static `build` (default: `/`)

---

## `curu-os voice` Subcommands

### `curu-os voice import <file|dir>`

Converts `.wav`, `.mp3`, `.m4a`, `.ogg`, `.flac`, `.webm`, or `.aac` audio to Curu-OS's speech standard (**64 kbps, 24 kHz, mono MP3, `-16 LUFS`**), updates `scenario.json`, and optionally patches `story.ink`.

| Flag | Description |
| :--- | :--- |
| `--scenario <id>` | Target scenario ID (auto-selected when `index.json` has 1 scenario) |
| `--locale <lang>` | Target locale for multilingual packs (e.g. `en`, `nl`) |
| `--shared` | Write to scenario root `media/` and emit `@shared/media/<slug>.mp3` |
| `--name <slug>` | Output filename without `.mp3` (default: slugified input name) |
| `--display-name <label>` | Display name in File Explorer (default: `<Title_Slug>.mp3`) |
| `--transcript <text>` | Transcript text written to `scenario.json` |
| `--replace-line <file:line>` | Append `# VOICE_LINE:` to an Ink chat line and use it as the transcript |
| `--from-manifest <json>` | Batch import clips from a JSON manifest array |
| `--bitrate <rate>` | MP3 bitrate (default: `64k`) |
| `--sample-rate <hz>` | Output sample rate in Hz (default: `24000`) |
| `--no-normalize` | Skip EBU R128 loudness normalization (`-16 LUFS`) |
| `--trim-silence` | Trim leading and trailing silence |
| `--overwrite` | Overwrite existing MP3 or replace an existing `# VOICE_LINE` / `# VOICE_NOTE` tag |
| `--dry-run` | Preview planned changes without writing files |

### `curu-os voice script`

Extracts voice cues (and optionally all chat lines) from `.ink` files:

| Flag | Description |
| :--- | :--- |
| `--scenario <id>` | Target scenario ID |
| `--locale <lang>` | Filter to one locale |
| `--all-chat` | Include unvoiced `# CHANNEL: chat` dialogue lines |
| `--out <file.md>` | Write a speaker-grouped Markdown recording script |
| `--manifest <file.json>` | Write a starter JSON manifest for `curu-os voice import --from-manifest` |

### `curu-os voice check`

Audits scenarios for missing audio files, uncompressed `.wav` files, oversized clips (`> 500 KB`), and duration mismatches (`> 2 s` drift vs `scenario.json`).

- `--scenario <id>` — Audit a single scenario ID (defaults to all scenarios)

---

## `curu-os i18n` Subcommands

Manage single-source-of-truth Ink translations (`story.ink` + `locales/<lang>/strings.json`):

| Subcommand | Description |
| :--- | :--- |
| `curu-os i18n extract` | Inject `# ID:` tags into untagged `story.ink` lines/choices and sync `locales/<lang>/strings.json` |
| `curu-os i18n status` | Report translation coverage, untagged lines, missing/orphaned keys, and `{var}` placeholder checks |
| `curu-os i18n export --scenario <id> --locale <lang> --out <file.csv\|file.json>` | Export a bilingual translator sheet (`id`, `knot`, `kind`, `speaker`, `source`, `translation`) |
| `curu-os i18n import <file.csv\|file.json> --scenario <id> --locale <lang>` | Import translated rows back into `locales/<lang>/strings.json` |

### `i18n extract` Flags

- `--scenario <id>` — Limit extraction to one scenario (defaults to all shared-story multilingual scenarios)
- `--prefill-source` — Populate newly added keys with default-language source text instead of `""`
- `--include-default` — Also generate/sync `strings.json` for `defaultLocale`
- `--prune` — Remove orphaned keys no longer referenced in `story.ink`
- `--dry-run` — Preview changes without modifying `.ink` or `strings.json` files
