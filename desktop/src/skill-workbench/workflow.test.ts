import { describe, expect, it } from "vitest"
import type { LocalCandidate, SourceRecord } from "./types"
import {
  candidateGates,
  applyModelStructure,
  createSourceSession,
  recordHumanReview,
  recordModelEvaluation,
  saveCandidateFromSession,
} from "./workflow"

function source(index: number): SourceRecord {
  return {
    id: `source-${index}`,
    mode: "verified_transcript",
    label: `授权真实稿件 ${index}`,
    value: `verified-${index}`,
    authorized: true,
    mediaLocalOnly: false,
    createdAt: `2026-08-03T00:0${index}:00Z`,
  }
}

function structuredSession(index: number) {
  const verified = {
    ...createSourceSession(source(index), "proofread_ready", `这是第 ${index} 份经授权且经过来源确认的完整真实稿件，正文足够长并且可以追溯到独立来源。`),
    transcriptQuality: "verified" as const,
  }
  return applyModelStructure(verified, {
    name: "跨来源结构",
    purpose: "提炼可复用判断",
    hook: "给出主判断",
    progression: "用多来源例子推进",
    ending: "收束为长期结论",
    riskBoundary: "必须核验事实",
    sourceCount: 1,
  })
}

describe("Skill 沉淀状态机", () => {
  it("没有真实稿件时拒绝结构拆解", () => {
    const blocked = createSourceSession({ ...source(1), mode: "douyin_link", authorized: false }, "transcript_blocked")
    expect(applyModelStructure(blocked, { name: "x", purpose: "x", hook: "x", progression: "x", ending: "x", riskBoundary: "x", sourceCount: 1 })).toEqual(blocked)
  })

  it("拒绝重复来源并允许三个独立来源进入评测", () => {
    const first = saveCandidateFromSession(structuredSession(1))
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.candidate.sourceCount).toBe(1)
    expect(first.candidate.status).toBe("collecting")

    const duplicate = saveCandidateFromSession(structuredSession(1), first.candidate)
    expect(duplicate.ok).toBe(false)

    const second = saveCandidateFromSession(structuredSession(2), first.candidate)
    expect(second.ok).toBe(true)
    if (!second.ok) return
    const third = saveCandidateFromSession(structuredSession(3), second.candidate)
    expect(third.ok).toBe(true)
    if (!third.ok) return
    expect(third.candidate.sourceCount).toBe(3)
    expect(third.candidate.status).toBe("review_ready")
  })

  it("未经校对确认的转写不能进入结构拆解", () => {
    const pending = createSourceSession(source(1), "transcript_ready", "这是一份刚刚取得的真实转写稿件，尚未经过人工确认，不能直接进入结构拆解或候选保存。")
    const attempted = applyModelStructure(pending, { name: "x", purpose: "x", hook: "x", progression: "x", ending: "x", riskBoundary: "x", sourceCount: 1 })
    expect(attempted).toEqual(pending)
    expect(saveCandidateFromSession({ ...pending, draft: { name: "x", purpose: "x", hook: "x", progression: "x", ending: "x", riskBoundary: "x", sourceCount: 1 } }).ok).toBe(false)
  })

  it("来源名称或稿件正文任一重复都不能冒充独立证据", () => {
    const first = saveCandidateFromSession(structuredSession(1))
    expect(first.ok).toBe(true)
    if (!first.ok) return

    const sameSource = structuredSession(1)
    sameSource.transcript = "同一个授权来源提供了另一版正文，但仍然不能被当成新的独立来源。"
    const repeatedSource = saveCandidateFromSession(sameSource, first.candidate)
    expect(repeatedSource).toEqual({ ok: false, message: "这个来源已经计入候选，不能用同一来源重复增加证据数量。" })

    const sameTranscript = structuredSession(2)
    sameTranscript.transcript = first.candidate.sources[0].transcript
    const repeatedTranscript = saveCandidateFromSession(sameTranscript, first.candidate)
    expect(repeatedTranscript).toEqual({ ok: false, message: "这份稿件正文已经存在，更换来源名称也不能重复计入证据数量。" })
  })

  it("模型评测和人工主审全部通过后才允许正式版本", () => {
    const candidate = {
      ...(saveCandidateFromSession(structuredSession(1)) as { ok: true; candidate: LocalCandidate }).candidate,
      sourceCount: 3,
      sources: [1, 2, 3].map((index) => ({
        id: `e-${index}`,
        source: source(index),
        transcript: `真实稿件 ${index}`,
        fingerprint: `fingerprint-${index}`,
        addedAt: `2026-08-03T00:0${index}:00Z`,
      })),
      status: "review_ready" as const,
    }
    const evaluated = recordModelEvaluation(candidate, {
      status: "passed",
      score: 86,
      evaluator: "text-reviewer-v1",
      summary: "结构跨来源一致，风险边界完整。",
      evaluatedAt: "2026-08-03T01:00:00Z",
    })
    expect(candidateGates(evaluated)).toEqual({ sources: true, model: true, human: false })
    const reviewed = recordHumanReview(evaluated, {
      status: "approved",
      reviewer: "主审 A",
      notes: "三份来源均已核验，可以进入正式版本。",
      reviewedAt: "2026-08-03T02:00:00Z",
    })
    expect(candidateGates(reviewed)).toEqual({ sources: true, model: true, human: true })
    expect(reviewed.status).toBe("release_ready")
  })
})
