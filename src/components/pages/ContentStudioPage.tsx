import React, { useMemo, useRef, useState } from 'react';
import { CalendarDays, Camera, CheckSquare, Download, Edit3, ImagePlus, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { deleteMediaRecord, formatFileSize, isImageMime, saveMediaFile, useMediaUrl, useMediaVaultList, type StoredMediaRecord } from '../../store/mediaVault';
import { useGrowth } from '../../store/useGrowthStore';
import type { AttachmentRef, ChannelPlan, ContentApprovalStatus, ContentCategory, ContentItem, ContentShow, ContentStatus, Platform, PriorityLevel } from '../../types/growth';
import { formatShortDate } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { AttachmentField, AttachmentLightboxModal, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  priorityTone,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook', 'WhatsApp', 'YouTube', 'X', 'Google Search', 'Other'];
const SHOWS: ContentShow[] = ["What's the Move?", 'The Group Chat', 'Radaa Finds', 'Outside with Radaa', 'Make a Plan', 'General'];
const STATUSES: ContentStatus[] = ['Idea', 'Draft', 'Ready', 'Scheduled', 'Published'];
const APPROVAL_STATUSES: ContentApprovalStatus[] = ['Pending', 'Approved', 'Changes needed'];
const PRIORITIES: PriorityLevel[] = ['High', 'Medium', 'Low'];
const CATEGORIES: ContentCategory[] = ['Discovery', 'Social/community', 'Product education', 'Promotional', 'Partnerships', 'Founder-led'];

const emptyForm = {
  title: '',
  platform: 'Instagram' as Platform,
  format: 'Carousel',
  category: 'Discovery' as ContentCategory,
  show: "What's the Move?" as ContentShow,
  status: 'Idea' as ContentStatus,
  approvalStatus: 'Pending' as ContentApprovalStatus,
  priority: 'Medium' as PriorityLevel,
  targetAudience: '',
  productDestination: '',
  productionRequirements: '',
  hook: '',
  script: '',
  supportingLine: '',
  caption: '',
  hashtags: '',
  creativeDirection: '',
  visualNotes: '',
  callToAction: '',
  assetRef: '',
  attachments: [] as AttachmentRef[],
  plannedDate: '',
  publishedDate: '',
  campaignId: '',
  notes: '',
  reach: '0',
  impressions: '0',
  engagement: '0',
  shares: '0',
  saves: '0',
  linkClicks: '0',
};

export function ContentStudioPage() {
  const {
    state,
    addContent,
    updateContent,
    updateContentStatus,
    deleteContent,
    convertContentToTask,
    updateChannelPlan,
    showToast,
  } = useGrowth();

  const [studioTab, setStudioTab] = useState<'ideas' | 'channels' | 'media'>('ideas');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ContentStatus>('All');
  const [showFilter, setShowFilter] = useState<'All' | ContentShow>('All');
  const [approvalFilter, setApprovalFilter] = useState<'All' | ContentApprovalStatus>('All');
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ContentCategory>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaUploading, setMediaUploading] = useState(false);
  const [vaultPreview, setVaultPreview] = useState<AttachmentRef | null>(null);
  const [vaultDeleteTarget, setVaultDeleteTarget] = useState<StoredMediaRecord | null>(null);
  const vaultFileRef = useRef<HTMLInputElement | null>(null);
  const vaultCameraRef = useRef<HTMLInputElement | null>(null);
  const { records: mediaRecords, stats: mediaStats } = useMediaVaultList();

  // Channel plan editor
  const [editingPlan, setEditingPlan] = useState<ChannelPlan | null>(null);
  const [cpStatus, setCpStatus] = useState<ChannelPlan['status']>('Planned');
  const [cpUrl, setCpUrl] = useState('');
  const [cpCadence, setCpCadence] = useState('');
  const [cpPrimary, setCpPrimary] = useState('');
  const [cpWorkflow, setCpWorkflow] = useState('');
  const [cpCta, setCpCta] = useState('');
  const [cpNotes, setCpNotes] = useState('');

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, campaignId: state.campaigns[0]?.id ?? '' });
    setError('');
    setModalOpen(true);
  };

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

  const togglePlanChecklist = (plan: ChannelPlan, itemId: string) => {
    updateChannelPlan(plan.id, {
      manualChecklist: plan.manualChecklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
    });
  };

  const openEdit = (item: ContentItem) => {
    setEditing(item);
    setForm({
      title: item.title,
      platform: item.platform,
      format: item.format,
      category: item.category,
      show: item.show || 'General',
      status: item.status,
      approvalStatus: item.approvalStatus || 'Pending',
      priority: item.priority || 'Medium',
      targetAudience: item.targetAudience || '',
      productDestination: item.productDestination || '',
      productionRequirements: item.productionRequirements || '',
      hook: item.hook,
      script: item.script || '',
      supportingLine: item.supportingLine || '',
      caption: item.caption,
      hashtags: item.hashtags,
      creativeDirection: item.creativeDirection,
      visualNotes: item.visualNotes || '',
      callToAction: item.callToAction,
      assetRef: item.assetRef,
      attachments: item.attachments ?? [],
      plannedDate: item.plannedDate,
      publishedDate: item.publishedDate,
      campaignId: item.campaignId,
      notes: item.notes,
      reach: String(item.performance.reach),
      impressions: String(item.performance.impressions),
      engagement: String(item.performance.engagement),
      shares: String(item.performance.shares),
      saves: String(item.performance.saves),
      linkClicks: String(item.performance.linkClicks),
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter a title or content idea.');
      return;
    }
    const payload = {
      title: form.title.trim(),
      platform: form.platform,
      format: form.format.trim() || 'Post',
      category: form.category,
      show: form.show,
      status: form.status,
      approvalStatus: form.approvalStatus,
      priority: form.priority,
      targetAudience: form.targetAudience.trim(),
      productDestination: form.productDestination.trim(),
      productionRequirements: form.productionRequirements.trim(),
      hook: form.hook.trim(),
      script: form.script.trim(),
      supportingLine: form.supportingLine.trim(),
      caption: form.caption.trim(),
      hashtags: form.hashtags.trim(),
      creativeDirection: form.creativeDirection.trim(),
      visualNotes: form.visualNotes.trim(),
      callToAction: form.callToAction.trim(),
      assetRef: form.assetRef.trim(),
      attachments: form.attachments.length > 0 ? form.attachments : undefined,
      plannedDate: form.plannedDate,
      publishedDate: form.status === 'Published' ? form.publishedDate || new Date().toISOString().slice(0, 10) : form.publishedDate,
      campaignId: form.campaignId,
      notes: form.notes.trim(),
      performance: {
        reach: Math.max(0, Number(form.reach) || 0),
        impressions: Math.max(0, Number(form.impressions) || 0),
        engagement: Math.max(0, Number(form.engagement) || 0),
        shares: Math.max(0, Number(form.shares) || 0),
        saves: Math.max(0, Number(form.saves) || 0),
        linkClicks: Math.max(0, Number(form.linkClicks) || 0),
      },
    };
    if (editing) updateContent(editing.id, payload);
    else addContent(payload);
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.content.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (showFilter !== 'All' && (item.show || 'General') !== showFilter) return false;
      if (approvalFilter !== 'All' && (item.approvalStatus || 'Pending') !== approvalFilter) return false;
      if (platformFilter !== 'All' && item.platform !== platformFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (priorityFilter !== 'All' && (item.priority || 'Medium') !== priorityFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.show ?? ''} ${item.hook} ${item.script} ${item.supportingLine} ${item.caption} ${item.hashtags} ${item.format} ${item.category} ${item.platform}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.content, search, statusFilter, showFilter, approvalFilter, platformFilter, categoryFilter, priorityFilter]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { All: state.content.length };
    STATUSES.forEach((s) => { map[s] = state.content.filter((c) => c.status === s).length; });
    return map;
  }, [state.content]);

  const showCounts = useMemo(() => {
    const map: Record<string, number> = { All: state.content.length };
    SHOWS.forEach((sh) => { map[sh] = state.content.filter((c) => (c.show || 'General') === sh).length; });
    return map;
  }, [state.content]);

  const channelPlans = state.channelPlans ?? [];

  const handleExportCsv = () => {
    downloadCsv(
      'radaa-content-library.csv',
      ['Title', 'Show', 'Platform', 'Format', 'Category', 'Status', 'Approval', 'Priority', 'Planned Date', 'Destination', 'Hook', 'CTA', 'Reach', 'Engagement', 'Saves', 'Shares'],
      state.content.map((c) => [c.title, c.show || 'General', c.platform, c.format, c.category, c.status, c.approvalStatus || 'Pending', c.priority, c.plannedDate, c.productDestination || '', c.hook, c.callToAction, c.performance.reach, c.performance.engagement, c.performance.saves, c.performance.shares])
    );
    showToast('Content library exported as CSV.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Content Studio & Distribution"
        subtitle="Manage Radaa's 5 recurring shows, scripts, product destinations, and manual channel distribution plans."
        action={
          <>
            <SecondaryButton onClick={handleExportCsv}>
              <Download className="w-4 h-4" /> CSV
            </SecondaryButton>
            <PrimaryButton onClick={() => { setStudioTab('ideas'); openCreate(); }}>
              <Plus className="w-4 h-4" /> New idea
            </PrimaryButton>
          </>
        }
      />

      {/* Primary Switcher: Ideas & Shows | Channel Plans | Media Vault */}
      <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
          <button
            type="button"
            onClick={() => setStudioTab('ideas')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              studioTab === 'ideas' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Ideas &amp; Shows ({state.content.length})
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('channels')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              studioTab === 'channels' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Channel Plans ({channelPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('media')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              studioTab === 'media' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Media Vault ({mediaStats.count})
          </button>
        </div>
      </div>

      {studioTab === 'media' ? (
        <MediaVaultPanel
          records={mediaRecords}
          totalBytes={mediaStats.totalBytes}
          search={mediaSearch}
          onSearchChange={setMediaSearch}
          uploading={mediaUploading}
          fileInputRef={vaultFileRef}
          cameraInputRef={vaultCameraRef}
          onUploadFiles={async (files) => {
            setMediaUploading(true);
            let added = 0;
            for (const f of Array.from(files)) {
              const res = await saveMediaFile(f, { category: 'Media Vault' });
              if (res.ok) added += 1;
              else if ('error' in res) showToast(res.error, 'error');
            }
            setMediaUploading(false);
            if (added > 0) showToast(`Saved ${added} file${added === 1 ? '' : 's'} offline to Media Vault.`);
          }}
          onPreview={(rec) =>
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
          onRequestDelete={(rec) => setVaultDeleteTarget(rec)}
        />
      ) : studioTab === 'channels' ? (
        <section className="space-y-3">
          <p className="text-xs text-[#6A707C]">
            Manual organic distribution plans across Radaa&apos;s 7 active and planned channels. No auto-posting APIs are connected — track setup and weekly execution directly here.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {channelPlans.map((plan) => {
              const doneItems = plan.manualChecklist.filter((c) => c.done).length;
              return (
                <article key={plan.id} className="surface-card p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <StatusText
                          label={plan.status}
                          tone={plan.status === 'Active' ? 'positive' : plan.status === 'Launching' ? 'accent' : 'neutral'}
                        />
                        <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                        <span className="font-mono-num text-[#6A707C]">{doneItems}/{plan.manualChecklist.length} setup steps</span>
                      </div>
                      <h3 className="text-base font-bold text-[#111318] mt-1">{plan.platform}</h3>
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

                  <div className="space-y-1.5 text-xs text-[#3E434E] leading-relaxed">
                    {plan.profileUrl && <div><strong className="text-[#111318]">Profile:</strong> {plan.profileUrl}</div>}
                    {plan.primaryContent && <div><strong className="text-[#111318]">Focus:</strong> {plan.primaryContent}</div>}
                    {plan.distributionWorkflow && <div><strong className="text-[#111318]">Workflow:</strong> {plan.distributionWorkflow}</div>}
                    {plan.ctaPattern && <div><strong className="text-[#111318]">CTA pattern:</strong> {plan.ctaPattern}</div>}
                  </div>

                  {plan.manualChecklist.length > 0 && (
                    <div className="pt-2.5 border-t border-[#ECEEF2] space-y-1.5">
                      {plan.manualChecklist.map((chk) => (
                        <label key={chk.id} className="flex items-start gap-2 text-xs text-[#3E434E] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={chk.done}
                            onChange={() => togglePlanChecklist(plan, chk.id)}
                            className="mt-0.5 w-3.5 h-3.5 accent-[var(--brand-accent)] shrink-0"
                          />
                          <span className={chk.done ? 'line-through text-[#9AA1AC]' : ''}>{chk.label}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {plan.notes && (
                    <div className="mt-auto pt-2 border-t border-[#ECEEF2] text-[11px] text-[#6A707C]">
                      {plan.notes}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <>
          {/* Status Segmented Tabs */}
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
              {(['All', ...STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === status ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
                  }`}
                >
                  {status} <span className="font-mono-num text-[#626975] ml-0.5">{statusCounts[status]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 5 Recurring Shows Filter Strip */}
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="inline-flex items-center gap-1.5 min-w-max">
              {(['All', ...SHOWS] as const).map((sh) => (
                <button
                  key={sh}
                  type="button"
                  onClick={() => setShowFilter(sh)}
                  className={`min-h-[32px] px-3 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    showFilter === sh
                      ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                      : 'border-[#E6E8EE] bg-white text-[#3F444D] hover:text-[#0C0D0F]'
                  }`}
                >
                  {sh === 'All' ? 'All Shows' : sh}{' '}
                  <span className="font-mono-num opacity-75 ml-0.5">{showCounts[sh]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-4 relative">
              <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search titles, shows, hooks..." aria-label="Search content" className={`${inputClass} pl-9`} />
            </div>
            <div className="sm:col-span-2">
              <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value as 'All' | Platform)} aria-label="Filter by platform" className={inputClass}>
                <option value="All">Platform</option>
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'All' | ContentCategory)} aria-label="Filter by category" className={inputClass}>
                <option value="All">Category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <select value={approvalFilter} onChange={(e) => setApprovalFilter(e.target.value as 'All' | ContentApprovalStatus)} aria-label="Filter by approval" className={inputClass}>
                <option value="All">Approval</option>
                {APPROVAL_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as 'All' | PriorityLevel)} aria-label="Filter by priority" className={inputClass}>
                <option value="All">Priority</option>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching content ideas"
              description="Try clearing a filter or create a fresh concept."
              action={
                <SecondaryButton onClick={() => { setSearch(''); setStatusFilter('All'); setShowFilter('All'); setApprovalFilter('All'); setPlatformFilter('All'); setCategoryFilter('All'); setPriorityFilter('All'); }}>
                  Clear filters
                </SecondaryButton>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => {
                const linkedTaskCount = state.tasks.filter((t) => t.contentId === item.id).length;
                return (
                  <article key={item.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col gap-3 shadow-[0_1px_2px_rgba(12,13,15,0.025)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-[#626975] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mb-1">
                          {item.show && item.show !== 'General' && (
                            <>
                              <span className="font-semibold text-[var(--brand-accent)]">{item.show}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="font-semibold text-[#0C0D0F]">{item.platform}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.format}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <StatusText label={item.priority || 'Medium'} tone={priorityTone(item.priority || 'Medium')} />
                        </div>
                        <h3 className="text-base font-bold text-[#0C0D0F] leading-snug">{item.title}</h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => openEdit(item)} aria-label={`Edit "${item.title}"`} className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#F4F5F7] cursor-pointer"><Edit3 className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setDeleteTarget(item)} aria-label={`Delete "${item.title}"`} className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-red-700 hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>

                    {item.hook && <p className="text-sm text-[#3F444D] leading-relaxed line-clamp-2">{item.hook}</p>}
                    {(item.productDestination || item.supportingLine) && (
                      <p className="text-xs text-[#626975] line-clamp-1">
                        {item.productDestination ? `Dest: ${item.productDestination}` : item.supportingLine}
                      </p>
                    )}
                    <AttachmentStrip attachments={item.attachments} maxVisible={3} />

                <div className="mt-auto pt-3 border-t border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <select
                      value={item.status}
                      onChange={(e) => updateContentStatus(item.id, e.target.value as ContentStatus)}
                      aria-label={`Status for "${item.title}"`}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#D4D8DF] bg-[#F8F9FA] text-xs font-semibold text-[#0C0D0F] cursor-pointer"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select
                      value={item.approvalStatus || 'Pending'}
                      onChange={(e) => updateContent(item.id, { approvalStatus: e.target.value as ContentApprovalStatus })}
                      aria-label={`Approval for "${item.title}"`}
                      className={`min-h-[34px] px-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                        (item.approvalStatus || 'Pending') === 'Approved'
                          ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]'
                          : item.approvalStatus === 'Changes needed'
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                            : 'border-[#E6E8EE] bg-white text-[#626975]'
                      }`}
                    >
                      {APPROVAL_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                    {item.plannedDate && (
                      <span className="text-xs font-mono-num text-[#626975] inline-flex items-center gap-1 whitespace-nowrap">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {formatShortDate(item.plannedDate)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => convertContentToTask(item.id)}
                    className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[var(--brand-accent)] hover:bg-[var(--brand-accent-soft)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    {linkedTaskCount > 0 ? `+ Task (${linkedTaskCount})` : 'To task'}
                  </button>
                </div>
                </article>
              );
            })}
          </div>
        )}
      </>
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
            <PrimaryButton type="submit" form="cp-plan-form">Save Plan</PrimaryButton>
          </>
        }
      >
        <form id="cp-plan-form" onSubmit={handleSavePlan} className="space-y-4">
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

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit content item' : 'New content idea'}
        maxWidth="xl"
        footer={
          <>
            {editing && (
              <button type="button" onClick={() => { convertContentToTask(editing.id); }} className="min-h-[42px] px-3 mr-auto text-xs font-semibold text-[var(--brand-accent)] hover:bg-[var(--brand-accent-soft)] rounded-lg cursor-pointer">
                Convert to task
              </button>
            )}
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="content-form">{editing ? 'Save changes' : 'Create idea'}</PrimaryButton>
          </>
        }
      >
        <form id="content-form" onSubmit={handleSave} className="space-y-4">
          {error && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
          <div>
            <FieldLabel htmlFor="c-title" required>Title / Idea</FieldLabel>
            <input id="c-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Quick idea or working title..." className={inputClass} required />
          </div>
          <ExpandableDetails label="Add details" hint="Show, platform, status, script, media & metrics" defaultOpen={Boolean(editing)}>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div><FieldLabel htmlFor="c-show">Show</FieldLabel><select id="c-show" value={form.show} onChange={(e) => setForm({ ...form, show: e.target.value as ContentShow })} className={inputClass}>{SHOWS.map((sh) => <option key={sh} value={sh}>{sh}</option>)}</select></div>
              <div><FieldLabel htmlFor="c-plat">Platform</FieldLabel><select id="c-plat" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as Platform })} className={inputClass}>{PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div><FieldLabel htmlFor="c-stat">Status</FieldLabel><select id="c-stat" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })} className={inputClass}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div><FieldLabel htmlFor="c-appr">Approval</FieldLabel><select id="c-appr" value={form.approvalStatus} onChange={(e) => setForm({ ...form, approvalStatus: e.target.value as ContentApprovalStatus })} className={inputClass}>{APPROVAL_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
              <div><FieldLabel htmlFor="c-prio">Priority</FieldLabel><select id="c-prio" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })} className={inputClass}>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div><FieldLabel htmlFor="c-cat">Category</FieldLabel><select id="c-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ContentCategory })} className={inputClass}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><FieldLabel htmlFor="c-fmt">Format</FieldLabel><input id="c-fmt" value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} className={inputClass} /></div>
              <div><FieldLabel htmlFor="c-date">Deadline / planned</FieldLabel><input id="c-date" type="date" value={form.plannedDate} onChange={(e) => setForm({ ...form, plannedDate: e.target.value })} className={inputClass} /></div>
              <div><FieldLabel htmlFor="c-camp">Campaign</FieldLabel><select id="c-camp" value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })} className={inputClass}><option value="">None</option>{state.campaigns.map((camp) => <option key={camp.id} value={camp.id}>{camp.name}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><FieldLabel htmlFor="c-aud">Target audience</FieldLabel><input id="c-aud" value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })} className={inputClass} placeholder="e.g. Nairobi Gen Z & Millennials" /></div>
              <div><FieldLabel htmlFor="c-dest">Product destination</FieldLabel><input id="c-dest" value={form.productDestination} onChange={(e) => setForm({ ...form, productDestination: e.target.value })} className={inputClass} placeholder="e.g. radaa.app/events" /></div>
              <div><FieldLabel htmlFor="c-req">Production requirements</FieldLabel><input id="c-req" value={form.productionRequirements} onChange={(e) => setForm({ ...form, productionRequirements: e.target.value })} className={inputClass} placeholder="e.g. Screen capture + captions" /></div>
            </div>
            <div><FieldLabel htmlFor="c-hook">Hook</FieldLabel><textarea id="c-hook" value={form.hook} onChange={(e) => setForm({ ...form, hook: e.target.value })} className={textareaClass} /></div>
            <div><FieldLabel htmlFor="c-sup">Supporting line</FieldLabel><input id="c-sup" value={form.supportingLine} onChange={(e) => setForm({ ...form, supportingLine: e.target.value })} className={inputClass} /></div>
            <div><FieldLabel htmlFor="c-script">Script / slide outline</FieldLabel><textarea id="c-script" value={form.script} onChange={(e) => setForm({ ...form, script: e.target.value })} className={textareaClass} placeholder="Scene by scene or slide-by-slide notes" /></div>
            <div><FieldLabel htmlFor="c-cap">Caption</FieldLabel><textarea id="c-cap" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} className={textareaClass} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="c-hash">Hashtags</FieldLabel><input id="c-hash" value={form.hashtags} onChange={(e) => setForm({ ...form, hashtags: e.target.value })} className={inputClass} /></div>
              <div><FieldLabel htmlFor="c-cta">Call to action</FieldLabel><input id="c-cta" value={form.callToAction} onChange={(e) => setForm({ ...form, callToAction: e.target.value })} className={inputClass} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="c-dir">Creative direction</FieldLabel><textarea id="c-dir" value={form.creativeDirection} onChange={(e) => setForm({ ...form, creativeDirection: e.target.value })} className={textareaClass} /></div>
              <div><FieldLabel htmlFor="c-vis">Visual notes / framing</FieldLabel><textarea id="c-vis" value={form.visualNotes} onChange={(e) => setForm({ ...form, visualNotes: e.target.value })} className={textareaClass} placeholder="Shot list, colour mood, or cover text layout" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="c-asset">Asset reference</FieldLabel><input id="c-asset" value={form.assetRef} onChange={(e) => setForm({ ...form, assetRef: e.target.value })} className={inputClass} /></div>
              <div><FieldLabel htmlFor="c-pub">Published date</FieldLabel><input id="c-pub" type="date" value={form.publishedDate} onChange={(e) => setForm({ ...form, publishedDate: e.target.value })} className={inputClass} /></div>
            </div>
            <AttachmentField
              label="Creative assets, cover images & scripts"
              value={form.attachments}
              onChange={(attachments) => setForm({ ...form, attachments })}
              category="Content Studio"
            />
            <div className="pt-3 border-t border-[#ECEEF2]">
              <div className="text-xs font-semibold text-[#0C0D0F] mb-2">Post performance (entered manually)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><FieldLabel htmlFor="c-reach">Reach</FieldLabel><input id="c-reach" type="number" min="0" value={form.reach} onChange={(e) => setForm({ ...form, reach: e.target.value })} className={inputClass} /></div>
                <div><FieldLabel htmlFor="c-imp">Impressions</FieldLabel><input id="c-imp" type="number" min="0" value={form.impressions} onChange={(e) => setForm({ ...form, impressions: e.target.value })} className={inputClass} /></div>
                <div><FieldLabel htmlFor="c-eng">Engagement</FieldLabel><input id="c-eng" type="number" min="0" value={form.engagement} onChange={(e) => setForm({ ...form, engagement: e.target.value })} className={inputClass} /></div>
                <div><FieldLabel htmlFor="c-sh">Shares</FieldLabel><input id="c-sh" type="number" min="0" value={form.shares} onChange={(e) => setForm({ ...form, shares: e.target.value })} className={inputClass} /></div>
                <div><FieldLabel htmlFor="c-sv">Saves</FieldLabel><input id="c-sv" type="number" min="0" value={form.saves} onChange={(e) => setForm({ ...form, saves: e.target.value })} className={inputClass} /></div>
                <div><FieldLabel htmlFor="c-cl">Link clicks</FieldLabel><input id="c-cl" type="number" min="0" value={form.linkClicks} onChange={(e) => setForm({ ...form, linkClicks: e.target.value })} className={inputClass} /></div>
              </div>
            </div>
          </ExpandableDetails>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) deleteContent(deleteTarget.id); setDeleteTarget(null); }} title="Delete content idea?" description={`"${deleteTarget?.title ?? ''}" will be removed from Content Studio and Calendar.`} />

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

function MediaVaultPanel({
  records,
  totalBytes,
  search,
  onSearchChange,
  uploading,
  fileInputRef,
  cameraInputRef,
  onUploadFiles,
  onPreview,
  onRequestDelete,
}: {
  records: StoredMediaRecord[];
  totalBytes: number;
  search: string;
  onSearchChange: (val: string) => void;
  uploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  cameraInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => Promise<void>;
  onPreview: (rec: StoredMediaRecord) => void;
  onRequestDelete: (rec: StoredMediaRecord) => void;
}) {
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => `${r.name} ${r.mimeType} ${r.category ?? ''}`.toLowerCase().includes(q));
  }, [records, search]);

  return (
    <section className="space-y-4">
      <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#111318]">Offline Media &amp; Asset Vault</h2>
          <p className="text-xs text-[#6A707C] mt-0.5">
            {records.length} file{records.length === 1 ? '' : 's'} ({formatFileSize(totalBytes)}) saved locally on this device for 100% offline access.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.doc,.docx,.txt,.md,.csv,.mp4,.mp3,.m4a,.zip,.json"
            onChange={(e) => {
              if (e.target.files?.length) void onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              if (e.target.files?.length) void onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <SecondaryButton onClick={() => cameraInputRef.current?.click()} disabled={uploading}>
            <Camera className="w-4 h-4" />
            Take photo
          </SecondaryButton>
          <PrimaryButton onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            Upload files
          </PrimaryButton>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search offline images, flyers, receipts, documents..."
          className={`${inputClass} pl-9`}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No files in Media Vault yet"
          description="Upload flyers, graphics, screenshots, receipts, or PDFs here or attach them directly inside any Content item, Campaign, Expense, Bug, or Note."
          action={
            <PrimaryButton onClick={() => fileInputRef.current?.click()}>
              <ImagePlus className="w-4 h-4" />
              Add first image / file
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filtered.map((rec) => (
            <MediaVaultTile
              key={rec.id}
              rec={rec}
              onPreview={() => onPreview(rec)}
              onDelete={() => onRequestDelete(rec)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function MediaVaultTile({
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
    <article className="surface-card overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={onPreview}
        className="aspect-[4/3] w-full bg-[#F5F6FA] border-b border-[#ECEEF2] flex items-center justify-center overflow-hidden cursor-pointer"
      >
        {isImg && url ? (
          <img src={url} alt={rec.name} className="w-full h-full object-cover" />
        ) : (
          <div className="p-3 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-accent)]">
              {rec.mimeType.split('/')[1]?.toUpperCase() || 'FILE'}
            </div>
            <div className="text-xs text-[#6A707C] mt-1 font-mono-num">{formatFileSize(rec.size)}</div>
          </div>
        )}
      </button>
      <div className="p-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#111318] truncate">{rec.name}</div>
          <div className="text-[10px] text-[#6A707C] font-mono-num mt-0.5">
            {formatFileSize(rec.size)} · {formatShortDate(rec.createdAt.slice(0, 10))}
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${rec.name}`}
          className="p-1.5 rounded-lg text-[#6A707C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
