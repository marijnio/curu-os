# Multilingual Scenario Packs

A single Curu-OS scenario folder can ship multiple languages from one entry in `scenarios/index.json` without duplicating shared media or base contact config.

## Directory Layout

```text
scenarios/<scenario_id>/
├── scenario.json               # Shared base: id, defaultLocale, locales[], startTime, shared contacts & files
├── media/                      # Shared images/audio used across all languages
└── locales/
    ├── en/
    │   ├── scenario.json       # English overlay
    │   ├── story.ink           # English Ink script
    │   ├── docs/               # English Markdown documents
    │   └── media/              # English-only voice notes & images
    └── nl/
        ├── scenario.json       # Dutch overlay
        ├── story.ink           # Dutch Ink script
        ├── docs/               # Dutch Markdown documents
        └── media/              # Dutch-only voice notes & images
```

## Overlay Merge Rules

1. Set `"locales": ["en", "nl"]` and `"defaultLocale": "en"` in the root `scenario.json` (any valid BCP-47/ISO tag is supported).
2. Each `locales/<lang>/scenario.json` merges onto the root manifest:
   - **Metadata:** `title`, `subtitle`, `description`, `dayLabel`, `startTime`, `storyFile`, `theme`, and `playerPrompt` shallow-merge over root values.
   - **Contacts:** Merged by `id` (override localized `name`/`role` without repeating `email` or `avatarColor`).
   - **Files & Asset Scoping:**
     - Files declared only in root `scenario.json` resolve from `scenarios/<id>/...` (`root` scope).
     - Matching a `path` in `locales/<lang>/scenario.json` updates display metadata (`name`, `transcript`, `sizeLabel`, `duration`) while keeping `root` scope unless `"localAsset": true` is set.
     - Files declared only in `locales/<lang>/scenario.json` resolve from `scenarios/<id>/locales/<lang>/...` (`locale` scope), unless prefixed with `@shared/` (e.g. `@shared/media/photo.png`).
   - **Internal folder enum:** Keep `files[].folder` values as `"Documents" | "Images" | "Voice Notes" | "Downloads"` in every locale (the UI translates folder labels automatically).

## Voice Notes in Multilingual Packs

Record and import voice clips per locale using `--locale`:

```bash
curu-os voice import ./raw-en/welcome.wav --scenario demo --locale en --name welcome_briefing
curu-os voice import ./raw-nl/welcome.wav --scenario demo --locale nl --name welcome_briefing
```

For language-neutral clips (like an alarm or static clip), pass `--shared` and reference `@shared/media/<clip>.mp3` in Ink.

## Validation

`npm run validate` verifies every locale's merged manifest, Ink compilation, and asset paths, and emits cross-locale parity warnings if a translation omits contacts or non-audio files present in `defaultLocale`.
