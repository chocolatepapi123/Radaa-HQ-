import React, { useMemo, useState } from 'react';
import { Archive, Check, CheckSquare, Edit3, ExternalLink, FileText, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { WEEKLY_REVIEW_QUESTIONS } from '../../data/executionSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { AttachmentRef, DecisionLogItem, FounderNote, NoteCategory, PeriodicReview } from '../../types/growth';
import { formatRelativeTimestamp, formatShortDate, getTodayISO, isOverdue } from '../../utils/dates';
import { AttachmentField, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

const NOTE_CATEGORIES: NoteCategory[] = [
  'Meeting note',
  'Strategy note',
  'Strategic question',
  'Lesson learned',
  'Parking lot',
  'Marketing idea',
  'Product growth',
  'Campaign concept',
  'Partnership',
  'Event concept',
  'Experiment',
  'Founder note',
];

type WorkspaceTab = 'cadence' | 'notes' | 'decisions' | 'reviews' | 'links';

export function NotesPage() {
  const {
    state,
    addNote,
    updateNote,
    deleteNote,
    convertNoteToTask,
    convertNoteToContent,
    addDecision,
    updateDecision,
    deleteDecision,
    addReview,
    deleteReview,
    addLink,
    deleteLink,
    updateFounderRoutine,
    toggleTaskComplete,
  } = useGrowth();

  const [tab, setTab] = useState<WorkspaceTab>('cadence');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | NoteCategory>('All');
  const [showArchived, setShowArchived] = useState(false);

  // Note modal
  const [noteModal, setNoteModal] = useState<{ open: boolean; editing: FounderNote | null }>({ open: false, editing: null });
  const [nTitle, setNTitle] = useState('');
  const [nCat, setNCat] = useState<NoteCategory>('Founder note');
  const [nBody, setNBody] = useState('');
  const [nPinned, setNPinned] = useState(false);
  const [nAttachments, setNAttachments] = useState<AttachmentRef[]>([]);

  // Decision modal
  const [decModal, setDecModal] = useState(false);
  const [dTitle, setDTitle] = useState('');
  const [dContext, setDContext] = useState('');
  const [dDecision, setDDecision] = useState('');
  const [dImpact, setDImpact] = useState<DecisionLogItem['impact']>('High');

  // Review modal
  const [revModal, setRevModal] = useState(false);
  const [rvType, setRvType] = useState<PeriodicReview['periodType']>('Weekly');
  const [rvLabel, setRvLabel] = useState('');
  const [rvWins, setRvWins] = useState('');
  const [rvBlockers, setRvBlockers] = useState('');
  const [rvNext, setRvNext] = useState('');
  const [rvChecklist, setRvChecklist] = useState<Record<string, string>>({});

  // Link modal
  const [linkModal, setLinkModal] = useState(false);
  const [lkLabel, setLkLabel] = useState('');
  const [lkUrl, setLkUrl] = useState('https://');
  const [lkCat, setLkCat] = useState('Product');
  const [lkNotes, setLkNotes] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'note' | 'decision' | 'review' | 'link'; id: string; label: string } | null>(null);

  const openNoteCreate = () => {
    setNTitle('');
    setNCat('Founder note');
    setNBody('');
    setNPinned(false);
    setNAttachments([]);
    setNoteModal({ open: true, editing: null });
  };

  const openNoteEdit = (n: FounderNote) => {
    setNTitle(n.title);
    setNCat(n.category);
    setNBody(n.body);
    setNPinned(n.pinned);
    setNAttachments(n.attachments ?? []);
    setNoteModal({ open: true, editing: n });
  };

  const saveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = nTitle.trim();
    const cleanBody = nBody.trim();
    if (!cleanTitle && !cleanBody && nAttachments.length === 0) return;
    const derivedTitle =
      cleanTitle ||
      (cleanBody ? cleanBody.split('\n')[0].slice(0, 64) : nAttachments[0]?.name ?? 'Untitled note');
    const payload = {
      title: derivedTitle,
      category: nCat,
      body: cleanBody,
      attachments: nAttachments.length > 0 ? nAttachments : undefined,
      pinned: nPinned,
      archived: noteModal.editing?.archived ?? false,
    };
    if (noteModal.editing) updateNote(noteModal.editing.id, payload);
    else addNote(payload);
    setNoteModal({ open: false, editing: null });
  };

  const saveDecision = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = dTitle.trim();
    if (!cleanTitle) return;
    addDecision({
      date: getTodayISO(),
      title: cleanTitle,
      context: dContext.trim(),
      decision: dDecision.trim() || cleanTitle,
      impact: dImpact,
      status: 'Decided',
    });
    setDTitle('');
    setDContext('');
    setDDecision('');
    setDecModal(false);
  };

  const saveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rvLabel.trim()) return;
    const cleanedChecklist: Record<string, string> = {};
    Object.entries(rvChecklist).forEach(([k, v]) => {
      if (v.trim()) cleanedChecklist[k] = v.trim();
    });
    addReview({
      periodType: rvType,
      periodLabel: rvLabel.trim(),
      wins: rvWins.trim(),
      blockers: rvBlockers.trim(),
      nextPriorities: rvNext.trim(),
      checklist: Object.keys(cleanedChecklist).length > 0 ? cleanedChecklist : undefined,
    });
    setRvLabel('');
    setRvWins('');
    setRvBlockers('');
    setRvNext('');
    setRvChecklist({});
    setRevModal(false);
  };

  const saveLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lkLabel.trim() || !lkUrl.trim()) return;
    const safeUrl = /^https?:\/\//i.test(lkUrl.trim()) ? lkUrl.trim() : `https://${lkUrl.trim()}`;
    addLink({ label: lkLabel.trim(), url: safeUrl, category: lkCat.trim() || 'Reference', notes: lkNotes.trim() });
    setLkLabel('');
    setLkUrl('https://');
    setLkNotes('');
    setLinkModal(false);
  };

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.notes]
      .filter((n) => {
        if (Boolean(n.archived) !== showArchived) return false;
        if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
        if (q && !`${n.title} ${n.body} ${n.category}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.updatedAt.localeCompare(a.updatedAt)));
  }, [state.notes, search, categoryFilter, showArchived]);

  const routine = state.founderRoutine ?? {
    todayDate: getTodayISO(),
    topThreePriorities: ['', '', ''],
    quickBlockers: '',
    dailyNotes: '',
    weeklyChecklist: [],
    monthlyChecklist: [],
    updatedAt: '',
  };

  const todayIso = getTodayISO();
  const focusTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled')
        .sort((a, b) => {
          const aDue = a.dueDate <= todayIso ? 0 : 1;
          const bDue = b.dueDate <= todayIso ? 0 : 1;
          if (aDue !== bDue) return aDue - bDue;
          return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
        })
        .slice(0, 6),
    [state.tasks, todayIso]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Founder Workspace & Decisions"
        subtitle="Daily founder cadence, 13-point weekly growth review, notes, decision log, and key links."
        action={
          tab === 'decisions' ? (
            <PrimaryButton onClick={() => setDecModal(true)}><Plus className="w-4 h-4" /> Log decision</PrimaryButton>
          ) : tab === 'reviews' ? (
            <PrimaryButton onClick={() => setRevModal(true)}><Plus className="w-4 h-4" /> New review</PrimaryButton>
          ) : tab === 'links' ? (
            <PrimaryButton onClick={() => setLinkModal(true)}><Plus className="w-4 h-4" /> Add link</PrimaryButton>
          ) : tab === 'cadence' ? (
            <PrimaryButton onClick={() => { setTab('reviews'); setRevModal(true); }}><Plus className="w-4 h-4" /> Weekly Review</PrimaryButton>
          ) : (
            <PrimaryButton onClick={openNoteCreate}><Plus className="w-4 h-4" /> New note</PrimaryButton>
          )
        }
      />

      <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
          {(
            [
              { id: 'cadence', label: 'Founder Cadence' },
              { id: 'notes', label: `Notes & Parking Lot (${state.notes.filter((n) => !n.archived).length})` },
              { id: 'decisions', label: `Decision Log (${state.decisions.length})` },
              { id: 'reviews', label: `Reviews (${state.reviews.length})` },
              { id: 'links', label: `Important Links (${state.links.length})` },
            ] as const
          ).map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${tab === t.id ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D]'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'cadence' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-[#0C0D0F]">Today&apos;s Top 3 Priorities</h2>
                <span className="text-xs font-mono-num text-[#626975]">{todayIso} (EAT)</span>
              </div>
              <div className="space-y-2.5">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#F5F6FA] text-xs font-bold text-[#111318] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      value={routine.topThreePriorities[idx] ?? ''}
                      onChange={(e) => {
                        const next = [...routine.topThreePriorities];
                        while (next.length < 3) next.push('');
                        next[idx] = e.target.value;
                        updateFounderRoutine({ todayDate: todayIso, topThreePriorities: next }, true);
                      }}
                      placeholder={`Priority ${idx + 1} for today...`}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <FieldLabel htmlFor="fr-blk">Quick blockers</FieldLabel>
                  <textarea
                    id="fr-blk"
                    value={routine.quickBlockers}
                    onChange={(e) => updateFounderRoutine({ quickBlockers: e.target.value }, true)}
                    placeholder="What is blocking progress today?"
                    className={textareaClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="fr-notes">Daily founder log</FieldLabel>
                  <textarea
                    id="fr-notes"
                    value={routine.dailyNotes}
                    onChange={(e) => updateFounderRoutine({ dailyNotes: e.target.value }, true)}
                    placeholder="Wins, conversations, quick observations..."
                    className={textareaClass}
                  />
                </div>
              </div>
            </section>

            <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-[#0C0D0F]">Due Today &amp; Next Sprint Tasks</h2>
                <span className="text-xs text-[#626975]">{focusTasks.length} active</span>
              </div>
              <div className="divide-y divide-[#ECEEF2]">
                {focusTasks.map((task) => {
                  const overdue = isOverdue(task.dueDate);
                  return (
                    <div key={task.id} className="py-2.5 flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Complete "${task.title}"`}
                        className="mt-0.5 w-5 h-5 rounded-md border border-[#CFD4DD] hover:border-[var(--brand-accent)] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {task.status === 'Completed' && <Check className="w-3.5 h-3.5 text-[#15803D]" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[#111318] leading-snug">{task.title}</div>
                        <div className="text-[11px] text-[#6A707C] mt-0.5">
                          <span className={overdue ? 'text-[#DC2626] font-semibold' : ''}>{formatShortDate(task.dueDate)}</span>
                          {' · '}
                          <span>{task.department || task.project || 'General'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0C0D0F]">Weekly Operating Rhythm Checklist</h3>
              <div className="space-y-2">
                {routine.weeklyChecklist.map((item) => (
                  <label key={item.id} className="flex items-start gap-2.5 text-sm text-[#3F444D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        updateFounderRoutine({
                          weeklyChecklist: routine.weeklyChecklist.map((w) =>
                            w.id === item.id ? { ...w, done: !w.done } : w
                          ),
                        })
                      }
                      className="mt-1 w-4 h-4 accent-[var(--brand-accent)]"
                    />
                    <span className={item.done ? 'line-through text-[#868E9B]' : ''}>{item.label}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0C0D0F]">Monthly Reset Checklist</h3>
              <div className="space-y-2">
                {routine.monthlyChecklist.map((item) => (
                  <label key={item.id} className="flex items-start gap-2.5 text-sm text-[#3F444D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        updateFounderRoutine({
                          monthlyChecklist: routine.monthlyChecklist.map((m) =>
                            m.id === item.id ? { ...m, done: !m.done } : m
                          ),
                        })
                      }
                      className="mt-1 w-4 h-4 accent-[var(--brand-accent)]"
                    />
                    <span className={item.done ? 'line-through text-[#868E9B]' : ''}>{item.label}</span>
                  </label>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes..." className={`${inputClass} pl-9`} />
            </div>
            <div className="sm:col-span-4">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'All' | NoteCategory)} className={inputClass}>
                <option value="All">All categories</option>
                {NOTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <SecondaryButton onClick={() => setShowArchived((v) => !v)} className="w-full">{showArchived ? 'Active' : 'Archived'}</SecondaryButton>
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <EmptyState title="No notes found" description="Capture a meeting note, idea, or strategy thought." action={<PrimaryButton onClick={openNoteCreate}>New note</PrimaryButton>} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotes.map((n) => (
                <article key={n.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-[#626975]">{n.category}{n.pinned ? ' · Pinned' : ''}</div>
                      <h3 className="text-base font-bold text-[#0C0D0F] mt-0.5 leading-snug">{n.title}</h3>
                    </div>
                    <button type="button" onClick={() => updateNote(n.id, { pinned: !n.pinned })} aria-label="Pin note" className={`p-1.5 rounded-md cursor-pointer ${n.pinned ? 'text-[var(--brand-accent)] bg-[var(--brand-accent-soft)]' : 'text-[#626975]'}`}><Pin className="w-4 h-4" /></button>
                  </div>
                  <p className="text-sm text-[#3F444D] leading-relaxed whitespace-pre-wrap flex-1">{n.body}</p>
                  <AttachmentStrip attachments={n.attachments} maxVisible={3} />
                  <div className="pt-2.5 border-t border-[#ECEEF2] flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => convertNoteToTask(n.id)} className="text-[11px] font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"><CheckSquare className="w-3.5 h-3.5" /> Task</button>
                      <button type="button" onClick={() => convertNoteToContent(n.id)} className="text-[11px] font-semibold text-[#3F444D] hover:text-[#0C0D0F] inline-flex items-center gap-1 cursor-pointer"><FileText className="w-3.5 h-3.5" /> Idea</button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={() => openNoteEdit(n)} className="p-1.5 text-[#626975] hover:text-[#0C0D0F] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => updateNote(n.id, { archived: !n.archived })} className="p-1.5 text-[#626975] hover:text-[#0C0D0F] cursor-pointer"><Archive className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget({ type: 'note', id: n.id, label: n.title })} className="p-1.5 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <div className="text-[10px] text-[#868E9B]">{formatRelativeTimestamp(n.updatedAt)}</div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'decisions' && (
        state.decisions.length === 0 ? (
          <EmptyState title="No decisions logged" description="Record key company decisions with context and impact." action={<PrimaryButton onClick={() => setDecModal(true)}>Log decision</PrimaryButton>} />
        ) : (
          <div className="space-y-3">
            {state.decisions.map((d) => (
              <article key={d.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 sm:p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#626975] flex items-center gap-2">
                      <span className="font-mono-num">{formatShortDate(d.date)}</span>
                      <span>·</span>
                      <StatusText label={`${d.impact} impact`} tone={d.impact === 'High' ? 'accent' : 'neutral'} />
                    </div>
                    <h3 className="text-base font-bold text-[#0C0D0F] mt-0.5">{d.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <select value={d.status} onChange={(e) => updateDecision(d.id, { status: e.target.value as DecisionLogItem['status'] })} className="min-h-[34px] px-2 rounded-lg border border-[#D4D8DF] text-xs font-semibold">
                      <option value="Decided">Decided</option>
                      <option value="Under review">Under review</option>
                      <option value="Revisited">Revisited</option>
                    </select>
                    <button type="button" onClick={() => setDeleteTarget({ type: 'decision', id: d.id, label: d.title })} className="p-1.5 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                {d.context && <p className="text-xs text-[#626975] leading-relaxed"><strong className="text-[#0C0D0F]">Context:</strong> {d.context}</p>}
                {d.decision && <p className="text-sm text-[#3F444D] leading-relaxed"><strong className="text-[#0C0D0F]">Decision:</strong> {d.decision}</p>}
              </article>
            ))}
          </div>
        )
      )}

      {tab === 'reviews' && (
        state.reviews.length === 0 ? (
          <EmptyState title="No weekly or monthly reviews yet" description="Run a quick weekly or monthly reflection to capture wins, blockers, and next priorities." action={<PrimaryButton onClick={() => setRevModal(true)}>Start review</PrimaryButton>} />
        ) : (
          <div className="space-y-3">
            {state.reviews.map((r) => (
              <article key={r.id} className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[var(--brand-accent)]">{r.periodType} review</div>
                    <h3 className="text-base font-bold text-[#0C0D0F]">{r.periodLabel}</h3>
                  </div>
                  <button type="button" onClick={() => setDeleteTarget({ type: 'review', id: r.id, label: r.periodLabel })} className="p-1.5 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#ECEEF2]">
                  <div><div className="font-bold text-[#0C0D0F] mb-1">Wins</div><p className="text-[#3F444D] whitespace-pre-wrap">{r.wins || '—'}</p></div>
                  <div><div className="font-bold text-[#0C0D0F] mb-1">Blockers</div><p className="text-[#3F444D] whitespace-pre-wrap">{r.blockers || '—'}</p></div>
                  <div><div className="font-bold text-[#0C0D0F] mb-1">Next priorities</div><p className="text-[#3F444D] whitespace-pre-wrap">{r.nextPriorities || '—'}</p></div>
                </div>
                {r.checklist && Object.keys(r.checklist).length > 0 && (
                  <div className="pt-2 border-t border-[#ECEEF2] space-y-1.5">
                    <div className="text-xs font-bold text-[#0C0D0F]">13-Point Growth Review Answers</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      {WEEKLY_REVIEW_QUESTIONS.filter((q) => r.checklist?.[q.key]).map((q) => (
                        <div key={q.key} className="bg-[#F8F9FA] rounded-lg p-2.5">
                          <div className="font-semibold text-[#0C0D0F]">{q.label}</div>
                          <p className="text-[#3F444D] mt-0.5 whitespace-pre-wrap">{r.checklist?.[q.key]}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      )}

      {tab === 'links' && (
        state.links.length === 0 ? (
          <EmptyState title="No saved links yet" description="Save key Radaa assets, pitch decks, Drive folders, or dashboards here." action={<PrimaryButton onClick={() => setLinkModal(true)}>Add link</PrimaryButton>} />
        ) : (
          <div className="bg-white border border-[#E3E6EB] rounded-xl divide-y divide-[#ECEEF2]">
            {state.links.map((lk) => (
              <div key={lk.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-[#626975]">{lk.category}</div>
                  <a href={lk.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[#0C0D0F] hover:text-[var(--brand-accent)] inline-flex items-center gap-1.5 truncate">
                    {lk.label} <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  {lk.notes && <p className="text-xs text-[#626975] truncate">{lk.notes}</p>}
                </div>
                <button type="button" onClick={() => setDeleteTarget({ type: 'link', id: lk.id, label: lk.label })} className="p-2 text-[#626975] hover:text-red-700 cursor-pointer shrink-0"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )
      )}

      {/* Modals */}
      <Modal open={noteModal.open} onClose={() => setNoteModal({ open: false, editing: null })} title={noteModal.editing ? 'Edit note' : 'New note'} footer={<><SecondaryButton onClick={() => setNoteModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="n-form">Save</PrimaryButton></>}>
        <form id="n-form" onSubmit={saveNote} className="space-y-4">
          <div><FieldLabel htmlFor="n-t">Title (optional if note has body)</FieldLabel><input id="n-t" value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="Quick title or headline..." className={inputClass} /></div>
          <div><FieldLabel htmlFor="n-b">Body</FieldLabel><textarea id="n-b" value={nBody} onChange={(e) => setNBody(e.target.value)} placeholder="Write your note..." className={`${textareaClass} min-h-[120px]`} /></div>
          <ExpandableDetails label="Add details" hint="Category, pin & attachments" defaultOpen={Boolean(noteModal.editing)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div><FieldLabel htmlFor="n-c">Category</FieldLabel><select id="n-c" value={nCat} onChange={(e) => setNCat(e.target.value as NoteCategory)} className={inputClass}>{NOTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
              <label className="min-h-[42px] flex items-center gap-2 text-sm font-medium cursor-pointer"><input type="checkbox" checked={nPinned} onChange={(e) => setNPinned(e.target.checked)} className="w-4 h-4 accent-[var(--brand-accent)]" /> Pin note</label>
            </div>
            <AttachmentField
              label="Images, whiteboards & files"
              value={nAttachments}
              onChange={setNAttachments}
              category="Founder Notes"
            />
          </ExpandableDetails>
        </form>
      </Modal>

      <Modal open={decModal} onClose={() => setDecModal(false)} title="Log decision" footer={<><SecondaryButton onClick={() => setDecModal(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="d-form">Save</PrimaryButton></>}>
        <form id="d-form" onSubmit={saveDecision} className="space-y-4">
          <div><FieldLabel htmlFor="d-t" required>Decision title</FieldLabel><input id="d-t" value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="What was decided?" className={inputClass} required /></div>
          <ExpandableDetails label="Add details" hint="Decision details, context & impact">
            <div><FieldLabel htmlFor="d-imp">Impact</FieldLabel><select id="d-imp" value={dImpact} onChange={(e) => setDImpact(e.target.value as DecisionLogItem['impact'])} className={inputClass}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
            <div><FieldLabel htmlFor="d-ctx">Context (optional)</FieldLabel><textarea id="d-ctx" value={dContext} onChange={(e) => setDContext(e.target.value)} className={textareaClass} /></div>
            <div><FieldLabel htmlFor="d-dec">Decision made (optional)</FieldLabel><textarea id="d-dec" value={dDecision} onChange={(e) => setDDecision(e.target.value)} className={textareaClass} /></div>
          </ExpandableDetails>
        </form>
      </Modal>

      <Modal open={revModal} onClose={() => setRevModal(false)} title="13-Point Founder Growth Review" maxWidth="xl" footer={<><SecondaryButton onClick={() => setRevModal(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="rv-form">Save</PrimaryButton></>}>
        <form id="rv-form" onSubmit={saveReview} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="rv-type">Type</FieldLabel><select id="rv-type" value={rvType} onChange={(e) => setRvType(e.target.value as PeriodicReview['periodType'])} className={inputClass}><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option></select></div>
            <div><FieldLabel htmlFor="rv-lbl" required>Period label</FieldLabel><input id="rv-lbl" value={rvLabel} onChange={(e) => setRvLabel(e.target.value)} placeholder="e.g. Week of 16 Dec 2026" className={inputClass} required /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><FieldLabel htmlFor="rv-w">Key wins</FieldLabel><textarea id="rv-w" value={rvWins} onChange={(e) => setRvWins(e.target.value)} className={textareaClass} /></div>
            <div><FieldLabel htmlFor="rv-b">Blockers / lessons</FieldLabel><textarea id="rv-b" value={rvBlockers} onChange={(e) => setRvBlockers(e.target.value)} className={textareaClass} /></div>
            <div><FieldLabel htmlFor="rv-n">Next priorities</FieldLabel><textarea id="rv-n" value={rvNext} onChange={(e) => setRvNext(e.target.value)} className={textareaClass} /></div>
          </div>
          <div className="pt-2 border-t border-[#ECEEF2] space-y-3">
            <div className="text-xs font-bold text-[#0C0D0F]">Structured 13-Point Weekly Founder Growth Review (fill what applies)</div>
            <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
              {WEEKLY_REVIEW_QUESTIONS.map((q) => (
                <div key={q.key}>
                  <FieldLabel htmlFor={`rv-q-${q.key}`}>{q.label}</FieldLabel>
                  <input
                    id={`rv-q-${q.key}`}
                    value={rvChecklist[q.key] ?? ''}
                    onChange={(e) => setRvChecklist((prev) => ({ ...prev, [q.key]: e.target.value }))}
                    placeholder={q.placeholder}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={linkModal} onClose={() => setLinkModal(false)} title="Add important link" maxWidth="md" footer={<><SecondaryButton onClick={() => setLinkModal(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="lk-form">Save</PrimaryButton></>}>
        <form id="lk-form" onSubmit={saveLink} className="space-y-4">
          <div><FieldLabel htmlFor="lk-l" required>Label</FieldLabel><input id="lk-l" value={lkLabel} onChange={(e) => setLkLabel(e.target.value)} className={inputClass} required /></div>
          <div><FieldLabel htmlFor="lk-u" required>URL</FieldLabel><input id="lk-u" value={lkUrl} onChange={(e) => setLkUrl(e.target.value)} className={inputClass} required /></div>
          <div><FieldLabel htmlFor="lk-c">Category</FieldLabel><input id="lk-c" value={lkCat} onChange={(e) => setLkCat(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="lk-n">Notes</FieldLabel><input id="lk-n" value={lkNotes} onChange={(e) => setLkNotes(e.target.value)} className={inputClass} /></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'note') deleteNote(deleteTarget.id);
          if (deleteTarget.type === 'decision') deleteDecision(deleteTarget.id);
          if (deleteTarget.type === 'review') deleteReview(deleteTarget.id);
          if (deleteTarget.type === 'link') deleteLink(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete record?"
        description={`Remove "${deleteTarget?.label ?? ''}"?`}
      />
    </div>
  );
}
