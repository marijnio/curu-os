---
layout: home

hero:
  name: DossierOS
  text: Narrative Desktop Simulation Engine
  tagline: Build branching workplace mysteries, training sims, and interactive fiction inside a diegetic browser desktop powered by Ink, Markdown, and voice notes.
  image:
    src: /dossie-tan.png
    alt: Dossie-tan — DossierOS mascot
  actions:
    - theme: brand
      text: Try Live Demo
      link: /demo/
      target: _blank
    - theme: alt
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: Voice Notes Guide
      link: /guide/voice-notes

features:
  - title: Diegetic Workplace Desktop
    details: Draggable, resizable windows for Messages, Mail, File Explorer, and Notes with unread badges, toast notifications, chimes, and autosave.
  - title: Ink Narrative Bridge
    details: Author branching stories in standard Ink (.ink) using # TAG stage directions—no React code needed. Supports live browser compilation and multi-file INCLUDE.
  - title: Voice Notes & Google AI Studio Pipeline
    details: Turn chat lines into playable voice notes with transcripts using # VOICE_LINE and convert raw Google AI Studio WAVs to compact MP3s via dossier-os voice import.
  - title: Multilingual & Standalone Repos
    details: Ship single-language or multilingual (locales/<lang>/) scenario packs in a standalone repository with built-in validation and Docker GHCR deployment.
---

## Desktop Environment Preview

Captured from the included `demo` scenario (*First Morning — Meridian Archive*):

![DossierOS desktop workspace showing Messages and File Explorer](/screenshot-workspace.png)

*Multi-window desktop workspace with **Messages** (chat threads, voice notes, and attachment cards) alongside **File Explorer** (folder navigation and rendered Markdown briefings).*

![DossierOS Mail inbox and Director Inspector](/screenshot-mail-inspector.png)

***Mail** with flagged threads, attachments, and branching Ink reply actions alongside the **Director Inspector** (`Ctrl/Cmd + Shift + D`) for live Ink variables, knot jumping, checkpoints, and event logs.*
