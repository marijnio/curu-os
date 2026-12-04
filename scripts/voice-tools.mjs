import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  collectInkFiles,
  resolveScenarioEntrypoints,
  resolveScenariosDir,
} from './compile-ink.mjs';
import { loadLocaleStrings } from './i18n-tools.mjs';

const SUPPORTED_INPUT_EXTS = new Set([
  '.wav',
  '.mp3',
  '.m4a',
  '.ogg',
  '.flac',
  '.webm',
  '.aac',
  '.opus',
]);

const AUDIO_EXTS = new Set(['.mp3', '.ogg', '.wav', '.m4a', '.webm', '.flac', '.aac', '.opus']);

const VOICE_BOOLEAN_FLAGS = new Set([
  'help',
  'h',
  'shared',
  'no-normalize',
  'trim-silence',
  'overwrite',
  'dry-run',
  'all-chat',
]);

function parseVoiceArgs(argv) {
  const flags = {};
  const positionals = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      flags.help = true;
      continue;
    }
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        const key = arg.slice(2, eqIdx);
        flags[key] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        if (VOICE_BOOLEAN_FLAGS.has(key)) {
          flags[key] = true;
        } else {
          const next = argv[i + 1];
          if (next !== undefined && !next.startsWith('-')) {
            flags[key] = next;
            i += 1;
          } else {
            flags[key] = true;
          }
        }
      }
      continue;
    }
    positionals.push(arg);
  }

  return { subcommand: positionals[0], args: positionals.slice(1), flags };
}

function printVoiceHelp() {
  console.log(`dossier-os voice — Convert, import, script, and audit scenario voice notes

Usage:
  dossier-os voice <subcommand> [options]

Subcommands:
  import <file|dir>   Convert audio (e.g. Google AI Studio WAV) to 64 kbps 24 kHz mono MP3,
                      update scenario.json, and optionally patch story.ink
  script              Extract voice cues (or all chat lines) into a recording sheet / manifest
  check               Audit scenario audio files for missing files, WAVs, size, and duration drift

Import Options:
  --scenario <id>             Target scenario ID (auto-selected if index.json has only one)
  --locale <lang>             Target locale for multilingual scenarios (e.g. en, nl)
  --shared                    Import into scenario root media/ (shared across locales)
  --name <slug>               Output basename without .mp3 (default: slugified input filename)
  --display-name <label>      File Explorer display name (default: <Title_Slug>.mp3)
  --transcript <text>         Transcript stored in scenario.json
  --replace-line <file:line>  Append # VOICE_LINE to an Ink chat line and use it as transcript
  --from-manifest <json>      Batch import from a JSON array of clip definitions
  --bitrate <rate>            MP3 bitrate (default: 64k)
  --sample-rate <hz>          Output sample rate in Hz (default: 24000)
  --no-normalize              Skip EBU R128 loudness normalization (-16 LUFS)
  --trim-silence              Trim leading and trailing silence
  --overwrite                 Overwrite existing MP3 / replace existing # VOICE_LINE tag
  --dry-run                   Preview actions without writing files
  --scenarios <dir>           Path to scenarios directory

Script Options:
  --scenario <id>             Target scenario ID
  --locale <lang>             Filter to one locale in multilingual scenarios
  --all-chat                  Include plain chat dialogue lines (not yet voiced)
  --out <file.md>             Write a speaker-grouped Markdown recording script
  --manifest <file.json>      Write a starter batch manifest JSON for "voice import --from-manifest"
  --scenarios <dir>           Path to scenarios directory

Check Options:
  --scenario <id>             Audit a single scenario ID (default: all scenarios)
  --scenarios <dir>           Path to scenarios directory
`);
}

function isInsideDir(targetPath, rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
}

function normalizeRelPath(raw) {
  return String(raw || '')
    .trim()
    .replace(/^(\.\/|\/)+/, '')
    .replace(/\\/g, '/');
}

function normalizeLocale(raw) {
  return String(raw || '').trim().toLowerCase().replace(/_/g, '-');
}

function slugifyClipName(raw) {
  const base = path.basename(String(raw || ''), path.extname(String(raw || '')));
  const cleaned = base
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'voice_clip';
}

function toDefaultDisplayName(slug) {
  const words = slug
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return `${words.join('_') || 'Voice_Clip'}.mp3`;
}

function formatSizeLabel(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatDurationMMSS(seconds) {
  const total = Math.max(1, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function parseDurationToSeconds(mmss) {
  if (typeof mmss !== 'string') return null;
  const match = /^\s*(\d+):(\d{2})\s*$/.exec(mmss);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function checkBinaryAvailable(binName) {
  const res = spawnSync(binName, ['-version'], { encoding: 'utf8' });
  return {
    ok: !res.error && res.status === 0,
    errorCode: res.error?.code || null,
    errorMessage: res.error?.message || null,
  };
}

function assertFfmpegAvailable() {
  const ffmpegStatus = checkBinaryAvailable('ffmpeg');
  const ffprobeStatus = checkBinaryAvailable('ffprobe');
  if (ffmpegStatus.ok && ffprobeStatus.ok) return;

  const missing = [!ffmpegStatus.ok && 'ffmpeg', !ffprobeStatus.ok && 'ffprobe'].filter(Boolean).join(' and ');
  const nonMissingErr =
    (ffmpegStatus.errorCode && ffmpegStatus.errorCode !== 'ENOENT' && ffmpegStatus.errorMessage) ||
    (ffprobeStatus.errorCode && ffprobeStatus.errorCode !== 'ENOENT' && ffprobeStatus.errorMessage);

  if (nonMissingErr) {
    console.error(`[dossier-os voice] Unable to execute ${missing}: ${nonMissingErr}`);
  } else {
    console.error(`[dossier-os voice] Required tool(s) not found on PATH: ${missing}.`);
    console.error('');
    console.error('Install FFmpeg to convert and probe audio files:');
    console.error('  macOS (Homebrew):  brew install ffmpeg');
    console.error('  Windows (winget):  winget install Gyan.FFmpeg');
    console.error('  Ubuntu / Debian:   sudo apt update && sudo apt install ffmpeg');
  }
  process.exit(1);
}

function probeDurationSeconds(filePath) {
  const res = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  if (res.error || res.status !== 0) return null;
  const val = Number.parseFloat((res.stdout || '').trim());
  return Number.isFinite(val) && val > 0 ? val : null;
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function loadScenarioIndex(scenariosDir) {
  const indexPath = path.join(scenariosDir, 'index.json');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Scenario registry not found: ${indexPath}`);
  }
  const entries = readJsonFile(indexPath);
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error(`${indexPath} must be a non-empty JSON array.`);
  }
  return entries.filter((e) => typeof e?.id === 'string' && e.id.trim());
}

function resolveTargetScenario(scenariosDir, requestedId) {
  const entries = loadScenarioIndex(scenariosDir);
  const availableIds = entries.map((e) => e.id.trim());

  let scenarioId = typeof requestedId === 'string' && requestedId.trim() ? requestedId.trim() : '';
  if (!scenarioId) {
    if (availableIds.length === 1) {
      scenarioId = availableIds[0];
    } else {
      throw new Error(
        `Multiple scenarios found (${availableIds.join(', ')}). Pass --scenario <id>.`
      );
    }
  }

  const scenarioDir = path.join(scenariosDir, scenarioId);
  if (!isInsideDir(scenarioDir, scenariosDir) || !fs.existsSync(scenarioDir)) {
    throw new Error(
      `Scenario "${scenarioId}" not found in ${scenariosDir}. Available: ${availableIds.join(', ')}`
    );
  }

  const manifestPath = path.join(scenarioDir, 'scenario.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest: ${manifestPath}`);
  }

  const manifest = readJsonFile(manifestPath);
  return { scenarioId, scenarioDir, manifestPath, manifest };
}

function resolveImportTargetScope(scenarioDir, baseManifest, { locale, shared }) {
  const isMultilingual = Array.isArray(baseManifest.locales) && baseManifest.locales.length > 0;
  if (isMultilingual) {
    const validLocales = baseManifest.locales.map(normalizeLocale);
    if (shared) {
      return {
        isMultilingual: true,
        isShared: true,
        locale: null,
        contentDir: scenarioDir,
        manifestPath: path.join(scenarioDir, 'scenario.json'),
      };
    }

    if (typeof locale !== 'string' || !locale.trim()) {
      throw new Error(
        `Scenario "${baseManifest.id || path.basename(scenarioDir)}" is multilingual (${validLocales.join(', ')}). Pass --locale <lang> or --shared.`
      );
    }

    const normLocale = normalizeLocale(locale);
    if (!validLocales.includes(normLocale)) {
      throw new Error(
        `Locale "${normLocale}" is not listed in scenario.json locales (${validLocales.join(', ')}).`
      );
    }

    const localeDir = path.join(scenarioDir, 'locales', normLocale);
    const localeManifestPath = path.join(localeDir, 'scenario.json');
    if (!fs.existsSync(localeDir) || !fs.existsSync(localeManifestPath)) {
      throw new Error(`Locale directory or scenario.json missing: ${localeDir}`);
    }

    const overlay = readJsonFile(localeManifestPath);
    const loadedStrings = loadLocaleStrings(scenarioDir, normLocale, overlay);

    return {
      isMultilingual: true,
      isShared: false,
      locale: normLocale,
      contentDir: localeDir,
      manifestPath: localeManifestPath,
      strings: loadedStrings.strings,
    };
  }

  if (typeof locale === 'string' && locale.trim()) {
    const declared = normalizeLocale(baseManifest.locale || '');
    const requested = normalizeLocale(locale);
    if (declared && declared !== requested) {
      throw new Error(
        `Scenario is single-language ("${declared}") and does not match --locale "${requested}".`
      );
    }
  }

  return {
    isMultilingual: false,
    isShared: false,
    locale: baseManifest.locale ? normalizeLocale(baseManifest.locale) : null,
    contentDir: scenarioDir,
    manifestPath: path.join(scenarioDir, 'scenario.json'),
  };
}

function inkVarsToTemplateVars(text) {
  // Convert simple Ink {var} interpolations to {{var}} for scenario.json / AudioPlayer templates
  return text.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, '{{$1}}');
}

function patchInkLineWithVoiceLine({
  contentDir,
  scenarioDir,
  replaceLineSpec,
  inkAssetPath,
  strings,
  overwrite,
  dryRun,
}) {
  const colonIdx = String(replaceLineSpec).lastIndexOf(':');
  if (colonIdx <= 0) {
    throw new Error(
      `Invalid --replace-line "${replaceLineSpec}". Expected <relative_ink_file>:<line_number>, e.g. story.ink:12`
    );
  }
  const relInk = normalizeRelPath(replaceLineSpec.slice(0, colonIdx));
  const lineNum = Number.parseInt(replaceLineSpec.slice(colonIdx + 1), 10);
  if (!relInk.toLowerCase().endsWith('.ink') || !Number.isInteger(lineNum) || lineNum < 1) {
    throw new Error(
      `Invalid --replace-line "${replaceLineSpec}". Expected <relative_ink_file.ink>:<positive_line_number>.`
    );
  }

  let inkPath = path.resolve(contentDir, relInk);
  let inkRootDir = contentDir;
  if ((!isInsideDir(inkPath, contentDir) || !fs.existsSync(inkPath)) && scenarioDir) {
    const rootCandidate = path.resolve(scenarioDir, relInk);
    if (isInsideDir(rootCandidate, scenarioDir) && fs.existsSync(rootCandidate)) {
      inkPath = rootCandidate;
      inkRootDir = scenarioDir;
    }
  }
  if (!isInsideDir(inkPath, inkRootDir) || !fs.existsSync(inkPath)) {
    throw new Error(`Ink file not found in target scope: ${relInk} (${inkPath})`);
  }

  const raw = fs.readFileSync(inkPath, 'utf8');
  const lineEnding = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/);
  if (lineNum > lines.length) {
    throw new Error(
      `Line ${lineNum} out of range in ${relInk} (file has ${lines.length} lines).`
    );
  }

  const originalLine = lines[lineNum - 1];
  const trimmed = originalLine.trim();

  if (
    !trimmed ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('=') ||
    trimmed.startsWith('->') ||
    trimmed.startsWith('<-') ||
    trimmed.startsWith('~') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('+') ||
    trimmed.startsWith('*') ||
    /^(VAR|LIST|CONST|EXTERNAL|INCLUDE)\b/.test(trimmed)
  ) {
    throw new Error(
      `${relInk}:${lineNum} is not a spoken dialogue line ("${trimmed}"). Point --replace-line at a chat dialogue line.`
    );
  }

  const withoutComment = originalLine.replace(/(^|\s)\/\/.*$/, '');
  const hashIdx = withoutComment.indexOf('#');
  const spokenRaw = (hashIdx === -1 ? withoutComment : withoutComment.slice(0, hashIdx)).trim();
  if (!spokenRaw) {
    throw new Error(`${relInk}:${lineNum} contains no spoken dialogue text.`);
  }

  const idMatch = /#\s*ID\s*:\s*([^#\r\n]+)/i.exec(withoutComment);
  const stringId = idMatch ? idMatch[1].trim() : null;
  const localizedLine =
    stringId && strings && typeof strings[stringId] === 'string' && strings[stringId]
      ? strings[stringId]
      : null;

  const existingVoiceMatch = /#\s*VOICE_(?:LINE|NOTE)\s*:\s*([^|#\r\n]+)/i.exec(originalLine);
  const hasExistingVoiceTag = Boolean(existingVoiceMatch);
  const sameAssetPath =
    existingVoiceMatch &&
    normalizeRelPath(existingVoiceMatch[1].trim()) === normalizeRelPath(inkAssetPath);

  if (hasExistingVoiceTag && !overwrite && !sameAssetPath) {
    throw new Error(
      `${relInk}:${lineNum} already has a # VOICE_LINE / # VOICE_NOTE tag. Re-run with --overwrite to update it.`
    );
  }

  let updatedLine;
  let didModifyInk = false;
  if (sameAssetPath && !overwrite) {
    updatedLine = originalLine;
  } else if (hasExistingVoiceTag) {
    updatedLine = originalLine.replace(
      /(#\s*VOICE_(?:LINE|NOTE)\s*:\s*)([^|#\r\n]+?)(\s*(?:\\?\|.*|#.*)?)$/i,
      `$1${inkAssetPath}$3`
    );
    didModifyInk = updatedLine !== originalLine;
  } else {
    updatedLine = `${originalLine.replace(/\s+$/, '')} # VOICE_LINE: ${inkAssetPath}`;
    didModifyInk = true;
  }

  if (!dryRun && didModifyInk) {
    lines[lineNum - 1] = updatedLine;
    fs.writeFileSync(inkPath, lines.join(lineEnding), 'utf8');
  }

  return {
    inkPath,
    relInk,
    lineNum,
    extractedTranscript: inkVarsToTemplateVars(localizedLine || spokenRaw),
    updatedLine,
    didModifyInk,
  };
}

function upsertManifestAudioEntry({
  manifestPath,
  relMediaPath,
  displayName,
  duration,
  sizeLabel,
  transcript,
  dryRun,
}) {
  const manifest = readJsonFile(manifestPath);
  if (!Array.isArray(manifest.files)) {
    manifest.files = [];
  }

  const normalizedTarget = normalizeRelPath(relMediaPath);
  const existingIdx = manifest.files.findIndex(
    (f) => typeof f?.path === 'string' && normalizeRelPath(f.path) === normalizedTarget
  );

  if (existingIdx !== -1) {
    const prev = manifest.files[existingIdx];
    const next = {
      ...prev,
      path: normalizedTarget,
      name: displayName || prev.name || toDefaultDisplayName(slugifyClipName(normalizedTarget)),
      folder: prev.folder || 'Voice Notes',
      kind: 'audio',
      sizeLabel,
      duration,
    };
    if (transcript !== undefined && transcript !== '') {
      next.transcript = transcript;
    }
    manifest.files[existingIdx] = next;
  } else {
    const entry = {
      path: normalizedTarget,
      name: displayName || toDefaultDisplayName(slugifyClipName(normalizedTarget)),
      folder: 'Voice Notes',
      kind: 'audio',
      sizeLabel,
      duration,
    };
    if (transcript !== undefined && transcript !== '') {
      entry.transcript = transcript;
    }
    manifest.files.push(entry);
  }

  if (!dryRun) {
    writeJsonFile(manifestPath, manifest);
  }
  return manifest.files.find(
    (f) => typeof f?.path === 'string' && normalizeRelPath(f.path) === normalizedTarget
  );
}

function convertAudioWithFfmpeg({
  inputPath,
  outputPath,
  displayName,
  bitrate,
  sampleRate,
  normalize,
  trimSilence,
  dryRun,
}) {
  const filters = [];
  if (trimSilence) {
    filters.push(
      'silenceremove=start_periods=1:start_silence=0.1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.25:stop_threshold=-45dB'
    );
  }
  if (normalize) {
    filters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
  }

  const sameFile = path.resolve(inputPath) === path.resolve(outputPath);
  const targetWritePath = sameFile ? `${outputPath}.tmp.mp3` : outputPath;

  const args = [
    '-y',
    '-i',
    inputPath,
    '-vn',
    '-map_metadata',
    '-1',
    '-ac',
    '1',
    '-ar',
    String(sampleRate),
    '-c:a',
    'libmp3lame',
    '-b:a',
    bitrate,
    ...(filters.length > 0 ? ['-af', filters.join(',')] : []),
    '-metadata',
    `title=${displayName}`,
    targetWritePath,
  ];

  if (dryRun) {
    return {
      sourceBytes: fs.statSync(inputPath).size,
      outBytes: null,
      duration: '0:00',
      ffmpegArgs: args,
    };
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (res.error || res.status !== 0) {
    if (sameFile && fs.existsSync(targetWritePath)) {
      fs.unlinkSync(targetWritePath);
    }
    throw new Error(
      `ffmpeg failed converting ${inputPath}:\n${res.stderr || res.error?.message || 'Unknown error'}`
    );
  }

  if (sameFile) {
    fs.renameSync(targetWritePath, outputPath);
  }

  const sourceBytes = fs.statSync(inputPath).size;
  const outBytes = fs.statSync(outputPath).size;
  const durationSecs = probeDurationSeconds(outputPath) ?? probeDurationSeconds(inputPath) ?? 15;

  return {
    sourceBytes,
    outBytes,
    duration: formatDurationMMSS(durationSecs),
    ffmpegArgs: args,
  };
}

function importSingleClip(item, ctx) {
  const inputPath = path.resolve(ctx.baseCwd, item.input);
  if (!fs.existsSync(inputPath) || !fs.statSync(inputPath).isFile()) {
    throw new Error(`Input audio file not found: ${inputPath}`);
  }

  const ext = path.extname(inputPath).toLowerCase();
  if (!SUPPORTED_INPUT_EXTS.has(ext)) {
    throw new Error(
      `Unsupported audio extension "${ext}" (${inputPath}). Supported: ${Array.from(SUPPORTED_INPUT_EXTS).join(', ')}`
    );
  }

  const scope = item.shared
    ? resolveImportTargetScope(ctx.scenarioDir, ctx.baseManifest, {
        locale: ctx.locale,
        shared: true,
      })
    : ctx.defaultScope;

  const slug = slugifyClipName(item.name || inputPath);
  const relMediaPath = `media/${slug}.mp3`;
  const outputPath = path.join(scope.contentDir, relMediaPath);

  if (fs.existsSync(outputPath) && !ctx.overwrite) {
    throw new Error(
      `Target MP3 already exists: ${outputPath}. Pass --overwrite to replace it.`
    );
  }

  const displayName = item.displayName || toDefaultDisplayName(slug);
  const inkAssetPath =
    scope.isMultilingual && scope.isShared ? `@shared/${relMediaPath}` : relMediaPath;

  let patchedInk = null;
  if (item.replaceLine) {
    patchedInk = patchInkLineWithVoiceLine({
      contentDir: scope.contentDir,
      scenarioDir: ctx.scenarioDir,
      replaceLineSpec: item.replaceLine,
      inkAssetPath,
      strings: scope.strings,
      overwrite: ctx.overwrite,
      dryRun: ctx.dryRun,
    });
  }

  const transcript =
    item.transcript !== undefined
      ? item.transcript
      : patchedInk?.extractedTranscript;

  const conversion = convertAudioWithFfmpeg({
    inputPath,
    outputPath,
    displayName,
    bitrate: ctx.bitrate,
    sampleRate: ctx.sampleRate,
    normalize: ctx.normalize,
    trimSilence: ctx.trimSilence,
    dryRun: ctx.dryRun,
  });

  const sizeLabel =
    conversion.outBytes !== null ? formatSizeLabel(conversion.outBytes) : '(dry-run)';

  upsertManifestAudioEntry({
    manifestPath: scope.manifestPath,
    relMediaPath,
    displayName,
    duration: conversion.duration,
    sizeLabel,
    transcript,
    dryRun: ctx.dryRun,
  });

  return {
    inputPath,
    outputPath,
    relMediaPath,
    inkAssetPath,
    displayName,
    duration: conversion.duration,
    sizeLabel,
    sourceBytes: conversion.sourceBytes,
    outBytes: conversion.outBytes,
    transcript,
    patchedInk,
    manifestPath: scope.manifestPath,
  };
}

function printImportResult(result, dryRun) {
  const prefix = dryRun ? '[dry-run] ' : '';
  const relOut = path.relative(process.cwd(), result.outputPath) || result.outputPath;
  const relManifest = path.relative(process.cwd(), result.manifestPath) || result.manifestPath;
  const srcSize = formatSizeLabel(result.sourceBytes);
  const reduction =
    result.outBytes && result.sourceBytes > 0
      ? ` (${Math.round((1 - result.outBytes / result.sourceBytes) * 100)}% smaller)`
      : '';

  console.log(`${prefix}[voice import] ${path.basename(result.inputPath)} -> ${relOut}`);
  console.log(
    `  Size: ${srcSize} -> ${result.sizeLabel}${reduction} · Duration: ${result.duration} · Manifest: ${relManifest}`
  );
  if (result.transcript) {
    console.log(`  Transcript: "${result.transcript}"`);
  }
  if (result.patchedInk) {
    console.log(
      `  Patched ${result.patchedInk.relInk}:${result.patchedInk.lineNum} with # VOICE_LINE: ${result.inkAssetPath}`
    );
  } else {
    console.log(`  Ink usage (replace line): <dialogue text> # VOICE_LINE: ${result.inkAssetPath}`);
    console.log(`  Ink usage (standalone):   # VOICE_NOTE: ${result.inkAssetPath}`);
  }
}

function runVoiceImport(args, flags, scenariosDir) {
  assertFfmpegAvailable();

  const { scenarioDir, manifest: baseManifest } = resolveTargetScenario(
    scenariosDir,
    flags.scenario
  );
  const shared = Boolean(flags.shared);
  const defaultScope = resolveImportTargetScope(scenarioDir, baseManifest, {
    locale: flags.locale,
    shared,
  });

  const bitrate = typeof flags.bitrate === 'string' && flags.bitrate.trim() ? flags.bitrate.trim() : '64k';
  const sampleRate = flags['sample-rate']
    ? Number.parseInt(String(flags['sample-rate']), 10)
    : 24000;
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 48000) {
    throw new Error(`Invalid --sample-rate "${flags['sample-rate']}" (expected 8000–48000).`);
  }

  const ctx = {
    baseCwd: process.cwd(),
    scenarioDir,
    baseManifest,
    defaultScope,
    locale: flags.locale,
    bitrate,
    sampleRate,
    normalize: !flags['no-normalize'],
    trimSilence: Boolean(flags['trim-silence']),
    overwrite: Boolean(flags.overwrite),
    dryRun: Boolean(flags['dry-run']),
  };

  const results = [];

  if (typeof flags['from-manifest'] === 'string') {
    const batchPath = path.resolve(process.cwd(), flags['from-manifest']);
    if (!fs.existsSync(batchPath)) {
      throw new Error(`Batch manifest file not found: ${batchPath}`);
    }
    const items = readJsonFile(batchPath);
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error(`Batch manifest must be a non-empty JSON array: ${batchPath}`);
    }
    ctx.baseCwd = path.dirname(batchPath);
    for (const entry of items) {
      if (!entry || typeof entry.input !== 'string') {
        throw new Error(`Each manifest item must include a string "input" path.`);
      }
      results.push(importSingleClip(entry, ctx));
    }
  } else {
    const inputArg = args[0];
    if (!inputArg) {
      throw new Error('Missing input audio file or directory. Run "dossier-os voice --help" for usage.');
    }
    const resolvedInput = path.resolve(process.cwd(), inputArg);
    if (!fs.existsSync(resolvedInput)) {
      throw new Error(`Input path not found: ${resolvedInput}`);
    }

    const stat = fs.statSync(resolvedInput);
    if (stat.isDirectory()) {
      const files = fs
        .readdirSync(resolvedInput, { withFileTypes: true })
        .filter((e) => e.isFile() && SUPPORTED_INPUT_EXTS.has(path.extname(e.name).toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (files.length === 0) {
        throw new Error(`No supported audio files found in directory: ${resolvedInput}`);
      }
      if (flags.name || flags['replace-line']) {
        throw new Error('--name and --replace-line can only be used with a single audio file.');
      }
      for (const fileEntry of files) {
        results.push(
          importSingleClip(
            { input: path.join(resolvedInput, fileEntry.name), shared },
            ctx
          )
        );
      }
    } else {
      results.push(
        importSingleClip(
          {
            input: resolvedInput,
            name: typeof flags.name === 'string' ? flags.name : undefined,
            displayName: typeof flags['display-name'] === 'string' ? flags['display-name'] : undefined,
            transcript: typeof flags.transcript === 'string' ? flags.transcript : undefined,
            replaceLine: typeof flags['replace-line'] === 'string' ? flags['replace-line'] : undefined,
            shared,
          },
          ctx
        )
      );
    }
  }

  for (const r of results) {
    printImportResult(r, ctx.dryRun);
  }
  console.log(
    `\n[dossier-os voice] ${ctx.dryRun ? 'Previewed' : 'Imported'} ${results.length} clip(s). Run "npm run validate" to verify your scenario.`
  );
}

function mergeContactsForScript(baseManifest, overlayManifest) {
  const map = new Map();
  for (const c of Array.isArray(baseManifest.contacts) ? baseManifest.contacts : []) {
    if (c?.id) map.set(c.id, c);
  }
  for (const c of Array.isArray(overlayManifest?.contacts) ? overlayManifest.contacts : []) {
    if (c?.id) {
      map.set(c.id, { ...(map.get(c.id) || {}), ...c });
    }
  }
  return map;
}

function extractCuesFromInkFiles({
  fileMap,
  contentDir,
  scenarioDir,
  contactsMap,
  includeAllChat,
  strings,
  manifestFiles,
}) {
  const cues = [];
  const sortedRelFiles = Object.keys(fileMap).sort((a, b) => a.localeCompare(b));

  for (const relInk of sortedRelFiles) {
    const lines = fileMap[relInk].split(/\r?\n/);
    let currentKnot = '(top)';
    let currentChannel = 'chat';
    let currentSender = 'unknown';

    for (let idx = 0; idx < lines.length; idx += 1) {
      const raw = lines[idx];
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('//')) continue;

      const knotMatch = /^===\s*([A-Za-z0-9_]+)\s*===/.exec(trimmed);
      if (knotMatch) {
        currentKnot = knotMatch[1];
        continue;
      }

      const cleanLine = raw.replace(/(^|\s)\/\/.*$/, '');
      const segments = cleanLine.split('#');
      const spokenText = segments[0].trim();
      const rawTags = segments.slice(1);

      let voiceTag = null;
      let stringId = null;
      for (const seg of rawTags) {
        const norm = seg.replace(/\\\|/g, '|').trim();
        if (!norm) continue;
        const parts = norm.split('|').map((p) => p.trim()).filter(Boolean);
        const primary = parts[0] || '';
        const colonIdx = primary.indexOf(':');
        if (colonIdx === -1) continue;
        const key = primary.slice(0, colonIdx).trim().toUpperCase();
        const val = primary.slice(colonIdx + 1).trim();

        if (key === 'ID' && val) stringId = val;
        if (key === 'CHANNEL' && val) currentChannel = val.toLowerCase();
        if (key === 'SENDER' && val) currentSender = val;
        if ((key === 'VOICE_LINE' || key === 'VOICE_NOTE') && val) {
          let transcript = null;
          for (const extra of parts.slice(1)) {
            const exColon = extra.indexOf(':');
            if (exColon === -1) continue;
            if (extra.slice(0, exColon).trim().toLowerCase() === 'transcript') {
              transcript = extra.slice(exColon + 1).trim();
            }
          }
          voiceTag = {
            kind: key,
            rawPath: val,
            transcript,
          };
        }
      }

      const contact = contactsMap.get(currentSender);
      const speakerLabel = contact?.name ? `${contact.name} (${currentSender})` : currentSender;
      const localizedSpoken =
        stringId && strings && typeof strings[stringId] === 'string' && strings[stringId]
          ? strings[stringId]
          : null;
      const localizedTagTranscript =
        stringId &&
        strings &&
        typeof strings[`${stringId}.voice.transcript`] === 'string' &&
        strings[`${stringId}.voice.transcript`]
          ? strings[`${stringId}.voice.transcript`]
          : null;

      if (voiceTag) {
        const isShared = voiceTag.rawPath.startsWith('@shared/');
        const cleanAsset = normalizeRelPath(
          isShared ? voiceTag.rawPath.slice('@shared/'.length) : voiceTag.rawPath
        );
        const resolvedAsset = path.resolve(isShared ? scenarioDir : contentDir, cleanAsset);
        const exists = fs.existsSync(resolvedAsset);
        const manifestMatch = Array.isArray(manifestFiles)
          ? manifestFiles.find((f) => typeof f?.path === 'string' && normalizeRelPath(f.path) === cleanAsset)
          : null;
        const spokenCandidate =
          localizedSpoken ||
          (spokenText && !/^(->|<-|\+|\*|~|VAR|LIST|CONST|INCLUDE)/.test(spokenText)
            ? spokenText
            : null);

        const lineTranscript =
          voiceTag.kind === 'VOICE_LINE'
            ? localizedTagTranscript ||
              spokenCandidate ||
              voiceTag.transcript ||
              manifestMatch?.transcript ||
              '(no inline transcript)'
            : localizedTagTranscript ||
              voiceTag.transcript ||
              manifestMatch?.transcript ||
              spokenCandidate ||
              '(no inline transcript)';

        cues.push({
          type: voiceTag.kind,
          relInk,
          lineNum: idx + 1,
          knot: currentKnot,
          senderId: currentSender,
          speakerLabel,
          audioPath: voiceTag.rawPath,
          status: exists ? 'OK' : 'MISSING',
          text: lineTranscript,
        });
      } else if (
        includeAllChat &&
        currentChannel === 'chat' &&
        spokenText &&
        !/^(===|=|->|<-|\+|\*|~|VAR|LIST|CONST|EXTERNAL|INCLUDE|#)/.test(spokenText)
      ) {
        cues.push({
          type: 'CHAT_LINE',
          relInk,
          lineNum: idx + 1,
          knot: currentKnot,
          senderId: currentSender,
          speakerLabel,
          audioPath: null,
          status: 'TEXT_ONLY',
          text: localizedSpoken || spokenText,
        });
      }
    }
  }

  return cues;
}

function runVoiceScript(flags, scenariosDir) {
  const { scenarioId, scenarioDir, manifest: baseManifest } = resolveTargetScenario(
    scenariosDir,
    flags.scenario
  );
  const isMultilingual = Array.isArray(baseManifest.locales) && baseManifest.locales.length > 0;
  const includeAllChat = Boolean(flags['all-chat']);

  const scopes = [];
  if (isMultilingual) {
    const locales = baseManifest.locales.map(normalizeLocale);
    const targetLocales = flags.locale ? [normalizeLocale(flags.locale)] : locales;
    for (const loc of targetLocales) {
      if (!locales.includes(loc)) {
        throw new Error(`Locale "${loc}" not found in ${scenarioId} (${locales.join(', ')}).`);
      }
      const localeDir = path.join(scenarioDir, 'locales', loc);
      const overlayPath = path.join(localeDir, 'scenario.json');
      const overlay = fs.existsSync(overlayPath) ? readJsonFile(overlayPath) : {};
      const loadedStrings = loadLocaleStrings(scenarioDir, loc, overlay);
      scopes.push({
        label: `${scenarioId}:${loc}`,
        locale: loc,
        contentDir: localeDir,
        contactsMap: mergeContactsForScript(baseManifest, overlay),
        strings: loadedStrings.strings,
        manifestFiles: [
          ...(Array.isArray(baseManifest.files) ? baseManifest.files : []),
          ...(Array.isArray(overlay?.files) ? overlay.files : []),
        ],
      });
    }
  } else {
    scopes.push({
      label: scenarioId,
      locale: null,
      contentDir: scenarioDir,
      contactsMap: mergeContactsForScript(baseManifest, null),
      strings: {},
      manifestFiles: Array.isArray(baseManifest.files) ? baseManifest.files : [],
    });
  }

  const allSections = [];
  for (const scope of scopes) {
    const localeInk = collectInkFiles(scope.contentDir);
    const fileMap =
      Object.keys(localeInk).length > 0
        ? localeInk
        : collectInkFiles(scenarioDir, scenarioDir, {}, { excludeDirs: ['locales'] });
    const cues = extractCuesFromInkFiles({
      fileMap,
      contentDir: scope.contentDir,
      scenarioDir,
      contactsMap: scope.contactsMap,
      includeAllChat,
      strings: scope.strings,
      manifestFiles: scope.manifestFiles,
    });
    allSections.push({ ...scope, cues });
  }

  // Console output
  for (const sec of allSections) {
    console.log(`\n=== Voice Script: ${sec.label} (${sec.cues.length} item(s)) ===`);
    if (sec.cues.length === 0) {
      console.log('  (no voice cues found; pass --all-chat to list plain chat lines)');
      continue;
    }
    for (const cue of sec.cues) {
      const targetInfo = cue.audioPath ? `${cue.audioPath} [${cue.status}]` : '[TEXT ONLY]';
      console.log(
        `  ${cue.relInk}:${cue.lineNum} (${cue.knot}) · ${cue.speakerLabel} · ${cue.type} · ${targetInfo}`
      );
      console.log(`    "${cue.text}"`);
    }
  }

  if (typeof flags.out === 'string' && flags.out.trim()) {
    const outPath = path.resolve(process.cwd(), flags.out.trim());
    const mdLines = [`# Voice Recording Script — ${baseManifest.title || scenarioId}`, ''];
    for (const sec of allSections) {
      mdLines.push(`## ${sec.label}`, '');
      if (sec.cues.length === 0) {
        mdLines.push('_No cues matched._', '');
        continue;
      }
      const bySpeaker = new Map();
      for (const cue of sec.cues) {
        if (!bySpeaker.has(cue.speakerLabel)) bySpeaker.set(cue.speakerLabel, []);
        bySpeaker.get(cue.speakerLabel).push(cue);
      }
      for (const [speaker, speakerCues] of bySpeaker.entries()) {
        mdLines.push(`### ${speaker}`, '');
        for (const cue of speakerCues) {
          const suggestedSlug = `${cue.senderId}_${cue.knot}_l${cue.lineNum}`.toLowerCase();
          const target = cue.audioPath || `media/${suggestedSlug}.mp3 (suggested)`;
          mdLines.push(
            `- **${cue.relInk}:${cue.lineNum}** (\`${cue.knot}\`) — \`${target}\` [${cue.status}]`,
            `  > ${cue.text}`,
            ''
          );
        }
      }
    }
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${mdLines.join('\n')}\n`, 'utf8');
    console.log(`\n[dossier-os voice] Wrote Markdown recording script: ${outPath}`);
  }

  if (typeof flags.manifest === 'string' && flags.manifest.trim()) {
    const manifestOutPath = path.resolve(process.cwd(), flags.manifest.trim());
    const firstScope = allSections[0];
    const items = (firstScope?.cues || []).map((cue) => {
      const name = cue.audioPath
        ? slugifyClipName(cue.audioPath)
        : `${cue.senderId}_${cue.knot}_l${cue.lineNum}`.toLowerCase().replace(/[^a-z0-9_]+/g, '_');
      return {
        input: `./raw-audio/${name}.wav`,
        name,
        replaceLine: `${cue.relInk}:${cue.lineNum}`,
        transcript: inkVarsToTemplateVars(cue.text),
      };
    });
    fs.mkdirSync(path.dirname(manifestOutPath), { recursive: true });
    writeJsonFile(manifestOutPath, items);
    console.log(`[dossier-os voice] Wrote starter batch manifest: ${manifestOutPath}`);
  }
}

function collectAudioFilesOnDisk(dir, baseDir = dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectAudioFilesOnDisk(full, baseDir, acc);
    } else if (entry.isFile() && AUDIO_EXTS.has(path.extname(entry.name).toLowerCase())) {
      acc.push({
        fullPath: full,
        relPath: path.relative(baseDir, full).replace(/\\/g, '/'),
      });
    }
  }
  return acc;
}

function runVoiceCheck(flags, scenariosDir) {
  const hasFfprobe = checkBinaryAvailable('ffprobe').ok;
  const entries = loadScenarioIndex(scenariosDir);
  const targetEntries = flags.scenario
    ? entries.filter((e) => e.id === flags.scenario)
    : entries;

  if (flags.scenario && targetEntries.length === 0) {
    throw new Error(`Scenario "${flags.scenario}" not found in ${scenariosDir}.`);
  }

  const warnings = [];
  const errors = [];
  let filesChecked = 0;

  for (const entry of targetEntries) {
    const scenarioId = entry.id;
    const scenarioDir = path.join(scenariosDir, scenarioId);
    const manifestPath = path.join(scenarioDir, 'scenario.json');
    if (!fs.existsSync(manifestPath)) {
      errors.push(`[${scenarioId}] Missing scenario.json`);
      continue;
    }

    let baseManifest;
    try {
      baseManifest = readJsonFile(manifestPath);
    } catch (err) {
      errors.push(`[${scenarioId}] Invalid JSON in scenario.json: ${err.message}`);
      continue;
    }

    const isMultilingual = Array.isArray(baseManifest.locales) && baseManifest.locales.length > 0;
    const variants = isMultilingual
      ? baseManifest.locales.map((l) => {
          const loc = normalizeLocale(l);
          const locDir = path.join(scenarioDir, 'locales', loc);
          const ovPath = path.join(locDir, 'scenario.json');
          const overlay = fs.existsSync(ovPath) ? readJsonFile(ovPath) : {};
          return {
            label: `${scenarioId}:${loc}`,
            contentDir: locDir,
            manifestFiles: [
              ...(Array.isArray(baseManifest.files) ? baseManifest.files.map((f) => ({ ...f, _scope: 'root' })) : []),
              ...(Array.isArray(overlay.files) ? overlay.files.map((f) => ({ ...f, _scope: f.localAsset ? 'locale' : 'auto' })) : []),
            ],
          };
        })
      : [
          {
            label: scenarioId,
            contentDir: scenarioDir,
            manifestFiles: Array.isArray(baseManifest.files)
              ? baseManifest.files.map((f) => ({ ...f, _scope: 'root' }))
              : [],
          },
        ];

    // Check raw audio files on disk under scenarioDir
    const diskAudio = collectAudioFilesOnDisk(scenarioDir);
    for (const file of diskAudio) {
      filesChecked += 1;
      const ext = path.extname(file.fullPath).toLowerCase();
      if (ext === '.wav') {
        warnings.push(
          `[${scenarioId}] Uncompressed WAV "${file.relPath}" — convert with "dossier-os voice import" to save ~90% size.`
        );
      }
      const bytes = fs.statSync(file.fullPath).size;
      if (bytes > 500 * 1024) {
        warnings.push(
          `[${scenarioId}] Large audio file "${file.relPath}" (${formatSizeLabel(bytes)} > 500 KB) — consider re-encoding at 64 kbps 24 kHz mono.`
        );
      }
    }

    for (const variant of variants) {
      // Check manifest audio entries
      for (const f of variant.manifestFiles) {
        if (f?.kind !== 'audio' || typeof f?.path !== 'string') continue;
        const isShared = f.path.startsWith('@shared/') || f._scope === 'root';
        const clean = normalizeRelPath(
          f.path.startsWith('@shared/') ? f.path.slice('@shared/'.length) : f.path
        );
        const resolved = path.resolve(isShared ? scenarioDir : variant.contentDir, clean);
        if (!fs.existsSync(resolved)) {
          warnings.push(
            `[${variant.label}] Missing manifest audio "${clean}" (simulated fallback will play).`
          );
          continue;
        }
        if (hasFfprobe && typeof f.duration === 'string') {
          const declaredSecs = parseDurationToSeconds(f.duration);
          const actualSecs = probeDurationSeconds(resolved);
          if (declaredSecs !== null && actualSecs !== null && Math.abs(declaredSecs - actualSecs) > 2) {
            warnings.push(
              `[${variant.label}] Duration mismatch for "${clean}": scenario.json says ${f.duration}, actual audio is ${formatDurationMMSS(actualSecs)}.`
            );
          }
        }
      }

      // Check Ink tags
      const entrypoints = resolveScenarioEntrypoints(scenarioDir);
      if (entrypoints.length > 0 && fs.existsSync(variant.contentDir)) {
        const localeInk = collectInkFiles(variant.contentDir);
        const inkFiles =
          Object.keys(localeInk).length > 0
            ? localeInk
            : collectInkFiles(scenarioDir, scenarioDir, {}, { excludeDirs: ['locales'] });
        for (const [relInk, src] of Object.entries(inkFiles)) {
          const lines = src.split(/\r?\n/);
          for (let i = 0; i < lines.length; i += 1) {
            const clean = lines[i].replace(/(^|\s)\/\/.*$/, '');
            const tags = clean.split('#').slice(1);
            for (const tag of tags) {
              const norm = tag.replace(/\\\|/g, '|').trim();
              const m = /^(VOICE_LINE|VOICE_NOTE)\s*:\s*([^|]+)/i.exec(norm);
              if (!m) continue;
              const rawPath = m[2].trim();
              const isShared = rawPath.startsWith('@shared/');
              const cleanPath = normalizeRelPath(
                isShared ? rawPath.slice('@shared/'.length) : rawPath
              );
              const resolved = path.resolve(
                isShared ? scenarioDir : variant.contentDir,
                cleanPath
              );
              if (!fs.existsSync(resolved)) {
                warnings.push(
                  `[${variant.label}] ${relInk}:${i + 1} references missing audio "${rawPath}" (simulated fallback will play).`
                );
              }
            }
          }
        }
      }
    }
  }

  for (const w of warnings) {
    console.warn(`[voice check] warning: ${w}`);
  }
  for (const e of errors) {
    console.error(`[voice check] error: ${e}`);
  }

  console.log(
    `[voice check] Audited ${targetEntries.length} scenario(s), ${filesChecked} audio file(s) on disk — ${errors.length} error(s), ${warnings.length} warning(s).`
  );
  if (errors.length > 0) {
    process.exit(1);
  }
}

export function runVoiceCommand(rawArgv, { defaultScenariosDir } = {}) {
  const { subcommand, args, flags } = parseVoiceArgs(rawArgv);

  if (!subcommand || flags.help) {
    printVoiceHelp();
    return;
  }

  const scenariosDir = flags.scenarios
    ? path.resolve(process.cwd(), String(flags.scenarios))
    : defaultScenariosDir || resolveScenariosDir();

  if (!fs.existsSync(scenariosDir)) {
    throw new Error(`Scenarios directory not found: ${scenariosDir}`);
  }

  switch (subcommand) {
    case 'import':
      runVoiceImport(args, flags, scenariosDir);
      break;
    case 'script':
      runVoiceScript(flags, scenariosDir);
      break;
    case 'check':
      runVoiceCheck(flags, scenariosDir);
      break;
    default:
      throw new Error(`Unknown voice subcommand "${subcommand}". Expected import, script, or check.`);
  }
}
