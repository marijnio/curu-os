# Multilingual Scenario Packs

A single DossierOS scenario folder can ship multiple languages from one entry in `scenarios/index.json` while keeping **one shared `story.ink` as the single source of truth** for game logic, variables, and stage-direction `# TAG`s.

## Directory Layout

```text
scenarios/<scenario_id>/
├── scenario.json               # Shared base: id, defaultLocale, locales[], storyFile, startTime, shared contacts & files
├── story.ink                   # SINGLE source of truth for logic, tags, and default-language prose
├── story.json                  # Compiled Ink bytecode (auto-generated)
├── media/                      # Shared images/audio used across all languages
└── locales/
    ├── en/
    │   ├── scenario.json       # English overlay (metadata, contacts, files)
    │   ├── docs/               # English Markdown documents
    │   └── media/              # English-only voice notes & images
    └── nl/
        ├── scenario.json       # Dutch overlay
        ├── strings.json        # Dutch translations keyed by # ID:
        ├── docs/               # Dutch Markdown documents
        └── media/              # Dutch-only voice notes & images
```

## How `# ID:` Translation Works

Writers author normal, readable Ink in `defaultLocale` inside `story.ink` and tag lines with `# ID: <key>` (automatically inserted via `dossier-os i18n extract`):

```ink
=== intro ===
# CHANNEL: chat
# SENDER: system_guide
Good morning, {player_name}. Terminal 04B just finished syncing your desk workspace. # ID: intro_01

+ [Just finished listening — all set. # ID: intro_c1]
    ~ listened_to_intro = true
    -> send_briefing
```

::: warning Choice `# ID:` Placement
On bracketed choices, `# ID: <key>` **must** go inside `[...]` (`+ [Choice text # ID: intro_c1]`). Placing it after `]` causes Ink to emit the tag after the choice is picked instead of attaching it to the choice label. `dossier-os i18n extract` places it inside `[...]` automatically.
:::

### Translatable Tag Subkeys

When a beat with `# ID: <id>` also carries translatable `# TAG` directives, `locales/<lang>/strings.json` uses derived subkeys:

| Ink Construct | Key in `strings.json` |
| :--- | :--- |
| Spoken line or choice text | `<id>` |
| `# SUBJECT: <text>` | `<id>.subject` |
| `# SET_DAY: <label>` | `<id>.set_day` |
| `# INPUT: ... \| placeholder: <hint>` | `<id>.input.placeholder` |
| `# INPUT: ... \| button: <label>` | `<id>.input.button` |
| `# NOTE_ADD: <title> \| content: <text>` | `<id>.note.title` / `<id>.note.content` (or `<id>.note.<note_id>.*`) |
| `# FILE_UNLOCK: <path> \| name: <label>` | `<id>.file_unlock.name` |
| `# VOICE_NOTE` / `# VOICE_LINE` inline `transcript:` | `<id>.voice.transcript` *(prefer `locales/<lang>/scenario.json`)* |

If a key is missing or `""` in `locales/<lang>/strings.json`, DossierOS falls back seamlessly to the default-language text in `story.ink`.

## Translator Workflow (`dossier-os i18n`)

```bash
# 1. Auto-assign # ID: tags in story.ink and sync locales/<lang>/strings.json
dossier-os i18n extract --scenario demo

# 2. Check translation coverage & placeholder parity
dossier-os i18n status --scenario demo

# 3. Export a bilingual CSV/JSON sheet for translators
dossier-os i18n export --scenario demo --locale nl --out translations-nl.csv

# 4. Import completed translations back into locales/nl/strings.json
dossier-os i18n import translations-nl.csv --scenario demo --locale nl
```

## Overlay Merge Rules

1. Set `"locales": ["en", "nl"]` and `"defaultLocale": "en"` in the root `scenario.json` (any valid BCP-47/ISO tag is supported).
2. Each `locales/<lang>/scenario.json` merges onto the root manifest:
   - **Metadata:** `title`, `subtitle`, `description`, `dayLabel`, `startTime`, `stringsFile` (defaults to `"strings.json"` for non-default locales), `theme`, and `playerPrompt` shallow-merge over root values.
   - **Contacts:** Merged by `id` (override localized `name`/`role` without repeating `email` or `avatarColor`).
   - **Files & Asset Scoping:**
     - Files declared only in root `scenario.json` resolve from `scenarios/<id>/...` (`root` scope).
     - Matching a `path` in `locales/<lang>/scenario.json` updates display metadata (`name`, `transcript`, `sizeLabel`, `duration`) while keeping `root` scope unless `"localAsset": true` is set.
     - Files declared only in `locales/<lang>/scenario.json` resolve from `scenarios/<id>/locales/<lang>/...` (`locale` scope), unless prefixed with `@shared/` (e.g. `@shared/media/photo.png`).
   - **Internal folder enum:** Keep `files[].folder` values as `"Documents" | "Images" | "Voice Notes" | "Downloads"` in every locale (the UI translates folder labels automatically).
   - **Legacy per-locale Ink packs:** Scenarios that set `"storyFile": "story.ink"` inside `locales/<lang>/scenario.json` remain fully supported.

## Voice Notes in Multilingual Packs

Record and import voice clips per locale using `--locale`:

```bash
dossier-os voice import ./raw-en/welcome.wav --scenario demo --locale en --name welcome_briefing
dossier-os voice import ./raw-nl/welcome.wav --scenario demo --locale nl --name welcome_briefing
```

For language-neutral clips (like an alarm or static clip), pass `--shared` and reference `@shared/media/<clip>.mp3` in Ink. `dossier-os voice script --locale nl --all-chat` automatically resolves localized lines from `locales/nl/strings.json`.

## Validation

`npm run validate` compiles the shared `story.ink`, validates its `# SENDER` and asset references against every locale's merged manifest, checks `# ID:` placement and uniqueness, verifies `strings.json` completeness and `{var}` placeholder parity, and emits cross-locale parity warnings if a translation omits contacts or non-audio files present in `defaultLocale`.
