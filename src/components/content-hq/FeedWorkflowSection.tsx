import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Copy,
  Film,
  Image as ImageIcon,
  Plus,
  Search,
  Video,
} from 'lucide-react';
import { getItemPlatforms } from '../../data/contentHqSeeds';
import {
  inferRecurringSeries,
  RECURRING_SERIES_LIST,
  resolveWorkflowStage,
  WORKFLOW_STAGE_LABELS,
  WORKFLOW_STAGES,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentItem, Platform, RecurringSeries, WorkflowStage } from '../../types/growth';
import { formatShortDate } from '../../utils/dates';
import { PrimaryButton, SecondaryButton } from '../ui/Primitives';
import type { ContentEditorPreset } from './ContentEditorModal';

interface FeedWorkflowSectionProps {
  onNewFeed: (preset?: ContentEditorPreset) => void;
  onEditFeed: (item: ContentItem) => void;
}

const FORMAT_GROUPS = ['All', 'Carousel', 'Single image', 'Reel', 'TikTok video'] as const;

export function FeedWorkflowSection({ onNewFeed, onEditFeed }: FeedWorkflowSectionProps) {
  const {
    state,
    updateContent,
    moveContentWorkflowStage,
    duplicateContentForPlatform,
    convertContentToTask,
    showToast,
  } = useGrowth();

  const [viewMode, setViewMode] = useState<'workflow' | 'list'>('workflow');
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [formatFilter, setFormatFilter] = useState<(typeof FORMAT_GROUPS)[number]>('All');
  const [pillarFilter, setPillarFilter] = useState<'All' | RecurringSeries>('All');

  const activeContent = useMemo(
    () => state.content.filter((c) => !c.archived),
    [state.content]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeContent.filter((c) => {
      if (platformFilter !== 'All' && !getItemPlatforms(c).includes(platformFilter)) return false;
      if (formatFilter !== 'All' && !c.format.toLowerCase().includes(formatFilter.toLowerCase().split(' ')[0])) return false;
      if (pillarFilter !== 'All' && inferRecurringSeries(c) !== pillarFilter) return false;
      if (
        q &&
        !`${c.title} ${c.hook} ${c.caption} ${c.hashtags} ${c.format} ${getItemPlatforms(c).join(' ')}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeContent, search, platformFilter, formatFilter, pillarFilter]);

  const linkedTaskByContent = useMemo(() => {
    const map = new Map<string, number>();
    state.tasks.forEach((t) => {
      if (t.contentId && t.status !== 'Cancelled') {
        map.set(t.contentId, (map.get(t.contentId) ?? 0) + 1);
      }
    });
    return map;
  }, [state.tasks]);

  const renderCard = (item: ContentItem) => {
    const ws = resolveWorkflowStage(item);
    const series = inferRecurringSeries(item);
    const fmt = item.format.toLowerCase();
    const Icon = fmt.includes('tiktok') ? Video : fmt.includes('reel') || fmt.includes('video') ? Film : ImageIcon;
    const linkedTasks = linkedTaskByContent.get(item.id) ?? 0;
    const hasPerf =
      (item.performance.views ?? 0) > 0 ||
      item.performance.reach > 0 ||
      item.performance.engagement > 0;
    const adaptTarget: Platform = item.platform === 'TikTok' ? 'Instagram' : 'TikTok';

    return (
      <article
        key={item.id}
        className="rounded-xl border border-[#E6E8EE] bg-white p-3 space-y-2.5 hover:border-[#CFD4DD] transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F4FA] text-[#111318]">
                <Icon className="w-3 h-3" /> {item.platform} · {item.format}
              </span>
              {series && (
                <span className="text-[var(--brand-accent)] truncate">{series}</span>
              )}
              {item.adaptedFromId && (
                <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8]">Adapted</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onEditFeed(item)}
              className="text-left text-xs sm:text-[13px] font-bold text-[#111318] leading-snug hover:text-[var(--brand-accent)] cursor-pointer"
            >
              {item.title}
            </button>
          </div>
        </div>

        {(item.hook || item.caption) && (
          <p className="text-[11px] text-[#6A707C] line-clamp-2 leading-relaxed">
            {item.hook || item.caption}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-[#6A707C]">
          <span>
            {item.scheduledDate || item.plannedDate
              ? `Sched: ${formatShortDate(item.scheduledDate || item.plannedDate)}${item.scheduledTime ? ` ${item.scheduledTime}` : ''}`
              : 'Unscheduled'}
          </span>
          {item.publishedDate && <span className="text-[#15803D] font-semibold">Pub: {formatShortDate(item.publishedDate)}</span>}
          {hasPerf && (
            <span className="font-semibold text-[#111318]">
              {(item.performance.views || item.performance.reach).toLocaleString()} {item.performance.views ? 'views' : 'reach'}
            </span>
          )}
        </div>

        {/* Stage & Asset Controls */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#ECEEF2]">
          <select
            aria-label={`Workflow stage for ${item.title}`}
            className="h-7 px-2 rounded-md border border-[#E6E8EE] bg-[#FAFBFD] text-[10px] font-bold text-[#111318] cursor-pointer"
            value={ws}
            onChange={(e) => moveContentWorkflowStage(item.id, e.target.value as WorkflowStage)}
          >
            {WORKFLOW_STAGES.map((st) => (
              <option key={st} value={st}>{WORKFLOW_STAGE_LABELS[st]}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => updateContent(item.id, { assetsReady: !item.assetsReady })}
            className={`h-7 px-2 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              item.assetsReady
                ? 'border-[#BBF7D0] bg-[#E9F9EF] text-[#15803D]'
                : 'border-[#E6E8EE] bg-white text-[#6A707C] hover:text-[#111318]'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" /> {item.assetsReady ? 'Assets ready' : 'Assets pending'}
          </button>

          <button
            type="button"
            onClick={() => {
              const created = duplicateContentForPlatform(item.id, adaptTarget);
              if (created) onEditFeed(created);
            }}
            className="h-7 px-2 rounded-md border border-[#E6E8EE] bg-white hover:bg-[#F5F6FA] text-[10px] font-semibold text-[#111318] inline-flex items-center gap-1 cursor-pointer"
            title={`Create separate ${adaptTarget} cut`}
          >
            <Copy className="w-3 h-3" /> Adapt for {adaptTarget === 'Instagram' ? 'IG' : 'TikTok'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (linkedTasks > 0) {
                showToast(`Already linked to ${linkedTasks} production task${linkedTasks > 1 ? 's' : ''}.`, 'info');
                return;
              }
              convertContentToTask(item.id);
            }}
            className="h-7 px-2 rounded-md border border-[#E6E8EE] bg-white hover:bg-[#F5F6FA] text-[10px] font-semibold text-[#3E434E] inline-flex items-center gap-1 cursor-pointer"
            title="Link production task"
          >
            <CheckSquare className="w-3 h-3" /> {linkedTasks > 0 ? `${linkedTasks} task` : 'Task'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <section className="surface-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#111318]">Feed, Reels &amp; TikTok Production</h2>
            <p className="text-xs text-[#6A707C] mt-0.5">
              Workflow: <strong>IDEA → PLANNED → IN PRODUCTION → READY → PUBLISHED → REVIEWED</strong> · Adapt separately for Instagram (<strong>radaa.app</strong>) &amp; TikTok (<strong>@radaa_app</strong>).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-[#F1F4FA] p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('workflow')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  viewMode === 'workflow' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E]'
                }`}
              >
                Workflow
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  viewMode === 'list' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E]'
                }`}
              >
                List
              </button>
            </div>
            <PrimaryButton onClick={() => onNewFeed({ platform: 'Instagram', format: 'Carousel' })}>
              <Plus className="w-4 h-4" /> New post
            </PrimaryButton>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6A707C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="w-full min-h-[38px] pl-8 pr-3 rounded-lg border border-[#E6E8EE] bg-white text-xs text-[#111318]"
              placeholder="Search title, hook, caption..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by platform"
            className="min-h-[38px] px-3 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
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
            aria-label="Filter by format"
            className="min-h-[38px] px-3 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as (typeof FORMAT_GROUPS)[number])}
          >
            {FORMAT_GROUPS.map((f) => (
              <option key={f} value={f}>{f === 'All' ? 'All formats' : f}</option>
            ))}
          </select>
          <select
            aria-label="Filter by recurring series"
            className="min-h-[38px] px-3 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value as 'All' | RecurringSeries)}
          >
            <option value="All">All recurring series</option>
            {RECURRING_SERIES_LIST.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-2">
          <div className="text-sm font-bold text-[#111318]">No matching posts</div>
          <p className="text-xs text-[#6A707C]">Adjust filters or create a new Instagram or TikTok entry.</p>
          <SecondaryButton onClick={() => onNewFeed()}>
            <Plus className="w-4 h-4" /> Create post
          </SecondaryButton>
        </div>
      ) : viewMode === 'workflow' ? (
        <div className="overflow-x-auto pb-2 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
          <div className="flex items-start gap-3 min-w-max">
            {WORKFLOW_STAGES.map((stage) => {
              const items = filtered.filter((c) => resolveWorkflowStage(c) === stage);
              return (
                <section
                  key={stage}
                  className="w-[280px] sm:w-[295px] shrink-0 rounded-2xl border border-[#E6E8EE] bg-[#F5F6FA] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 px-1.5 py-1">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#111318]">
                      {stage}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E6E8EE] text-[10px] font-bold font-mono-num text-[#3E434E]">
                      {items.length}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-0.5">
                    {items.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#CFD4DD] px-3 py-6 text-center text-[11px] text-[#6A707C]">
                        No items
                      </div>
                    ) : (
                      items.map(renderCard)
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map(renderCard)}
        </div>
      )}
    </div>
  );
}
