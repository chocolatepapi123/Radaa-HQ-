import React, { useEffect, useMemo, useState } from 'react';
import { Bug, CheckCircle2, Layers, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { BugSeverity, FeatureStage, PriorityLevel, ProductArea, ProductBug, ProductFeature, UserFeedback } from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  FieldLabel,
  inputClass,
  KpiTile,
  PageHeader,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

const AREAS: ProductArea[] = ['Discovery', 'Social', 'Events', 'Business', 'Experiences'];
const STAGES: FeatureStage[] = ['Backlog', 'Scoping', 'In development', 'Testing', 'Released'];

type ProductTab = 'features' | 'bugs' | 'feedback';

export function ProductPage() {
  const {
    state,
    addFeature,
    updateFeature,
    deleteFeature,
    addBug,
    updateBug,
    deleteBug,
    addFeedback,
    updateFeedback,
    deleteFeedback,
    addTask,
    showToast,
    quickCreate,
    clearQuickCreate,
  } = useGrowth();

  const [tab, setTab] = useState<ProductTab>('features');
  const [areaFilter, setAreaFilter] = useState<'All' | ProductArea>('All');

  // Feature modal
  const [featModal, setFeatModal] = useState<{ open: boolean; editing: ProductFeature | null }>({ open: false, editing: null });
  const [fName, setFName] = useState('');
  const [fArea, setFArea] = useState<ProductArea>('Discovery');
  const [fStage, setFStage] = useState<FeatureStage>('Backlog');
  const [fPrio, setFPrio] = useState<PriorityLevel>('Medium');
  const [fRelease, setFRelease] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fNotes, setFNotes] = useState('');

  // Bug modal
  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [bTitle, setBTitle] = useState('');
  const [bArea, setBArea] = useState<ProductArea>('Discovery');
  const [bSev, setBSev] = useState<BugSeverity>('Medium');
  const [bNotes, setBNotes] = useState('');

  // Feedback modal
  const [fbModalOpen, setFbModalOpen] = useState(false);
  const [fbSource, setFbSource] = useState('Early user');
  const [fbArea, setFbArea] = useState<ProductArea>('Social');
  const [fbPrio, setFbPrio] = useState<PriorityLevel>('Medium');
  const [fbSummary, setFbSummary] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'feature' | 'bug' | 'feedback'; id: string; label: string } | null>(null);

  const openCreateFeature = () => {
    setFName('');
    setFArea('Discovery');
    setFStage('Backlog');
    setFPrio('Medium');
    setFRelease('');
    setFDesc('');
    setFNotes('');
    setFeatModal({ open: true, editing: null });
  };

  useEffect(() => {
    if (quickCreate === 'feature') {
      openCreateFeature();
      clearQuickCreate();
    }
  }, [quickCreate, clearQuickCreate]);

  const openEditFeature = (f: ProductFeature) => {
    setFName(f.name);
    setFArea(f.area);
    setFStage(f.stage);
    setFPrio(f.priority);
    setFRelease(f.targetRelease);
    setFDesc(f.description);
    setFNotes(f.notes);
    setFeatModal({ open: true, editing: f });
  };

  const saveFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim()) return;
    const payload = {
      name: fName.trim(),
      area: fArea,
      stage: fStage,
      priority: fPrio,
      targetRelease: fRelease,
      description: fDesc.trim(),
      notes: fNotes.trim(),
    };
    if (featModal.editing) updateFeature(featModal.editing.id, payload);
    else addFeature(payload);
    setFeatModal({ open: false, editing: null });
  };

  const saveBug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    addBug({ title: bTitle.trim(), area: bArea, severity: bSev, status: 'Open', reportedDate: getTodayISO(), notes: bNotes.trim() });
    setBTitle('');
    setBNotes('');
    setBugModalOpen(false);
  };

  const saveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbSummary.trim()) return;
    addFeedback({ source: fbSource.trim() || 'User', area: fbArea, priority: fbPrio, summary: fbSummary.trim(), status: 'New', date: getTodayISO() });
    setFbSummary('');
    setFbModalOpen(false);
  };

  const createDevTaskForFeature = (f: ProductFeature) => {
    addTask({
      title: `Build: ${f.name}`,
      status: 'Open',
      priority: f.priority,
      dueDate: f.targetRelease || getTodayISO(),
      campaignId: '',
      featureId: f.id,
      contentId: '',
      partnerId: '',
      project: `Product · ${f.area}`,
      subtasks: [],
      notes: f.description,
    });
    showToast(`Linked task created for ${f.name}.`);
  };

  const filteredFeatures = useMemo(
    () => state.productFeatures.filter((f) => areaFilter === 'All' || f.area === areaFilter),
    [state.productFeatures, areaFilter]
  );

  const openBugsCount = state.productBugs.filter((b) => b.status !== 'Resolved').length;
  const releasedCount = state.productFeatures.filter((f) => f.stage === 'Released').length;
  const inDevCount = state.productFeatures.filter((f) => f.stage === 'In development' || f.stage === 'Testing').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product & Technology"
        subtitle="Manage Radaa's Discovery, Social, Events, Business, and Experiences ecosystem, bugs, and user feedback."
        action={
          tab === 'bugs' ? (
            <PrimaryButton onClick={() => setBugModalOpen(true)}>
              <Plus className="w-4 h-4" /> Log bug
            </PrimaryButton>
          ) : tab === 'feedback' ? (
            <PrimaryButton onClick={() => setFbModalOpen(true)}>
              <Plus className="w-4 h-4" /> Add feedback
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={openCreateFeature}>
              <Plus className="w-4 h-4" /> Add feature
            </PrimaryButton>
          )
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiTile label="Total features" value={state.productFeatures.length} icon={<Layers className="w-4 h-4" />} />
        <KpiTile label="In dev / testing" value={inDevCount} tone="accent" icon={<Layers className="w-4 h-4" />} />
        <KpiTile label="Released" value={releasedCount} tone="positive" icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile label="Open bugs" value={openBugsCount} tone={openBugsCount > 0 ? 'danger' : 'neutral'} icon={<Bug className="w-4 h-4" />} />
      </div>

      {/* Tabs + Ecosystem filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl w-fit">
          {(
            [
              { id: 'features', label: 'Roadmap & Backlog' },
              { id: 'bugs', label: `Bugs (${openBugsCount})` },
              { id: 'feedback', label: `Feedback (${state.userFeedback.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'features' && (
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as 'All' | ProductArea)}
            aria-label="Filter by ecosystem area"
            className={`${inputClass} sm:w-48`}
          >
            <option value="All">All product areas</option>
            {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
      </div>

      {tab === 'features' && (
        filteredFeatures.length === 0 ? (
          <EmptyState title="No features in this area" description="Add a concept or roadmap feature to start tracking progress and dev tasks." action={<PrimaryButton onClick={openCreateFeature}>Add feature</PrimaryButton>} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFeatures.map((f) => {
              const linkedTasks = state.tasks.filter((t) => t.featureId === f.id);
              const doneTasks = linkedTasks.filter((t) => t.status === 'Completed').length;
              const pct = linkedTasks.length > 0 ? Math.round((doneTasks / linkedTasks.length) * 100) : f.stage === 'Released' ? 100 : f.stage === 'Testing' ? 80 : f.stage === 'In development' ? 45 : 0;

              return (
                <article key={f.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs flex flex-wrap items-center gap-x-1.5 text-[#626975]">
                        <span className="font-semibold text-[var(--brand-accent)]">{f.area}</span>
                        <span aria-hidden="true">·</span>
                        <span>{f.priority} priority</span>
                        {f.targetRelease && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">Target {formatShortDate(f.targetRelease)}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#0C0D0F] mt-1 leading-snug">{f.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'feature', id: f.id, label: f.name })}
                      aria-label={`Delete ${f.name}`}
                      className="p-1.5 text-[#626975] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm text-[#3F444D] leading-relaxed">{f.description}</p>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-[#626975]">
                      <span>{linkedTasks.length > 0 ? `${doneTasks}/${linkedTasks.length} linked tasks done` : 'Stage progress'}</span>
                      <span className="font-mono-num font-semibold text-[#0C0D0F]">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} max={100} />
                  </div>

                  <div className="mt-auto pt-3 border-t border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={f.stage}
                      onChange={(e) => updateFeature(f.id, { stage: e.target.value as FeatureStage })}
                      aria-label={`Stage for ${f.name}`}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#D4D8DF] bg-[#F8F9FA] text-xs font-semibold text-[#0C0D0F] cursor-pointer"
                    >
                      {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => createDevTaskForFeature(f)}
                        className="text-xs font-semibold text-[#0C0D0F] hover:text-[var(--brand-accent)] cursor-pointer whitespace-nowrap"
                      >
                        + Dev task
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditFeature(f)}
                        className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {tab === 'bugs' && (
        state.productBugs.length === 0 ? (
          <EmptyState title="No bugs logged" description="Track any app issues, crashes, or UI glitches discovered by you or early testers." action={<PrimaryButton onClick={() => setBugModalOpen(true)}>Log first bug</PrimaryButton>} />
        ) : (
          <div className="bg-white border border-[#E3E6EB] rounded-xl divide-y divide-[#ECEEF2]">
            {state.productBugs.map((bug) => (
              <div key={bug.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs flex items-center gap-2 text-[#626975]">
                    <StatusText label={bug.severity} tone={bug.severity === 'Critical' || bug.severity === 'High' ? 'danger' : 'warning'} />
                    <span aria-hidden="true">·</span>
                    <span>{bug.area}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{bug.reportedDate}</span>
                  </div>
                  <div className="text-sm font-bold text-[#0C0D0F] mt-0.5">{bug.title}</div>
                  {bug.notes && <p className="text-xs text-[#3F444D] mt-1">{bug.notes}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={bug.status}
                    onChange={(e) => updateBug(bug.id, { status: e.target.value as ProductBug['status'] })}
                    className="min-h-[36px] px-2.5 rounded-lg border border-[#D4D8DF] bg-[#F8F9FA] text-xs font-semibold"
                  >
                    <option value="Open">Open</option>
                    <option value="Investigating">Investigating</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                  <button type="button" onClick={() => setDeleteTarget({ type: 'bug', id: bug.id, label: bug.title })} className="p-2 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'feedback' && (
        state.userFeedback.length === 0 ? (
          <EmptyState title="No user feedback logged yet" description="Capture notes from DMs, WhatsApp chats, and early user interviews to guide your roadmap." action={<PrimaryButton onClick={() => setFbModalOpen(true)}>Add feedback</PrimaryButton>} />
        ) : (
          <div className="bg-white border border-[#E3E6EB] rounded-xl divide-y divide-[#ECEEF2]">
            {state.userFeedback.map((fb) => (
              <div key={fb.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#F2F4F7] text-[#3F444D] flex items-center justify-center shrink-0 mt-0.5"><MessageSquare className="w-4 h-4" /></div>
                  <div>
                    <div className="text-xs text-[#626975]">{fb.source} · {fb.area} · {fb.priority} priority</div>
                    <div className="text-sm font-medium text-[#0C0D0F] mt-0.5">{fb.summary}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={fb.status}
                    onChange={(e) => updateFeedback(fb.id, { status: e.target.value as UserFeedback['status'] })}
                    className="min-h-[36px] px-2.5 rounded-lg border border-[#D4D8DF] bg-[#F8F9FA] text-xs font-semibold"
                  >
                    <option value="New">New</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Planned">Planned</option>
                    <option value="Done">Done</option>
                  </select>
                  <button type="button" onClick={() => setDeleteTarget({ type: 'feedback', id: fb.id, label: fb.summary })} className="p-2 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Modals */}
      <Modal open={featModal.open} onClose={() => setFeatModal({ open: false, editing: null })} title={featModal.editing ? 'Edit product feature' : 'Add product feature'} footer={<><SecondaryButton onClick={() => setFeatModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="feat-form">Save</PrimaryButton></>}>
        <form id="feat-form" onSubmit={saveFeature} className="space-y-4">
          <div><FieldLabel htmlFor="f-name" required>Feature name</FieldLabel><input id="f-name" value={fName} onChange={(e) => setFName(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div><FieldLabel htmlFor="f-area">Area</FieldLabel><select id="f-area" value={fArea} onChange={(e) => setFArea(e.target.value as ProductArea)} className={inputClass}>{AREAS.map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
            <div><FieldLabel htmlFor="f-stage">Stage</FieldLabel><select id="f-stage" value={fStage} onChange={(e) => setFStage(e.target.value as FeatureStage)} className={inputClass}>{STAGES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><FieldLabel htmlFor="f-prio">Priority</FieldLabel><select id="f-prio" value={fPrio} onChange={(e) => setFPrio(e.target.value as PriorityLevel)} className={inputClass}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
          </div>
          <div><FieldLabel htmlFor="f-rel">Target release date</FieldLabel><input id="f-rel" type="date" value={fRelease} onChange={(e) => setFRelease(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="f-desc">Description</FieldLabel><textarea id="f-desc" value={fDesc} onChange={(e) => setFDesc(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="f-notes">Notes</FieldLabel><textarea id="f-notes" value={fNotes} onChange={(e) => setFNotes(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <Modal open={bugModalOpen} onClose={() => setBugModalOpen(false)} title="Log bug" maxWidth="md" footer={<><SecondaryButton onClick={() => setBugModalOpen(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="bug-form">Log bug</PrimaryButton></>}>
        <form id="bug-form" onSubmit={saveBug} className="space-y-4">
          <div><FieldLabel htmlFor="b-title" required>Bug summary</FieldLabel><input id="b-title" value={bTitle} onChange={(e) => setBTitle(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="b-area">Area</FieldLabel><select id="b-area" value={bArea} onChange={(e) => setBArea(e.target.value as ProductArea)} className={inputClass}>{AREAS.map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
            <div><FieldLabel htmlFor="b-sev">Severity</FieldLabel><select id="b-sev" value={bSev} onChange={(e) => setBSev(e.target.value as BugSeverity)} className={inputClass}><option value="Critical">Critical</option><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
          </div>
          <div><FieldLabel htmlFor="b-notes">Steps / notes</FieldLabel><textarea id="b-notes" value={bNotes} onChange={(e) => setBNotes(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <Modal open={fbModalOpen} onClose={() => setFbModalOpen(false)} title="Add user feedback" maxWidth="md" footer={<><SecondaryButton onClick={() => setFbModalOpen(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="fb-form">Save feedback</PrimaryButton></>}>
        <form id="fb-form" onSubmit={saveFeedback} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="fb-src">Source</FieldLabel><input id="fb-src" value={fbSource} onChange={(e) => setFbSource(e.target.value)} placeholder="DM, WhatsApp, User test" className={inputClass} /></div>
            <div><FieldLabel htmlFor="fb-area">Area</FieldLabel><select id="fb-area" value={fbArea} onChange={(e) => setFbArea(e.target.value as ProductArea)} className={inputClass}>{AREAS.map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
          </div>
          <div><FieldLabel htmlFor="fb-prio">Priority</FieldLabel><select id="fb-prio" value={fbPrio} onChange={(e) => setFbPrio(e.target.value as PriorityLevel)} className={inputClass}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
          <div><FieldLabel htmlFor="fb-sum" required>Feedback</FieldLabel><textarea id="fb-sum" value={fbSummary} onChange={(e) => setFbSummary(e.target.value)} className={textareaClass} required /></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'feature') deleteFeature(deleteTarget.id);
          if (deleteTarget.type === 'bug') deleteBug(deleteTarget.id);
          if (deleteTarget.type === 'feedback') deleteFeedback(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete record?"
        description={`Remove "${deleteTarget?.label ?? ''}" from Product & Technology?`}
      />
    </div>
  );
}
