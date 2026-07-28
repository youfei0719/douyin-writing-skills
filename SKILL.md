---
name: douyin-writing-skills
description: Team-maintained Douyin and short-video writing structure router. Use when Codex is asked to write, rewrite, plan, select, explain, reuse, or adapt 沉淀的抖音热点写作 Skill、短视频口播结构、运营账号写法、爆款视频结构、评论互动结构、人物/品牌/热点内容结构；especially when a user says what they want to write and needs Codex to identify the content type, recommend suitable Skills, let the user choose, then write with the selected Skill.
---

# Douyin Writing Skills Router

Use this skill as an interactive router for the latest team-maintained writing structures.

## Core Workflow

1. Read `references/skills.json` first.
2. Understand what the user wants to write. Classify the input as one of: only topic/hotspot, rough outline, source facts/material, complete draft, or local rewrite request.
3. Match 1-3 active Skills by content type, writing goal, current draft gap, available facts, `choose_when`, `writing_method`, and risk boundary. Do not match by topic keyword alone.
4. Unless the user explicitly asks Codex to auto-select, show the matched Skills and wait for the user to choose before writing.
5. For each candidate Skill, tell the user:
   - Skill name
   - What type of content it fits
   - Why it matches this request
   - Roughly how it will write this piece
   - What facts, cases, or details still need to be provided or verified
6. After the user chooses a Skill, read only that Skill reference file under `references/skills/`.
7. Before writing, map the user's topic to the selected Skill's structure in 3-6 concise bullets.
8. Write using the selected Skill's structure, rhythm, judgment pattern, and constraints. Do not copy source wording.
9. If no Skill fits, say what missing Skill should be沉淀 instead of forcing a weak match.

## Writing Rules

- If the user only gives a topic, first identify what facts or sensory details are needed. Ask for missing critical facts or verify current public facts with available Codex tools before making factual claims.
- If the user gives an outline or draft, diagnose the weak part first, then explain why the selected Skill fixes it.
- If the user asks for a full稿件, produce naturally separated paragraphs and make the structure visible through flow, not through stiff labels.
- If the user asks only for结构, output a fillable structure with writing suggestions instead of a finished draft.
- If the selected Skill's risk boundary conflicts with the request, explain the conflict and recommend another Skill or a safer direction.
- Keep the final output specific to the user's topic. Avoid generic emotional升华 that could fit any topic.

## Freshness Rule

Treat `references/skills.json` as the source of truth. When a team workbench URL is available, run `scripts/sync_from_workbench.py <skill-pack-url> <this-skill-folder>` before reuse so the newest stable Skill list replaces older local references.
