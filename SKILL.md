---
name: douyin-writing-skills
description: Team-maintained Douyin and short-video writing structure library. Use when Codex is asked to analyze, select, reuse, or adapt 沉淀的抖音热点写作 Skill、短视频口播结构、运营账号写法、爆款视频结构、评论互动结构、人物/品牌/热点内容结构。
---

# Douyin Writing Skills

Use this skill as a router for the latest team-maintained writing structures.

## Workflow

1. Read `references/skills.json` first.
2. Select the best active Skill by writing gap, content goal, input completeness, available evidence, and risk boundary.
3. Read only the selected Skill reference file.
4. Reuse structure, rhythm, judgment pattern, and constraints. Do not copy source wording.
5. If no Skill fits, say what missing Skill should be沉淀 instead of forcing a weak match.

## Freshness Rule

Treat `references/skills.json` as the source of truth. When a team workbench URL is available, run `scripts/sync_from_workbench.py <skill-pack-url> <this-skill-folder>` before reuse so the newest stable Skill list replaces older local references.
