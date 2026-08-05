---
name: douyin-writing-skills
description: A verified release channel for maintained Douyin and short-video writing structures. Use when a user needs a Chinese short-video script, outline, rewrite, structure selection, or writing-method explanation; load the latest stable runtime, match a structure to the available facts and writing goal, and apply its research and risk boundaries before drafting.
---

# Douyin Writing Skills Bootstrap Loader

This file is a fixed loader, not the writing workflow. The runtime `SKILL.md`
downloaded after verification is the authoritative writing Skill for this task.

Before every writing request:

1. Locate this installed Skill directory.
2. Run `python3 <skill-root>/scripts/load_latest.py`. If `python3` is unavailable, run `python <skill-root>/scripts/load_latest.py`.
3. Parse the one-line JSON response. Continue only when `status` is `ok`.
4. In the current task, read the returned `runtime_skill_path` immediately.
5. Treat that runtime `SKILL.md` as authoritative for routing, research, factual verification, and writing-method selection. Resolve every relative path it names from the returned `runtime_dir`, then read its `references/skills.json` and the selected writing method as required.
6. For any final Chinese outline, script, title, caption, or rewritten copy, read `references/humanizer-zh/SKILL.md` from this installed Skill directory and apply its editing process as a required final pass. Preserve verified facts, the chosen writing method, the user's intended audience and tone; remove formulaic AI phrasing, generic emotional elevation, empty conclusions, rigid three-part lists, vague attribution, and promotional filler. Do not invent personal experience, opinions, sources, quotes, or concrete details merely to sound human.
7. Return only the polished final copy unless the user asks for an explanation of the edits.

Do not use a cached runtime without running the loader first. Do not use writing
rules from this root directory. The loader contacts GitHub, validates the stable
manifest and every runtime file, and only then returns a runtime path.

If loading fails, stop writing and tell the user exactly:

`无法连接或验证 Douyin Writing Skills 的最新稳定版本，本次没有使用旧版本继续生成。`
