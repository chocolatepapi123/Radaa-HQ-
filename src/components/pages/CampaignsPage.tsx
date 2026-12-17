import React, { useState } from 'react';
import { Archive, Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { AttachmentRef, Campaign, CampaignStatus, Platform } from '../../types/growth';
import { computeSprintProgress, formatShortDate, getTodayISO } from '../../utils/dates';
import { AttachmentField, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

const ALL_PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook', 'WhatsApp', 'YouTube', 'X', 'Google Search', 'Other'];
const STATUSES: CampaignStatus[] = ['Planned', 'Active', 'Paused', 'Completed', 'Archived'];

export function CampaignsPage() {
  const { state, addCampaign, updateCampaign, deleteCampaign, addTask, navigate } = useGrowth();

  const [tab, setTab] = useState<'all' | 'signature' | 'archived'>('all');
  const [workspaceCamp, setWorkspaceCamp] = useState<Campaign | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);

  const [name, setName] = useState('');
  const [isSignature, setIsSignature] = useState(false);
  const [objective, setObjective] = useState('');
  const [concept, setConcept] = useState('');
  const [coreMessage, setCoreMessage] = useState('');
  const [targetMetrics, setTargetMetrics] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [platforms, setPlatforms] = useState<Platform[]>(['Instagram', 'TikTok']);
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState(getTodayISO());
  const [budget, setBudget] = useState('0');
  const [status, setStatus] = useState<CampaignStatus>('Planned');
  const [projectId, setProjectId] = useState('');
  const [goalsText, setGoalsText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [marketingPlan, setMarketingPlan] = useState('');
  const [creativeDirection, setCreativeDirection] = useState('');
  const [mixText, setMixText] = useState('Discovery:40\nRelatable / Social:30\nProduct Education:20\nPromotional:10');
  const [perfNotes, setPerfNotes] = useState('');
  const [resultsSummary, setResultsSummary] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setIsSignature(tab === 'signature');
    setObjective('');
    setConcept('');
    setCoreMessage('');
    setTargetMetrics('');
    setDescription('');
    setAudience('');
    setPlatforms(['Instagram', 'TikTok', 'X']);
    setStartDate(getTodayISO());
    setEndDate(getTodayISO());
    setBudget('0');
    setStatus('Planned');
    setProjectId('');
    setGoalsText('');
    setDeliverablesText('');
    setMarketingPlan('');
    setCreativeDirection('');
    setMixText('Discovery:40\nRelatable / Social:30\nProduct Education:20\nPromotional:10');
    setPerfNotes('');
    setResultsSummary('');
    setLessonsLearned('');
    setAttachments([]);
    setModalOpen(true);
  };

  const openEdit = (camp: Campaign) => {
    setEditing(camp);
    setName(camp.name);
    setIsSignature(Boolean(camp.isSignature));
    setObjective(camp.objective);
    setConcept(camp.concept || '');
    setCoreMessage(camp.coreMessage || '');
    setTargetMetrics(camp.targetMetrics || '');
    setDescription(camp.description);
    setAudience(camp.targetAudience);
    setPlatforms(camp.platforms);
    setStartDate(camp.startDate);
    setEndDate(camp.endDate);
    setBudget(String(camp.budget));
    setStatus(camp.status);
    setProjectId(camp.projectId || '');
    setGoalsText(camp.goals.join('\n'));
    setDeliverablesText((camp.deliverables || []).join('\n'));
    setMarketingPlan(camp.marketingPlan || '');
    setCreativeDirection(camp.creativeDirection || '');
    setMixText(camp.contentMix.map((m) => `${m.label}:${m.percentage}`).join('\n'));
    setPerfNotes(camp.performanceNotes);
    setResultsSummary(camp.resultsSummary || '');
    setLessonsLearned(camp.lessonsLearned || '');
    setAttachments(camp.attachments ?? []);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      isSignature,
      objective: objective.trim(),
      concept: concept.trim(),
      coreMessage: coreMessage.trim(),
      targetMetrics: targetMetrics.trim(),
      description: description.trim(),
      targetAudience: audience.trim(),
      platforms: platforms.length > 0 ? platforms : (['Instagram'] as Platform[]),
      startDate,
      endDate,
      budget: Math.max(0, Number(budget) || 0),
      status,
      projectId,
      goals: goalsText.split('\n').map((s) => s.trim()).filter(Boolean),
      deliverables: deliverablesText.split('\n').map((s) => s.trim()).filter(Boolean),
      marketingPlan: marketingPlan.trim(),
      creativeDirection: creativeDirection.trim(),
      partnerIds: editing?.partnerIds ?? [],
      contentMix: mixText
        .split('\n')
        .map((line) => {
          const [label, pctStr] = line.split(':');
          return { label: (label ?? '').trim(), percentage: Math.max(0, Number((pctStr ?? '0').trim()) || 0) };
        })
        .filter((m) => m.label.length > 0),
      performanceNotes: perfNotes.trim(),
      resultsSummary: resultsSummary.trim(),
      lessonsLearned: lessonsLearned.trim(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    if (editing) updateCampaign(editing.id, payload);
    else addCampaign(payload);
    setModalOpen(false);
  };

  const visibleCampaigns = state.campaigns.filter((c) => {
    if (tab === 'archived') return c.status === 'Archived';
    if (tab === 'signature') return c.status !== 'Archived' && c.isSignature;
    return c.status !== 'Archived';
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Campaigns & Signature Experiences"
        subtitle="Manage growth sprints and planned signature initiatives. Signature concepts are future opportunities — not claims they have already occurred."
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="w-4 h-4" />
            New campaign
          </PrimaryButton>
        }
      />

      <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
        <button type="button" onClick={() => setTab('all')} className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'all' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D]'}`}>
          All active ({state.campaigns.filter((c) => c.status !== 'Archived').length})
        </button>
        <button type="button" onClick={() => setTab('signature')} className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'signature' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D]'}`}>
          Signature ({state.campaigns.filter((c) => c.status !== 'Archived' && c.isSignature).length})
        </button>
        <button type="button" onClick={() => setTab('archived')} className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'archived' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D]'}`}>
          Archived ({state.campaigns.filter((c) => c.status === 'Archived').length})
        </button>
      </div>

      {visibleCampaigns.length === 0 ? (
        <EmptyState title="No campaigns in this view" description="Create a new sprint or signature initiative to link tasks, content, partners, and expenses." action={<PrimaryButton onClick={openCreate}>Create campaign</PrimaryButton>} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleCampaigns.map((camp) => {
            const linkedContent = state.content.filter((c) => c.campaignId === camp.id);
            const linkedTasks = state.tasks.filter((t) => t.campaignId === camp.id);
            const doneTasks = linkedTasks.filter((t) => t.status === 'Completed').length;
            const taskPct = linkedTasks.length > 0 ? Math.round((doneTasks / linkedTasks.length) * 100) : 0;
            const campExpenses = state.expenses.filter((e) => e.campaignId === camp.id).reduce((s, e) => s + e.amount, 0);
            const linkedPartners = state.partnerships.filter((p) => p.campaignId === camp.id || camp.partnerIds.includes(p.id));
            const sprint = camp.startDate && camp.endDate ? computeSprintProgress(camp.startDate, camp.endDate) : null;

            return (
              <article key={camp.id} className="bg-white border border-[#E3E6EB] rounded-xl p-5 flex flex-col gap-3.5 shadow-[0_1px_2px_rgba(12,13,15,0.03)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs flex flex-wrap items-center gap-x-2 text-[#626975]">
                      <StatusText label={camp.isSignature ? `Signature · ${camp.status}` : camp.status} tone={camp.status === 'Active' ? 'positive' : camp.isSignature ? 'accent' : 'neutral'} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{formatShortDate(camp.startDate)} – {formatShortDate(camp.endDate)}</span>
                    </div>
                    <h2 className="text-lg font-bold text-[#0C0D0F] mt-1 leading-snug">{camp.name}</h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(camp)} aria-label={`Edit ${camp.name}`} className="p-1.5 text-[#626975] hover:text-[#0C0D0F] rounded-md cursor-pointer"><Edit3 className="w-4 h-4" /></button>
                    <button type="button" onClick={() => updateCampaign(camp.id, { status: camp.status === 'Archived' ? 'Planned' : 'Archived' })} title="Archive / Restore" className="p-1.5 text-[#626975] hover:text-[#0C0D0F] rounded-md cursor-pointer"><Archive className="w-4 h-4" /></button>
                    <button type="button" onClick={() => setDeleteTarget(camp)} aria-label={`Delete ${camp.name}`} className="p-1.5 text-[#626975] hover:text-red-700 rounded-md cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>

                <p className="text-sm text-[#3F444D] leading-relaxed line-clamp-2">{camp.objective}</p>
                <AttachmentStrip attachments={camp.attachments} maxVisible={3} />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-[#F8F9FA] rounded-lg p-3">
                  <div>
                    <div className="text-[#626975]">Content</div>
                    <div className="font-mono-num font-bold text-[#0C0D0F]">{linkedContent.length}</div>
                  </div>
                  <div>
                    <div className="text-[#626975]">Tasks</div>
                    <div className="font-mono-num font-bold text-[#0C0D0F]">{doneTasks}/{linkedTasks.length}</div>
                  </div>
                  <div>
                    <div className="text-[#626975]">Partners</div>
                    <div className="font-mono-num font-bold text-[#0C0D0F]">{linkedPartners.length}</div>
                  </div>
                  <div>
                    <div className="text-[#626975]">Spend</div>
                    <div className="font-mono-num font-bold text-[#0C0D0F]">KES {campExpenses.toLocaleString()}</div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#626975]">
                    <span>{linkedTasks.length > 0 ? 'Task completion' : sprint ? 'Timeline' : 'Status'}</span>
                    <span className="font-mono-num">{linkedTasks.length > 0 ? `${taskPct}%` : sprint ? `${sprint.percent}%` : 'Planned'}</span>
                  </div>
                  <ProgressBar value={linkedTasks.length > 0 ? taskPct : sprint?.percent ?? 0} max={100} />
                </div>

                <div className="mt-auto pt-3 border-t border-[#ECEEF2] flex items-center justify-between gap-2">
                  <span className="text-xs text-[#626975] truncate">{camp.platforms.join(' · ')}</span>
                  <button
                    type="button"
                    onClick={() => setWorkspaceCamp(camp)}
                    className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    Open workspace <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Campaign Connected Workspace Modal */}
      {workspaceCamp && (() => {
        const live = state.campaigns.find((c) => c.id === workspaceCamp.id) ?? workspaceCamp;
        const linkedContent = state.content.filter((c) => c.campaignId === live.id);
        const linkedTasks = state.tasks.filter((t) => t.campaignId === live.id);
        const linkedPartners = state.partnerships.filter((p) => p.campaignId === live.id || live.partnerIds.includes(p.id));
        const linkedExpenses = state.expenses.filter((e) => e.campaignId === live.id);
        const totalSpend = linkedExpenses.reduce((s, e) => s + e.amount, 0);

        return (
          <Modal
            open={true}
            onClose={() => setWorkspaceCamp(null)}
            title={live.name}
            subtitle={`${live.isSignature ? 'Signature Initiative · ' : ''}${formatShortDate(live.startDate)} – ${formatShortDate(live.endDate)} · Budget KES ${live.budget.toLocaleString()} (Spent: KES ${totalSpend.toLocaleString()})`}
            maxWidth="xl"
            footer={
              <>
                <SecondaryButton onClick={() => { setWorkspaceCamp(null); openEdit(live); }}>Edit details</SecondaryButton>
                <PrimaryButton onClick={() => setWorkspaceCamp(null)}>Done</PrimaryButton>
              </>
            }
          >
            <div className="space-y-5">
              <div>
                <div className="text-xs font-bold text-[#0C0D0F] mb-1">Objective</div>
                <p className="text-sm text-[#3F444D] leading-relaxed">{live.objective}</p>
              </div>

              {live.concept && (
                <div>
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1">Concept</div>
                  <p className="text-sm text-[#3F444D] leading-relaxed">{live.concept}</p>
                </div>
              )}

              {live.coreMessage && (
                <div>
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1">Core message</div>
                  <p className="text-sm text-[#3F444D] leading-relaxed">{live.coreMessage}</p>
                </div>
              )}

              {live.targetMetrics && (
                <div>
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1">Target metrics</div>
                  <p className="text-sm text-[#3F444D] leading-relaxed">{live.targetMetrics}</p>
                </div>
              )}

              {live.marketingPlan && (
                <div>
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1">Marketing plan</div>
                  <p className="text-sm text-[#3F444D] leading-relaxed">{live.marketingPlan}</p>
                </div>
              )}

              {live.creativeDirection && (
                <div>
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1">Creative direction</div>
                  <p className="text-sm text-[#3F444D] leading-relaxed">{live.creativeDirection}</p>
                </div>
              )}

              {live.deliverables.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1.5">Deliverables</div>
                  <ul className="list-disc list-inside text-xs text-[#3F444D] space-y-1">
                    {live.deliverables.map((d, i) => <li key={i}>{d}</li>)}
                  </ul>
                </div>
              )}

              <div className="pt-3 border-t border-[#ECEEF2] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-[#0C0D0F]">Linked tasks ({linkedTasks.length})</div>
                  <button
                    type="button"
                    onClick={() => addTask({ title: `Plan deliverable for ${live.name}`, status: 'Not started', priority: 'Medium', dueDate: live.startDate || getTodayISO(), campaignId: live.id, featureId: '', contentId: '', partnerId: '', projectId: live.projectId || '', department: 'Growth & Marketing', project: live.name, subtasks: [], notes: '' })}
                    className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
                  >
                    + Quick task
                  </button>
                </div>
                {linkedTasks.length === 0 ? <p className="text-xs text-[#626975]">No tasks linked yet.</p> : (
                  <div className="divide-y divide-[#ECEEF2] text-xs">
                    {linkedTasks.slice(0, 6).map((t) => (
                      <div key={t.id} className="py-1.5 flex justify-between gap-2">
                        <span className={t.status === 'Completed' ? 'line-through text-[#626975]' : 'text-[#0C0D0F]'}>{t.title}</span>
                        <span className="font-mono-num text-[#626975] shrink-0">{t.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#ECEEF2]">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-xs font-bold text-[#0C0D0F]">Linked content ({linkedContent.length})</div>
                    <button type="button" onClick={() => { setWorkspaceCamp(null); navigate('content'); }} className="text-[11px] font-semibold text-[var(--brand-accent)] cursor-pointer">Open studio</button>
                  </div>
                  {linkedContent.length === 0 ? <p className="text-xs text-[#626975]">No posts assigned yet.</p> : (
                    <ul className="space-y-1 text-xs text-[#3F444D]">
                      {linkedContent.slice(0, 5).map((c) => <li key={c.id} className="truncate">• {c.title} ({c.status})</li>)}
                    </ul>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-xs font-bold text-[#0C0D0F]">Partners ({linkedPartners.length})</div>
                    <button type="button" onClick={() => { setWorkspaceCamp(null); navigate('partnerships'); }} className="text-[11px] font-semibold text-[var(--brand-accent)] cursor-pointer">Open CRM</button>
                  </div>
                  {linkedPartners.length === 0 ? <p className="text-xs text-[#626975]">No partners linked yet.</p> : (
                    <ul className="space-y-1 text-xs text-[#3F444D]">
                      {linkedPartners.map((p) => <li key={p.id} className="truncate">• {p.organization} ({p.stage})</li>)}
                    </ul>
                  )}
                </div>
              </div>

              {(live.resultsSummary || live.performanceNotes || live.lessonsLearned) && (
                <div className="bg-[#F8F9FA] rounded-lg p-3 text-xs text-[#3F444D] space-y-1">
                  {live.resultsSummary && <div><strong className="text-[#0C0D0F]">Results:</strong> {live.resultsSummary}</div>}
                  {live.lessonsLearned && <div><strong className="text-[#0C0D0F]">Lessons learned:</strong> {live.lessonsLearned}</div>}
                  {live.performanceNotes && <div><strong className="text-[#0C0D0F]">Notes:</strong> {live.performanceNotes}</div>}
                </div>
              )}

              {live.attachments && live.attachments.length > 0 && (
                <div className="pt-2 border-t border-[#ECEEF2]">
                  <div className="text-xs font-bold text-[#0C0D0F] mb-1.5">Campaign media &amp; assets ({live.attachments.length})</div>
                  <AttachmentStrip attachments={live.attachments} maxVisible={8} />
                </div>
              )}
            </div>
          </Modal>
        );
      })()}

      {/* Edit / Create Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit campaign' : 'Create campaign'} maxWidth="xl" footer={<><SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="camp-form">Save</PrimaryButton></>}>
        <form id="camp-form" onSubmit={handleSave} className="space-y-4">
          <div><FieldLabel htmlFor="cp-n" required>Campaign name</FieldLabel><input id="cp-n" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required /></div>
          <ExpandableDetails
            key={editing?.id ?? (modalOpen ? 'new-camp' : 'closed-camp')}
            label="Add details"
            hint="Status, dates, objective, platforms & brief"
            defaultOpen={Boolean(editing)}
          >
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0C0D0F] cursor-pointer">
              <input type="checkbox" checked={isSignature} onChange={(e) => setIsSignature(e.target.checked)} className="w-4 h-4 accent-[var(--brand-accent)]" />
              Mark as signature experience / flagship initiative
            </label>
            <div><FieldLabel htmlFor="cp-o">Objective</FieldLabel><textarea id="cp-o" value={objective} onChange={(e) => setObjective(e.target.value)} className={textareaClass} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="cp-con">Concept / theme</FieldLabel><input id="cp-con" value={concept} onChange={(e) => setConcept(e.target.value)} className={inputClass} /></div>
              <div>
                <FieldLabel htmlFor="cp-proj">Linked project</FieldLabel>
                <select id="cp-proj" value={projectId} onChange={(e) => setProjectId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="cp-msg">Core message</FieldLabel><input id="cp-msg" value={coreMessage} onChange={(e) => setCoreMessage(e.target.value)} className={inputClass} placeholder="e.g. Your City, Your Move." /></div>
              <div><FieldLabel htmlFor="cp-tmet">Target metrics</FieldLabel><input id="cp-tmet" value={targetMetrics} onChange={(e) => setTargetMetrics(e.target.value)} className={inputClass} placeholder="e.g. 50+ registrations · 100 IG" /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><FieldLabel htmlFor="cp-s">Start</FieldLabel><input id="cp-s" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="cp-e">End</FieldLabel><input id="cp-e" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="cp-b">Budget (KES)</FieldLabel><input id="cp-b" type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="cp-st">Status</FieldLabel><select id="cp-st" value={status} onChange={(e) => setStatus(e.target.value as CampaignStatus)} className={inputClass}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div>
              <FieldLabel>Platforms</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {ALL_PLATFORMS.map((p) => (
                  <button key={p} type="button" onClick={() => setPlatforms((prev) => prev.includes(p) ? prev.filter((i) => i !== p) : [...prev, p])} className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${platforms.includes(p) ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]' : 'border-[#D4D8DF] text-[#3F444D]'}`}>{p}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="cp-mp">Marketing plan</FieldLabel><textarea id="cp-mp" value={marketingPlan} onChange={(e) => setMarketingPlan(e.target.value)} className={textareaClass} /></div>
              <div><FieldLabel htmlFor="cp-cd">Creative direction</FieldLabel><textarea id="cp-cd" value={creativeDirection} onChange={(e) => setCreativeDirection(e.target.value)} className={textareaClass} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="cp-del">Deliverables (one per line)</FieldLabel><textarea id="cp-del" value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} className={textareaClass} /></div>
              <div><FieldLabel htmlFor="cp-g">Goals (one per line)</FieldLabel><textarea id="cp-g" value={goalsText} onChange={(e) => setGoalsText(e.target.value)} className={textareaClass} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="cp-res">Results summary</FieldLabel><textarea id="cp-res" value={resultsSummary} onChange={(e) => setResultsSummary(e.target.value)} className={textareaClass} /></div>
              <div><FieldLabel htmlFor="cp-ll">Lessons learned</FieldLabel><textarea id="cp-ll" value={lessonsLearned} onChange={(e) => setLessonsLearned(e.target.value)} className={textareaClass} /></div>
            </div>
            <div><FieldLabel htmlFor="cp-notes">Notes</FieldLabel><textarea id="cp-notes" value={perfNotes} onChange={(e) => setPerfNotes(e.target.value)} className={textareaClass} /></div>
            <AttachmentField
              label="Campaign flyers, decks & visuals"
              value={attachments}
              onChange={setAttachments}
              category="Campaigns"
            />
          </ExpandableDetails>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) deleteCampaign(deleteTarget.id); setDeleteTarget(null); }} title="Delete campaign?" description={`"${deleteTarget?.name ?? ''}" will be removed. Linked records will stay safe.`} />
    </div>
  );
}
