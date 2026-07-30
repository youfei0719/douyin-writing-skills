# Douyin Writing Skills

This repository contains the latest team-maintained Codex Skill package exported from the Douyin script workbench.

## How Codex Should Use It

1. Read `SKILL.md`.
2. Read `references/skills.json` before each reuse.
3. Identify what the user wants to write and classify the input type.
4. Decide whether the topic, outline, hotspot, meme, public claim, or platform context needs live research.
5. When needed, read `references/research-playbook.md`, then use available Codex web/browser/search tools to verify facts and collect platform sentiment before matching Skills.
6. Recommend 1-3 suitable active Skills with a short explanation of how each one would write the piece.
7. Let the user choose a Skill unless they explicitly ask Codex to auto-select.
8. Read only the selected reference file under `references/skills/`, then write or produce a fillable structure with that Skill.

## Research Boundary

The Skill package does not contain a separate crawler. It instructs Codex to use whatever web, browser, search, connector, or platform tools are available in the current environment. If a platform such as 抖音、小红书、微博、B站、知乎、X or Reddit is inaccessible, Codex should say so and ask for the original link, screenshot, or text instead of pretending it checked the platform.

For current or high-risk factual claims, Codex should treat original/official/direct sources as preferred evidence and should stop before writing if the claim is refuted, unsupported, or only backed by weak reposts/screenshots.

## Sync

Current package version: `5f2e84c8fa92`

```bash
python3 scripts/sync_from_workbench.py <workbench-skill-pack-url> ~/.codex/skills/douyin-writing-skills
```

The workbench regenerates this package after Skill save, merge, stop, or review changes. A version change means the reusable writing structure has changed.
