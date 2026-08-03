# Douyin Writing Skills

This repository is the public release channel for immutable Douyin writing Skill runtimes. It contains only the stable Skill manifest, published runtime packages, fixed loaders, and their validation tests.

It does not contain a workbench, media, transcripts, local databases, diagnostics, browser cookies, API keys, or model credentials. The desktop and web workbench live in [still-settling-workbench](https://github.com/youfei0719/still-settling-workbench).

```text
Install the fixed loader once
-> load the newest verified stable manifest for every request
-> read the current runtime/SKILL.md
```

## Layout

```text
SKILL.md + scripts/load_latest.py       Fixed install and verification layer
published/packages/<version>/runtime/  Immutable published Skill runtime
published/stable/manifest.json         Current stable version pointer and hashes
tests/                                  Loader and runtime validation
```

Published runtime packages contain only Markdown and JSON. A version directory is immutable: publish a new version and move the stable manifest instead of changing an existing package.

## Installation

### macOS / Linux

```bash
git clone https://github.com/youfei0719/douyin-writing-skills.git \
  ~/.agents/skills/douyin-writing-skills
bash ~/.agents/skills/douyin-writing-skills/scripts/install.sh
```

### Windows PowerShell

```powershell
git clone https://github.com/youfei0719/douyin-writing-skills.git `
  "$HOME\.agents\skills\douyin-writing-skills"
& "$HOME\.agents\skills\douyin-writing-skills\scripts\install.ps1"
```

## Publishing

Use the workbench to generate and publish a new version. The workbench writes only the approved runtime files and `published/stable/manifest.json`; it never uploads source media, transcripts, local data, cookies, API keys, or diagnostics.

```bash
python3 scripts/build_stable_manifest.py --check
python -m unittest discover -s tests -v
```

## Security Boundary

- The loader accepts only `.md` and `.json` runtime files.
- Every runtime file is checked against the stable manifest path, size, and SHA-256 hash.
- A network, manifest, or hash failure stops loading rather than falling back to an unverified runtime.
- Do not add application code or private operating data to this repository.
