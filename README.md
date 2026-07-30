# Douyin Writing Skills

This repository contains the latest team-maintained Codex Skill package exported from the Douyin script workbench.

## How Codex Should Use It

1. Read `SKILL.md`.
2. Read `references/skills.json` before each reuse.
3. Identify what the user wants to write and classify the input type.
4. Recommend 1-3 suitable active Skills with a short explanation of how each one would write the piece.
5. Let the user choose a Skill unless they explicitly ask Codex to auto-select.
6. Read only the selected reference file under `references/skills/`, then write or produce a fillable structure with that Skill.

## Sync

Current package version: `311784c2f39c`

```bash
python3 scripts/sync_from_workbench.py <workbench-skill-pack-url> ~/.codex/skills/douyin-writing-skills
```

The workbench regenerates this package after Skill save, merge, stop, or review changes. A version change means the reusable writing structure has changed.
