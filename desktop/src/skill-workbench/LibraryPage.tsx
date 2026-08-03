import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileOutput,
  FileText,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import repositorySkillData from "virtual:douyin-skill-repository"
import type { LocalCandidate, StructureDraft, StructureRemediation } from "./types"
import { candidateGates } from "./workflow"

const statusCopy = {
  collecting: "待整理",
  review_ready: "质量复核",
  release_ready: "可生成正式版本",
  exported: "发布候选已导出",
}

function CandidateWorkspace({
  candidate,
  onRunModelEvaluation,
  onGenerateRemediation,
  onApplyRemediation,
  onPublishConfirmed,
  onRetryExport,
  evaluating,
  remediating,
  remediation,
  publishing,
}: {
  candidate: LocalCandidate
  onRunModelEvaluation: (candidateId: string) => void
  onGenerateRemediation: (candidateId: string) => void
  onApplyRemediation: (candidateId: string, remediation: StructureRemediation) => void
  onPublishConfirmed: (candidateId: string) => void
  onRetryExport: (candidateId: string) => void
  evaluating: boolean
  remediating: boolean
  remediation: StructureRemediation | null
  publishing: boolean
}) {
  const [publishConfirmed, setPublishConfirmed] = useState(false)
  const [remediationDraft, setRemediationDraft] = useState<StructureDraft | null>(remediation?.draft ?? null)
  const gates = candidateGates(candidate)

  useEffect(() => {
    setRemediationDraft(remediation?.draft ?? null)
  }, [remediation])

  return (
    <details className="candidate-workspace">
      <summary>
        <div className="asset-status"><AlertCircle size={15} /><span>{statusCopy[candidate.status]}</span></div>
        <div><h3>{candidate.name}</h3><p>{candidate.purpose}</p><small>{candidate.sourceCount} 条已授权真实稿件 · 点击查看质量记录</small></div>
        <div className="candidate-gate-summary"><span className={gates.sources ? "is-done" : ""}>来源</span><span className={gates.model ? "is-done" : ""}>模型</span><span className={gates.human ? "is-done" : ""}>主审</span></div>
        <time>{new Date(candidate.updatedAt).toLocaleString("zh-CN")}</time>
      </summary>
      <div className="candidate-detail">
        <section className="gate-checklist" aria-label="发布门禁">
          <div className={gates.sources ? "is-done" : ""}>{gates.sources ? <Check size={14} /> : <span>1</span>}<strong>授权真实稿件</strong><small>{candidate.sourceCount} 条</small></div>
          <div className={gates.model ? "is-done" : ""}>{gates.model ? <Check size={14} /> : <span>2</span>}<strong>模型评测 ≥ 80</strong><small>{candidate.modelEvaluation ? `${candidate.modelEvaluation.score} 分 · ${candidate.modelEvaluation.status === "passed" ? "通过" : "未通过"}` : "未评测"}</small></div>
          <div className={gates.human ? "is-done" : ""}>{gates.human ? <Check size={14} /> : <span>3</span>}<strong>最终发布确认</strong><small>{candidate.humanReview ? "已确认" : "待确认"}</small></div>
        </section>

        <section className="evidence-section">
          <header><div><h4>沉淀来源</h4><p>每个 Skill 可由一条已授权真实稿件独立沉淀；额外稿件仅用于后续迭代。</p></div></header>
          <div className="evidence-list">{candidate.sources.map((evidence, index) => <div key={evidence.id}><strong>{index + 1}. {evidence.source.label}</strong><span>{evidence.source.mode === "verified_transcript" ? "授权稿件" : evidence.source.mode === "local_media" ? "本机媒体" : "抖音来源"}</span><code>{evidence.fingerprint}</code></div>)}</div>
        </section>

        {gates.sources ? (
          <section className="review-form">
            <header><ClipboardCheck size={16} /><div><h4>真实模型评测</h4><p>对当前写作结构进行发布前评测，自动记录分数、结论和模型名。</p></div></header>
            {candidate.modelEvaluation ? <div className={`evaluation-result is-${candidate.modelEvaluation.status}`}><strong>{candidate.modelEvaluation.score} 分 · {candidate.modelEvaluation.status === "passed" ? "通过" : "未通过"}</strong><span>{candidate.modelEvaluation.evaluator}</span><p>{candidate.modelEvaluation.summary}</p></div> : null}
            <button type="button" className="primary-command" disabled={evaluating} onClick={() => onRunModelEvaluation(candidate.id)}><CheckCircle2 size={14} />{evaluating ? "模型评测中..." : candidate.modelEvaluation ? "重新运行模型评测" : "运行模型发布评测"}</button>
          </section>
        ) : null}

        {candidate.modelEvaluation?.status === "failed" ? (
          <section className="remediation-form">
            <header><Sparkles size={16} /><div><h4>AI 抽象为通用写作 Skill</h4><p>这条视频只作为写法样本。草稿只保留可迁移的叙事机制，不保留视频所属题材、行业或事件；不会改变原候选，直到你确认应用。</p></div></header>
            {!remediation ? <button type="button" className="secondary-command" disabled={remediating} onClick={() => onGenerateRemediation(candidate.id)}><Sparkles size={14} />{remediating ? "正在抽象通用草稿..." : "抽象为通用写作 Skill"}</button> : null}
            {remediation && remediationDraft ? (
              <div className="remediation-draft">
                <div className="remediation-intent"><ShieldCheck size={15} /><div><strong>保留的写作机制</strong><p>{remediation.preservedIntent}</p><small>由 {remediation.provider} 生成，仅供本机人工复核。</small></div></div>
                <div className="remediation-changes"><strong>本次抽象范围</strong><ul>{remediation.changes.map((change) => <li key={change}>{change}</li>)}</ul></div>
                <button type="button" className="secondary-command remediation-regenerate" disabled={remediating} onClick={() => onGenerateRemediation(candidate.id)}><RotateCcw size={14} />{remediating ? "正在重新抽象..." : "重新生成通用草稿"}</button>
                <div className="remediation-fields">
                  <label>Skill 名称<input aria-label={`${candidate.id} 修复 Skill 名称`} value={remediationDraft.name} onChange={(event) => setRemediationDraft((current) => current ? { ...current, name: event.target.value } : current)} /></label>
                  <label>解决什么问题<textarea aria-label={`${candidate.id} 修复解决什么问题`} rows={3} value={remediationDraft.purpose} onChange={(event) => setRemediationDraft((current) => current ? { ...current, purpose: event.target.value } : current)} /></label>
                  <label>开头<textarea aria-label={`${candidate.id} 修复开头`} rows={3} value={remediationDraft.hook} onChange={(event) => setRemediationDraft((current) => current ? { ...current, hook: event.target.value } : current)} /></label>
                  <label>推进<textarea aria-label={`${candidate.id} 修复推进`} rows={4} value={remediationDraft.progression} onChange={(event) => setRemediationDraft((current) => current ? { ...current, progression: event.target.value } : current)} /></label>
                  <label>收束<textarea aria-label={`${candidate.id} 修复收束`} rows={3} value={remediationDraft.ending} onChange={(event) => setRemediationDraft((current) => current ? { ...current, ending: event.target.value } : current)} /></label>
                  <label>风险边界<textarea aria-label={`${candidate.id} 修复风险边界`} rows={3} value={remediationDraft.riskBoundary} onChange={(event) => setRemediationDraft((current) => current ? { ...current, riskBoundary: event.target.value } : current)} /></label>
                </div>
                <div className="remediation-command"><p>确认后覆盖的是候选结构字段；授权来源保留，旧模型评测和主审记录会失效，并立即按“跨题材写法”标准重新评测。</p><button type="button" className="primary-command" disabled={evaluating || !Object.values(remediationDraft).every((value) => String(value).trim())} onClick={() => onApplyRemediation(candidate.id, { ...remediation, draft: remediationDraft })}><RotateCcw size={14} />确认应用通用 Skill 并重新评测</button></div>
              </div>
            ) : null}
          </section>
        ) : null}

        {gates.model && !gates.human ? (
          <section className="release-form">
            <header><FileOutput size={16} /><div><h4>确认发布 stable Skill</h4><p>系统会生成不可变版本、同步远端变更并推送到已配置的 GitHub 仓库。</p></div></header>
            <label className="review-confirmation"><input type="checkbox" checked={publishConfirmed} onChange={(event) => setPublishConfirmed(event.target.checked)} /><span><strong>我已确认通用 Skill 结构、模型评测和风险边界</strong><small>确认后立即生成并发布 stable Skill。</small></span></label>
            <button type="button" className="primary-command" disabled={!publishConfirmed || publishing} onClick={() => onPublishConfirmed(candidate.id)}><FileOutput size={14} />{publishing ? "正在生成并同步..." : "确认并发布 stable Skill"}</button>
          </section>
        ) : null}

        {gates.human ? <section className="release-form">
          <header><FileOutput size={16} /><div><h4>{candidate.release ? "stable Skill 已发布" : "发布同步待完成"}</h4><p>{candidate.release ? "不可变版本已写入 stable 清单。" : "上次发布已创建本地提交，但远端同步尚未完成。"}</p></div></header>
          {candidate.release ? <div className="release-result"><CheckCircle2 size={15} /><div><strong>{candidate.release.version}</strong><code>{candidate.release.path}</code></div></div> : <button type="button" className="primary-command" disabled={publishing} onClick={() => onRetryExport(candidate.id)}><FileOutput size={14} />{publishing ? "正在同步..." : "重试同步 stable Skill"}</button>}
        </section> : null}
      </div>
    </details>
  )
}

export function LibraryPage({
  candidates,
  notice,
  onRunModelEvaluation,
  onGenerateRemediation,
  onApplyRemediation,
  onPublishConfirmed,
  onRetryExport,
  evaluatingCandidateId,
  remediatingCandidateId,
  remediationDrafts,
  publishingCandidateId,
}: {
  candidates: LocalCandidate[]
  notice: string | null
  onRunModelEvaluation: (candidateId: string) => void
  onGenerateRemediation: (candidateId: string) => void
  onApplyRemediation: (candidateId: string, remediation: StructureRemediation) => void
  onPublishConfirmed: (candidateId: string) => void
  onRetryExport: (candidateId: string) => void
  evaluatingCandidateId: string | null
  remediatingCandidateId: string | null
  remediationDrafts: Record<string, StructureRemediation>
  publishingCandidateId: string | null
}) {
  const [search, setSearch] = useState("")
  const [scope, setScope] = useState<"all" | "stable" | "candidate">("all")
  const stable = useMemo(() => repositorySkillData.skills.filter((skill) => !search || `${skill.name} ${skill.choose_when} ${skill.solves_problems.join(" ")}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [search])
  const local = useMemo(() => candidates.filter((skill) => !search || `${skill.name} ${skill.purpose}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [candidates, search])

  return (
    <section className="library-page">
      <header className="page-title"><div><h1>写作 Skill 库</h1><p>候选自动完成结构评测；只有最终发布需要人工确认，stable 仍来自仓库不可变包。</p></div><div className="stable-version"><CheckCircle2 size={15} /><span>文件完整性</span><strong>{repositorySkillData.version}</strong></div></header>
      {notice ? <div className="inline-notice" role="status"><AlertCircle size={15} />{notice}</div> : null}
      <div className="library-toolbar"><label><Search size={15} /><input aria-label="搜索写作 Skill" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索名称、适用条件或解决问题" /></label><div className="segmented">{[["all", "全部"], ["stable", "稳定版本"], ["candidate", "本机候选"]].map(([value, label]) => <button key={value} type="button" className={scope === value ? "is-active" : ""} onClick={() => setScope(value as typeof scope)}>{label}</button>)}</div></div>
      <div className="library-summary"><div><BookOpen size={16} /><span>稳定能力</span><strong>{repositorySkillData.skills.length}</strong></div><div><FileText size={16} /><span>本机 Skill</span><strong>{candidates.length}</strong></div><p><ShieldCheck size={14} />单条授权真实稿件即可沉淀一个本机 Skill；评测通过后只需一次最终发布确认。</p></div>

      {(scope === "all" || scope === "candidate") ? (
        <section className="skill-section"><header><div><h2>本机 Skill</h2><p>每条经确认稿件会自动建立、自动评测；通过后可直接确认发布 stable。</p></div><span>{local.length}</span></header>
          {local.length ? <div className="skill-asset-list">{local.map((candidate) => <CandidateWorkspace key={candidate.id} candidate={candidate} onRunModelEvaluation={onRunModelEvaluation} onGenerateRemediation={onGenerateRemediation} onApplyRemediation={onApplyRemediation} onPublishConfirmed={onPublishConfirmed} onRetryExport={onRetryExport} evaluating={evaluatingCandidateId === candidate.id} remediating={remediatingCandidateId === candidate.id} remediation={remediationDrafts[candidate.id] ?? null} publishing={publishingCandidateId === candidate.id} />)}</div> : <div className="library-empty"><FileText size={22} /><strong>没有匹配的本机 Skill</strong></div>}
        </section>
      ) : null}

      {(scope === "all" || scope === "stable") ? (
        <section className="skill-section"><header><div><h2>稳定版本</h2><p>文件哈希已校验；每一条稳定能力都有独立的质量记录。</p></div><span>{stable.length}</span></header><div className="skill-asset-list">{stable.map((skill) => (
          <details key={skill.id} className="skill-asset stable"><summary><div className="asset-status"><CheckCircle2 size={15} /><span>stable</span></div><div><h3>{skill.name}</h3><p>{skill.choose_when}</p><small>{skill.account_type} · 质量分 {skill.quality_score} · {skill.source_count} 条沉淀来源</small></div><div className="asset-tags">{skill.hotspot_types.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div><time>{new Date(repositorySkillData.updatedAt).toLocaleDateString("zh-CN")}</time></summary><div className="asset-detail"><section><span>适用边界</span><p>{skill.applicable_scenes.slice(0, 3).join("；")}</p></section><section><span>写作方法</span><p>{skill.writing_method}</p></section><section><span>风险边界</span><p>{skill.risk_boundary}</p></section><code>{skill.reference_file}</code></div></details>
        ))}</div></section>
      ) : null}
    </section>
  )
}
