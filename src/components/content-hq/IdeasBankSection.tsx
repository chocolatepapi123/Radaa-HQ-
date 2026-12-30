import React, { useMemo, useState } from 'react';
import { ArrowRight, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import {
  CONTENT_OBJECTIVES,
  CONTENT_PLATFORMS,
  getItemPlatforms,
  resolveContentStage,
} from '../../data/contentHqSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  ContentCategory,
  ContentItem,
  ContentObjective,
  ContentStatus,
  Platform,
} from '../../types/growth';
import { ConfirmDialog } from '../ui/Modal';
import {
  EmptyState,
  inputClass,
  PrimaryButton,
  priorityTone,
  SecondaryButton,
  StatusText,
} from '../ui/Primitives';

const CATEGORIES: ContentCategory[] = [
  'Discovery',
  'Social/community',
  'Product education',
  'Promotional',
  'Partnerships',
  'Founder-led',
];
const STATUSES: ContentStatus[] = ['Idea', 'Draft', 'Ready', 'Scheduled', 'Published'];

interface IdeasBankSectionProps {
  onEditItem: (item: ContentItem) => void;
  onOpenFullCreate: () => void;
}

export function IdeasBankSection({ onEditItem, onOpenFullCreate }: IdeasBankSectionProps) {
  const { state, addContent, moveContentStage, deleteContent } = useGrowth();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickPlatform, setQuickPlatform] = useState<Platform>('Instagram');
  const [quickObjective, setQuickObjective] = useState<ContentObjective>('Discovery');
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [objectiveFilter, setObjectiveFilter] = useState<'All' | ContentObjective>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ContentCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ContentStatus>('All');
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);

  const campaignById = useMemo(
    () => new Map(state.campaigns.map((c) => [c.id, c.name])),
    [state.campaigns]
  );

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    addContent({
      title: trimmed,
      platform: quickPlatform,
      platforms: [quickPlatform],
      format: 'Carousel',
      category: 'Discovery',
      show: 'General',
      objective: quickObjective,
      stage: 'Idea',
      status: 'Idea',
      approvalStatus: 'Pending',
      priority: 'Medium',
      verificationStatus: 'Not researched',
      hook: '',
      script: '',
      supportingLine: '',
      caption: '',
      hashtags: '',
      creativeDirection: '',
      callToAction: '',
      assetRef: '',
      plannedDate: '',
      publishedDate: '',
      campaignId: '',
      notes: '',
      archived: false,
      performance: {
        reach: 0,
        impressions: 0,
        engagement: 0,
        shares: 0,
        saves: 0,
        linkClicks: 0,
        views: 0,
        likes: 0,
        comments: 0,
        profileVisits: 0,
        appConversions: 0,
        dataSource: 'manual',
      },
    });
    setQuickTitle('');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.content.filter((item) => {
      if (item.archived) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (platformFilter !== 'All' && !getItemPlatforms(item).includes(platformFilter)) return false;
      if (objectiveFilter !== 'All' && item.objective !== objectiveFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.description ?? ''} ${item.hook} ${item.editorialSeries ?? ''} ${(item.tags ?? []).join(' ')} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.content, search, statusFilter, platformFilter, objectiveFilter, categoryFilter]);

  return (
    <div className="space-y-5">
      {/* Fast Idea Capture Strip */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white border border-[#E3E6EB] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="quick-idea-title" className="block text-xs font-semibold text-[#3F444D] mb-1">
            Quick idea capture
          </label>
          <input
            id="quick-idea-title"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Drop a headline or concept..."
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="quick-idea-plat" className="block text-xs font-semibold text-[#3F444D] mb-1">
            Platform
          </label>
          <select
            id="quick-idea-plat"
            value={quickPlatform}
            onChange={(e) => setQuickPlatform(e.target.value as Platform)}
            className={inputClass}
          >
            {CONTENT_PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="quick-idea-obj" className="block text-xs font-semibold text-[#3F444D] mb-1">
            Objective
          </label>
          <select
            id="quick-idea-obj"
            value={quickObjective}
            onChange={(e) => setQuickObjective(e.target.value as ContentObjective)}
            className={inputClass}
          >
            {CONTENT_OBJECTIVES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3 flex items-center gap-2">
          <PrimaryButton type="submit" disabled={!quickTitle.trim()} className="flex-1">
            <Plus className="w-4 h-4" /> Capture
          </PrimaryButton>
          <SecondaryButton onClick={onOpenFullCreate} title="Full idea form">
            Details
          </SecondaryButton>
        </div>
      </form>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-4 relative">
          <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ideas, hooks, tags..."
            aria-label="Search ideas bank"
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="sm:col-span-2">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'All' | Platform)}
            aria-label="Filter by platform"
            className={inputClass}
          >
            <option value="All">Platform</option>
            {CONTENT_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <select
            value={objectiveFilter}
            onChange={(e) => setObjectiveFilter(e.target.value as 'All' | ContentObjective)}
            aria-label="Filter by objective"
            className={inputClass}
          >
            <option value="All">Objective</option>
            {CONTENT_OBJECTIVES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | ContentCategory)}
            aria-label="Filter by category"
            className={inputClass}
          >
            <option value="All">Category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ContentStatus)}
            aria-label="Filter by status"
            className={inputClass}
          >
            <option value="All">Status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching ideas"
          description="Clear a filter or capture a fresh idea using the bar above."
          action={
            <SecondaryButton
              onClick={() => {
                setSearch('');
                setPlatformFilter('All');
                setObjectiveFilter('All');
                setCategoryFilter('All');
                setStatusFilter('All');
              }}
            >
              Clear filters
            </SecondaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const stage = resolveContentStage(item);
            const campaignName = item.campaignId ? campaignById.get(item.campaignId) : '';
            const isAlreadyInPipeline = stage !== 'Idea';
            return (
              <article key={item.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-[#626975] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mb-1">
                      <span className="font-semibold text-[#0C0D0F]">{getItemPlatforms(item).join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      {item.objective && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.objective}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <StatusText label={item.priority} tone={priorityTone(item.priority)} />
                    </div>
                    <h3 className="text-base font-bold text-[#0C0D0F] leading-snug">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      aria-label={`Edit "${item.title}"`}
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete "${item.title}"`}
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {(item.description || item.hook) && (
                  <p className="text-xs text-[#3F444D] leading-relaxed line-clamp-2">
                    {item.description || item.hook}
                  </p>
                )}

                {(item.editorialSeries || campaignName || (item.tags && item.tags.length > 0)) && (
                  <div className="text-xs text-[#626975] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {item.editorialSeries && (
                      <span className="font-medium text-[var(--brand-accent)]">{item.editorialSeries}</span>
                    )}
                    {campaignName && <span>Campaign: {campaignName}</span>}
                    {item.tags && item.tags.length > 0 && <span>{item.tags.map((t) => `#${t}`).join(' ')}</span>}
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-[#ECEEF2] flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#3F444D]">
                    Stage: <strong className="text-[#0C0D0F]">{stage}</strong>
                  </span>
                  {!isAlreadyInPipeline ? (
                    <button
                      type="button"
                      onClick={() => moveContentStage(item.id, 'Research')}
                      className="min-h-[34px] px-3 rounded-lg bg-[var(--brand-accent-soft)] text-[var(--brand-accent)] hover:bg-[var(--brand-accent)] hover:text-white font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Move to production <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      className="text-xs font-semibold text-[#3F444D] hover:text-[var(--brand-accent)] cursor-pointer whitespace-nowrap"
                    >
                      Edit record
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteContent(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete idea?"
        description={`"${deleteTarget?.title ?? ''}" will be removed from Content HQ and Calendar.`}
      />
    </div>
  );
}
