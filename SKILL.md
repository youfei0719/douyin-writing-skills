---
name: douyin-writing-skills
description: Team-maintained Douyin and short-video writing structure router. Use when Codex is asked to write, rewrite, plan, select, explain, reuse, or adapt 沉淀的抖音热点写作 Skill、短视频口播结构、运营账号写法、爆款视频结构、评论互动结构、人物/品牌/热点内容结构；especially when a user says what they want to write and needs Codex to identify the content type, recommend suitable Skills, let the user choose, then write with the selected Skill.
---

# Douyin Writing Skills Router

Use this skill as an interactive router for the latest team-maintained writing structures.

## Core Workflow

1. Read `references/skills.json` first.
2. Understand what the user wants to write. Classify the input as one of: only topic/hotspot, rough outline, source facts/material, complete draft, or local rewrite request.
3. Decide whether the request needs live research before matching. Research is required when the user mentions current news, recent hot topics, public figures, company actions, platform memes, internet slang, comment-section sentiment, uncertain facts, or asks for timely platform context.
4. When research is required, read `references/research-playbook.md`, then use available Codex browser/web/search tools before matching Skills. Do not rely on memory. Gather only enough evidence to support writing decisions.
5. Extract a compact research brief using the playbook schema: verified facts, timeline, original/official sources, platform sentiment, useful concrete details, risky or disputed claims, and what still needs user-provided material.
6. Match 1-3 active Skills by content type, writing goal, current draft gap, research brief, available facts, `research_needs`, `choose_when`, `writing_method`, and risk boundary. Do not match by topic keyword alone.
7. Unless the user explicitly asks Codex to auto-select, show the matched Skills and wait for the user to choose before writing.
8. For each candidate Skill, tell the user:
   - Skill name
   - What type of content it fits
   - Why it matches this request
   - Roughly how it will write this piece
   - What facts, platform signals, examples, cases, or details were found
   - What still needs to be provided or verified
9. After the user chooses a Skill, read only that Skill reference file under `references/skills/`.
10. Before writing, map the user's topic and research brief to the selected Skill's structure in 3-6 concise bullets.
11. Write using the selected Skill's structure, rhythm, judgment pattern, and constraints. Do not copy source wording.
12. If no Skill fits, say what missing Skill should be沉淀 instead of forcing a weak match.

## Research And Verification Rules

- A Skill does not grant tools by itself. Use the web, browser, search, connector, or platform tools available in the current Codex environment. If no suitable tool is available, say so and ask the user for links, screenshots, original posts, or source material.
- For current or high-stakes claims, search before writing. This includes deaths, arrests, official changes, company actions, lawsuits, product releases, policies, market data, public controversies, and platform hot topics.
- For Chinese internet context, prefer original posts and official accounts first, then indexed public material from 微博、抖音、小红书、B站、知乎、微信公众号、主流媒体、垂直论坛 and search results. For foreign context, prefer original posts and official sources, then X, Reddit, YouTube, reputable news, papers, or domain-specific communities.
- For memes, slang, and comment-section emotion, collect the usage context rather than a dictionary definition: who says it, what emotion it carries, what situations it fits, and what would sound outdated or wrong.
- Never claim you checked a closed platform if the tool cannot access it. State the access limit and either use public indexed traces or ask the user to provide the original link/content.
- Keep research proportional. Do not over-research evergreen structure tasks; do research when facts, recency, platform language, or audience sentiment will change the writing.
- Summarize research briefly before Skill selection when it materially affects which Skill should be used.
- Do not write a full factual script when the core premise is refuted, evidence is too weak for a high-risk claim, the selected Skill boundary conflicts with the request, or needed platform/source material is inaccessible and not provided.

## Writing Rules

- If the user only gives a topic, first identify what facts, platform context, examples, sensory details, or comment-section emotions are needed. Ask for missing critical facts or verify current public facts with available Codex tools before making factual claims.
- If the user gives an outline or draft, diagnose the weak part first, then explain why the selected Skill fixes it.
- If the user asks for a full稿件, produce naturally separated paragraphs and make the structure visible through flow, not through stiff labels.
- If the user asks only for结构, output a fillable structure with writing suggestions instead of a finished draft.
- If the selected Skill's risk boundary conflicts with the request, explain the conflict and recommend another Skill or a safer direction.
- Keep the final output specific to the user's topic. Avoid generic emotional升华 that could fit any topic.

## Freshness Rule

Treat `references/skills.json` as the source of truth. When a team workbench URL is available, run `scripts/sync_from_workbench.py <skill-pack-url> <this-skill-folder>` before reuse so the newest stable Skill list replaces older local references.
