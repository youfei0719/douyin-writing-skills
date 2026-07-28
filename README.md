# Douyin Writing Skills

This repository contains the latest team-maintained Codex Skill package exported from the Douyin script workbench.

## How Codex Should Use It

1. Read `SKILL.md`.
2. Read `references/skills.json` before each reuse.
3. Select the best active writing Skill by writing gap, content goal, available evidence, and risk boundary.
4. Read only the selected reference file under `references/skills/`.

## Sync

Current package version: `b7e60d244832`

```bash
python3 scripts/sync_from_workbench.py <workbench-skill-pack-url> ~/.codex/skills/douyin-writing-skills
```

The workbench regenerates this package after Skill save, merge, stop, or review changes. A version change means the reusable writing structure has changed.
