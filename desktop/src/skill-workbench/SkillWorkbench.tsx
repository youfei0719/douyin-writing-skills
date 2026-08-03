import { useCallback, useEffect, useMemo, useState } from "react"
import { DepositPage } from "./DepositPage"
import { DiagnosticsPage } from "./DiagnosticsPage"
import { LibraryPage } from "./LibraryPage"
import { buildReleasePack } from "./releasePack"
import { WorkbenchShell } from "./Shell"
import { skillWorkbenchBridge } from "./skillWorkbenchBridge"
import type {
  DepositSession,
  DiagnosticLog,
  HumanReview,
  LocalCandidate,
  RuntimeHealth,
  SourceRecord,
  StructureDraft,
  WorkbenchPage,
} from "./types"
import {
  applyModelStructure,
  createSourceSession,
  markCandidateExported,
  recordHumanReview,
  recordModelEvaluation,
  saveCandidateFromSession,
  updateStructureDraft,
} from "./workflow"
import "./skill-workbench.css"

function formatTranscript(value: string) {
  const normalized = value.trim().replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n")
  if (normalized.includes("\n\n")) return normalized
  const sentences = normalized.match(/[^。！？!?；;]+[。！？!?；;]?/g) ?? [normalized]
  const paragraphs: string[] = []
  let current = ""
  for (const sentence of sentences) {
    const next = `${current}${sentence}`.trim()
    if (current && next.length > 120) {
      paragraphs.push(current)
      current = sentence.trim()
    } else {
      current = next
    }
  }
  if (current) paragraphs.push(current)
  return paragraphs.join("\n\n")
}

function emptySession(targetCandidateId: string | null = null): DepositSession {
  return {
    stage: "awaiting_source",
    source: null,
    transcript: "",
    transcriptQuality: "unavailable",
    proofread: null,
    draft: null,
    targetCandidateId,
    events: [],
  }
}

export default function SkillWorkbench() {
  const [page, setPage] = useState<WorkbenchPage>("deposit")
  const [session, setSession] = useState<DepositSession>(() => emptySession())
  const [candidates, setCandidates] = useState<LocalCandidate[]>([])
  const [persistenceReady, setPersistenceReady] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [health, setHealth] = useState<RuntimeHealth | null>(null)
  const [healthRefreshing, setHealthRefreshing] = useState(false)
  const [mediaProcessing, setMediaProcessing] = useState(false)
  const [mediaProgress, setMediaProgress] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [proofreading, setProofreading] = useState(false)
  const [evaluatingCandidateId, setEvaluatingCandidateId] = useState<string | null>(null)
  const [publishingCandidateId, setPublishingCandidateId] = useState<string | null>(null)
  const [diagnosticLogs, setDiagnosticLogs] = useState<DiagnosticLog[]>([])
  const [logsRefreshing, setLogsRefreshing] = useState(false)

  const errorMessage = (error: unknown) => error instanceof Error ? error.message : String(error)

  const refreshDiagnosticLogs = useCallback(async () => {
    setLogsRefreshing(true)
    try {
      setDiagnosticLogs(await skillWorkbenchBridge.listDiagnosticLogs())
    } catch (error) {
      setNotice(`无法读取运行日志：${errorMessage(error)}`)
    } finally {
      setLogsRefreshing(false)
    }
  }, [])

  const recordUiLog = useCallback(async (log: Partial<DiagnosticLog>) => {
    try {
      const saved = await skillWorkbenchBridge.recordDiagnosticLog({
        traceId: `ui-${crypto.randomUUID()}`,
        ...log,
      })
      setDiagnosticLogs((current) => [saved, ...current.filter((item) => item.id !== saved.id)].slice(0, 100))
    } catch {
      // Diagnostic persistence must never interrupt the user's active workflow.
    }
  }, [])

  useEffect(() => {
    skillWorkbenchBridge.load().then((saved) => {
      if (saved) {
        setSession({ ...saved.session, proofread: saved.session.proofread ?? null })
        setCandidates(saved.candidates ?? [])
      }
      setPersistenceReady(true)
    }).catch((error) => {
      setNotice(`无法读取本机状态：${String(error)}`)
      setPersistenceReady(true)
    })
  }, [])

  useEffect(() => {
    if (!persistenceReady) return
    skillWorkbenchBridge.save({ session, candidates }).catch((error) => {
      setNotice(`本机保存失败：${String(error)}`)
    })
  }, [candidates, persistenceReady, session])

  const refreshHealth = useCallback(() => {
    setHealthRefreshing(true)
    skillWorkbenchBridge.runtimeHealth()
      .then(setHealth)
      .catch((error) => setNotice(`系统诊断失败：${String(error)}`))
      .finally(() => { setHealthRefreshing(false); void refreshDiagnosticLogs() })
  }, [refreshDiagnosticLogs])

  useEffect(() => refreshHealth(), [refreshHealth])
  useEffect(() => { void refreshDiagnosticLogs() }, [refreshDiagnosticLogs])

  useEffect(() => {
    let dispose: (() => void) | undefined
    skillWorkbenchBridge.onMediaProgress((progress) => setMediaProgress(progress.message)).then((unlisten) => { dispose = unlisten })
    return () => dispose?.()
  }, [])

  const targetCandidate = useMemo(
    () => candidates.find((candidate) => candidate.id === session.targetCandidateId) ?? null,
    [candidates, session.targetCandidateId],
  )

  const useSource = (source: SourceRecord, stage: DepositSession["stage"], transcript = "") => {
    setNotice(null)
    setSession(createSourceSession(source, stage, transcript, session.targetCandidateId))
  }

  const recognizeLink = async (value: string) => {
    const match = value.match(/https?:\/\/(?:[a-z0-9-]+\.)?douyin\.com\/[^\s]+/i)
    if (!match) {
      setNotice("没有识别到有效的 douyin.com 分享链接，来源未记录。")
      void recordUiLog({ action: "source.douyin", stage: "validation", status: "error", code: "SOURCE_DOUYIN_URL_INVALID", message: "抖音链接未通过格式校验", location: "SkillWorkbench.tsx:recognizeLink", detail: "输入内容中没有可用的 douyin.com 链接。" })
      return
    }
    const source: SourceRecord = {
      id: `source-${crypto.randomUUID()}`,
      mode: "douyin_link",
      label: "抖音分享来源",
      value: match[0],
      authorized: true,
      mediaLocalOnly: false,
      createdAt: new Date().toISOString(),
    }
    useSource(source, "source_verified")
    void recordUiLog({ action: "source.douyin", stage: "validation", status: "success", code: "SOURCE_DOUYIN_URL_ACCEPTED", message: "抖音分享链接已通过前端格式校验", location: "SkillWorkbench.tsx:recognizeLink", detail: null })
    setMediaProcessing(true)
    setMediaProgress("正在校验抖音来源")
    try {
      const result = await skillWorkbenchBridge.processMedia("douyin_link", value)
      useSource({ ...source, label: result.author ? `${result.title} · ${result.author}` : result.title, value: result.url ?? source.value }, "transcript_ready", formatTranscript(result.transcript))
      setNotice(`真实稿件已取得（${result.provider}），请先校对文本并确认后再拆解。`)
    } catch (error) {
      useSource(source, "transcript_blocked")
      setNotice(`真实稿件获取失败：${errorMessage(error)}`)
    } finally {
      setMediaProcessing(false)
      setMediaProgress(null)
      void refreshDiagnosticLogs()
    }
  }

  const importMedia = async (file?: File) => {
    try {
      const source = await skillWorkbenchBridge.selectLocalMedia(file)
      if (!source) return
      useSource(source, "source_verified")
      void recordUiLog({ action: "source.local_media", stage: "selection", status: "success", code: "SOURCE_LOCAL_MEDIA_SELECTED", message: "本机媒体已选择", location: "SkillWorkbench.tsx:importMedia", detail: "文件路径仅用于本机处理，不写入运行日志。" })
      setMediaProcessing(true)
      setMediaProgress("正在校验本机媒体")
      const result = await skillWorkbenchBridge.processMedia("local_media", source.value)
      useSource({ ...source, label: result.title }, "transcript_ready", formatTranscript(result.transcript))
      setNotice(`本机媒体已完成真实转写（${result.provider}），请先校对文本并确认后再拆解。`)
    } catch (error) {
      setSession((current) => current.source ? { ...current, stage: "transcript_blocked" } : current)
      setNotice(`媒体导入或转写失败：${errorMessage(error)}`)
      void recordUiLog({ action: "source.local_media", stage: "selection", status: "error", code: "SOURCE_LOCAL_MEDIA_FAILED", message: "本机媒体导入或转写失败", location: "SkillWorkbench.tsx:importMedia", detail: errorMessage(error) })
    } finally {
      setMediaProcessing(false)
      setMediaProgress(null)
      void refreshDiagnosticLogs()
    }
  }

  const useTranscript = (transcript: string, sourceLabel: string) => {
    useSource({
      id: `source-${crypto.randomUUID()}`,
      mode: "verified_transcript",
      label: sourceLabel.trim(),
      value: sourceLabel.trim(),
      authorized: true,
      mediaLocalOnly: false,
      createdAt: new Date().toISOString(),
    }, "transcript_ready", formatTranscript(transcript))
    void recordUiLog({ action: "source.verified_transcript", stage: "confirmation", status: "success", code: "SOURCE_TRANSCRIPT_CONFIRMED", message: "经授权真实稿件已确认", location: "SkillWorkbench.tsx:useTranscript", detail: `仅记录文本长度：${transcript.trim().length} 字。` })
  }

  const updateTranscript = (transcript: string) => {
    setSession((current) => ({
      ...current,
      stage: "transcript_ready",
      transcript,
      transcriptQuality: "needs_review",
      proofread: null,
      draft: null,
    }))
  }

  const proofread = async () => {
    if (!session.transcript) return
    setProofreading(true)
    setNotice(null)
    try {
      const review = await skillWorkbenchBridge.proofreadTranscript(session.transcript)
      setSession((current) => ({ ...current, transcriptQuality: "needs_review", proofread: review, draft: null }))
      setNotice(review.corrections.length ? `已识别 ${review.corrections.length} 处可确认修改，请逐项确认。` : "未发现可确认的错别字或语义错误；请复核分段后确认。")
    } catch (error) {
      setNotice(`文本校对失败：${errorMessage(error)}`)
    } finally {
      setProofreading(false)
      void refreshDiagnosticLogs()
    }
  }

  const finalizeProofread = (transcript: string) => {
    setSession((current) => ({
      ...current,
      transcript: transcript.trim(),
      transcriptQuality: "verified",
      stage: "proofread_ready",
      draft: null,
    }))
    setNotice("校对稿已由人工确认，现在可以调用模型拆解写作结构。")
    void recordUiLog({ action: "transcript.proofread", stage: "human_confirmation", status: "success", code: "TRANSCRIPT_PROOFREAD_CONFIRMED", message: "AI 校对稿已由人工确认", location: "SkillWorkbench.tsx:finalizeProofread", detail: `仅记录确认稿长度：${transcript.trim().length} 字。` })
  }

  const analyze = async () => {
    if (!session.source || !session.transcript || session.transcriptQuality !== "verified") return
    setAnalyzing(true)
    setNotice(null)
    try {
      const draft = await skillWorkbenchBridge.analyzeTranscript({
        title: session.source.label,
        transcript: session.transcript,
        sourceUrl: session.source.value,
      })
      setSession((current) => applyModelStructure(current, draft))
      setNotice("真实模型已完成结构拆解，请逐项复核后保存。")
    } catch (error) {
      setNotice(`结构拆解失败：${errorMessage(error)}`)
    } finally {
      setAnalyzing(false)
      void refreshDiagnosticLogs()
    }
  }

  const saveCandidate = () => {
    const saved = saveCandidateFromSession(session, targetCandidate)
    if (!saved.ok) {
      setNotice(saved.message)
      void recordUiLog({ action: "candidate.save", stage: "validation", status: "error", code: "CANDIDATE_SAVE_BLOCKED", message: "候选 Skill 保存被质量门禁阻止", location: "SkillWorkbench.tsx:saveCandidate", detail: saved.message })
      return
    }
    setCandidates((current) => saved.outcome === "created"
      ? [saved.candidate, ...current]
      : current.map((candidate) => candidate.id === saved.candidate.id ? saved.candidate : candidate))
    setSession(saved.session)
    setNotice(saved.outcome === "created" ? "候选已保存。请在 Skill 库继续补充独立来源。" : `证据已合并，当前 ${saved.candidate.sourceCount}/3。`)
    void recordUiLog({ action: "candidate.save", stage: "completed", status: "success", code: saved.outcome === "created" ? "CANDIDATE_CREATED" : "CANDIDATE_EVIDENCE_MERGED", message: saved.outcome === "created" ? "候选 Skill 已保存" : "候选 Skill 已合并独立来源", location: "SkillWorkbench.tsx:saveCandidate", detail: `当前独立来源：${saved.candidate.sourceCount}/3。` })
  }

  const continueEvidence = (candidate: LocalCandidate) => {
    setSession(emptySession(candidate.id))
    setNotice(`正在为“${candidate.name}”补充第 ${candidate.sourceCount + 1} 个独立来源。`)
    setPage("deposit")
  }

  const updateCandidate = (candidateId: string, update: (candidate: LocalCandidate) => LocalCandidate) => {
    setCandidates((current) => current.map((candidate) => candidate.id === candidateId ? update(candidate) : candidate))
  }

  const runModelEvaluation = async (candidateId: string) => {
    const candidate = candidates.find((item) => item.id === candidateId)
    if (!candidate) return
    setEvaluatingCandidateId(candidateId)
    setNotice(null)
    try {
      const evaluation = await skillWorkbenchBridge.evaluateCandidate(candidate)
      updateCandidate(candidateId, (current) => recordModelEvaluation(current, evaluation))
      setNotice(evaluation.status === "passed" ? `模型评测通过：${evaluation.score} 分，等待人工主审。` : `模型评测未通过：${evaluation.score} 分。`)
    } catch (error) {
      setNotice(`模型评测失败：${errorMessage(error)}`)
    } finally {
      setEvaluatingCandidateId(null)
      void refreshDiagnosticLogs()
    }
  }

  const saveHumanReview = (candidateId: string, review: HumanReview) => {
    if (!review.reviewer || !review.notes) {
      setNotice("人工主审必须记录主审人和意见。")
      void recordUiLog({ action: "candidate.human_review", stage: "validation", status: "error", code: "CANDIDATE_REVIEW_INCOMPLETE", message: "人工主审信息不完整", location: "SkillWorkbench.tsx:saveHumanReview", detail: "主审人和主审意见均为必填项。" })
      return
    }
    updateCandidate(candidateId, (candidate) => recordHumanReview(candidate, review))
    setNotice(review.status === "approved" ? "人工主审已批准，可以生成正式版本候选。" : "主审要求修改，尚不能生成正式版本。")
    void recordUiLog({ action: "candidate.human_review", stage: "completed", status: "success", code: review.status === "approved" ? "CANDIDATE_REVIEW_APPROVED" : "CANDIDATE_REVIEW_CHANGES_REQUESTED", message: review.status === "approved" ? "人工主审已批准" : "人工主审要求修改", location: "SkillWorkbench.tsx:saveHumanReview", detail: "已保存主审状态；主审内容不写入运行日志。" })
  }

  const exportCandidate = async (candidateId: string, version: string) => {
    const candidate = candidates.find((item) => item.id === candidateId)
    if (!candidate) return
    setPublishingCandidateId(candidateId)
    try {
      const pack = buildReleasePack(candidate, version.trim())
      const result = await skillWorkbenchBridge.publishReleaseCandidate(candidate, pack)
      updateCandidate(candidateId, (current) => markCandidateExported(current, pack.version, result.manifestPath))
      setNotice(result.status === "published" ? `stable 已发布到 GitHub：${result.repository}` : `stable 已在本地仓库提交：${result.manifestPath}`)
    } catch (error) {
      setNotice(`正式版本发布失败：${errorMessage(error)}`)
    } finally {
      setPublishingCandidateId(null)
      void refreshDiagnosticLogs()
    }
  }

  const resetDeposit = () => {
    setSession(emptySession())
    setNotice(null)
    void recordUiLog({ action: "workflow.deposit", stage: "reset", status: "info", code: "WORKFLOW_DEPOSIT_RESET", message: "开始新的 Skill 沉淀流程", location: "SkillWorkbench.tsx:resetDeposit", detail: null })
  }

  const clearDiagnosticLogs = async () => {
    if (!window.confirm("清空全部运行日志？此操作无法从工作台恢复。")) return
    try {
      await skillWorkbenchBridge.clearDiagnosticLogs()
      setDiagnosticLogs([])
    } catch (error) {
      setNotice(`清空运行日志失败：${errorMessage(error)}`)
    }
  }

  return (
    <WorkbenchShell page={page} candidateCount={candidates.length} onPageChange={(nextPage) => { setNotice(null); setPage(nextPage) }}>
      {page === "deposit" ? <DepositPage session={session} targetCandidate={targetCandidate} notice={notice} processing={mediaProcessing} progressMessage={mediaProgress} proofreading={proofreading} analyzing={analyzing} onRecognizeLink={recognizeLink} onImportMedia={importMedia} onUseTranscript={useTranscript} onUpdateTranscript={updateTranscript} onProofread={proofread} onFinalizeProofread={finalizeProofread} onAnalyze={analyze} onUpdateDraft={(patch: Partial<StructureDraft>) => setSession((current) => updateStructureDraft(current, patch))} onSaveCandidate={saveCandidate} onReset={resetDeposit} /> : null}
      {page === "library" ? <LibraryPage candidates={candidates} notice={notice} onContinueEvidence={continueEvidence} onRunModelEvaluation={runModelEvaluation} onRecordHumanReview={saveHumanReview} onExport={exportCandidate} evaluatingCandidateId={evaluatingCandidateId} publishingCandidateId={publishingCandidateId} /> : null}
      {page === "diagnostics" ? <DiagnosticsPage candidates={candidates} health={health} refreshing={healthRefreshing} onRefresh={refreshHealth} logs={diagnosticLogs} logsRefreshing={logsRefreshing} onRefreshLogs={() => void refreshDiagnosticLogs()} onClearLogs={() => void clearDiagnosticLogs()} /> : null}
    </WorkbenchShell>
  )
}
