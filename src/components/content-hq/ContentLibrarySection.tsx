import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  Camera,
  CheckSquare,
  Edit3,
  ImagePlus,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CONTENT_OBJECTIVES,
  CONTENT_PLATFORMS,
  EDITORIAL_SERIES_LIST,
  getItemPlatforms,
  resolveContentStage,
} from '../../data/contentHqSeeds';
import {
  inferRecurringSeries,
  RECURRING_SERIES_LIST,
} from '../../data/weeklySocialSeeds';
import {
  deleteMediaRecord,
  formatFileSize,
  isImageMime,
  saveMediaFile,
  useMediaUrl,
  useMediaVaultList,
  type StoredMediaRecord,
} from '../../store/mediaVault';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  AttachmentRef,
  ChannelPlan,
  ContentItem,
  ContentObjective,
  EditorialSeries,
  Platform,
  RecurringSeries,
} from '../../types/growth';
import { formatShortDate } from '../../utils/dates';
import { AttachmentLightboxModal, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

type LibraryBucket = 'all' | 'drafts' | 'in_production' | 'scheduled' | 'published' | 'archived';

interface ContentLibrarySectionProps {
  onEditItem: (item: ContentItem) => void;
}

export function ContentLibrarySection({ onEditItem }: ContentLibrarySectionProps) {
  const { state, updateContent, deleteContent, convertContentToTask, updateChannelPlan, showToast } = useGrowth();

  const [libTab, setLibTab] = useState<'records' | 'channels' | 'media'>('records');
  const [bucket, setBucket] = useState<LibraryBucket>('all');
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [seriesFilter, setSeriesFilter] = useState<'All' | EditorialSeries>('All');
  const [pillarFilter, setPillarFilter] = useState<'All' | RecurringSeries>('All');
  const [objectiveFilter, setObjectiveFilter] = useState<'All' | ContentObjective>('All');
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);

  // Media vault state (reuses existing offline IndexedDB vault)
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaUploading, setMediaUploading] = useState(false);
  const [vaultPreview, setVaultPreview] = useState<AttachmentRef | null>(null);
  const [vaultDeleteTarget, setVaultDeleteTarget] = useState<StoredMediaRecord | null>(null);
  const vaultFileRef = useRef<HTMLInputElement | null>(null);
  const vaultCameraRef = useRef<HTMLInputElement | null>(null);
  const { records: mediaRecords, stats: mediaStats } = useMediaVaultList();

  // Channel plan editor state
  const [editingPlan, setEditingPlan] = useState<ChannelPlan | null>(null);
  const [cpStatus, setCpStatus] = useState<ChannelPlan['status']>('Planned');
  const [cpUrl, setCpUrl] = useState('');
  const [cpCadence, setCpCadence] = useState('');
  const [cpPrimary, setCpPrimary] = useState('');
  const [cpWorkflow, setCpWorkflow] = useState('');
  const [cpCta, setCpCta] = useState('');
  const [cpNotes, setCpNotes] = useState('');

  const channelPlans = state.channelPlans ?? [];

  const counts = useMemo(() => {
    const active = state.content.filter((c) => !c.archived);
    return {
      all: active.length,
      drafts: active.filter((c) => {
        const s = resolveContentStage(c);
        return s === 'Idea' || s === 'Research';
      }).length,
      in_production: active.filter((c) => {
        const s = resolveContentStage(c);
        return s === 'Verification' || s === 'Design' || s === 'Review';
      }).length,
      scheduled: active.filter((c) => resolveContentStage(c) === 'Scheduled').length,
      published: active.filter((c) => resolveContentStage(c) === 'Published').length,
      archived: state.content.filter((c) => Boolean(c.archived)).length,
    };
  }, [state.content]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.content.filter((item) => {
      const stage = resolveContentStage(item);
      if (bucket === 'archived') {
        if (!item.archived) return false;
      } else {
        if (item.archived) return false;
        if (bucket === 'drafts' && stage !== 'Idea' && stage !== 'Research') return false;
        if (bucket === 'in_production' && stage !== 'Verification' && stage !== 'Design' && stage !== 'Review') return false;
        if (bucket === 'scheduled' && stage !== 'Scheduled') return false;
        if (bucket === 'published' && stage !== 'Published') return false;
      }
      if (platformFilter !== 'All' && !getItemPlatforms(item).includes(platformFilter)) return false;
      if (seriesFilter !== 'All' && item.editorialSeries !== seriesFilter) return false;
      if (pillarFilter !== 'All' && inferRecurringSeries(item) !== pillarFilter) return false;
      if (objectiveFilter !== 'All' && item.objective !== objectiveFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.editorialSeries ?? ''} ${inferRecurringSeries(item) ?? ''} ${item.show ?? ''} ${item.hook} ${item.caption} ${item.format} ${(item.tags ?? []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.content, bucket, search, platformFilter, seriesFilter, pillarFilter, objectiveFilter]);

  const openEditPlan = (plan: ChannelPlan) => {
    setEditingPlan(plan);
    setCpStatus(plan.status);
    setCpUrl(plan.profileUrl);
    setCpCadence(plan.cadence);
    setCpPrimary(plan.primaryContent);
    setCpWorkflow(plan.distributionWorkflow);
    setCpCta(plan.ctaPattern);
    setCpNotes(plan.notes);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    updateChannelPlan(editingPlan.id, {
      status: cpStatus,
      profileUrl: cpUrl.trim(),
      cadence: cpCadence.trim(),
      primaryContent: cpPrimary.trim(),
      distributionWorkflow: cpWorkflow.trim(),
      ctaPattern: cpCta.trim(),
      notes: cpNotes.trim(),
    });
    setEditingPlan(null);
  };

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    if (!q) return mediaRecords;
    return mediaRecords.filter((r) => `${r.name} ${r.mimeType} ${r.category ?? ''}`.toLowerCase().includes(q));
  }, [mediaRecords, mediaSearch]);

  return (
    <div className="space-y-4">
      {/* Sub-tabs preserving Content Studio Channel Plans & Media Vault */}
      <div className="overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
          <button
            type="button"
            onClick={() => setLibTab('records')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              libTab === 'records' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            All Content ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setLibTab('media')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              libTab === 'media' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Media Vault ({mediaStats.count})
          </button>
          <button
            type="button"
            onClick={() => setLibTab('channels')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              libTab === 'channels' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Channel Plans ({channelPlans.length})
          </button>
        </div>
      </div>

      {libTab === 'media' ? (
        <section className="space-y-4">
          <div className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0C0D0F]">Offline Media &amp; Asset Vault</h2>
              <p className="text-xs text-[#626975] mt-0.5">
                {mediaRecords.length} file{mediaRecords.length === 1 ? '' : 's'} ({formatFileSize(mediaStats.totalBytes)}) stored locally on this device. All existing attachments remain linked.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={vaultFileRef}
                type="file"
                multiple
                accept="image/*,application/pdf,.doc,.docx,.txt,.md,.csv,.mp4,.mp3,.m4a,.zip,.json"
                onChange={async (e) => {
                  if (e.target.files?.length) {
                    setMediaUploading(true);
                    let added = 0;
                    for (const f of Array.from(e.target.files)) {
                      const res = await saveMediaFile(f, { category: 'Media Vault' });
                      if (res.ok) added += 1;
                      else if ('error' in res) showToast(res.error, 'error');
                    }
                    setMediaUploading(false);
                    if (added > 0) showToast(`Saved ${added} file${added === 1 ? '' : 's'} offline to Media Vault.`);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={vaultCameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={async (e) => {
                  if (e.target.files?.length) {
                    setMediaUploading(true);
                    for (const f of Array.from(e.target.files)) {
                      const res = await saveMediaFile(f, { category: 'Media Vault' });
                      if (!res.ok && 'error' in res) showToast(res.error, 'error');
                    }
                    setMediaUploading(false);
                    showToast('Photo saved to Media Vault.');
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              <SecondaryButton onClick={() => vaultCameraRef.current?.click()} disabled={mediaUploading}>
                <Camera className="w-4 h-4" /> Take photo
              </SecondaryButton>
              <PrimaryButton onClick={() => vaultFileRef.current?.click()} disabled={mediaUploading}>
                {mediaUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                Upload files
              </PrimaryButton>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={mediaSearch}
              onChange={(e) => setMediaSearch(e.target.value)}
              placeholder="Search offline images, flyers, receipts, documents..."
              className={`${inputClass} pl-9`}
            />
          </div>

          {filteredMedia.length === 0 ? (
            <EmptyState
              title="No files in Media Vault yet"
              description="Upload creative assets here or attach them directly inside any Content HQ record."
              action={
                <PrimaryButton onClick={() => vaultFileRef.current?.click()}>
                  <ImagePlus className="w-4 h-4" /> Add first file
                </PrimaryButton>
              }
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {filteredMedia.map((rec) => (
                <LibraryMediaTile
                  key={rec.id}
                  rec={rec}
                  onPreview={() =>
                    setVaultPreview({
                      id: rec.id,
                      name: rec.name,
                      mimeType: rec.mimeType,
                      size: rec.size,
                      width: rec.width,
                      height: rec.height,
                      createdAt: rec.createdAt,
                    })
                  }
                  onDelete={() => setVaultDeleteTarget(rec)}
                />
              ))}
            </div>
          )}
        </section>
      ) : libTab === 'channels' ? (
        <section className="space-y-3">
          <p className="text-xs text-[#626975]">
            Manual organic distribution plans across Radaa&apos;s active and planned channels.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {channelPlans.map((plan) => {
              const doneItems = plan.manualChecklist.filter((c) => c.done).length;
              return (
                <article key={plan.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <StatusText
                          label={plan.status}
                          tone={plan.status === 'Active' ? 'positive' : plan.status === 'Launching' ? 'accent' : 'neutral'}
                        />
                        <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                        <span className="font-mono-num text-[#626975]">{doneItems}/{plan.manualChecklist.length} setup steps</span>
                      </div>
                      <h3 className="text-base font-bold text-[#0C0D0F] mt-1">{plan.platform}</h3>
                      {plan.cadence && <div className="text-xs font-medium text-[var(--brand-accent)] mt-0.5">{plan.cadence}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditPlan(plan)}
                      aria-label={`Edit ${plan.platform} plan`}
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#F4F5F7] cursor-pointer shrink-0"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs text-[#3F444D] leading-relaxed">
                    {plan.profileUrl && <div><strong className="text-[#0C0D0F]">Profile:</strong> {plan.profileUrl}</div>}
                    {plan.primaryContent && <div><strong className="text-[#0C0D0F]">Focus:</strong> {plan.primaryContent}</div>}
                    {plan.distributionWorkflow && <div><strong className="text-[#0C0D0F]">Workflow:</strong> {plan.distributionWorkflow}</div>}
                    {plan.ctaPattern && <div><strong className="text-[#0C0D0F]">CTA pattern:</strong> {plan.ctaPattern}</div>}
                  </div>
                  {plan.manualChecklist.length > 0 && (
                    <div className="pt-2.5 border-t border-[#ECEEF2] space-y-1.5">
                      {plan.manualChecklist.map((chk) => (
                        <label key={chk.id} className="flex items-start gap-2 text-xs text-[#3F444D] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={chk.done}
                            onChange={() =>
                              updateChannelPlan(plan.id, {
                                manualChecklist: plan.manualChecklist.map((c) => (c.id === chk.id ? { ...c, done: !c.done } : c)),
                              })
                            }
                            className="mt-0.5 w-3.5 h-3.5 accent-[var(--brand-accent)] shrink-0"
                          />
                          <span className={chk.done ? 'line-through text-[#9AA1AC]' : ''}>{chk.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {/* Library Status Buckets */}
          <div className="overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
            <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
              {([
                ['all', 'All', counts.all],
                ['drafts', 'Drafts', counts.drafts],
                ['in_production', 'In production', counts.in_production],
                ['scheduled', 'Scheduled', counts.scheduled],
                ['published', 'Published', counts.published],
                ['archived', 'Archived', counts.archived],
              ] as Array<[LibraryBucket, string, number]>).map(([id, label, count]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBucket(id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    bucket === id ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
                  }`}
                >
                  {label} <span className="font-mono-num text-[#626975] ml-0.5">{count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-4 relative">
              <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search titles, series, hooks, captions..."
                aria-label="Search content library"
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="sm:col-span-2">
              <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value as 'All' | Platform)} aria-label="Filter by platform" className={inputClass}>
                <option value="All">Platform</option>
                {CONTENT_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <select value={pillarFilter} onChange={(e) => setPillarFilter(e.target.value as 'All' | RecurringSeries)} aria-label="Filter by weekly series" className={inputClass}>
                <option value="All">Weekly series</option>
                {RECURRING_SERIES_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <select value={seriesFilter} onChange={(e) => setSeriesFilter(e.target.value as 'All' | EditorialSeries)} aria-label="Filter by editorial series" className={inputClass}>
                <option value="All">Editorial</option>
                {EDITORIAL_SERIES_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <select value={objectiveFilter} onChange={(e) => setObjectiveFilter(e.target.value as 'All' | ContentObjective)} aria-label="Filter by objective" className={inputClass}>
                <option value="All">Objective</option>
                {CONTENT_OBJECTIVES.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title={bucket === 'archived' ? 'No archived content' : 'No matching library items'}
              description="Try adjusting your search or status bucket."
              action={
                <SecondaryButton
                  onClick={() => {
                    setBucket('all');
                    setSearch('');
                    setPlatformFilter('All');
                    setPillarFilter('All');
                    setSeriesFilter('All');
                    setObjectiveFilter('All');
                  }}
                >
                  Clear filters
                </SecondaryButton>
              }
            />
          ) : (
            <div className="bg-white border border-[#E3E6EB] rounded-xl divide-y divide-[#ECEEF2] overflow-hidden">
              {filtered.map((item) => {
                const stage = resolveContentStage(item);
                const linkedTasks = state.tasks.filter((t) => t.contentId === item.id).length;
                return (
                  <article key={item.id} className="p-4 flex flex-col gap-2.5 hover:bg-[#FAFBFD] transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-[#626975] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mb-0.5">
                          <span className="font-semibold text-[#0C0D0F]">{stage}</span>
                          <span aria-hidden="true">·</span>
                          <span>{getItemPlatforms(item).join(', ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.format}</span>
                          {item.editorialSeries && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[var(--brand-accent)] font-medium">{item.editorialSeries}</span>
                            </>
                          )}
                          {item.objective && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.objective}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#0C0D0F] leading-snug">{item.title}</h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          aria-label={`Edit "${item.title}"`}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#ECEEF2] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateContent(item.id, { archived: !item.archived })}
                          aria-label={item.archived ? `Restore "${item.title}"` : `Archive "${item.title}"`}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#ECEEF2] cursor-pointer"
                        >
                          {item.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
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

                    <AttachmentStrip attachments={item.attachments} maxVisible={3} />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#626975]">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num">
                        {(item.scheduledDate || item.plannedDate) && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="w-3.5 h-3.5" />
                            Sched: {formatShortDate(item.scheduledDate || item.plannedDate)}
                          </span>
                        )}
                        {item.publishedDate && (
                          <span className="text-[#15803D] font-semibold">
                            Pub: {formatShortDate(item.publishedDate)}
                          </span>
                        )}
                        {(item.performance.reach > 0 || (item.performance.views ?? 0) > 0) && (
                          <span>
                            {(item.performance.views ?? 0) > 0 ? `${item.performance.views} views` : `${item.performance.reach} reach`}
                            {item.performance.saves > 0 ? ` · ${item.performance.saves} saves` : ''}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => convertContentToTask(item.id)}
                        className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        {linkedTasks > 0 ? `+ Task (${linkedTasks})` : 'To task'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Channel Plan Edit Modal */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title={editingPlan ? `Edit ${editingPlan.platform} Distribution Plan` : 'Channel Plan'}
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setEditingPlan(null)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="chq-cp-form">Save Plan</PrimaryButton>
          </>
        }
      >
        <form id="chq-cp-form" onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="cp-st">Status</FieldLabel>
              <select id="cp-st" value={cpStatus} onChange={(e) => setCpStatus(e.target.value as ChannelPlan['status'])} className={inputClass}>
                <option value="Active">Active</option>
                <option value="Launching">Launching</option>
                <option value="Planned">Planned</option>
              </select>
            </div>
            <div><FieldLabel htmlFor="cp-cad">Posting cadence</FieldLabel><input id="cp-cad" value={cpCadence} onChange={(e) => setCpCadence(e.target.value)} className={inputClass} /></div>
          </div>
          <div><FieldLabel htmlFor="cp-url">Profile / Handle</FieldLabel><input id="cp-url" value={cpUrl} onChange={(e) => setCpUrl(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="cp-pri">Primary content</FieldLabel><textarea id="cp-pri" value={cpPrimary} onChange={(e) => setCpPrimary(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="cp-wf">Distribution workflow</FieldLabel><textarea id="cp-wf" value={cpWorkflow} onChange={(e) => setCpWorkflow(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="cp-cta">CTA pattern</FieldLabel><input id="cp-cta" value={cpCta} onChange={(e) => setCpCta(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="cp-notes">Notes</FieldLabel><textarea id="cp-notes" value={cpNotes} onChange={(e) => setCpNotes(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteContent(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete content item?"
        description={`"${deleteTarget?.title ?? ''}" will be removed from Content HQ and Calendar.`}
      />

      <AttachmentLightboxModal attachment={vaultPreview} onClose={() => setVaultPreview(null)} />
      <ConfirmDialog
        open={Boolean(vaultDeleteTarget)}
        onClose={() => setVaultDeleteTarget(null)}
        onConfirm={() => {
          if (vaultDeleteTarget) {
            void deleteMediaRecord(vaultDeleteTarget.id).then(() => showToast('File deleted from offline Media Vault.'));
          }
          setVaultDeleteTarget(null);
        }}
        title="Delete file from Media Vault?"
        description={`"${vaultDeleteTarget?.name ?? ''}" will be permanently removed from this device.`}
      />
    </div>
  );
}

function LibraryMediaTile({
  rec,
  onPreview,
  onDelete,
}: {
  rec: StoredMediaRecord;
  onPreview: () => void;
  onDelete: () => void;
}) {
  const url = useMediaUrl(rec.id);
  const isImg = isImageMime(rec.mimeType);

  return (
    <article className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={onPreview}
        className="aspect-[4/3] w-full bg-[#F5F6FA] border-b border-[#ECEEF2] flex items-center justify-center overflow-hidden cursor-pointer"
      >
        {isImg && url ? (
          <img src={url} alt={rec.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        ) : (
          <div className="p-3 text-center text-xs font-medium text-[#626975] truncate max-w-full">
            {rec.name}
          </div>
        )}
      </button>
      <div className="p-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0C0D0F] truncate">{rec.name}</div>
          <div className="text-[11px] text-[#626975] font-mono-num">{formatFileSize(rec.size)}</div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${rec.name}`}
          className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-[#626975] hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
