<p align="center">
  <img src="docs/assets/curu-tan.png" alt="Curu-tan — Curu-OS mascot" width="220" />
</p>

<h1 align="center">Curu-OS</h1>

<p align="center">
  A browser-based narrative simulation engine disguised as an everyday workplace desktop environment.
</p>

<p align="center">
  <a href="https://github.com/q-marijn/curu-os/releases"><img src="https://img.shields.io/badge/release-v0.7.0-0067c0" alt="Release v0.7.0" /></a>
  <a href="https://q-marijn.github.io/curu-os/"><img src="https://img.shields.io/badge/docs-GitHub%20Pages-059669" alt="Documentation on GitHub Pages" /></a>
  <a href="https://q-marijn.github.io/curu-os/demo/"><img src="https://img.shields.io/badge/demo-play%20online-0284c7" alt="Play Live Demo" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/node-20%2B-339933" alt="Node.js 20+" />
  <a href="https://github.com/q-marijn/curu-os/pkgs/container/curu-os"><img src="https://img.shields.io/badge/docker-ghcr.io-2496ed" alt="Docker Image on GHCR" /></a>
</p>

Stories unfold through diegetic workplace apps — **Messages**, **Mail**, **File Explorer**, and **Notes** — powered by **Ink (`inkjs`)**, **Markdown**, **images**, and **audio**.

> **Documentation & Live Demo:** Read the full guides on **[Curu-OS Docs](https://q-marijn.github.io/curu-os/)** or try the **[Live Playable Demo](https://q-marijn.github.io/curu-os/demo/)** directly in your browser.

## Screenshots

Captured from the included `demo` scenario (*First Morning — Meridian Archive*):

![Curu-OS desktop workspace showing Messages and File Explorer](docs/assets/screenshot-workspace.png)
_Multi-window desktop workspace with **Messages** (chat threads, attachment cards, and unread indicators) alongside **File Explorer** (folder navigation and rendered Markdown briefings)._

![Curu-OS Mail inbox and Director Inspector](docs/assets/screenshot-mail-inspector.png)
_**Mail** with flagged threads, attachments, and branching Ink reply actions alongside the **Director Inspector** (`Ctrl/Cmd + Shift + D`) for live Ink variables, knot jumping, checkpoints, and event logs._

## Features

- **Diegetic multi-window desktop:** Draggable, resizable windows for **Messages**, **Mail**, **File Explorer**, and **Notes**, complete with Start Menu, System Tray, unread & pending-reply badges, grouped toast notifications, notification chimes, and `localStorage` autosave.
- **Ink narrative bridge:** Branching choices, free-text `# INPUT` prompts, reactive `# EVENT_HOOK` triggers (`on_file_open`, `on_audio_play`, `on_email_read`, `on_note_open`), simulated typing & delivery `# DELAY`, dynamic in-world clock/day progression, contact unlocking/presence, and multi-file `INCLUDE` scripts.
- **Rich media & inline formatting:** Rendered Markdown documents with `{{variable}}` interpolation, image previews, playable voice notes with transcripts and automatic synthesized audio fallback, plus click-to-copy `` `value` `` chips in chat and email.
- **Director Inspector (`Ctrl/Cmd + Shift + D`):** Inspect and edit live Ink global variables, jump to any Ink knot, manage save checkpoints (with JSON export/import), force-trigger pending hooks, toggle instant typing, and review event logs.
- **Theming, localization & access control:** Customize OS branding, window title, and desktop wallpaper per scenario; prompt for player variables on launch; choose application UI language (`en` / `nl`) from startup or the Start Menu; author multilingual scenario packs (`locales/<lang>/`) with per-language selection and scoped saves; optional password gate (`CURU_PASSWORD`) protecting `/scenarios/*` server-side.

---

## Quick Start

**Prerequisite:** Node.js **20+**

```bash
npm install
npm run dev
```

Open the local URL printed by Vite to launch the built-in `demo` scenario:

- Edit scenario files under `public/scenarios/<id>/` (e.g. `story.ink`, `scenario.json`, `docs/*.md`).
- Vite automatically compiles `.ink` files on startup and hot-reloads on changes.
- Press **`Ctrl + Shift + D`** (or **`Cmd + Shift + D`**) or open **Start Menu → Director Inspector** to inspect/edit Ink variables, jump to knots, manage checkpoints, trigger pending hooks, and view event logs.
- Test password protection locally with `CURU_PASSWORD=change-me npm run dev`.

### Useful Scripts

```bash
npm run compile:ink   # Compile public/scenarios/*/story.ink -> story.json
npm run validate      # Validate manifests, Ink syntax, sender IDs, and asset paths
npm run voice -- check # Audit voice notes, durations, and WAV/MP3 sizes
npm run typecheck     # Run TypeScript type check
npm run build         # Compile Ink stories + typecheck + production bundle
npm run docs:dev      # Preview the VitePress documentation site locally
```

### Side-by-Side External Scenario Development

If you are iterating on the engine and an external scenario pack at the same time, point `CURU_SCENARIOS_DIR` at your external `scenarios/` folder:

```bash
CURU_SCENARIOS_DIR=../my-scenario/scenarios npm run dev
CURU_SCENARIOS_DIR=../my-scenario/scenarios npm run validate
```

---

## Authoring Scenarios

Curu-OS uses standard [Ink](https://www.inklestudios.com/ink/) `# TAG` directives as stage directions that route messages, attachments, mail threads, notes, and event hooks onto the desktop:

```ink
# CHANNEL: chat
# SENDER: system_guide
# ATTACHMENT: docs/day1_briefing.md
Open Day1_Briefing.md so I can verify your terminal sync. # EVENT_HOOK: on_file_open:docs/day1_briefing.md => after_briefing_opened
-> DONE

=== after_briefing_opened ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Quick check-in before the 9:30 sync
# ATTACHMENT: docs/access_log_extract.md
# FLAG_EMAIL
Take a look at the attached extract and let me know how you want to handle it.

+ [Log a formal discrepancy report.]
    -> branch_formal
+ [Ask Elena privately first.]
    -> branch_quiet
```

See [SKILL.md](.agent/skills/curu-scenario-author/SKILL.md) (or the [Voice Notes & Google AI Studio Guide](https://q-marijn.github.io/curu-os/guide/voice-notes)) for the complete `scenario.json` schema, multi-file `INCLUDE` support, `curu-os voice` audio import pipeline, and full `# TAG` reference (`CHANNEL`, `SENDER`, `SUBJECT`, `VOICE_LINE`, `VOICE_NOTE`, `ATTACHMENT`, `FILE_UNLOCK`, `NOTE_ADD`, `ADVANCE_TIME`, `SET_TIME`, `SET_DAY`, `CONTACT_UNLOCK`, `CONTACT_STATUS`, `EVENT_HOOK`, `INPUT`, `FLAG_EMAIL`, `TYPING_DELAY`, `DELAY`, `SILENT`).

---

## Developing Scenarios in a Separate Repository

You can keep `curu-os` clean as an engine repository and author each narrative project in its own standalone repository containing only scenario content (`scenarios/`), a minimal `package.json`, and a `docker-compose.yml`.

### 1. Scaffold a New Scenario Repository

From this repository (or using `npx`):

```bash
node bin/curu-os.mjs init ../my-custom-scenario --id my_story --title "My Custom Story"
cd ../my-custom-scenario
npm install
npm run dev
```

Or initialize directly from GitHub without cloning `curu-os`:

```bash
npx github:q-marijn/curu-os#main init my-custom-scenario --id my_story --title "My Custom Story"
cd my-custom-scenario
npm install
npm run dev
```

Your scenario repository stays pure content:

```text
my-custom-scenario/
├── .agent/
│   ├── rules/curu-scenario-constraints.md
│   └── skills/curu-scenario-author/SKILL.md
├── docker-compose.yml          # Runs ghcr.io/q-marijn/curu-os + ./scenarios mount
├── package.json                # Depends on github:q-marijn/curu-os#<tag>
└── scenarios/
    ├── index.json
    └── my_story/
        ├── scenario.json       # Contacts, files, clock, optional theme
        ├── story.ink
        └── docs/
```

### 2. Local Authoring & Validation

```bash
npm run dev        # Live Ink compile + hot reload serving ./scenarios
npm run validate   # Check index.json, scenario.json, Ink syntax, and asset paths
npm run build      # Build standalone static bundle into ./dist (without demo)
```

### 3. Pinning Engine Versions

In your scenario repository, pin both `package.json` and `docker-compose.yml` to a `curu-os` release tag (for example `v0.7.0`):

- `package.json`: `"curu-os": "github:q-marijn/curu-os#v0.7.0"`
- `docker-compose.yml`: `image: ghcr.io/q-marijn/curu-os:0.7.0`

When upgrading to a newer `curu-os` tag, run `npm install && npm run sync-skill` inside the scenario repo to refresh Antigravity's authoring skill and workspace constraints rule.

### 4. Containerized Deployment from a Scenario Repository

Every push or `v*` tag to `curu-os` publishes a multi-arch (`linux/amd64`, `linux/arm64`) image to `ghcr.io/q-marijn/curu-os`. To deploy a standalone scenario repo with Docker, copy the scenario repo's `docker-compose.yml` and `scenarios/` directory onto your Docker host and run `docker compose up -d` — no `curu-os` source clone or Node build needed on the host.

---

## Docker Deployment

Curu-OS is packaged so you can edit `.ink` scripts, Markdown documents, images, and `.mp3`/`.ogg` voice notes in a volume-mounted `./scenarios` directory without rebuilding the container.

1. Seed `./scenarios` from the included `public/scenarios` pack so the volume mount has the starter `demo` scenario and `index.json`:
   ```bash
   cp -r public/scenarios ./scenarios
   ```
2. *(Optional)* Configure `CURU_PASSWORD` (and session settings) in `docker-compose.yml` — see [Configuration](#configuration) below.
3. Build and start the container using the included **`docker-compose.yml`**:
   ```bash
   docker compose up -d
   ```
4. Open `http://<host>:8080`.
5. Any edits you make inside `./scenarios/` (including `story.ink`, `docs/*.md`, or adding new scenario folders to `scenarios/index.json`) take effect on browser refresh because Curu-OS compiles `story.ink` in-browser and serves `/scenarios/` with `no-cache`.

---

## Configuration

| Variable | Default | Scope | Description |
| :--- | :--- | :--- | :--- |
| `CURU_SCENARIOS_DIR` | `public/scenarios` | Vite Dev / CLI | External `scenarios/` directory to serve and validate instead of `public/scenarios`. |
| `CURU_PASSWORD` | *(unset)* | Dev / Server / Docker | Enables the Curu-OS login screen and blocks unauthenticated `/scenarios/*` requests with `401`. |
| `CURU_SESSION_SECRET` | *(random per boot)* | Server / Docker | HMAC secret for signing session cookies (set explicitly to persist logins across restarts/replicas). |
| `CURU_SESSION_TTL_HOURS` | `24` | Server / Docker | Session cookie lifetime in hours. |
| `CURU_COOKIE_SECURE` | `auto` | Server / Docker | Sets the `Secure` cookie flag (`auto` checks TLS / `X-Forwarded-Proto`, or force `true` / `false`). |
| `PORT` | `8080` (`80` in Docker) | Server | HTTP listening port for the production static + auth server. |

---

## Tech Stack

- **Frontend:** Vite, React 19, TypeScript, Tailwind CSS v4
- **State & Narrative:** Zustand, `inkjs` (with live `.ink` compilation & `.json` fallback), `react-markdown`, `remark-gfm`, Lucide React
- **Deployment:** Multi-stage Docker (`node:20-alpine` build → `node:20-alpine` static + auth server) published as a multi-arch container image (`linux/amd64`, `linux/arm64`)

## License

Curu-OS is released under the [MIT License](LICENSE).
