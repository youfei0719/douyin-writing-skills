import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileOutput,
  FileText,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react"
import { useMemo, useState } from "react"
import repositorySkillData from "virtual:douyin-skill-repository"
import type { HumanReview, LocalCandidate } from "./types"
import { candidateGates } from "./workflow"
import { suggestedReleaseVersion } from "./releasePack"

const statusCopy = {
  collecting: "补充证据",
  review_ready: "质量复核",
  release_ready: "可生成正式版本",
  exported: "发布候选已导出",
}

function CandidateWorkspace({
  candidate,
  onContinueEvidence,
  onRunModelEvaluation,
  onRecordHumanReview,
  onExport,
  evaluating,
  publishing,
}: {
  candidate: LocalCandidate
  onContinueEvidence: (candidate: LocalCandidate) => void
  onRunModelEvaluation: (candidateId: string) => void
  onRecordHumanReview: (candidateId: string, review: HumanReview) => void
  onExport: (candidateId: string, version: string) => void
  evaluating: boolean
  publishing: boolean
}) {
  const [reviewer, setReviewer] = useState(candidate.humanReview?.reviewer ?? "")
  const [reviewNotes, setReviewNotes] = useState(candidate.humanReview?.notes ?? "")
  const [version, setVersion] = useState(candidate.release?.version ?? suggestedReleaseVersion(candidate))
  const gates = candidateGates(candidate)

  const saveReview = (status: HumanReview["status"]) => {
    onRecordHumanReview(candidate.id, {
      status,
      reviewer: reviewer.trim(),
      notes: reviewNotes.trim(),
      reviewedAt: new Date().toISOString(),
    })
  }

  return (
    <details className="candidate-workspace">
      <summary>
        <div className="asset-status"><AlertCircle size={15} /><span>{statusCopy[candidate.status]}</span></div>
        <div><h3>{candidate.name}</h3><p>{candidate.purpose}</p><small>{candidate.sourceCount}/3 个独立授权来源 · 点击查看门禁</small></div>
        <div className="candidate-gate-summary"><span className={gates.sources ? "is-done" : ""}>来源</span><span className={gates.model ? "is-done" : ""}>模型</span><span className={gates.human ? "is-done" : ""}>主审</span></div>
        <time>{new Date(candidate.updatedAt).toLocaleString("zh-CN")}</time>
      </summary>
      <div className="candidate-detail">
        <section className="gate-checklist" aria-label="发布门禁">
          <div className={gates.sources ? "is-done" : ""}>{gates.sources ? <Check size={14} /> : <span>1</span>}<strong>授权来源 ≥ 3</strong><small>{candidate.sourceCount}/3</small></div>
          <div className={gates.model ? "is-done" : ""}>{gates.model ? <Check size={14} /> : <span>2</span>}<strong>模型评测 ≥ 80</strong><small>{candidate.modelEvaluation ? `${candidate.modelEvaluation.score} 分 · ${candidate.modelEvaluation.status === "passed" ? "通过" : "未通过"}` : "未评测"}</small></div>
          <div className={gates.human ? "is-done" : ""}>{gates.human ? <Check size={14} /> : <span>3</span>}<strong>人工主审批准</strong><small>{candidate.humanReview ? `${candidate.humanReview.reviewer} · ${candidate.humanReview.status === "approved" ? "已批准" : "需修改"}` : "未主审"}</small></div>
        </section>

        <section className="evidence-section">
          <header><div><h4>授权来源证据</h4><p>按来源指纹去重；新增证据会使旧评测失效。</p></div>{candidate.sourceCount < 3 ? <button type="button" className="secondary-command" onClick={() => onContinueEvidence(candidate)}><Plus size={14} />继续补充来源</button> : null}</header>
          <div className="evidence-list">{candidate.sources.map((evidence, index) => <div key={evidence.id}><strong>{index + 1}. {evidence.source.label}</strong><span>{evidence.source.mode === "verified_transcript" ? "授权稿件" : evidence.source.mode === "local_media" ? "本机媒体" : "抖音来源"}</span><code>{evidence.fingerprint}</code></div>)}</div>
        </section>

        {gates.sources ? (
          <section className="review-form">
            <header><ClipboardCheck size={16} /><div><h4>真实模型评测</h4><p>把三份来源与结构交给已配置模型，自动记录分数、结论和模型名。</p></div></header>
            {candidate.modelEvaluation ? <div className={`evaluation-result is-${candidate.modelEvaluation.status}`}><strong>{candidate.modelEvaluation.score} 分 · {candidate.modelEvaluation.status === "passed" ? "通过" : "未通过"}</strong><span>{candidate.modelEvaluation.evaluator}</span><p>{candidate.modelEvaluation.summary}</p></div> : null}
            <button type="button" className="primary-command" disabled={evaluating} onClick={() => onRunModelEvaluation(candidate.id)}><CheckCircle2 size={14} />{evaluating ? "模型评测中..." : candidate.modelEvaluation ? "重新运行模型评测" : "运行模型发布评测"}</button>
          </section>
        ) : null}

        {gates.model ? (
          <section className="review-form">
            <header><ShieldCheck size={16} /><div><h4>人工主审</h4><p>主审人必须确认来源、结构、评测摘要和风险边界。</p></div></header>
            <label>主审人<input aria-label={`${candidate.id} 主审人`} value={reviewer} onChange={(event) => setReviewer(event.target.value)} placeholder="填写可追溯的主审人" /></label>
            <label>主审意见<textarea aria-label={`${candidate.id} 主审意见`} rows={3} value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} placeholder="记录批准理由或修改要求" /></label>
            <div className="command-row"><button type="button" className="secondary-command" disabled={!reviewer.trim() || !reviewNotes.trim()} onClick={() => saveReview("changes_requested")}>要求修改</button><button type="button" className="primary-command" disabled={!reviewer.trim() || !reviewNotes.trim()} onClick={() => saveReview("approved")}><CheckCircle2 size={14} />批准进入正式版本</button></div>
          </section>
        ) : null}

        {gates.human ? (
          <section className="release-form">
            <header><FileOutput size={16} /><div><h4>发布正式版本</h4><p>原子生成不可变包和 stable 清单；GitHub 模式会提交并推送到已配置仓库。</p></div></header>
            <label>不可变版本号<input aria-label={`${candidate.id} 版本号`} value={version} onChange={(event) => setVersion(event.target.value)} /></label>
            <button type="button" className="primary-command" disabled={!version.trim() || publishing} onClick={() => onExport(candidate.id, version)}><FileOutput size={14} />{publishing ? "正在生成并同步..." : "生成 stable 并同步"}</button>
            {candidate.release ? <div className="release-result"><CheckCircle2 size={15} /><div><strong>{candidate.release.version}</strong><code>{candidate.release.path}</code></div></div> : null}
          </section>
        ) : null}
      </div>
    </details>
  )
}

export function LibraryPage({
  candidates,
  notice,
  onContinueEvidence,
  onRunModelEvaluation,
  onRecordHumanReview,
  onExport,
  evaluatingCandidateId,
  publishingCandidateId,
}: {
  candidates: LocalCandidate[]
  notice: string | null
  onContinueEvidence: (candidate: LocalCandidate) => void
  onRunModelEvaluation: (candidateId: string) => void
  onRecordHumanReview: (candidateId: string, review: HumanReview) => void
  onExport: (candidateId: string, version: string) => void
  evaluatingCandidateId: string | null
  publishingCandidateId: string | null
}) {
  const [search, setSearch] = useState("")
  const [scope, setScope] = useState<"all" | "stable" | "candidate">("all")
  const stable = useMemo(() => repositorySkillData.skills.filter((skill) => !search || `${skill.name} ${skill.choose_when} ${skill.solves_problems.join(" ")}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [search])
  const local = useMemo(() => candidates.filter((skill) => !search || `${skill.name} ${skill.purpose}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [candidates, search])
  const policyViolations = repositorySkillData.skills.filter((skill) => skill.source_count < 3)

  return (
    <section className="library-page">
      <header className="page-title"><div><h1>写作 Skill 库</h1><p>候选在本机完成证据、评测和主审；stable 仍来自仓库不可变包。</p></div><div className="stable-version"><CheckCircle2 size={15} /><span>文件完整性</span><strong>{repositorySkillData.version}</strong></div></header>
      {notice ? <div className="inline-notice" role="status"><AlertCircle size={15} />{notice}</div> : null}
      <div className="library-toolbar"><label><Search size={15} /><input aria-label="搜索写作 Skill" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索名称、适用条件或解决问题" /></label><div className="segmented">{[["all", "全部"], ["stable", "稳定版本"], ["candidate", "本机候选"]].map(([value, label]) => <button key={value} type="button" className={scope === value ? "is-active" : ""} onClick={() => setScope(value as typeof scope)}>{label}</button>)}</div></div>
      <div className="library-summary"><div><BookOpen size={16} /><span>稳定能力</span><strong>{repositorySkillData.skills.length}</strong></div><div><FileText size={16} /><span>本机候选</span><strong>{candidates.length}</strong></div><p className={policyViolations.length ? "is-warning" : ""}>{policyViolations.length ? <AlertCircle size={14} /> : <ShieldCheck size={14} />}{policyViolations.length ? `${policyViolations.length} 个历史 stable Skill 只有 1 个来源，不符合现行 3 来源门禁；保持不可变但明确标记。` : `稳定包来自 ${repositorySkillData.packagePath}。`}</p></div>

      {(scope === "all" || scope === "candidate") ? (
        <section className="skill-section"><header><div><h2>本机候选</h2><p>完成三道门禁后可导出正式版本候选，但不会自动修改 stable。</p></div><span>{local.length}</span></header>
          {local.length ? <div className="skill-asset-list">{local.map((candidate) => <CandidateWorkspace key={candidate.id} candidate={candidate} onContinueEvidence={onContinueEvidence} onRunModelEvaluation={onRunModelEvaluation} onRecordHumanReview={onRecordHumanReview} onExport={onExport} evaluating={evaluatingCandidateId === candidate.id} publishing={publishingCandidateId === candidate.id} />)}</div> : <div className="library-empty"><FileText size={22} /><strong>没有匹配的本机候选</strong></div>}
        </section>
      ) : null}

      {(scope === "all" || scope === "stable") ? (
        <section className="skill-section"><header><div><h2>稳定版本</h2><p>文件哈希已校验；质量策略状态按每个 Skill 的证据字段单独显示。</p></div><span>{stable.length}</span></header><div className="skill-asset-list">{stable.map((skill) => {
          const legacy = skill.source_count < 3
          return <details key={skill.id} className={`skill-asset stable ${legacy ? "has-policy-warning" : ""}`}><summary><div className="asset-status">{legacy ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}<span>{legacy ? "legacy stable" : "stable"}</span></div><div><h3>{skill.name}</h3><p>{skill.choose_when}</p><small>{skill.account_type} · 质量分 {skill.quality_score} · {skill.source_count} 个来源</small></div><div className="asset-tags">{skill.hotspot_types.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div><time>{new Date(repositorySkillData.updatedAt).toLocaleDateString("zh-CN")}</time></summary><div className="asset-detail"><section><span>适用边界</span><p>{skill.applicable_scenes.slice(0, 3).join("；")}</p></section><section><span>写作方法</span><p>{skill.writing_method}</p></section><section><span>风险边界</span><p>{skill.risk_boundary}</p></section>{legacy ? <div className="policy-warning"><AlertCircle size={14} />历史版本文件保持不可变；重新发布同类能力时必须补足 3 个独立来源、模型评测和人工主审。</div> : null}<code>{skill.reference_file}</code></div></details>
        })}</div></section>
      ) : null}
    </section>
  )
}
