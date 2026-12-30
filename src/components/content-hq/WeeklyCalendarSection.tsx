import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Image as ImageIcon,
  Layers,
  Plus,
  Video,
} from 'lucide-react';
import { getItemPlatforms } from '../../data/contentHqSeeds';
import {
  addDaysISO,
  formatWeekRangeLabel,
  getMondayOfWeekISO,
  getWeekDatesISO,
  resolveWorkflowStage,
  WEEKLY_SOCIAL_OPERATING_SYSTEM,
  WORKFLOW_STAGE_LABELS,
  WORKFLOW_STAGES,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  ContentItem,
  Platform,
  StorySequence,
  WorkflowStage,
} from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { PrimaryButton, SecondaryButton } from '../ui/Primitives';
import type { ContentEditorPreset } from './ContentEditorModal';
import type { StoryModalPreset } from './StorySequenceModal';

type ItemTypeFilter = 'All' | 'Feed' | 'Reel/TikTok' | 'Stories';

interface WeeklyCalendarSectionProps {
  onNewFeed: (preset?: ContentEditorPreset) => void;
  onEditFeed: (item: ContentItem) => void;
  onNewStory: (preset?: StoryModalPreset) => void;
  onEditStory: (seq: StorySequence) => void;
}

function classifyContentVisual(item: ContentItem): {
  kind: 'Reel/TikTok' | 'Feed';
  badge: string;
  accent: string;
  Icon: typeof Film;
} {
  const fmt = item.format.toLowerCase();
  const isShortVideo = fmt.includes('reel') || fmt.includes('tiktok') || fmt.includes('video') || fmt.includes('short');
  if (isShortVideo) {
    return {
      kind: 'Reel/TikTok',
      badge: item.platform === 'TikTok' ? 'TikTok' : 'Reel',
      accent: 'border-l-[#111318] bg-[#F4F5F7]',
      Icon: item.platform === 'TikTok' ? Video : Film,
    };
  }
  return {
    kind: 'Feed',
    badge: item.format || 'Feed',
    accent: 'border-l-[var(--brand-accent)] bg-[#FFF8F4]',
    Icon: ImageIcon,
  };
}

export function WeeklyCalendarSection({
  onNewFeed,
  onEditFeed,
  onNewStory,
  onEditStory,
}: WeeklyCalendarSectionProps) {
  const { state, updateContent, updateStorySequence, showToast } = useGrowth();

  const today = getTodayISO();
  const [weekMonday, setWeekMonday] = useState<string>(() => getMondayOfWeekISO(today));
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | WorkflowStage>('All');
  const [typeFilter, setTypeFilter] = useState<ItemTypeFilter>('All');
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const weekDates = useMemo(() => getWeekDatesISO(weekMonday), [weekMonday]);
  const weekEnd = weekDates[6];
  const isCurrentWeek = weekMonday === getMondayOfWeekISO(today);

  const activeContent = useMemo(
    () => state.content.filter((c) => !c.archived),
    [state.content]
  );

  const getItemDate = (c: ContentItem) =>
    c.status === 'Published'
      ? c.publishedDate || c.scheduledDate || c.plannedDate
      : c.scheduledDate || c.plannedDate;

  // Filtered Feed + Video items
  const filteredContent = useMemo(() => {
    return activeContent.filter((c) => {
      const visual = classifyContentVisual(c);
      if (typeFilter === 'Stories') return false;
      if (typeFilter === 'Feed' && visual.kind !== 'Feed') return false;
      if (typeFilter === 'Reel/TikTok' && visual.kind !== 'Reel/TikTok') return false;
      if (platformFilter !== 'All' && !getItemPlatforms(c).includes(platformFilter)) return false;
      if (statusFilter !== 'All' && resolveWorkflowStage(c) !== statusFilter) return false;
      return true;
    });
  }, [activeContent, typeFilter, platformFilter, statusFilter]);

  // Filtered Story sequences
  const filteredStories = useMemo(() => {
    if (typeFilter === 'Feed' || typeFilter === 'Reel/TikTok') return [];
    return (state.storySequences ?? []).filter((s) => {
      if (platformFilter !== 'All') {
        if (s.platform === 'Instagram' && platformFilter !== 'Instagram') return false;
        if (s.platform === 'TikTok' && platformFilter !== 'TikTok') return false;
        if (s.platform === 'Both' && platformFilter !== 'Instagram' && platformFilter !== 'TikTok') return false;
      }
      if (statusFilter === 'PUBLISHED' && s.status !== 'Published') return false;
      if (statusFilter === 'REVIEWED' && s.status !== 'Reviewed') return false;
      if (statusFilter === 'READY' && s.status !== 'Ready') return false;
      if (statusFilter === 'IDEA' && s.status !== 'Idea') return false;
      if (statusFilter === 'IN PRODUCTION' && s.status !== 'Awaiting Asset') return false;
      return true;
    });
  }, [state.storySequences, typeFilter, platformFilter, statusFilter]);

  // Overdue items (scheduled before today and not published/reviewed)
  const overdueFeed = useMemo(
    () =>
      activeContent.filter((c) => {
        const d = getItemDate(c);
        const ws = resolveWorkflowStage(c);
        return Boolean(d && d < today && ws !== 'PUBLISHED' && ws !== 'REVIEWED');
      }),
    [activeContent, today]
  );

  const overdueStories = useMemo(
    () =>
      (state.storySequences ?? []).filter(
        (s) => Boolean(s.scheduledDate && s.scheduledDate < today && s.status !== 'Published' && s.status !== 'Reviewed')
      ),
    [state.storySequences, today]
  );

  const todayFeedCount = activeContent.filter((c) => getItemDate(c) === today).length;
  const todayStoryCount = (state.storySequences ?? []).filter((s) => s.scheduledDate === today).length;

  const weekSummary = useMemo(() => {
    const inWeek = (d: string) => Boolean(d && d >= weekMonday && d <= weekEnd);
    const feedInWeek = activeContent.filter((c) => inWeek(getItemDate(c)));
    const storiesInWeek = (state.storySequences ?? []).filter((s) => inWeek(s.scheduledDate));
    const feedPub = feedInWeek.filter((c) => {
      const ws = resolveWorkflowStage(c);
      return ws === 'PUBLISHED' || ws === 'REVIEWED';
    }).length;
    const storiesPub = storiesInWeek.filter((s) => s.status === 'Published' || s.status === 'Reviewed').length;
    return {
      feedTotal: feedInWeek.length,
      feedPub,
      storiesTotal: storiesInWeek.length,
      storiesPub,
    };
  }, [activeContent, state.storySequences, weekMonday, weekEnd]);

  const handleDropOnDate = (e: React.DragEvent, dateIso: string) => {
    e.preventDefault();
    setDragOverDate(null);
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as { kind: 'content' | 'story'; id: string };
      if (payload.kind === 'content') {
        updateContent(payload.id, { plannedDate: dateIso, scheduledDate: dateIso });
        showToast(`Rescheduled post to ${formatShortDate(dateIso)}.`);
      } else if (payload.kind === 'story') {
        updateStorySequence(payload.id, { scheduledDate: dateIso });
        showToast(`Rescheduled Stories to ${formatShortDate(dateIso)}.`);
      }
    } catch {
      // ignore invalid drag payload
    }
  };

  return (
    <div className="space-y-4">
      {/* Week Controls + Filters */}
      <section className="surface-card p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-[#F1F4FA] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setWeekMonday(addDaysISO(weekMonday, -7))}
                aria-label="Previous week"
                className="w-8 h-8 rounded-lg hover:bg-white flex items-center justify-center text-[#111318] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekMonday(getMondayOfWeekISO(today))}
                className={`px-3 h-8 rounded-lg text-xs font-bold cursor-pointer ${
                  isCurrentWeek ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E] hover:text-[#111318]'
                }`}
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => setWeekMonday(addDaysISO(weekMonday, 7))}
                aria-label="Next week"
                className="w-8 h-8 rounded-lg hover:bg-white flex items-center justify-center text-[#111318] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#111318]">{formatWeekRangeLabel(weekMonday)}</div>
              <div className="text-[11px] text-[#6A707C]">
                Today: <strong className="text-[#111318]">{todayFeedCount} feed</strong> · <strong className="text-[#111318]">{todayStoryCount} Stories</strong>
                {' · '}Week: {weekSummary.feedPub}/{weekSummary.feedTotal} feed · {weekSummary.storiesPub}/{weekSummary.storiesTotal} Stories done
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton onClick={() => onNewStory({ scheduledDate: today })}>
              <Layers className="w-3.5 h-3.5" /> Add Story
            </SecondaryButton>
            <PrimaryButton onClick={() => onNewFeed({ plannedDate: today })}>
              <Plus className="w-3.5 h-3.5" /> Add Post
            </PrimaryButton>
          </div>
        </div>

        {/* Filter Row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#ECEEF2]">
          <div className="inline-flex items-center gap-1 bg-[#F1F4FA] p-1 rounded-lg">
            {(['All', 'Feed', 'Reel/TikTok', 'Stories'] as ItemTypeFilter[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  typeFilter === t ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E] hover:text-[#111318]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter calendar by platform"
            className="min-h-[34px] px-2.5 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'All' | Platform)}
          >
            <option value="All">All platforms</option>
            <option value="Instagram">Instagram (radaa.app)</option>
            <option value="TikTok">TikTok (@radaa_app)</option>
            <option value="X">X</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Facebook">Facebook</option>
          </select>

          <select
            aria-label="Filter calendar by status"
            className="min-h-[34px] px-2.5 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | WorkflowStage)}
          >
            <option value="All">All workflow stages</option>
            {WORKFLOW_STAGES.map((st) => (
              <option key={st} value={st}>{WORKFLOW_STAGE_LABELS[st]}</option>
            ))}
          </select>

          <span className="ml-auto text-[11px] text-[#6A707C] hidden md:inline">
            Drag cards between days to reschedule
          </span>
        </div>
      </section>

      {/* Overdue Strip */}
      {(overdueFeed.length > 0 || overdueStories.length > 0) && (
        <section className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2 text-xs text-[#991B1B]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Overdue items:</strong> {overdueFeed.length} feed/video · {overdueStories.length} Story sequences need publishing or rescheduling.
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {overdueFeed.slice(0, 2).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onEditFeed(item)}
                className="px-2 py-1 rounded bg-white border border-[#FECACA] text-[11px] font-semibold text-[#991B1B] truncate max-w-[180px] cursor-pointer"
              >
                {item.title}
              </button>
            ))}
            {overdueStories.slice(0, 1).map((seq) => (
              <button
                key={seq.id}
                type="button"
                onClick={() => onEditStory(seq)}
                className="px-2 py-1 rounded bg-white border border-[#FECACA] text-[11px] font-semibold text-[#991B1B] truncate max-w-[180px] cursor-pointer"
              >
                Stories: {seq.title}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-[#3E434E]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[var(--brand-accent)]" /> Feed / Carousel
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#111318]" /> Reel / TikTok video
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" /> Story sequence
        </span>
      </div>

      {/* Monday–Sunday 7-Day Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-2.5">
        {WEEKLY_SOCIAL_OPERATING_SYSTEM.map((bp, idx) => {
          const dateIso = weekDates[idx];
          const isToday = dateIso === today;
          const isDragOver = dragOverDate === dateIso;
          const dayNum = Number(dateIso.split('-')[2]);

          const dayContent = filteredContent.filter((c) => getItemDate(c) === dateIso);
          const dayStories = filteredStories.filter((s) => s.scheduledDate === dateIso);

          return (
            <div
              key={dateIso}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDate(dateIso);
              }}
              onDragLeave={() => setDragOverDate((curr) => (curr === dateIso ? null : curr))}
              onDrop={(e) => handleDropOnDate(e, dateIso)}
              className={`rounded-2xl border p-3 flex flex-col gap-2.5 min-h-[220px] transition-colors ${
                isDragOver
                  ? 'border-[var(--brand-accent)] bg-[#FFF3EC]'
                  : isToday
                    ? 'border-[var(--brand-accent)] bg-white ring-1 ring-[var(--brand-accent)]/30'
                    : bp.lighterDay
                      ? 'border-[#E6E8EE] bg-[#FAFBFD]'
                      : 'border-[#E6E8EE] bg-white'
              }`}
            >
              {/* Day Header */}
              <div className="space-y-1 pb-2 border-b border-[#ECEEF2]">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#6A707C]">
                      {bp.shortName}
                    </span>
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-extrabold flex items-center justify-center font-mono-num ${
                        isToday ? 'bg-[var(--brand-accent)] text-white' : 'bg-[#F1F4FA] text-[#111318]'
                      }`}
                    >
                      {dayNum}
                    </span>
                  </div>
                  {bp.lighterDay && (
                    <span className="text-[9px] font-bold uppercase text-[#6A707C]">Light</span>
                  )}
                </div>
                <div className="text-[11px] font-bold text-[#111318] leading-snug">{bp.theme}</div>
                <div className="text-[10px] text-[#6A707C] leading-snug line-clamp-2">{bp.feedSummary}</div>
              </div>

              {/* Scheduled Items */}
              <div className="flex-1 space-y-1.5">
                {dayContent.map((item) => {
                  const visual = classifyContentVisual(item);
                  const Icon = visual.Icon;
                  const ws = resolveWorkflowStage(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/json', JSON.stringify({ kind: 'content', id: item.id }));
                      }}
                      onClick={() => onEditFeed(item)}
                      className={`w-full text-left rounded-lg border border-[#E6E8EE] border-l-[3px] p-2 hover:shadow-sm transition-shadow cursor-pointer ${visual.accent}`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[9px] font-bold text-[#3E434E]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <Icon className="w-2.5 h-2.5 shrink-0" />
                          {visual.badge}
                        </span>
                        {item.scheduledTime && (
                          <span className="inline-flex items-center gap-0.5 text-[#6A707C] shrink-0">
                            <Clock className="w-2.5 h-2.5" /> {item.scheduledTime}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-[#111318] leading-snug mt-0.5 line-clamp-2">
                        {item.title}
                      </div>
                      <div className="flex items-center justify-between gap-1 mt-1 text-[9px] font-semibold">
                        <span className="text-[#6A707C] truncate">{getItemPlatforms(item).join(', ')}</span>
                        <span
                          className={
                            ws === 'PUBLISHED' || ws === 'REVIEWED'
                              ? 'text-[#15803D]'
                              : ws === 'READY'
                                ? 'text-[var(--brand-accent)]'
                                : 'text-[#3E434E]'
                          }
                        >
                          {WORKFLOW_STAGE_LABELS[ws]}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {dayStories.map((seq) => (
                  <button
                    key={seq.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/json', JSON.stringify({ kind: 'story', id: seq.id }));
                    }}
                    onClick={() => onEditStory(seq)}
                    className="w-full text-left rounded-lg border border-[#BFDBFE] border-l-[3px] border-l-[#2563EB] bg-[#EFF6FF] p-2 hover:shadow-sm transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1 text-[9px] font-bold text-[#1D4ED8]">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-2.5 h-2.5" /> Stories ({seq.frames.length})
                      </span>
                      <span className="text-[#1E40AF]">{seq.platform}</span>
                    </div>
                    <div className="text-[11px] font-bold text-[#111318] leading-snug mt-0.5 line-clamp-2">
                      {seq.dayTheme || seq.title}
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-1 text-[9px] font-semibold text-[#1E40AF]">
                      <span>{seq.scheduledTime}</span>
                      <span>{seq.status}</span>
                    </div>
                  </button>
                ))}

                {dayContent.length === 0 && dayStories.length === 0 && (
                  <div className="py-3 text-center text-[10px] text-[#6A707C]">
                    Nothing scheduled
                  </div>
                )}
              </div>

              {/* Quick Day Actions */}
              <div className="grid grid-cols-2 gap-1 pt-2 border-t border-[#ECEEF2]">
                <button
                  type="button"
                  onClick={() =>
                    onNewFeed({
                      plannedDate: dateIso,
                      platform: bp.defaultPlatform,
                      format: bp.defaultFormat,
                    })
                  }
                  className="h-7 rounded-md bg-[#F5F6FA] hover:bg-[#FFF3EC] text-[10px] font-bold text-[#111318] hover:text-[var(--brand-accent)] cursor-pointer"
                >
                  + Feed
                </button>
                <button
                  type="button"
                  onClick={() => onNewStory({ scheduledDate: dateIso, dayIndex: idx })}
                  className="h-7 rounded-md bg-[#F5F6FA] hover:bg-[#EFF6FF] text-[10px] font-bold text-[#111318] hover:text-[#1D4ED8] cursor-pointer"
                >
                  + Story
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
