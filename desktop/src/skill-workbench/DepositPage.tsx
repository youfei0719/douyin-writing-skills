import {
  AlertCircle,
  Check,
  ChevronDown,
  FileAudio,
  FileCheck2,
  LoaderCircle,
  Link2,
  LockKeyhole,
  Save,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import type { DepositSession, LocalCandidate, SourceMode, StructureDraft, TranscriptProofreadResult } from "./types"

const stageCopy = {
  source: { title: "识别授权来源", idle: "等待输入可验证来源" },
  transcript: { title: "提取真实稿件", idle: "没有真实稿件前不拆解" },
  proofread: { title: "AI 校对并确认稿件", idle: "等待真实稿件" },
  structure: { title: "拆解写作结构", idle: "等待真实稿件" },
  save: { title: "人工复核并保存", idle: "逐项复核结构后才可保存" },
}

function Step({
  title,
  detail,
  state,
  children,
}: {
  title: string
  detail: string
  state: "done" | "blocked" | "waiting" | "ready" | "active"
  children?: React.ReactNode
}) {
  return (
    <details className={`deposit-step is-${state}`} open={state === "blocked" || state === "ready" || state === "active"}>
      <summary>
        <span className="step-indicator">
          {state === "done" ? <Check size={13} /> : state === "blocked" ? <AlertCircle size={13} /> : state === "active" ? <LoaderCircle size={13} className="spin" /> : <i />}
        </span>
        <div><strong>{title}</strong><small>{detail}</small></div>
        <em>{state === "done" ? "已完成" : state === "blocked" ? "已停止" : state === "active" ? "进行中" : state === "ready" ? "待确认" : "等待中"}</em>
        <ChevronDown size={14} />
      </summary>
      {children ? <div className="step-detail">{children}</div> : null}
    </details>
  )
}

function ProgressRail({ active }: { active: "media" | "proofread" | "structure" | null }) {
  const phases = [["media", "获取稿件"], ["proofread", "校对确认"], ["structure", "结构拆解"]] as const
  const activeIndex = phases.findIndex(([id]) => id === active)
  return <div className="workflow-rail" aria-live="polite">{phases.map(([id, label], index) => <div key={id} className={active === id ? "is-running" : activeIndex > index ? "is-complete" : ""}>
    <span>{activeIndex > index ? <Check size={11} /> : active === id ? <LoaderCircle size={11} className="spin" /> : index + 1}</span><small>{label}</small>
  </div>)}</div>
}

function ProofreadReview({ review, onConfirm }: { review: TranscriptProofreadResult; onConfirm: (transcript: string) => void }) {
  const [confirmed, setConfirmed] = useState(false)
  const [transcript, setTranscript] = useState(review.formattedTranscript)
  useEffect(() => { setConfirmed(false); setTranscript(review.formattedTranscript) }, [review])
  return <div className="proofread-review">
    <div className="proofread-heading"><div><strong>校对建议</strong><small>{review.corrections.length ? `识别到 ${review.corrections.length} 处可确认修改` : "未发现可确认修改，已按语义分段"}</small></div><span>{review.provider}</span></div>
    <label className="proofread-transcript"><span>建议稿，可继续手动编辑自然段</span><textarea aria-label="AI 校对建议稿" rows={11} value={transcript} onChange={(event) => { setConfirmed(false); setTranscript(event.target.value) }} /></label>
    {review.corrections.length ? <div className="correction-list">{review.corrections.map((item) => <article key={item.id}><div className="correction-diff"><del>{item.original}</del><span>→</span><ins>{item.replacement}</ins></div><p>{item.reason} <b>{item.confidence}%</b></p></article>)}</div> : null}
    {review.uncertainties.length ? <div className="uncertainty-list"><strong>仍需人工确认</strong>{review.uncertainties.map((item, index) => <p key={`${item}-${index}`}>{item}</p>)}</div> : null}
    <label className="proofread-confirmation"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /><span><strong>我已核对 AI 修改、段落和仍需确认项</strong><small>确认后这份稿件才会成为结构拆解的唯一输入。</small></span></label>
    <button type="button" className="primary-command" disabled={!confirmed || transcript.trim().length < 40} onClick={() => onConfirm(transcript)}><Check size={15} />确认校对稿并进入拆解</button>
  </div>
}

export function DepositPage({
  session,
  targetCandidate,
  notice,
  processing,
  progressMessage,
  proofreading,
  analyzing,
  onRecognizeLink,
  onImportMedia,
  onUseTranscript,
  onUpdateTranscript,
  onProofread,
  onFinalizeProofread,
  onAnalyze,
  onUpdateDraft,
  onSaveCandidate,
  onReset,
}: {
  session: DepositSession
  targetCandidate: LocalCandidate | null
  notice: string | null
  processing: boolean
  progressMessage: string | null
  proofreading: boolean
  analyzing: boolean
  onRecognizeLink: (value: string) => void
  onImportMedia: (file?: File) => void
  onUseTranscript: (transcript: string, sourceLabel: string) => void
  onUpdateTranscript: (transcript: string) => void
  onProofread: () => void
  onFinalizeProofread: (transcript: string) => void
  onAnalyze: () => void
  onUpdateDraft: (patch: Partial<StructureDraft>) => void
  onSaveCandidate: () => void
  onReset: () => void
}) {
  const [mode, setMode] = useState<SourceMode>("douyin_link")
  const [link, setLink] = useState("")
  const [transcript, setTranscript] = useState("")
  const [sourceLabel, setSourceLabel] = useState("")
  const [authorized, setAuthorized] = useState(false)
  const [reviewConfirmed, setReviewConfirmed] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const stage = session.stage
  const sourceDone = stage !== "awaiting_source"
  const transcriptDone = ["transcript_ready", "proofread_ready", "structure_ready", "candidate_saved"].includes(stage)
  const proofreadDone = ["proofread_ready", "structure_ready", "candidate_saved"].includes(stage)
  const structureDone = ["structure_ready", "candidate_saved"].includes(stage)
  const hasProofreadRecord = Boolean(session.proofread)
  const sourceDescription = useMemo(
    () => session.source
      ? `${session.source.label} · ${session.source.mediaLocalOnly ? "媒体仅留本机" : "已记录来源"}`
      : stageCopy.source.idle,
    [session.source],
  )
  const saveLabel = targetCandidate
    ? `合并为第 ${Math.min(targetCandidate.sourceCount + 1, 3)} 份证据`
    : "保存为候选 Skill"
  const activeProcess = processing ? "media" : proofreading ? "proofread" : analyzing ? "structure" : null

  const selectLocalMedia = () => {
    if ("__TAURI_INTERNALS__" in window || window.location.protocol === "tauri:") onImportMedia()
    else fileRef.current?.click()
  }

  return (
    <section className="deposit-page">
      {targetCandidate ? (
        <div className="continuation-banner">
          <div><strong>正在为“{targetCandidate.name}”补充证据</strong><span>当前 {targetCandidate.sourceCount}/3；新来源会重新触发模型评测与人工主审。</span></div>
          <button type="button" className="text-button" onClick={onReset}>取消补证</button>
        </div>
      ) : null}
      {notice ? <div className="inline-notice" role="status"><AlertCircle size={15} />{notice}</div> : null}
      {processing && progressMessage ? <div className="inline-notice is-processing" role="status"><Sparkles size={15} />{progressMessage}</div> : null}
      <div className="deposit-grid">
        <section className="work-panel source-panel">
          <header>
            <div><h1>沉淀写作 Skill</h1><p>先取得经授权、可验证的真实稿件，再提炼可跨题材复用的写法结构。</p></div>
            {sourceDone ? <button type="button" className="text-button" onClick={onReset}>新建沉淀</button> : null}
          </header>
          <ProgressRail active={activeProcess} />
          <div className="source-modes" aria-label="来源方式">
            <button type="button" className={mode === "douyin_link" ? "is-active" : ""} onClick={() => setMode("douyin_link")}><Link2 size={14} />抖音分享链接</button>
            <button type="button" className={mode === "local_media" ? "is-active" : ""} onClick={() => setMode("local_media")}><FileAudio size={14} />本机媒体</button>
            <button type="button" className={mode === "verified_transcript" ? "is-active" : ""} onClick={() => setMode("verified_transcript")}><FileCheck2 size={14} />真实稿件</button>
          </div>

          {mode === "douyin_link" ? (
            <div className="source-form">
              <label>抖音分享文案或短链<textarea aria-label="抖音分享文案或短链" rows={4} value={link} onChange={(event) => setLink(event.target.value)} /></label>
              <button type="button" className="primary-command" disabled={!link.trim() || processing} onClick={() => onRecognizeLink(link)}><Link2 size={15} />{processing ? "真实媒体处理中..." : "开始提取并转写"}</button>
            </div>
          ) : null}

          {mode === "local_media" ? (
            <div className="local-import">
              <input ref={fileRef} type="file" hidden accept="video/*,audio/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) onImportMedia(file) }} />
              <button type="button" disabled={processing} onClick={selectLocalMedia}><Upload size={20} /><strong>选择本机视频或音频</strong><span>文件只交给本机 FFmpeg 与所选转写后端，完成后清理临时音频。</span></button>
              <p><LockKeyhole size={13} />原始媒体、临时音频和模型文件不会进入候选或发布包。</p>
            </div>
          ) : null}

          {mode === "verified_transcript" ? (
            <div className="transcript-input">
              <label>来源名称或链接<input aria-label="来源名称或链接" value={sourceLabel} onChange={(event) => setSourceLabel(event.target.value)} placeholder="用于区分独立授权来源" /></label>
              <label>经授权的真实稿件<textarea aria-label="经授权的真实稿件" rows={9} value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder="粘贴完整、可追溯的真实稿件。这里不是补写标题或摘要的入口。" /></label>
              <label className="authorization-check">
                <input type="checkbox" checked={authorized} onChange={(event) => setAuthorized(event.target.checked)} />
                <span><strong>我确认这是真实稿件且来源已获授权</strong><small>系统会保存来源指纹并拒绝重复证据。</small></span>
              </label>
              <button type="button" className="primary-command" disabled={!authorized || sourceLabel.trim().length < 3 || transcript.trim().length < 40} onClick={() => onUseTranscript(transcript, sourceLabel)}><ShieldCheck size={15} />确认真实稿件</button>
            </div>
          ) : null}

          {stage === "transcript_blocked" ? (
            <div className="boundary-alert is-danger"><AlertCircle size={16} /><div><strong>本次停止拆解</strong><p>来源已经识别，但当前没有可验证的真实稿件。系统不会用标题、描述或手写摘要伪装分析。</p></div></div>
          ) : (
            <div className="boundary-alert"><ShieldCheck size={16} /><div><strong>真实性门禁</strong><p>没有真实稿件就不会进入结构拆解；同一来源不会重复计数。</p></div></div>
          )}
        </section>

        <section className="work-panel progress-panel">
          <header><h2>沉淀进度</h2><p>每一步都保留输入、证据状态和阻断原因。</p></header>
          <div className="step-list">
            <Step title={stageCopy.source.title} detail={sourceDescription} state={sourceDone ? "done" : "waiting"}>
              {session.source ? <p>来源类型：{session.source.mode === "douyin_link" ? "抖音分享链接" : session.source.mode === "local_media" ? "本机媒体" : "已验证稿件"}<br />授权状态：{session.source.authorized ? "已确认" : "待核验"}</p> : null}
            </Step>
            <Step title={stageCopy.transcript.title} detail={stage === "transcript_blocked" ? "未取得真实稿件，流程已停止" : transcriptDone ? `已取得 ${session.transcript.replace(/\s/g, "").length} 字真实稿件` : processing ? (progressMessage ?? "正在获取真实稿件") : stageCopy.transcript.idle} state={stage === "transcript_blocked" ? "blocked" : processing ? "active" : transcriptDone ? "done" : sourceDone ? "ready" : "waiting"}>
              {transcriptDone ? <label className="transcript-editor"><span>真实稿件，可先手动整理段落</span><textarea aria-label="提取真实稿件" rows={12} value={session.transcript} disabled={proofreadDone || structureDone} onChange={(event) => onUpdateTranscript(event.target.value)} /></label> : stage === "source_verified" ? <p>来源已校验，正在等待真实下载、音频提取和转写结果；失败时会停在本步骤。</p> : null}
            </Step>
            <Step title={stageCopy.proofread.title} detail={proofreadDone && hasProofreadRecord ? "校对稿已由人工确认" : structureDone ? "历史结构稿，未记录校对建议" : proofreading ? "正在分析错别字、语义和段落" : session.proofread ? "请逐项确认校对建议" : transcriptDone ? "真实稿件已就绪，需先经 AI 校对" : stageCopy.proofread.idle} state={proofreadDone || structureDone ? "done" : proofreading ? "active" : session.proofread || transcriptDone ? "ready" : "waiting"}>
              {transcriptDone && !proofreadDone && !session.proofread ? <button type="button" className="secondary-command" disabled={proofreading} onClick={onProofread}><Sparkles size={14} />{proofreading ? "AI 正在校对..." : "调用 AI 校对错别字和语义"}</button> : session.proofread && !proofreadDone ? <ProofreadReview review={session.proofread} onConfirm={onFinalizeProofread} /> : null}
            </Step>
            <Step title={stageCopy.structure.title} detail={structureDone ? "开头、推进、收束与风险边界已形成可编辑草稿" : analyzing ? "正在根据已确认稿件拆解" : proofreadDone ? "校对稿已就绪，可以开始结构拆解" : stageCopy.structure.idle} state={structureDone ? "done" : analyzing ? "active" : proofreadDone ? "ready" : "waiting"}>
              {proofreadDone && !structureDone ? <button type="button" className="secondary-command" disabled={analyzing} onClick={() => { setReviewConfirmed(false); onAnalyze() }}><Sparkles size={14} />{analyzing ? "模型正在拆解..." : "调用模型拆解写作结构"}</button> : session.draft ? <p>{session.draft.purpose}</p> : null}
            </Step>
            <Step title={stageCopy.save.title} detail={stage === "candidate_saved" ? (targetCandidate ? "新来源已合并，旧评测与主审已失效" : "候选已保存，继续积累至少 3 个授权来源") : structureDone ? "编辑草稿并确认风险边界后保存" : stageCopy.save.idle} state={stage === "candidate_saved" ? "done" : structureDone ? "ready" : "waiting"}>
              {structureDone && stage !== "candidate_saved" ? <button type="button" className="secondary-command" disabled={!reviewConfirmed} onClick={onSaveCandidate}><Save size={14} />{saveLabel}</button> : null}
            </Step>
          </div>
        </section>

        <section className="work-panel result-panel">
          <header><h2>可复用写作能力</h2><p>主产出是团队以后能复用的文本结构，不是本次视频摘要。</p></header>
          {session.draft ? (
            <div className="draft-preview is-editing">
              <div className="draft-heading"><span><Sparkles size={15} /></span><div><strong>{session.draft.name}</strong><small>{stage === "candidate_saved" ? "候选证据已保存" : "待人工复核"} · 本次来源 1 份</small></div></div>
              <label><span>Skill 名称</span><input aria-label="Skill 名称" value={session.draft.name} onChange={(event) => { setReviewConfirmed(false); onUpdateDraft({ name: event.target.value }) }} /></label>
              <label><span>解决什么问题</span><textarea aria-label="解决什么问题" rows={3} value={session.draft.purpose} onChange={(event) => { setReviewConfirmed(false); onUpdateDraft({ purpose: event.target.value }) }} /></label>
              <label><span>开头</span><textarea aria-label="开头结构" rows={3} value={session.draft.hook} onChange={(event) => { setReviewConfirmed(false); onUpdateDraft({ hook: event.target.value }) }} /></label>
              <label><span>推进</span><textarea aria-label="推进结构" rows={4} value={session.draft.progression} onChange={(event) => { setReviewConfirmed(false); onUpdateDraft({ progression: event.target.value }) }} /></label>
              <label><span>收束</span><textarea aria-label="收束结构" rows={3} value={session.draft.ending} onChange={(event) => { setReviewConfirmed(false); onUpdateDraft({ ending: event.target.value }) }} /></label>
              <label className="risk-section"><span>风险边界</span><textarea aria-label="风险边界" rows={5} value={session.draft.riskBoundary} onChange={(event) => { setReviewConfirmed(false); onUpdateDraft({ riskBoundary: event.target.value }) }} /></label>
              <label className="review-confirmation"><input type="checkbox" checked={reviewConfirmed} onChange={(event) => setReviewConfirmed(event.target.checked)} /><span><strong>我已逐项复核结构和风险边界</strong><small>保存后仍是候选；达到 3 个独立来源后才进入模型评测与主审。</small></span></label>
            </div>
          ) : (
            <div className="result-empty"><FileCheck2 size={26} /><strong>还没有 Skill 草稿</strong><p>真实稿件准备完成后，系统会拆解文本结构、可借鉴写法和复用边界。</p></div>
          )}
        </section>
      </div>
    </section>
  )
}
