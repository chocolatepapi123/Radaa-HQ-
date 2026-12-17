import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ClipboardList,
  Columns3,
  Download,
  Edit3,
  Flame,
  FolderKanban,
  List,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  AttachmentRef,
  PriorityLevel,
  Project,
  ProjectMilestone,
  ProjectStatus,
  SubTask,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../../types/growth';
import { formatCurrencyKES, formatShortDate, getTodayISO, isDueWithinDays, isOverdue, makeId } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { AttachmentField, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

type PageMode = 'tasks' | 'projects';
type TaskView = 'Today' | 'This week' | 'Overdue' | 'Open' | 'Blocked' | 'Completed' | 'High' | 'All';
type TaskDisplayMode = 'list' | 'kanban' | 'calendar';

const DEPARTMENTS = [
  'Brand & Social',
  'Growth & Marketing',
  'Content',
  'Events',
  'Spots',
  'Movies',
  'Community',
  'Creators',
  'Creators & Community',
  'Partnerships',
  'Product & Growth',
  'Product & Tech',
  'Business & Revenue',
  'Analytics',
  'Experiences',
  'Operations',
];

function getInitials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'RD';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function TasksPage() {
  const {
    state,
    addProject,
    updateProject,
    toggleProjectMilestone,
    deleteProject,
    addTask,
    updateTask,
    toggleTaskComplete,
    toggleSubtask,
    deleteTask,
    showToast,
  } = useGrowth();

  const [mode, setMode] = useState<PageMode>('tasks');
  const [displayMode, setDisplayMode] = useState<TaskDisplayMode>('list');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<TaskView>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);

  // Task Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'task' | 'project'; id: string; label: string } | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState('Founder');
  const [estimatedEffort, setEstimatedEffort] = useState('');
  const [completionCriteria, setCompletionCriteria] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('Not started');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [projectId, setProjectId] = useState('');
  const [project, setProject] = useState('Brand & Social Foundation');
  const [department, setDepartment] = useState('Brand & Social');
  const [objectiveId, setObjectiveId] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [featureId, setFeatureId] = useState('');
  const [contentId, setContentId] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [subtasksText, setSubtasksText] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);

  // Project State & Modals
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pObj, setPObj] = useState('');
  const [pDept, setPDept] = useState('Growth & Marketing');
  const [pOwner, setPOwner] = useState('Founder');
  const [pPrio, setPPrio] = useState<PriorityLevel>('High');
  const [pStatus, setPStatus] = useState<ProjectStatus>('In progress');
  const [pStart, setPStart] = useState(getTodayISO());
  const [pEnd, setPEnd] = useState('');
  const [pProgress, setPProgress] = useState('0');
  const [pBudget, setPBudget] = useState('0');
  const [pObjectiveId, setPObjectiveId] = useState('');
  const [pInitiativeId, setPInitiativeId] = useState('');
  const [pCampaignIds, setPCampaignIds] = useState<string[]>([]);
  const [pPartnerIds, setPPartnerIds] = useState<string[]>([]);
  const [pMilestonesText, setPMilestonesText] = useState('');
  const [pNotes, setPNotes] = useState('');
  const [pAttachments, setPAttachments] = useState<AttachmentRef[]>([]);

  const openCreateTask = (presetProject?: Project) => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setOwner('Founder');
    setEstimatedEffort('');
    setCompletionCriteria('');
    setLinkUrl('');
    setPriority('Medium');
    setStatus('Not started');
    setDueDate(getTodayISO());
    const targetProj = presetProject ?? state.projects.find((p) => !p.archived);
    setProjectId(targetProj?.id ?? '');
    setProject(targetProj?.name ?? 'General');
    setDepartment(targetProj?.department ?? 'Growth & Marketing');
    setObjectiveId(targetProj?.objectiveId ?? '');
    setCampaignId(targetProj?.campaignIds[0] ?? state.campaigns[0]?.id ?? '');
    setFeatureId('');
    setContentId('');
    setPartnerId(targetProj?.partnerIds[0] ?? '');
    setSubtasksText('');
    setNotes('');
    setAttachments([]);
    setModalOpen(true);
  };

  const openCreateProject = () => {
    setEditingProject(null);
    setPName('');
    setPDesc('');
    setPObj('');
    setPDept('Growth & Marketing');
    setPOwner('Founder');
    setPPrio('High');
    setPStatus('In progress');
    setPStart(getTodayISO());
    setPEnd('');
    setPProgress('0');
    setPBudget('0');
    setPObjectiveId('');
    setPInitiativeId('');
    setPCampaignIds([]);
    setPPartnerIds([]);
    setPMilestonesText('');
    setPNotes('');
    setPAttachments([]);
    setProjectModalOpen(true);
  };

  const openEditProject = (proj: Project) => {
    setEditingProject(proj);
    setPName(proj.name);
    setPDesc(proj.description);
    setPObj(proj.objective);
    setPDept(proj.department || 'Operations');
    setPOwner(proj.owner || 'Founder');
    setPPrio(proj.priority);
    setPStatus(proj.status);
    setPStart(proj.startDate);
    setPEnd(proj.endDate);
    setPProgress(String(proj.progress));
    setPBudget(String(proj.budget));
    setPObjectiveId(proj.objectiveId || '');
    setPInitiativeId(proj.initiativeId || '');
    setPCampaignIds(proj.campaignIds || []);
    setPPartnerIds(proj.partnerIds || []);
    setPMilestonesText(
      (proj.milestones || [])
        .map((m) => `${m.done ? '[x] ' : ''}${m.title}${m.dueDate ? ` | ${m.dueDate}` : ''}`)
        .join('\n')
    );
    setPNotes(proj.notes || '');
    setPAttachments(proj.attachments ?? []);
    setProjectModalOpen(true);
  };

  const openEditTask = (task: TaskItem) => {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setOwner(task.owner || 'Founder');
    setEstimatedEffort(task.estimatedEffort || '');
    setCompletionCriteria(task.completionCriteria || '');
    setLinkUrl(task.linkUrl || '');
    setPriority(task.priority);
    setStatus(task.status);
    setDueDate(task.dueDate);
    setProjectId(task.projectId || '');
    setProject(task.project);
    setDepartment(task.department || 'Operations');
    setObjectiveId(task.objectiveId || '');
    setCampaignId(task.campaignId);
    setFeatureId(task.featureId || '');
    setContentId(task.contentId || '');
    setPartnerId(task.partnerId || '');
    setSubtasksText((task.subtasks || []).map((s) => `${s.done ? '[x] ' : ''}${s.text}`).join('\n'));
    setNotes(task.notes);
    setAttachments(task.attachments ?? []);
    setModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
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

    const linkedProj = state.projects.find((p) => p.id === projectId);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      owner: owner.trim() || 'Founder',
      estimatedEffort: estimatedEffort.trim(),
      completionCriteria: completionCriteria.trim(),
      linkUrl: linkUrl.trim(),
      priority,
      status,
      dueDate,
      projectId,
      project: linkedProj ? linkedProj.name : (project.trim() || 'General'),
      department: department.trim() || 'Operations',
      objectiveId,
      campaignId,
      featureId,
      contentId,
      partnerId,
      subtasks,
      notes: notes.trim(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    if (editing) updateTask(editing.id, payload);
    else addTask(payload);
    setModalOpen(false);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const milestones: ProjectMilestone[] = pMilestonesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const done = /^\[x\]/i.test(line);
        const clean = line.replace(/^\[x\]\s*/i, '').trim();
        const [mTitle, mDue] = clean.split('|').map((s) => s.trim());
        const existing = editingProject?.milestones?.find((m) => m.title === mTitle);
        return { id: existing?.id ?? makeId('pm'), title: mTitle, dueDate: mDue || '', done };
      })
      .filter((m) => m.title.length > 0);

    const payload: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> = {
      name: pName.trim(),
      description: pDesc.trim(),
      objective: pObj.trim(),
      department: pDept.trim() || 'Operations',
      owner: pOwner.trim() || 'Founder',
      dependencies: editingProject?.dependencies ?? [],
      priority: pPrio,
      status: pStatus,
      startDate: pStart,
      endDate: pEnd,
      progress: Math.max(0, Math.min(100, Number(pProgress) || 0)),
      budget: Math.max(0, Number(pBudget) || 0),
      objectiveId: pObjectiveId,
      initiativeId: pInitiativeId,
      campaignIds: pCampaignIds,
      partnerIds: pPartnerIds,
      milestones,
      notes: pNotes.trim(),
      attachments: pAttachments.length > 0 ? pAttachments : undefined,
      archived: editingProject?.archived ?? false,
    };
    if (editingProject) updateProject(editingProject.id, payload);
    else addProject(payload);
    setProjectModalOpen(false);
  };

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const todayIso = getTodayISO();
  const isClosedTask = (s: TaskStatus) => s === 'Completed' || s === 'Cancelled';
  const counts = useMemo(() => {
    const activeProjectsCount = state.projects.filter((p) => !p.archived).length;
    return {
      today: state.tasks.filter((t) => !isClosedTask(t.status) && t.dueDate === todayIso).length,
      overdue: state.tasks.filter((t) => !isClosedTask(t.status) && isOverdue(t.dueDate)).length,
      completed: state.tasks.filter((t) => t.status === 'Completed').length,
      open: state.tasks.filter((t) => !isClosedTask(t.status)).length,
      high: state.tasks.filter((t) => !isClosedTask(t.status) && t.priority === 'High').length,
      projects: activeProjectsCount,
    };
  }, [state.tasks, state.projects, todayIso]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.tasks]
      .filter((t) => {
        const closed = isClosedTask(t.status);
        if (view === 'Today' && (closed || t.dueDate !== todayIso)) return false;
        if (view === 'This week' && (closed || !isDueWithinDays(t.dueDate, 7))) return false;
        if (view === 'Overdue' && (closed || !isOverdue(t.dueDate))) return false;
        if (view === 'Open' && closed) return false;
        if (view === 'Blocked' && t.status !== 'Blocked') return false;
        if (view === 'Completed' && t.status !== 'Completed') return false;
        if (view === 'High' && (closed || t.priority !== 'High')) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (projectFilter !== 'All' && t.projectId !== projectFilter && t.project !== projectFilter) return false;
        if (departmentFilter !== 'All' && (t.department || 'Operations') !== departmentFilter) return false;
        if (q) {
          const hay = `${t.title} ${t.description ?? ''} ${t.project} ${t.department ?? ''} ${t.owner ?? ''} ${t.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const doneDiff = (isClosedTask(a.status) ? 1 : 0) - (isClosedTask(b.status) ? 1 : 0);
        if (doneDiff !== 0) return doneDiff;
        const prioRank = { High: 0, Medium: 1, Low: 2 };
        const dA = a.dueDate || '9999-12-31';
        const dB = b.dueDate || '9999-12-31';
        if (dA !== dB) return dA.localeCompare(dB);
        return prioRank[a.priority] - prioRank[b.priority];
      });
  }, [state.tasks, search, view, priorityFilter, projectFilter, departmentFilter, todayIso]);

  const calendarGroups = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const t of filtered) {
      const key = t.dueDate || 'No due date';
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    return [...map.entries()].sort(([a], [b]) => {
      if (a === 'No due date') return 1;
      if (b === 'No due date') return -1;
      return a.localeCompare(b);
    });
  }, [filtered]);

  const visibleProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (!showArchivedProjects && p.archived) return false;
      if (departmentFilter !== 'All' && p.department !== departmentFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.objective} ${p.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.projects, showArchivedProjects, departmentFilter, search]);

  const selectedProject = useMemo(
    () => state.projects.find((p) => p.id === selectedProjectId) ?? null,
    [state.projects, selectedProjectId]
  );

  const exportCsv = () => {
    if (mode === 'projects') {
      downloadCsv(
        'radaa-projects.csv',
        ['Name', 'Status', 'Priority', 'Department', 'Owner', 'Progress %', 'Start', 'End', 'Budget KES', 'Objective'],
        state.projects.map((p) => [
          p.name,
          p.status,
          p.priority,
          p.department,
          p.owner ?? 'Founder',
          String(p.progress),
          p.startDate,
          p.endDate,
          String(p.budget),
          p.objective,
        ])
      );
      showToast('Projects exported as CSV.');
    } else {
      downloadCsv(
        'radaa-tasks.csv',
        ['Title', 'Status', 'Priority', 'Due Date', 'Owner', 'Effort', 'Project', 'Department', 'Completion Criteria', 'Notes'],
        state.tasks.map((t) => [t.title, t.status, t.priority, t.dueDate, t.owner ?? 'Founder', t.estimatedEffort ?? '', t.project, t.department ?? '', t.completionCriteria ?? '', t.notes])
      );
      showToast('Tasks exported as CSV.');
    }
  };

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
      target: 'ProjectsMode' as const,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111318] leading-tight">
            {mode === 'projects' ? 'Projects & Operations' : 'Task Management'}
          </h1>
          <p className="text-xs text-[#6A707C] mt-0.5 hidden sm:block">
            First-class projects, milestones, and daily operations connected across Radaa.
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
          {mode === 'projects' ? (
            <button
              type="button"
              onClick={openCreateProject}
              className="min-h-[40px] px-4 rounded-xl bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              New Project
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openCreateTask()}
              className="min-h-[40px] px-4 rounded-xl bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher: Tasks | Projects */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
          <button
            type="button"
            onClick={() => setMode('tasks')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'tasks' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E] hover:text-[#111318]'
            }`}
          >
            Tasks ({state.tasks.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('projects')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'projects' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E] hover:text-[#111318]'
            }`}
          >
            Projects ({counts.projects})
          </button>
        </div>

        {mode === 'tasks' && (
          <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
            {(
              [
                { id: 'list', label: 'List', icon: List },
                { id: 'kanban', label: 'Board', icon: Columns3 },
                { id: 'calendar', label: 'Schedule', icon: CalendarIcon },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDisplayMode(opt.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    displayMode === opt.id ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E] hover:text-[#111318]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2-Column 6-KPI Grid */}
      <section className="surface-card p-3.5 sm:p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#111318]">Operations Overview</h2>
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
            const isProjCard = card.target === 'ProjectsMode';
            const active = isProjCard ? mode === 'projects' : mode === 'tasks' && view === card.target && card.target !== 'All';
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => {
                  if (card.target === 'ProjectsMode') {
                    setMode('projects');
                  } else {
                    setMode('tasks');
                    setView(view === card.target ? 'All' : card.target);
                  }
                }}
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
          <div className="mt-3 pt-3 border-t border-[#ECEEF2] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6A707C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={mode === 'projects' ? 'Search projects...' : 'Search tasks or projects...'}
                aria-label="Search operations"
                className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F3F4F6] text-sm text-[#111318] placeholder:text-[#6A707C] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
              />
            </div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
              className="h-10 px-3.5 rounded-full bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
            >
              <option value="All">All departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            {mode === 'tasks' && (
              <>
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  aria-label="Filter by project"
                  className="h-10 px-3.5 rounded-full bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
                >
                  <option value="All">All projects</option>
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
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
              </>
            )}
          </div>
        )}
      </section>

      {/* PROJECTS VIEW */}
      {mode === 'projects' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#6A707C]">{visibleProjects.length} project(s)</span>
            <SecondaryButton onClick={() => setShowArchivedProjects((v) => !v)}>
              {showArchivedProjects ? 'Hide archived' : 'Show archived'}
            </SecondaryButton>
          </div>

          {visibleProjects.length === 0 ? (
            <EmptyState
              title="No projects match this filter"
              description="Create a project to organize tasks, milestones, campaigns, and department goals."
              action={<PrimaryButton onClick={openCreateProject}>New Project</PrimaryButton>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleProjects.map((proj) => {
                const projTasks = state.tasks.filter(
                  (t) => t.projectId === proj.id || t.project.trim().toLowerCase() === proj.name.trim().toLowerCase()
                );
                const doneTasks = projTasks.filter((t) => t.status === 'Completed').length;
                const doneMilestones = proj.milestones.filter((m) => m.done).length;
                return (
                  <article
                    key={proj.id}
                    className={`surface-card p-4 sm:p-5 flex flex-col gap-3 transition-colors hover:border-[#CFD4DD] ${proj.archived ? 'opacity-70' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <StatusText
                            label={proj.status}
                            tone={proj.status === 'Completed' ? 'positive' : proj.status === 'In progress' ? 'accent' : proj.status === 'Blocked' ? 'danger' : 'neutral'}
                          />
                          <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                          <span className="font-medium text-[#6A707C]">{proj.department}</span>
                          <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                          <span className="text-[#6A707C]">{proj.priority} priority</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedProjectId(proj.id)}
                          className="text-left text-base font-bold text-[#111318] hover:text-[var(--brand-accent)] mt-1 leading-snug cursor-pointer"
                        >
                          {proj.name}
                        </button>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateProject(proj.id, { archived: !proj.archived })}
                          aria-label={proj.archived ? `Unarchive ${proj.name}` : `Archive ${proj.name}`}
                          className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#111318] hover:bg-[#F3F4F6] cursor-pointer"
                        >
                          {proj.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProject(proj)}
                          aria-label={`Edit ${proj.name}`}
                          className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#111318] hover:bg-[#F3F4F6] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'project', id: proj.id, label: proj.name })}
                          aria-label={`Delete ${proj.name}`}
                          className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {proj.objective && <p className="text-xs text-[#3E434E] leading-relaxed">{proj.objective}</p>}

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-[#6A707C]">
                        <span>Progress</span>
                        <span className="font-mono-num font-semibold text-[#111318]">{proj.progress}%</span>
                      </div>
                      <ProgressBar value={proj.progress} max={100} />
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECEEF2] text-[11px] text-[#6A707C]">
                      <div>
                        Tasks: <strong className="text-[#111318] font-mono-num">{doneTasks}/{projTasks.length}</strong>
                      </div>
                      <div>
                        Milestones: <strong className="text-[#111318] font-mono-num">{doneMilestones}/{proj.milestones.length}</strong>
                      </div>
                      <div className="text-right">
                        <strong className="text-[#111318] font-mono-num">{formatCurrencyKES(proj.budget)}</strong>
                      </div>
                    </div>

                    <AttachmentStrip attachments={proj.attachments} maxVisible={3} />

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#6A707C]">
                        {proj.startDate ? formatShortDate(proj.startDate) : 'TBD'}
                        {proj.endDate ? ` → ${formatShortDate(proj.endDate)}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCreateTask(proj)}
                          className="text-xs font-semibold text-[#111318] hover:text-[var(--brand-accent)] cursor-pointer"
                        >
                          + Task
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedProjectId(proj.id)}
                          className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
                        >
                          Open workspace →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TASKS VIEW: LIST / KANBAN / CALENDAR */}
      {mode === 'tasks' && displayMode === 'list' && (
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
                action={<PrimaryButton onClick={() => openCreateTask()}>New Task</PrimaryButton>}
              />
            </div>
          ) : (
            <div className="divide-y divide-[#ECEEF2]">
              {filtered.map((task) => {
                const done = task.status === 'Completed';
                const cancelled = task.status === 'Cancelled';
                const overdue = !done && !cancelled && isOverdue(task.dueDate);
                const linkedCamp = state.campaigns.find((c) => c.id === task.campaignId);
                const linkedProj = state.projects.find((p) => p.id === task.projectId);
                const doneSub = (task.subtasks || []).filter((s) => s.done).length;
                const badgeLabel = done
                  ? 'COMPLETED'
                  : cancelled
                    ? 'CANCELLED'
                    : task.status === 'Blocked'
                      ? 'BLOCKED'
                      : task.status === 'In progress'
                        ? 'IN PROGRESS'
                        : overdue
                          ? 'OVERDUE'
                          : 'NOT STARTED';
                const badgeClass = done
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : cancelled
                    ? 'bg-[#F3F4F6] text-[#6B7280]'
                    : task.status === 'Blocked'
                      ? 'bg-[#FEE2E2] text-[#B91C1C]'
                      : task.status === 'In progress'
                        ? 'bg-[#FFF3EC] text-[#E85000]'
                        : overdue
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : 'bg-[#E5E7EB] text-[#374151]';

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
                          <div className={`text-sm font-bold leading-snug ${done || cancelled ? 'line-through text-[#6A707C]' : 'text-[#111318]'}`}>
                            {task.title}
                          </div>
                          {task.description && (
                            <div className="text-xs text-[#3E434E] mt-0.5 line-clamp-1">{task.description}</div>
                          )}
                          <div className="text-[11px] text-[#6A707C] mt-1">
                            Due {task.dueDate ? formatShortDate(task.dueDate) : 'No date'}
                            {` · ${linkedProj?.name || task.project}`}
                            {task.department ? ` · ${task.department}` : ''}
                            {task.estimatedEffort ? ` · ${task.estimatedEffort}` : ''}
                            {linkedCamp ? ` · ${linkedCamp.name}` : ''}
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-2">
                            <div className="flex items-center">
                              <span className="w-6 h-6 rounded-full bg-[#E0E7FF] text-[#3730A3] text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                                {getInitials(linkedProj?.name || task.project || 'RD')}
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
                                onClick={() => openEditTask(task)}
                                aria-label={`Edit "${task.title}"`}
                                className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#111318] hover:bg-[#F3F4F6] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ type: 'task', id: task.id, label: task.title })}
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

                          <AttachmentStrip attachments={task.attachments} maxVisible={3} />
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
      )}

      {/* KANBAN BOARD VIEW */}
      {mode === 'tasks' && displayMode === 'kanban' && (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {(['Not started', 'In progress', 'Blocked', 'Completed'] as TaskStatus[]).map((colStatus) => {
            const colItems = filtered.filter((t) => t.status === colStatus);
            return (
              <div key={colStatus} className="surface-card p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#ECEEF2] pb-2.5">
                  <span className="text-xs font-bold text-[#111318] uppercase tracking-wider">{colStatus}</span>
                  <span className="font-mono-num text-xs font-bold text-[#6A707C]">{colItems.length}</span>
                </div>
                {colItems.length === 0 ? (
                  <p className="text-xs text-[#6A707C] py-4 text-center">No {colStatus.toLowerCase()} tasks</p>
                ) : (
                  <div className="space-y-2.5">
                    {colItems.map((task) => (
                      <div key={task.id} className="rounded-xl border border-[#ECEEF2] bg-[#FAFBFD] p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openEditTask(task)}
                            className="text-left text-xs font-bold text-[#111318] hover:text-[var(--brand-accent)] leading-snug cursor-pointer"
                          >
                            {task.title}
                          </button>
                          <span className="text-[10px] font-semibold text-[#6A707C] shrink-0">{task.priority}</span>
                        </div>
                        <div className="text-[11px] text-[#6A707C]">
                          {task.dueDate ? formatShortDate(task.dueDate) : 'No date'} · {task.project}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {colStatus !== 'Not started' && (
                            <button
                              type="button"
                              onClick={() => updateTask(task.id, { status: 'Not started' })}
                              className="text-[10px] font-semibold px-2 py-1 rounded-md border border-[#E6E8EE] bg-white text-[#3E434E] hover:text-[#111318] cursor-pointer"
                            >
                              Not started
                            </button>
                          )}
                          {colStatus !== 'In progress' && (
                            <button
                              type="button"
                              onClick={() => updateTask(task.id, { status: 'In progress' })}
                              className="text-[10px] font-semibold px-2 py-1 rounded-md border border-[#E6E8EE] bg-white text-[#3E434E] hover:text-[#111318] cursor-pointer"
                            >
                              In progress
                            </button>
                          )}
                          {colStatus !== 'Blocked' && (
                            <button
                              type="button"
                              onClick={() => updateTask(task.id, { status: 'Blocked' })}
                              className="text-[10px] font-semibold px-2 py-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] cursor-pointer"
                            >
                              Blocked
                            </button>
                          )}
                          {colStatus !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() => toggleTaskComplete(task.id)}
                              className="text-[10px] font-semibold px-2 py-1 rounded-md bg-[#ECFDF5] text-[#15803D] cursor-pointer"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* CALENDAR / SCHEDULE GROUPED VIEW */}
      {mode === 'tasks' && displayMode === 'calendar' && (
        <section className="space-y-3">
          {calendarGroups.length === 0 ? (
            <EmptyState
              title="No scheduled tasks"
              description="Assign due dates to tasks to view your chronological schedule."
              action={<PrimaryButton onClick={() => openCreateTask()}>New Task</PrimaryButton>}
            />
          ) : (
            calendarGroups.map(([dateKey, items]) => (
              <div key={dateKey} className="surface-card overflow-hidden">
                <div className="px-4 py-2.5 bg-[#FAFBFD] border-b border-[#ECEEF2] flex items-center justify-between">
                  <div className="text-xs font-bold text-[#111318]">
                    {dateKey === 'No due date' ? 'No due date' : formatShortDate(dateKey)}
                    {dateKey === todayIso && (
                      <span className="ml-2 text-[10px] font-bold text-[var(--brand-accent)]">TODAY</span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono-num text-[#6A707C]">{items.length} task(s)</span>
                </div>
                <div className="divide-y divide-[#ECEEF2]">
                  {items.map((task) => {
                    const done = task.status === 'Completed';
                    return (
                      <div key={task.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleTaskComplete(task.id)}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                              done ? 'bg-[#15803D] border-[#15803D] text-white' : 'border-[#CFD4DD] bg-white'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="min-w-0">
                            <div className={`text-sm font-semibold truncate ${done ? 'line-through text-[#6A707C]' : 'text-[#111318]'}`}>
                              {task.title}
                            </div>
                            <div className="text-[11px] text-[#6A707C]">
                              {task.project} {task.department ? `· ${task.department}` : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditTask(task)}
                          className="text-xs font-semibold text-[var(--brand-accent)] shrink-0 cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* PROJECT DETAIL WORKSPACE MODAL */}
      <Modal
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProjectId(null)}
        title={selectedProject?.name ?? 'Project Workspace'}
        maxWidth="xl"
        footer={
          selectedProject ? (
            <>
              <SecondaryButton onClick={() => setSelectedProjectId(null)}>Close</SecondaryButton>
              <SecondaryButton
                onClick={() => {
                  const target = selectedProject;
                  setSelectedProjectId(null);
                  openEditProject(target);
                }}
              >
                <Edit3 className="w-4 h-4" />
                Edit Project
              </SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  const target = selectedProject;
                  setSelectedProjectId(null);
                  openCreateTask(target);
                }}
              >
                <Plus className="w-4 h-4" />
                Add task to project
              </PrimaryButton>
            </>
          ) : undefined
        }
      >
        {selectedProject && (() => {
          const projTasks = state.tasks.filter(
            (t) =>
              t.projectId === selectedProject.id ||
              t.project.trim().toLowerCase() === selectedProject.name.trim().toLowerCase()
          );
          const linkedObj = state.strategy.objectives?.find((o) => o.id === selectedProject.objectiveId);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <StatusText
                  label={selectedProject.status}
                  tone={selectedProject.status === 'Completed' ? 'positive' : selectedProject.status === 'In progress' ? 'accent' : selectedProject.status === 'Blocked' ? 'danger' : 'neutral'}
                />
                <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                <span className="font-semibold text-[#111318]">{selectedProject.department}</span>
                {selectedProject.owner && (
                  <>
                    <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                    <span className="text-[#6A707C]">{selectedProject.owner}</span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                <span className="text-[#6A707C]">{selectedProject.priority} priority</span>
                <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                <span className="font-mono-num text-[#111318]">Budget {formatCurrencyKES(selectedProject.budget)}</span>
              </div>

              {selectedProject.objective && (
                <div className="p-3 rounded-xl bg-[#F5F6FA] text-xs text-[#3E434E]">
                  <strong className="text-[#111318]">Objective:</strong> {selectedProject.objective}
                  {linkedObj && <div className="mt-1 text-[11px] text-[#6A707C]">Linked OKR: {linkedObj.objective}</div>}
                </div>
              )}

              {selectedProject.description && (
                <p className="text-sm text-[#3E434E] leading-relaxed">{selectedProject.description}</p>
              )}

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#6A707C]">
                  <span>Overall progress</span>
                  <span className="font-mono-num font-semibold text-[#111318]">{selectedProject.progress}%</span>
                </div>
                <ProgressBar value={selectedProject.progress} max={100} />
              </div>

              <div>
                <div className="text-xs font-bold text-[#111318] mb-2">
                  Milestones ({selectedProject.milestones.filter((m) => m.done).length}/{selectedProject.milestones.length})
                </div>
                {selectedProject.milestones.length === 0 ? (
                  <p className="text-xs text-[#6A707C]">No milestones defined yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedProject.milestones.map((m) => (
                      <label key={m.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAFBFD] border border-[#ECEEF2] text-xs cursor-pointer">
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={m.done}
                            onChange={() => toggleProjectMilestone(selectedProject.id, m.id)}
                            className="w-4 h-4 accent-[var(--brand-accent)]"
                          />
                          <span className={m.done ? 'line-through text-[#6A707C]' : 'font-medium text-[#111318]'}>{m.title}</span>
                        </span>
                        {m.dueDate && <span className="text-[11px] text-[#6A707C] shrink-0">{formatShortDate(m.dueDate)}</span>}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-bold text-[#111318] mb-2">Linked Tasks ({projTasks.length})</div>
                {projTasks.length === 0 ? (
                  <p className="text-xs text-[#6A707C]">No tasks linked to this project yet.</p>
                ) : (
                  <div className="divide-y divide-[#ECEEF2] border border-[#ECEEF2] rounded-xl">
                    {projTasks.map((t) => (
                      <div key={t.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2.5 text-xs min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={t.status === 'Completed'}
                            onChange={() => toggleTaskComplete(t.id)}
                            className="w-4 h-4 accent-[var(--brand-accent)]"
                          />
                          <span className={t.status === 'Completed' ? 'line-through text-[#6A707C]' : 'font-medium text-[#111318]'}>
                            {t.title}
                          </span>
                        </label>
                        <span className="text-[11px] text-[#6A707C] shrink-0">
                          {t.dueDate ? formatShortDate(t.dueDate) : 'No date'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(selectedProject.campaignIds.length > 0 || selectedProject.partnerIds.length > 0) && (
                <div className="pt-2 border-t border-[#ECEEF2] text-xs text-[#6A707C] space-y-1">
                  {selectedProject.campaignIds.length > 0 && (
                    <div>
                      <strong className="text-[#111318]">Campaigns:</strong>{' '}
                      {selectedProject.campaignIds.map((cid) => state.campaigns.find((c) => c.id === cid)?.name || cid).join(', ')}
                    </div>
                  )}
                  {selectedProject.partnerIds.length > 0 && (
                    <div>
                      <strong className="text-[#111318]">Partners:</strong>{' '}
                      {selectedProject.partnerIds.map((pid) => state.partnerships.find((p) => p.id === pid)?.organization || pid).join(', ')}
                    </div>
                  )}
                </div>
              )}

              {selectedProject.attachments && selectedProject.attachments.length > 0 && (
                <div className="pt-2 border-t border-[#ECEEF2] space-y-1.5">
                  <div className="text-xs font-bold text-[#111318]">Project files &amp; images</div>
                  <AttachmentStrip attachments={selectedProject.attachments} maxVisible={6} />
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* CREATE / EDIT PROJECT MODAL */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title={editingProject ? 'Edit Project' : 'New Project'}
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setProjectModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="proj-form">Save Project</PrimaryButton>
          </>
        }
      >
        <form id="proj-form" onSubmit={handleSaveProject} className="space-y-4">
          <div>
            <FieldLabel htmlFor="p-name" required>Project name</FieldLabel>
            <input id="p-name" value={pName} onChange={(e) => setPName(e.target.value)} className={inputClass} required />
          </div>
          <ExpandableDetails
            key={editingProject?.id ?? (projectModalOpen ? 'new-proj' : 'closed-proj')}
            label="Add details"
            hint="Department, status, dates, links & milestones"
            defaultOpen={Boolean(editingProject)}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <FieldLabel htmlFor="p-dept">Department</FieldLabel>
                <select id="p-dept" value={pDept} onChange={(e) => setPDept(e.target.value)} className={inputClass}>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="p-st">Status</FieldLabel>
                <select id="p-st" value={pStatus} onChange={(e) => setPStatus(e.target.value as ProjectStatus)} className={inputClass}>
                  <option value="Not started">Not started</option>
                  <option value="In progress">In progress</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="p-prio">Priority</FieldLabel>
                <select id="p-prio" value={pPrio} onChange={(e) => setPPrio(e.target.value as PriorityLevel)} className={inputClass}>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="p-prog">Progress %</FieldLabel>
                <input id="p-prog" type="number" min="0" max="100" value={pProgress} onChange={(e) => setPProgress(e.target.value)} className={inputClass} />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><FieldLabel htmlFor="p-own">Owner</FieldLabel><input id="p-own" value={pOwner} onChange={(e) => setPOwner(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="p-start">Start date</FieldLabel><input id="p-start" type="date" value={pStart} onChange={(e) => setPStart(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="p-end">End date</FieldLabel><input id="p-end" type="date" value={pEnd} onChange={(e) => setPEnd(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="p-bud">Budget (KES)</FieldLabel><input id="p-bud" type="number" min="0" value={pBudget} onChange={(e) => setPBudget(e.target.value)} className={inputClass} /></div>
            </div>
            <div><FieldLabel htmlFor="p-obj">Objective</FieldLabel><input id="p-obj" value={pObj} onChange={(e) => setPObj(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="p-desc">Description</FieldLabel><textarea id="p-desc" value={pDesc} onChange={(e) => setPDesc(e.target.value)} className={textareaClass} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="p-okrid">Linked Strategic Objective</FieldLabel>
                <select id="p-okrid" value={pObjectiveId} onChange={(e) => setPObjectiveId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {(state.strategy.objectives ?? []).map((o) => <option key={o.id} value={o.id}>{o.objective}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="p-iniid">Linked Initiative</FieldLabel>
                <select id="p-iniid" value={pInitiativeId} onChange={(e) => setPInitiativeId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {state.strategy.initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </div>
            </div>
            {state.campaigns.length > 0 && (
              <div>
                <FieldLabel>Linked campaigns</FieldLabel>
                <div className="flex flex-wrap gap-2 mt-1 max-h-24 overflow-y-auto">
                  {state.campaigns.map((c) => (
                    <label key={c.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                      <input type="checkbox" checked={pCampaignIds.includes(c.id)} onChange={() => toggleId(pCampaignIds, c.id, setPCampaignIds)} className="accent-[var(--brand-accent)]" />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {state.partnerships.length > 0 && (
              <div>
                <FieldLabel>Linked partners</FieldLabel>
                <div className="flex flex-wrap gap-2 mt-1 max-h-24 overflow-y-auto">
                  {state.partnerships.map((p) => (
                    <label key={p.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                      <input type="checkbox" checked={pPartnerIds.includes(p.id)} onChange={() => toggleId(pPartnerIds, p.id, setPPartnerIds)} className="accent-[var(--brand-accent)]" />
                      <span>{p.organization}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div>
              <FieldLabel htmlFor="p-ms">Milestones (one per line, optional "| YYYY-MM-DD", prefix [x] if done)</FieldLabel>
              <textarea id="p-ms" value={pMilestonesText} onChange={(e) => setPMilestonesText(e.target.value)} className={textareaClass} />
            </div>
            <div><FieldLabel htmlFor="p-notes">Notes</FieldLabel><textarea id="p-notes" value={pNotes} onChange={(e) => setPNotes(e.target.value)} className={textareaClass} /></div>
            <AttachmentField
              label="Project files & images"
              helperText="Attach project briefs, event flyers, floorplans, or receipts offline."
              value={pAttachments}
              onChange={setPAttachments}
              category="project"
            />
          </ExpandableDetails>
        </form>
      </Modal>

      {/* CREATE / EDIT TASK MODAL */}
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
        <form id="task-form" onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <FieldLabel htmlFor="t-title" required>Task title</FieldLabel>
            <input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
          </div>
          <ExpandableDetails
            key={editing?.id ?? (modalOpen ? 'new-task' : 'closed-task')}
            label="Add details"
            hint="Priority, due date, project, links & checklist"
            defaultOpen={Boolean(editing)}
          >
            <div>
              <FieldLabel htmlFor="t-desc">Description</FieldLabel>
              <textarea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} className={textareaClass} placeholder="Context and exact execution details" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                  <option value="Not started">Not started</option>
                  <option value="In progress">In progress</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="t-due">Due date</FieldLabel>
                <input id="t-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
              </div>
              <div>
                <FieldLabel htmlFor="t-eff">Est. effort</FieldLabel>
                <input id="t-eff" value={estimatedEffort} onChange={(e) => setEstimatedEffort(e.target.value)} className={inputClass} placeholder="e.g. 45 mins" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <FieldLabel htmlFor="t-own">Owner</FieldLabel>
                <input id="t-own" value={owner} onChange={(e) => setOwner(e.target.value)} className={inputClass} />
              </div>
              <div>
                <FieldLabel htmlFor="t-crit">Completion criteria</FieldLabel>
                <input id="t-crit" value={completionCriteria} onChange={(e) => setCompletionCriteria(e.target.value)} className={inputClass} placeholder="What proves it is done?" />
              </div>
              <div>
                <FieldLabel htmlFor="t-url">Link / URL</FieldLabel>
                <input id="t-url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className={inputClass} placeholder="https://radaa.app/..." />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <FieldLabel htmlFor="t-projid">Project</FieldLabel>
                <select
                  id="t-projid"
                  value={projectId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setProjectId(nextId);
                    const found = state.projects.find((p) => p.id === nextId);
                    if (found) {
                      setProject(found.name);
                      if (found.department) setDepartment(found.department);
                    }
                  }}
                  className={inputClass}
                >
                  <option value="">Custom / General</option>
                  {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="t-dept">Department</FieldLabel>
                <select id="t-dept" value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass}>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="t-camp">Campaign link</FieldLabel>
                <select id="t-camp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            {!projectId && (
              <div>
                <FieldLabel htmlFor="t-proj">Custom project label</FieldLabel>
                <input id="t-proj" value={project} onChange={(e) => setProject(e.target.value)} className={inputClass} />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="t-obj">Strategic objective</FieldLabel>
                <select id="t-obj" value={objectiveId} onChange={(e) => setObjectiveId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {(state.strategy.objectives ?? []).map((o) => <option key={o.id} value={o.id}>{o.objective}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="t-feat">Product feature</FieldLabel>
                <select id="t-feat" value={featureId} onChange={(e) => setFeatureId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {state.productFeatures.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="t-cnt">Content item</FieldLabel>
                <select id="t-cnt" value={contentId} onChange={(e) => setContentId(e.target.value)} className={inputClass}>
                  <option value="">None</option>
                  {state.content.slice(0, 40).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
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
            <AttachmentField
              label="Task screenshots & files"
              helperText="Save reference screenshots, receipts, or PDFs directly offline."
              value={attachments}
              onChange={setAttachments}
              category="task"
            />
          </ExpandableDetails>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'project') deleteProject(deleteTarget.id);
          else deleteTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title={`Delete ${deleteTarget?.type ?? 'item'}?`}
        description={`Delete "${deleteTarget?.label ?? ''}"?`}
      />
    </div>
  );
}
