import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckSquare, Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentApprovalStatus, ContentCategory, ContentItem, ContentStatus, Platform, PriorityLevel } from '../../types/growth';
import { formatShortDate } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  priorityTone,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'X', 'WhatsApp', 'Other'];
const STATUSES: ContentStatus[] = ['Idea', 'Draft', 'Ready', 'Scheduled', 'Published'];
const APPROVAL_STATUSES: ContentApprovalStatus[] = ['Pending', 'Approved', 'Changes needed'];
const PRIORITIES: PriorityLevel[] = ['High', 'Medium', 'Low'];
const CATEGORIES: ContentCategory[] = ['Discovery', 'Social/community', 'Product education', 'Promotional', 'Partnerships', 'Founder-led'];

const emptyForm = {
  title: '',
  platform: 'Instagram' as Platform,
  format: 'Carousel',
  category: 'Discovery' as ContentCategory,
  status: 'Idea' as ContentStatus,
  approvalStatus: 'Pending' as ContentApprovalStatus,
  priority: 'Medium' as PriorityLevel,
  hook: '',
  script: '',
  supportingLine: '',
  caption: '',
  hashtags: '',
  creativeDirection: '',
  visualNotes: '',
  callToAction: '',
  assetRef: '',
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
    showToast,
    quickCreate,
    clearQuickCreate,
  } = useGrowth();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ContentStatus>('All');
  const [approvalFilter, setApprovalFilter] = useState<'All' | ContentApprovalStatus>('All');
  const [platformFilter, setPlatformFilter] = useState<'All' | Platform>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ContentCategory>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, campaignId: state.campaigns[0]?.id ?? '' });
    setError('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (quickCreate === 'content') {
      openCreate();
      clearQuickCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreate]);

  const openEdit = (item: ContentItem) => {
    setEditing(item);
    setForm({
      title: item.title,
      platform: item.platform,
      format: item.format,
      category: item.category,
      status: item.status,
      approvalStatus: item.approvalStatus || 'Pending',
      priority: item.priority || 'Medium',
      hook: item.hook,
      script: item.script || '',
      supportingLine: item.supportingLine || '',
      caption: item.caption,
      hashtags: item.hashtags,
      creativeDirection: item.creativeDirection,
      visualNotes: item.visualNotes || '',
      callToAction: item.callToAction,
      assetRef: item.assetRef,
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
      status: form.status,
      approvalStatus: form.approvalStatus,
      priority: form.priority,
      hook: form.hook.trim(),
      script: form.script.trim(),
      supportingLine: form.supportingLine.trim(),
      caption: form.caption.trim(),
      hashtags: form.hashtags.trim(),
      creativeDirection: form.creativeDirection.trim(),
      visualNotes: form.visualNotes.trim(),
      callToAction: form.callToAction.trim(),
      assetRef: form.assetRef.trim(),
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
      if (approvalFilter !== 'All' && (item.approvalStatus || 'Pending') !== approvalFilter) return false;
      if (platformFilter !== 'All' && item.platform !== platformFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (priorityFilter !== 'All' && (item.priority || 'Medium') !== priorityFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.hook} ${item.script} ${item.supportingLine} ${item.caption} ${item.hashtags} ${item.format} ${item.category} ${item.platform}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.content, search, statusFilter, approvalFilter, platformFilter, categoryFilter, priorityFilter]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { All: state.content.length };
    STATUSES.forEach((s) => { map[s] = state.content.filter((c) => c.status === s).length; });
    return map;
  }, [state.content]);

  const handleExportCsv = () => {
    downloadCsv(
      'radaa-content-library.csv',
      ['Title', 'Platform', 'Format', 'Category', 'Status', 'Approval', 'Priority', 'Planned Date', 'Hook', 'CTA', 'Reach', 'Engagement', 'Saves', 'Shares'],
      state.content.map((c) => [c.title, c.platform, c.format, c.category, c.status, c.approvalStatus || 'Pending', c.priority, c.plannedDate, c.hook, c.callToAction, c.performance.reach, c.performance.engagement, c.performance.saves, c.performance.shares])
    );
    showToast('Content library exported as CSV.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Content Studio & Ideas Library"
        subtitle="Manage hooks, scripts, supporting lines, creative briefs, and turn ideas straight into production tasks."
        action={
          <>
            <SecondaryButton onClick={handleExportCsv}>
              <Download className="w-4 h-4" /> CSV
            </SecondaryButton>
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-4 h-4" /> New idea
            </PrimaryButton>
          </>
        }
      />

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

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-4 relative">
          <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search titles, hooks, scripts..." aria-label="Search content" className={`${inputClass} pl-9`} />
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
            <SecondaryButton onClick={() => { setSearch(''); setStatusFilter('All'); setApprovalFilter('All'); setPlatformFilter('All'); setCategoryFilter('All'); setPriorityFilter('All'); }}>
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
                {item.supportingLine && <p className="text-xs text-[#626975] line-clamp-1">{item.supportingLine}</p>}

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
            <input id="c-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} required />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div><FieldLabel htmlFor="c-plat">Platform</FieldLabel><select id="c-plat" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as Platform })} className={inputClass}>{PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
            <div><FieldLabel htmlFor="c-stat">Status</FieldLabel><select id="c-stat" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })} className={inputClass}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><FieldLabel htmlFor="c-appr">Approval</FieldLabel><select id="c-appr" value={form.approvalStatus} onChange={(e) => setForm({ ...form, approvalStatus: e.target.value as ContentApprovalStatus })} className={inputClass}>{APPROVAL_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
            <div><FieldLabel htmlFor="c-prio">Priority</FieldLabel><select id="c-prio" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })} className={inputClass}>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
            <div className="col-span-2 sm:col-span-1"><FieldLabel htmlFor="c-cat">Category</FieldLabel><select id="c-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ContentCategory })} className={inputClass}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><FieldLabel htmlFor="c-fmt">Format</FieldLabel><input id="c-fmt" value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} className={inputClass} /></div>
            <div><FieldLabel htmlFor="c-date">Deadline / planned</FieldLabel><input id="c-date" type="date" value={form.plannedDate} onChange={(e) => setForm({ ...form, plannedDate: e.target.value })} className={inputClass} /></div>
            <div><FieldLabel htmlFor="c-camp">Campaign</FieldLabel><select id="c-camp" value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })} className={inputClass}><option value="">None</option>{state.campaigns.map((camp) => <option key={camp.id} value={camp.id}>{camp.name}</option>)}</select></div>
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
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) deleteContent(deleteTarget.id); setDeleteTarget(null); }} title="Delete content idea?" description={`"${deleteTarget?.title ?? ''}" will be removed from Content Studio and Calendar.`} />
    </div>
  );
}
