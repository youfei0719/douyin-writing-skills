# Research Playbook

Read this file when a request involves current facts, disputed claims, public figures, company actions, platform memes, internet slang, comment-section sentiment, or any Skill whose `research_needs` materially affects writing.

## Research Brief Schema

Before matching Skills, build a compact brief with these fields:

- `input_type`: topic/hotspot, rough outline, source material, full draft, or local rewrite.
- `user_goal`: what the user wants the piece to achieve.
- `verified_facts`: claim, status, evidence, source type, URL or provided material.
- `timeline`: only the dates or sequence needed for writing.
- `platform_context`: platform, audience emotion, meme/slang usage, comment disputes, and what would sound outdated.
- `concrete_details`: names, scenes, quotes under fair-use limits, examples, sensory details, or cases that can make the writing specific.
- `risk_flags`: refuted claims, missing primary sources, privacy/legal/medical/financial risk, or conflict with a Skill boundary.
- `research_gap`: what could not be checked and what the user must provide.

## Evidence Tiers

- Tier A: original post/video, official account or statement, court/filing/database record, company page, paper, dataset, direct transcript, or user-provided source material.
- Tier B: reputable media, domain publication, indexed platform page, archived page, expert forum, or multiple independent reports that cite primary material.
- Tier C: reposts, screenshots without provenance, comment summaries, AI summaries, single anonymous claims, or search snippets.

Use Tier A whenever the script depends on a factual claim. For current or high-risk claims, require one Tier A source or two independent Tier B sources before writing the claim as fact. Use Tier C only as audience sentiment or a lead to better sources.

## Platform Search Strategy

- Start from the user's links, screenshots, pasted posts, video transcript, or source material.
- Search the exact claim, key names, and uncommon phrases first. Then search shorter Chinese and English variants.
- For Chinese internet context, look for original/official material first, then public traces from 微博、抖音、小红书、B站、知乎、微信公众号、主流媒体、垂直论坛 and search results.
- For foreign context, look for original posts and official sources first, then X, Reddit, YouTube, reputable media, papers, company blogs, GitHub, and domain forums.
- For closed or login-heavy platforms, never pretend access. Use indexed public traces when available, and ask the user for screenshots, links, comments, or transcripts when the platform cannot be checked.
- For memes and slang, research usage context: who uses it, emotional color, target situation, stale or risky uses, and whether the user's audience would recognize it.
- For comment-section emotion, collect 3-5 representative public signals. Do not generalize from one loud comment.

## Stop Gates

Do not write a full factual script yet when:

- The core premise is refuted or materially disputed.
- The request needs current verification but no tool/source is available and the user has not provided source material.
- The selected Skill's risk boundary conflicts with the request.
- The topic is high-stakes and evidence is only Tier C.
- The writing would require private information, invented motive, fabricated quotes, or unverified accusations.

In those cases, state what is blocked, show what was checked, and ask for the smallest missing source or suggest a safer angle.

## Candidate Skill Output

When showing candidates, use this order:

1. `研究简报`: 3-6 bullets with verified facts, platform context, concrete details, and gaps.
2. `候选 Skill`: 1-3 choices. For each: name, fits what content type, why it matches, how it would write this piece, and what evidence/detail it still needs.
3. `建议选择`: one recommended Skill with a plain reason, unless the user asked for no recommendation.
4. `需要你确认`: only the decisions or missing material that genuinely affect the output.

After the user chooses, read the selected reference file and map the research brief to that Skill's skeleton before writing.
