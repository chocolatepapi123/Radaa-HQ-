import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  Flame,
  FolderKanban,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { SubTask, TaskItem, TaskPriority, TaskStatus } from '../../types/growth';
import { formatShortDate, getTodayISO, isDueWithinDays, isOverdue, makeId } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  textareaClass,
} from '../ui/Primitives';

type TaskView = 'Today' | 'This week' | 'Overdue' | 'Open' | 'Completed' | 'High' | 'All';

function getInitials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'RD';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function TasksPage() {
  const {
    state,
    addTask,
    updateTask,
    toggleTaskComplete,
    toggleSubtask,
    deleteTask,
    showToast,
    quickCreate,
    clearQuickCreate,
  } = useGrowth();

  const [search, setSearch] = useState('');
  const [view, setView] = useState<TaskView>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [showFilters, setShowFilters] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('Open');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [project, setProject] = useState('Content Launch');
  const [campaignId, setCampaignId] = useState('');
  const [featureId, setFeatureId] = useState('');
  const [contentId, setContentId] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [subtasksText, setSubtasksText] = useState('');
  const [notes, setNotes] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setPriority('Medium');
    setStatus('Open');
    setDueDate(getTodayISO());
    setProject('Content Launch');
    setCampaignId(state.campaigns[0]?.id ?? '');
    setFeatureId('');
    setContentId('');
    setPartnerId('');
    setSubtasksText('');
    setNotes('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (quickCreate === 'task') {
      openCreate();
      clearQuickCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreate]);

  const openEdit = (task: TaskItem) => {
    setEditing(task);
    setTitle(task.title);
    setPriority(task.priority);
    setStatus(task.status);
    setDueDate(task.dueDate);
    setProject(task.project);
    setCampaignId(task.campaignId);
    setFeatureId(task.featureId || '');
    setContentId(task.contentId || '');
    setPartnerId(task.partnerId || '');
    setSubtasksText((task.subtasks || []).map((s) => `${s.done ? '[x] ' : ''}${s.text}`).join('\n'));
    setNotes(task.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const subtasks: SubTask[] = subtasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const isDone = /^\[x\]/i.test(line);
        const text = line.replace(/^\[x\]\s*/i, '').trim();
        const existing = editing?.subtasks?.find((s) => s.text === text);
        return { id: existing?.id ?? makeId('st'), text, done: isDone };
      });

    const payload = {
      title: title.trim(),
      priority,
      status,
      dueDate,
      project: project.trim() || 'General',
      campaignId,
      featureId,
      contentId,
      partnerId,
      subtasks,
      notes: notes.trim(),
    };
    if (editing) updateTask(editing.id, payload);
    else addTask(payload);
    setModalOpen(false);
  };

  const todayIso = getTodayISO();
  const counts = useMemo(() => {
    const projectSet = new Set(state.tasks.map((t) => t.project || 'General'));
    return {
      today: state.tasks.filter((t) => t.status !== 'Completed' && t.dueDate === todayIso).length,
      overdue: state.tasks.filter((t) => t.status !== 'Completed' && isOverdue(t.dueDate)).length,
      completed: state.tasks.filter((t) => t.status === 'Completed').length,
      open: state.tasks.filter((t) => t.status !== 'Completed').length,
      high: state.tasks.filter((t) => t.status !== 'Completed' && t.priority === 'High').length,
      projects: projectSet.size,
    };
  }, [state.tasks, todayIso]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.tasks]
      .filter((t) => {
        if (view === 'Today' && (t.status === 'Completed' || t.dueDate !== todayIso)) return false;
        if (view === 'This week' && (t.status === 'Completed' || !isDueWithinDays(t.dueDate, 7))) return false;
        if (view === 'Overdue' && (t.status === 'Completed' || !isOverdue(t.dueDate))) return false;
        if (view === 'Open' && t.status === 'Completed') return false;
        if (view === 'Completed' && t.status !== 'Completed') return false;
        if (view === 'High' && (t.status === 'Completed' || t.priority !== 'High')) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (q) {
          const hay = `${t.title} ${t.project} ${t.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const doneDiff = (a.status === 'Completed' ? 1 : 0) - (b.status === 'Completed' ? 1 : 0);
        if (doneDiff !== 0) return doneDiff;
        const prioRank = { High: 0, Medium: 1, Low: 2 };
        const dA = a.dueDate || '9999-12-31';
        const dB = b.dueDate || '9999-12-31';
        if (dA !== dB) return dA.localeCompare(dB);
        return prioRank[a.priority] - prioRank[b.priority];
      });
  }, [state.tasks, search, view, priorityFilter, todayIso]);

  const exportCsv = () => {
    downloadCsv(
      'radaa-tasks.csv',
      ['Title', 'Status', 'Priority', 'Due Date', 'Project', 'Notes'],
      state.tasks.map((t) => [t.title, t.status, t.priority, t.dueDate, t.project, t.notes])
    );
    showToast('Tasks exported as CSV.');
  };

  // Exact 6-tile grid matching Screenshot 5 (Task Management)
  const kpiCards = [
    {
      label: "Today's Task",
      value: counts.today,
      icon: ClipboardList,
      well: 'bg-[#E9F9EF] text-[#15803D]',
      ring: 'border-[#BBF7D0]',
      target: 'Today' as TaskView,
    },
    {
      label: 'Total Overdue',
      value: counts.overdue,
      icon: AlertCircle,
      well: 'bg-[#FEF2F2] text-[#DC2626]',
      ring: 'border-[#FECACA]',
      target: 'Overdue' as TaskView,
    },
    {
      label: 'Total Completed',
      value: counts.completed,
      icon: CheckCircle2,
      well: 'bg-[#ECFDF5] text-[#059669]',
      ring: 'border-[#A7F3D0]',
      target: 'Completed' as TaskView,
    },
    {
      label: 'Open Tasks',
      value: counts.open,
      icon: UserCheck,
      well: 'bg-[#EFF6FF] text-[#2563EB]',
      ring: 'border-[#BFDBFE]',
      target: 'Open' as TaskView,
    },
    {
      label: 'High Priority',
      value: counts.high,
      icon: Flame,
      well: 'bg-[#FFFBEB] text-[#D97706]',
      ring: 'border-[#FDE68A]',
      target: 'High' as TaskView,
    },
    {
      label: 'Total Projects',
      value: counts.projects,
      icon: FolderKanban,
      well: 'bg-[#F5F3FF] text-[#7C3AED]',
      ring: 'border-[#DDD6FE]',
      target: 'All' as TaskView,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header matching Screenshot 5 */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111318] leading-tight">
            Task Management
          </h1>
          <p className="text-xs text-[#6A707C] mt-0.5 hidden sm:block">
            Connected operations across campaigns, product, content, and partners.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportCsv}
            aria-label="Export CSV"
            className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318] items-center gap-1.5 hover:bg-[#F5F6FA] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[40px] px-4 rounded-xl bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
        </div>
      </div>

      {/* 2-Column 6-KPI Grid (exact Screenshot 5 aesthetic) */}
      <section className="surface-card p-3.5 sm:p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#111318]">Dashboard</h2>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="text-xs font-semibold text-[var(--brand-accent)] cursor-pointer"
          >
            {showFilters ? 'Hide filters' : 'Filter & search'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            const active = view === card.target && card.target !== 'All';
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => setView(view === card.target ? 'All' : card.target)}
                className={`rounded-2xl bg-white border p-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                  active ? `${card.ring} ring-2 ring-offset-0 ring-[var(--brand-accent-soft)]` : card.ring
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#6A707C] leading-tight truncate">
                    {card.label}
                  </div>
                  <div className="text-xl font-bold text-[#111318] tabular-nums mt-1.5 leading-none">
                    {card.value}
                  </div>
                </div>
                <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${card.well}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </span>
              </button>
            );
          })}
        </div>

        {showFilters && (
          <div className="mt-3 pt-3 border-t border-[#ECEEF2] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-[#6A707C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks or projects..."
                aria-label="Search tasks"
                className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F3F4F6] text-sm text-[#111318] placeholder:text-[#6A707C] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
              />
            </div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'All' | TaskPriority)}
              aria-label="Filter by priority"
              className="h-10 px-3.5 rounded-full bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
            >
              <option value="All">All priorities</option>
              <option value="High">High priority</option>
              <option value="Medium">Medium priority</option>
              <option value="Low">Low priority</option>
            </select>
          </div>
        )}
      </section>

      {/* Recent Tasks List (exact Screenshot 5 style) */}
      <section className="surface-card overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-[#111318]">
              {view === 'All' ? 'Recent Tasks' : `${view} Tasks`}
            </h2>
            <p className="text-[11px] text-[#6A707C] mt-0.5">{filtered.length} items shown</p>
          </div>
          {view !== 'All' && (
            <button
              type="button"
              onClick={() => setView('All')}
              className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
            >
              View All
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No tasks in this view"
              description="Add a new task or switch back to View All."
              action={<PrimaryButton onClick={openCreate}>New Task</PrimaryButton>}
            />
          </div>
        ) : (
          <div className="divide-y divide-[#ECEEF2]">
            {filtered.map((task) => {
              const done = task.status === 'Completed';
              const overdue = !done && isOverdue(task.dueDate);
              const linkedCamp = state.campaigns.find((c) => c.id === task.campaignId);
              const doneSub = (task.subtasks || []).filter((s) => s.done).length;
              const badgeLabel = done
                ? 'COMPLETED'
                : task.status === 'In progress'
                  ? 'IN REVIEW'
                  : overdue
                    ? 'OVERDUE'
                    : 'NEW';
              const badgeClass = done
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : task.status === 'In progress'
                  ? 'bg-[#E5E7EB] text-[#374151]'
                  : overdue
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#E0E7FF] text-[#3730A3]';

              return (
                <div key={task.id} className="px-4 py-3.5 hover:bg-[#FAFBFD] transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={done ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                          done
                            ? 'bg-[#15803D] border-[#15803D] text-white'
                            : 'border-[#CFD4DD] hover:border-[var(--brand-accent)] bg-white'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className={`text-sm font-bold leading-snug ${done ? 'line-through text-[#6A707C]' : 'text-[#111318]'}`}>
                          {task.title}
                        </div>
                        <div className="text-[11px] text-[#6A707C] mt-1">
                          Due {task.dueDate ? formatShortDate(task.dueDate) : 'No date'}
                          {linkedCamp ? ` · ${linkedCamp.name}` : ` · ${task.project}`}
                        </div>

                        {/* Avatar monogram circles matching Screenshot 5 */}
                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="flex items-center">
                            <span className="w-6 h-6 rounded-full bg-[#E0E7FF] text-[#3730A3] text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                              {getInitials(task.project || 'RD')}
                            </span>
                            {linkedCamp && (
                              <span className="-ml-1.5 w-6 h-6 rounded-full bg-[#FFF3EC] text-[#E85000] text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                                {getInitials(linkedCamp.name)}
                              </span>
                            )}
                            {(task.subtasks || []).length > 0 && (
                              <span className="ml-2 text-[11px] text-[#6A707C] font-medium tabular-nums">
                                {doneSub}/{task.subtasks.length} steps
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            {done && (
                              <button
                                type="button"
                                onClick={() => toggleTaskComplete(task.id)}
                                aria-label="Reopen task"
                                className="p-1.5 rounded-lg text-[#6A707C] hover:bg-[#F3F4F6] cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEdit(task)}
                              aria-label={`Edit "${task.title}"`}
                              className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#111318] hover:bg-[#F3F4F6] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task)}
                              aria-label={`Delete "${task.title}"`}
                              className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {(task.subtasks || []).length > 0 && (
                          <div className="mt-2 pt-2 border-t border-[#F1F3F6] space-y-1">
                            {task.subtasks.map((st) => (
                              <label key={st.id} className="flex items-center gap-2 text-xs text-[#3E434E] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={st.done}
                                  onChange={() => toggleSubtask(task.id, st.id)}
                                  className="w-3.5 h-3.5 accent-[var(--brand-accent)]"
                                />
                                <span className={st.done ? 'line-through text-[#9CA3AF]' : ''}>{st.text}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md shrink-0 tracking-wide ${badgeClass}`}>
                      {badgeLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Task' : 'New Task'}
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="task-form">Save Task</PrimaryButton>
          </>
        }
      >
        <form id="task-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="t-title" required>Task title</FieldLabel>
            <input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="t-prio">Priority</FieldLabel>
              <select id="t-prio" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className={inputClass}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="t-st">Status</FieldLabel>
              <select id="t-st" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className={inputClass}>
                <option value="Open">Open</option>
                <option value="In progress">In progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <FieldLabel htmlFor="t-due">Due date</FieldLabel>
              <input id="t-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="t-proj">Project</FieldLabel>
              <input id="t-proj" value={project} onChange={(e) => setProject(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="t-camp">Campaign link</FieldLabel>
              <select id="t-camp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="t-feat">Product feature</FieldLabel>
              <select id="t-feat" value={featureId} onChange={(e) => setFeatureId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {state.productFeatures.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="t-cnt">Content item</FieldLabel>
              <select id="t-cnt" value={contentId} onChange={(e) => setContentId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {state.content.slice(0, 30).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="t-prt">Partner</FieldLabel>
              <select id="t-prt" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {state.partnerships.map((p) => <option key={p.id} value={p.id}>{p.organization}</option>)}
              </select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="t-sub">Subtasks / checklist (one per line, prefix [x] if done)</FieldLabel>
            <textarea id="t-sub" value={subtasksText} onChange={(e) => setSubtasksText(e.target.value)} className={textareaClass} />
          </div>
          <div>
            <FieldLabel htmlFor="t-notes">Notes</FieldLabel>
            <textarea id="t-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className={textareaClass} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTask(deleteTarget.id);
        }}
        title="Delete task?"
        description={`Delete "${deleteTarget?.title ?? ''}"?`}
      />
    </div>
  );
}
