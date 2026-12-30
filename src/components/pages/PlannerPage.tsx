import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Filter, Flag, Handshake, Plus, Search } from 'lucide-react';
import {
  CONTENT_OBJECTIVES,
  EDITORIAL_SERIES_LIST,
  getItemPlatforms,
  resolveContentStage,
} from '../../data/contentHqSeeds';
import { NAIROBI_WEEKLY_RHYTHM } from '../../data/executionSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentItem, ContentObjective, ContentStatus, EditorialSeries, Platform } from '../../types/growth';
import { formatFullDate, formatShortDate, getCalendarCells, getNairobiWeekdayIndex, getTodayISO } from '../../utils/dates';
import { Modal } from '../ui/Modal';
import {
  contentStatusTone,
  EmptyState,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  StatusText,
} from '../ui/Primitives';

type PlannerView = 'Day' | 'Month' | 'All';
type CalendarCategory = 'All' | 'Content' | 'Tasks' | 'Follow-ups' | 'Milestones';
const PLATFORMS: Array<'All' | Platform> = ['All', 'Instagram', 'TikTok', 'X', 'WhatsApp', 'Facebook', 'YouTube', 'Google Search', 'Other'];
const STATUS_BUTTONS: ContentStatus[] = ['Idea', 'Draft', 'Ready', 'Scheduled', 'Published'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekStrip(anchorIso: string): Array<{ iso: string; weekday: string; day: number }> {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const anchor = new Date(y, m - 1, d);
  const offsetToMon = (anchor.getDay() + 6) % 7;
  const start = new Date(y, m - 1, d - offsetToMon);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return {
      iso,
      weekday: dt.toLocaleDateString('en-GB', { weekday: 'short' }),
      day: dt.getDate(),
    };
  });
}

function statusBtnClass(status: ContentStatus, active: boolean): string {
  if (!active) return 'border border-[#E6E8EE] bg-white text-[#3E434E] hover:bg-[#F5F6FA]';
  if (status === 'Published') return 'border border-[#16A34A] bg-[#16A34A] text-white';
  if (status === 'Scheduled') return 'border border-[var(--brand-accent)] bg-[var(--brand-accent)] text-white';
  if (status === 'Ready') return 'border border-[#D97706] bg-[#D97706] text-white';
  if (status === 'Draft') return 'border border-[#2563EB] bg-[#2563EB] text-white';
  return 'border border-[#111318] bg-[#111318] text-white';
}

export function PlannerPage() {
  const { state, updateContent, updateContentStatus, addContent, toggleTaskComplete, toggleProjectMilestone } = useGrowth();

  const [view, setView] = useState<PlannerView>('Day');
  const [categoryFilter, setCategoryFilter] = useState<CalendarCategory>('All');
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [seriesFilter, setSeriesFilter] = useState<'All' | EditorialSeries>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ContentStatus>('All');
  const [objectiveFilter, setObjectiveFilter] = useState<'All' | ContentObjective>('All');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [search, setSearch] = useState('');

  const today = new Date();
  const [cursorYear, setCursorYear] = useState(today.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string>(getTodayISO());

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [schedTitle, setSchedTitle] = useState('');
  const [schedPlatform, setSchedPlatform] = useState<Platform>('Instagram');
  const [schedDate, setSchedDate] = useState(getTodayISO());
  const [schedExistingId, setSchedExistingId] = useState('');

  const filteredContent = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.content.filter((c) => {
      if (c.archived) return false;
      if (platformFilter !== 'All' && !getItemPlatforms(c).includes(platformFilter)) return false;
      if (seriesFilter !== 'All' && c.editorialSeries !== seriesFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (objectiveFilter !== 'All' && c.objective !== objectiveFilter) return false;
      if (q && !`${c.title} ${getItemPlatforms(c).join(' ')} ${c.format} ${c.show || ''} ${c.editorialSeries || ''} ${c.objective || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.content, platformFilter, seriesFilter, statusFilter, objectiveFilter, search]);

  const byDateMap = useMemo(() => {
    const map = new Map<string, ContentItem[]>();
    filteredContent.forEach((item) => {
      const key =
        item.status === 'Published'
          ? item.publishedDate || item.scheduledDate || item.plannedDate
          : item.scheduledDate || item.plannedDate;
      if (!key) return;
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    });
    return map;
  }, [filteredContent]);

  const tasksByDateMap = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, typeof state.tasks>();
    state.tasks.forEach((task) => {
      if (!task.dueDate || task.status === 'Cancelled') return;
      if (q && !`${task.title} ${task.project} ${task.department || ''}`.toLowerCase().includes(q)) return;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    });
    return map;
  }, [state.tasks, search]);

  const followUpsByDateMap = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, typeof state.partnerships>();
    state.partnerships.forEach((p) => {
      if (!p.nextFollowUp || p.stage === 'Archived' || p.stage === 'Declined') return;
      if (q && !`${p.organization} ${p.category} ${p.opportunity}`.toLowerCase().includes(q)) return;
      const list = map.get(p.nextFollowUp) ?? [];
      list.push(p);
      map.set(p.nextFollowUp, list);
    });
    return map;
  }, [state.partnerships, search]);

  const milestonesByDateMap = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, Array<{ projectId: string; projectName: string; milestoneId: string; title: string; dueDate: string; done: boolean }>>();
    state.projects.forEach((proj) => {
      if (proj.archived) return;
      proj.milestones.forEach((ms) => {
        if (!ms.dueDate) return;
        if (q && !`${ms.title} ${proj.name}`.toLowerCase().includes(q)) return;
        const list = map.get(ms.dueDate) ?? [];
        list.push({ projectId: proj.id, projectName: proj.name, milestoneId: ms.id, title: ms.title, dueDate: ms.dueDate, done: ms.done });
        map.set(ms.dueDate, list);
      });
    });
    return map;
  }, [state.projects, search]);

  const getCountForDate = (iso: string) => {
    let total = 0;
    if (categoryFilter === 'All' || categoryFilter === 'Content') total += (byDateMap.get(iso) ?? []).length;
    if (categoryFilter === 'All' || categoryFilter === 'Tasks') total += (tasksByDateMap.get(iso) ?? []).length;
    if (categoryFilter === 'All' || categoryFilter === 'Follow-ups') total += (followUpsByDateMap.get(iso) ?? []).length;
    if (categoryFilter === 'All' || categoryFilter === 'Milestones') total += (milestonesByDateMap.get(iso) ?? []).length;
    return total;
  };

  const calendarCells = useMemo(() => getCalendarCells(cursorYear, cursorMonth), [cursorYear, cursorMonth]);
  const weekDays = useMemo(() => getWeekStrip(selectedDay), [selectedDay]);
  const monthLabel = new Date(cursorYear, cursorMonth, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const todayIso = getTodayISO();
  const activeRhythm = NAIROBI_WEEKLY_RHYTHM[getNairobiWeekdayIndex(selectedDay)] ?? NAIROBI_WEEKLY_RHYTHM[0];

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
    const dayStr = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
    setSelectedDay(dayStr);
  };

  const selectedDayItems = categoryFilter === 'All' || categoryFilter === 'Content' ? (byDateMap.get(selectedDay) ?? []) : [];
  const selectedDayTasks = categoryFilter === 'All' || categoryFilter === 'Tasks' ? (tasksByDateMap.get(selectedDay) ?? []) : [];
  const selectedDayFollowUps = categoryFilter === 'All' || categoryFilter === 'Follow-ups' ? (followUpsByDateMap.get(selectedDay) ?? []) : [];
  const selectedDayMilestones = categoryFilter === 'All' || categoryFilter === 'Milestones' ? (milestonesByDateMap.get(selectedDay) ?? []) : [];

  const unscheduledItems = useMemo(
    () => filteredContent.filter((c) => !c.plannedDate && c.status !== 'Published'),
    [filteredContent]
  );

  const summary = useMemo(() => ({
    total: filteredContent.length,
    idea: filteredContent.filter((c) => c.status === 'Idea').length,
    draft: filteredContent.filter((c) => c.status === 'Draft').length,
    ready: filteredContent.filter((c) => c.status === 'Ready').length,
    scheduled: filteredContent.filter((c) => c.status === 'Scheduled').length,
    published: filteredContent.filter((c) => c.status === 'Published').length,
    onDay: selectedDayItems.length + selectedDayTasks.length + selectedDayFollowUps.length + selectedDayMilestones.length,
    unsched: unscheduledItems.length,
  }), [filteredContent, selectedDayItems.length, selectedDayTasks.length, selectedDayFollowUps.length, selectedDayMilestones.length, unscheduledItems.length]);

  const listToRender = useMemo(() => {
    if (view === 'All') {
      return [...filteredContent].sort((a, b) => (a.plannedDate || '9999').localeCompare(b.plannedDate || '9999'));
    }
    if (selectedDayItems.length > 0) return selectedDayItems;
    if (selectedDayTasks.length === 0 && selectedDayFollowUps.length === 0 && selectedDayMilestones.length === 0) {
      return categoryFilter === 'All' || categoryFilter === 'Content' ? unscheduledItems.slice(0, 8) : [];
    }
    return [];
  }, [view, filteredContent, selectedDayItems, selectedDayTasks.length, selectedDayFollowUps.length, selectedDayMilestones.length, unscheduledItems, categoryFilter]);

  const openScheduleNew = (dateIso: string) => {
    setEditingItem(null);
    setSchedExistingId('');
    setSchedTitle('');
    setSchedPlatform('Instagram');
    setSchedDate(dateIso);
    setScheduleModalOpen(true);
  };

  const openMoveItem = (item: ContentItem) => {
    setEditingItem(item);
    setSchedDate(item.plannedDate || getTodayISO());
    setSchedPlatform(item.platform);
    setSchedTitle(item.title);
    setScheduleModalOpen(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem) {
      updateContent(editingItem.id, {
        plannedDate: schedDate,
        platform: schedPlatform,
        status: editingItem.status === 'Idea' || editingItem.status === 'Draft' ? 'Scheduled' : editingItem.status,
      });
    } else if (schedExistingId) {
      updateContent(schedExistingId, { plannedDate: schedDate, status: 'Scheduled' });
    } else if (schedTitle.trim()) {
      addContent({
        title: schedTitle.trim(),
        platform: schedPlatform,
        format: 'Post',
        category: 'Discovery',
        status: 'Scheduled',
        priority: 'Medium',
        hook: '',
        script: '',
        supportingLine: '',
        caption: '',
        hashtags: '#Radaa #Nairobi',
        creativeDirection: '',
        callToAction: '',
        assetRef: '',
        plannedDate: schedDate,
        publishedDate: '',
        campaignId: state.campaigns[0]?.id ?? '',
        notes: '',
        performance: { reach: 0, impressions: 0, engagement: 0, shares: 0, saves: 0, linkClicks: 0 },
      });
    } else {
      return;
    }
    setSelectedDay(schedDate);
    setScheduleModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header matching Screenshot 3 */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <h1 className="text-xl sm:text-2xl font-bold text-[#111318]">Content Calendar</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilterBar((v) => !v)}
            aria-label="Search or filter calendar"
            className="w-10 h-10 rounded-xl bg-white border border-[#E6E8EE] flex items-center justify-center text-[#111318] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openScheduleNew(selectedDay)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[var(--brand-accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Schedule
          </button>
        </div>
      </div>

      {showFilterBar && (
        <div className="surface-card p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts & features..."
            className="h-10 px-4 rounded-xl bg-[#F3F4F6] text-sm text-[#111318] focus:outline-none"
          />
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'All' | Platform)}
            aria-label="Filter by platform"
            className="h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
          >
            {PLATFORMS.map((p) => <option key={p} value={p}>{p === 'All' ? 'All platforms' : p}</option>)}
          </select>
          <select
            value={seriesFilter}
            onChange={(e) => setSeriesFilter(e.target.value as 'All' | EditorialSeries)}
            aria-label="Filter by editorial series"
            className="h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
          >
            <option value="All">All series</option>
            {EDITORIAL_SERIES_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ContentStatus)}
            aria-label="Filter by status"
            className="h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
          >
            <option value="All">All statuses</option>
            {STATUS_BUTTONS.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
          <select
            value={objectiveFilter}
            onChange={(e) => setObjectiveFilter(e.target.value as 'All' | ContentObjective)}
            aria-label="Filter by objective"
            className="h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111318] focus:outline-none"
          >
            <option value="All">All objectives</option>
            {CONTENT_OBJECTIVES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      )}

      {/* Centered Month Switcher + Horizontal 7-Day Strip (exact Screenshot 3) */}
      <section className="surface-card p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="w-8 h-8 rounded-full hover:bg-[#F3F4F6] flex items-center justify-center text-[#111318] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-[#111318]">{monthLabel}</span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="w-8 h-8 rounded-full hover:bg-[#F3F4F6] flex items-center justify-center text-[#111318] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((wd) => {
            const active = wd.iso === selectedDay;
            const count = getCountForDate(wd.iso);
            return (
              <button
                key={wd.iso}
                type="button"
                onClick={() => setSelectedDay(wd.iso)}
                className={`min-h-[62px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-accent)] text-white shadow-sm'
                    : 'bg-transparent text-[#111318] hover:bg-[#F5F6FA]'
                }`}
              >
                <span className={`text-[10px] font-medium ${active ? 'text-white/85' : 'text-[#6A707C]'}`}>
                  {wd.weekday}
                </span>
                <span className="text-[15px] font-bold tabular-nums leading-none">{wd.day}</span>
                <span
                  className={`w-1 h-1 rounded-full ${
                    active ? 'bg-white/90' : count > 0 ? 'bg-[var(--brand-accent)]' : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Mon-Sun Nairobi Publishing Rhythm Focus */}
        <div className="rounded-xl bg-[#F5F6FA] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
          <div className="min-w-0">
            <span className="font-bold text-[var(--brand-accent)]">{activeRhythm.dayName} Rhythm (EAT):</span>{' '}
            <span className="font-semibold text-[#111318]">{activeRhythm.theme}</span>
            <span className="text-[#6A707C]"> — {activeRhythm.focus}</span>
          </div>
          <span className="text-[11px] font-semibold text-[#3E434E] shrink-0">{activeRhythm.platforms}</span>
        </div>

        {/* Unified Calendar Layer Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['All', 'Content', 'Tasks', 'Follow-ups', 'Milestones'] as CalendarCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`h-8 px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#111318] text-white'
                  : 'bg-[#F5F6FA] text-[#3E434E] hover:bg-[#ECEEF2]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Schedule Summary Micro-Stat Grid (exact Screenshot 3 Attendance Summary box) */}
      <section className="surface-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#111318]">Publishing Summary (all channels)</h2>
          <div className="inline-flex items-center gap-1 p-0.5 bg-[#F1F3F6] rounded-lg">
            {(['Day', 'Month', 'All'] as PlannerView[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setView(tab)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  view === tab ? 'bg-white text-[#111318] shadow-xs' : 'text-[#6A707C]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'Total', value: summary.total },
            { label: 'Idea', value: summary.idea },
            { label: 'Draft', value: summary.draft },
            { label: 'Ready', value: summary.ready },
            { label: 'Scheduled', value: summary.scheduled },
            { label: 'Published', value: summary.published },
            { label: 'This Day', value: summary.onDay },
            { label: 'Unsched.', value: summary.unsched },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-[#F4F5F8] px-2.5 py-2">
              <div className="text-[10px] font-medium text-[#6A707C] truncate">{stat.label}</div>
              <div className="text-[15px] font-bold text-[#111318] tabular-nums mt-0.5">{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {view === 'Month' ? (
        <section className="surface-card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#ECEEF2] bg-[#FAFBFD]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2 text-center text-[11px] font-semibold text-[#6A707C]">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendarCells.map((cell) => {
              const items = categoryFilter === 'All' || categoryFilter === 'Content' ? (byDateMap.get(cell.iso) ?? []) : [];
              const dayTasks = categoryFilter === 'All' || categoryFilter === 'Tasks' ? (tasksByDateMap.get(cell.iso) ?? []) : [];
              const dayFollows = categoryFilter === 'All' || categoryFilter === 'Follow-ups' ? (followUpsByDateMap.get(cell.iso) ?? []) : [];
              const dayMs = categoryFilter === 'All' || categoryFilter === 'Milestones' ? (milestonesByDateMap.get(cell.iso) ?? []) : [];
              const totalCount = items.length + dayTasks.length + dayFollows.length + dayMs.length;
              const isSelected = cell.iso === selectedDay;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setSelectedDay(cell.iso);
                    setView('Day');
                  }}
                  className={`min-h-[58px] sm:min-h-[82px] p-1.5 sm:p-2 border-b border-r border-[#ECEEF2] text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                    !cell.inMonth ? 'bg-[#F8F9FB] text-[#A0A7B3]' : 'bg-white text-[#111318]'
                  } ${isSelected ? 'ring-2 ring-inset ring-[var(--brand-accent)] bg-[var(--brand-accent-soft)]' : 'hover:bg-[#F5F6FA]'}`}
                >
                  <span className={`text-xs tabular-nums leading-none ${isToday ? 'font-bold text-[var(--brand-accent)]' : 'font-semibold'}`}>
                    {cell.day}
                  </span>
                  <div className="hidden sm:flex flex-col gap-1 w-full min-w-0">
                    {items.slice(0, 2).map((item) => (
                      <span
                        key={item.id}
                        className={`block truncate text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          item.status === 'Published' ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#FFF3EC] text-[#C74300]'
                        }`}
                      >
                        {item.title}
                      </span>
                    ))}
                    {dayTasks.slice(0, Math.max(0, 2 - items.length)).map((t) => (
                      <span key={t.id} className="block truncate text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB]">
                        Task: {t.title}
                      </span>
                    ))}
                    {totalCount > 2 && <span className="text-[10px] text-[#6A707C] px-1">+{totalCount - 2}</span>}
                  </div>
                  {totalCount > 0 && (
                    <span className="sm:hidden mt-auto text-[10px] font-bold text-[var(--brand-accent)] tabular-nums">
                      {totalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ) : listToRender.length === 0 && selectedDayTasks.length === 0 && selectedDayFollowUps.length === 0 && selectedDayMilestones.length === 0 ? (
        <EmptyState
          title="Nothing scheduled for this filter"
          description="Tap Schedule to assign a post to this date, or switch filter chips above."
          action={<PrimaryButton onClick={() => openScheduleNew(selectedDay)}>Schedule Post</PrimaryButton>}
        />
      ) : (
        <div className="space-y-4">
          {/* Tasks, Partner Follow-ups & Project Milestones Due on Selected Day */}
          {view !== 'All' && (selectedDayTasks.length > 0 || selectedDayFollowUps.length > 0 || selectedDayMilestones.length > 0) && (
            <section className="surface-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[#ECEEF2]">
                <h3 className="text-sm font-bold text-[#111318]">Execution Due · {formatFullDate(selectedDay)}</h3>
                <p className="text-[11px] text-[#6A707C] mt-0.5">Tasks, partner follow-ups &amp; milestones scheduled for this day</p>
              </div>
              <div className="divide-y divide-[#ECEEF2]">
                {selectedDayTasks.map((task) => (
                  <div key={task.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Toggle "${task.title}"`}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                          task.status === 'Completed' ? 'bg-[#16A34A] border-[#16A34A] text-white' : 'border-[#CFD4DD] bg-white'
                        }`}
                      >
                        {task.status === 'Completed' && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0">
                        <div className={`text-sm font-semibold ${task.status === 'Completed' ? 'line-through text-[#6A707C]' : 'text-[#111318]'}`}>{task.title}</div>
                        <div className="text-[11px] text-[#6A707C]">{task.department || task.project || 'Task'} · {task.priority}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] shrink-0">
                      {task.status}
                    </span>
                  </div>
                ))}
                {selectedDayFollowUps.map((p) => (
                  <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Handshake className="w-4 h-4 text-[var(--brand-accent)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111318]">Follow up: {p.organization}</div>
                        <div className="text-[11px] text-[#6A707C]">{p.category} · {p.stage}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#FFF3EC] text-[#C74300] shrink-0">CRM</span>
                  </div>
                ))}
                {selectedDayMilestones.map((ms) => (
                  <div key={ms.milestoneId} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleProjectMilestone(ms.projectId, ms.milestoneId)}
                        aria-label={`Toggle milestone "${ms.title}"`}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                          ms.done ? 'bg-[#16A34A] border-[#16A34A] text-white' : 'border-[#CFD4DD] bg-white'
                        }`}
                      >
                        {ms.done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0">
                        <div className={`text-sm font-semibold ${ms.done ? 'line-through text-[#6A707C]' : 'text-[#111318]'}`}>{ms.title}</div>
                        <div className="text-[11px] text-[#6A707C]">Project milestone · {ms.projectName}</div>
                      </div>
                    </div>
                    <Flag className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {listToRender.length > 0 && (
            <section className="surface-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[#ECEEF2] flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#111318]">
                    {view === 'All'
                      ? 'All Content Schedule'
                      : selectedDayItems.length > 0
                        ? `Content · ${formatFullDate(selectedDay)}`
                        : 'Ready to Schedule from Library'}
                  </h3>
                  <p className="text-[11px] text-[#6A707C] mt-0.5">
                    Tap a status button below any item to update it instantly
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilterBar(true)}
                  aria-label="Filter list"
                  className="w-8 h-8 rounded-lg border border-[#E6E8EE] flex items-center justify-center text-[#6A707C] cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-[#ECEEF2]">
                {listToRender.map((item) => (
                  <div key={item.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[15px] font-bold text-[#111318] leading-snug">{item.title}</div>
                        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5 text-xs">
                          <span className="font-semibold text-[var(--brand-accent)]">
                            {getItemPlatforms(item).join(', ')} · {item.format}
                            {item.editorialSeries
                              ? ` · ${item.editorialSeries}`
                              : item.show && item.show !== 'General'
                                ? ` · ${item.show}`
                                : ''}
                          </span>
                          <span className="text-[#6A707C]">
                            {resolveContentStage(item)}
                            {item.objective ? ` · ${item.objective}` : ''}
                          </span>
                          <span className="text-[#6A707C] inline-flex items-center gap-1 font-mono-num">
                            <CalendarDays className="w-3 h-3" />
                            {item.status === 'Published' && item.publishedDate
                              ? `Pub ${formatShortDate(item.publishedDate)}${item.scheduledDate || item.plannedDate ? ` (sched. ${formatShortDate(item.scheduledDate || item.plannedDate)})` : ''}`
                              : item.scheduledDate || item.plannedDate
                                ? formatShortDate(item.scheduledDate || item.plannedDate)
                                : 'Unscheduled'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openMoveItem(item)}
                        className="h-8 px-2.5 rounded-lg border border-[#E6E8EE] bg-[#F8F9FB] text-[11px] font-semibold text-[#111318] shrink-0 cursor-pointer"
                      >
                        {item.plannedDate ? 'Move' : 'Set date'}
                      </button>
                    </div>

                    {/* Segmented Status Buttons matching Screenshot 3 Mark Attendance rows */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {STATUS_BUTTONS.map((st) => {
                        const active = item.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateContentStatus(item.id, st)}
                            className={`h-8 px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${statusBtnClass(
                              st,
                              active
                            )}`}
                          >
                            {st}
                          </button>
                        );
                      })}
                    </div>
                    <div className="sr-only">
                      <StatusText label={item.status} tone={contentStatusTone(item.status)} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title={editingItem ? 'Move publishing date' : 'Schedule content'}
        maxWidth="md"
        footer={
          <>
            <SecondaryButton onClick={() => setScheduleModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="pl-form">Save</PrimaryButton>
          </>
        }
      >
        <form id="pl-form" onSubmit={handleSaveSchedule} className="space-y-4">
          {!editingItem && state.content.length > 0 && (
            <div>
              <FieldLabel htmlFor="pl-ex">Select existing idea (optional)</FieldLabel>
              <select
                id="pl-ex"
                value={schedExistingId}
                onChange={(e) => {
                  setSchedExistingId(e.target.value);
                  const found = state.content.find((c) => c.id === e.target.value);
                  if (found) {
                    setSchedTitle(found.title);
                    setSchedPlatform(found.platform);
                  }
                }}
                className={inputClass}
              >
                <option value="">Create new scheduled post</option>
                {state.content.filter((c) => c.status !== 'Published').map((c) => (
                  <option key={c.id} value={c.id}>{c.title} ({c.platform})</option>
                ))}
              </select>
            </div>
          )}
          {!schedExistingId && (
            <div>
              <FieldLabel htmlFor="pl-t" required>Post title</FieldLabel>
              <input
                id="pl-t"
                value={schedTitle}
                onChange={(e) => setSchedTitle(e.target.value)}
                disabled={Boolean(editingItem)}
                className={`${inputClass} ${editingItem ? 'bg-[#F5F6FA]' : ''}`}
                required={!schedExistingId}
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="pl-d" required>Planned date</FieldLabel>
              <input id="pl-d" type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} className={inputClass} required />
            </div>
            <div>
              <FieldLabel htmlFor="pl-p">Platform</FieldLabel>
              <select
                id="pl-p"
                value={schedPlatform}
                onChange={(e) => setSchedPlatform(e.target.value as Platform)}
                disabled={Boolean(schedExistingId)}
                className={inputClass}
              >
                {PLATFORMS.filter((p) => p !== 'All').map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
