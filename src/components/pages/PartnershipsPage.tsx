import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Edit3,
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { AttachmentRef, Partnership, PartnerStage } from '../../types/growth';
import { formatShortDate, isOverdue } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { AttachmentCountBadge, AttachmentField, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  partnerStageTone,
  PrimaryButton,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

const PARTNER_CATEGORIES = [
  'Event organisers',
  'Venues',
  'Restaurants and cafés',
  'Cinemas',
  'Creators',
  'Campus organisations',
  'Brands',
  'Activity providers',
] as const;

const STAGES: PartnerStage[] = [
  'Prospect',
  'Researching',
  'Contacted',
  'Conversation started',
  'Negotiating',
  'Confirmed',
  'Declined',
  'Archived',
];

export function PartnershipsPage() {
  const {
    state,
    addPartnership,
    updatePartnership,
    addPartnerHistory,
    deletePartnership,
    showToast,
  } = useGrowth();

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | 'Active' | PartnerStage>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partnership | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Partnership | null>(null);
  const [historyEntry, setHistoryEntry] = useState('');

  const [organization, setOrganization] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [category, setCategory] = useState<string>(PARTNER_CATEGORIES[0]);
  const [opportunity, setOpportunity] = useState('');
  const [proposalStatus, setProposalStatus] = useState('Not sent');
  const [lastContactDate, setLastContactDate] = useState('');
  const [nextFollowUp, setNextFollowUp] = useState('');
  const [stage, setStage] = useState<PartnerStage>('Prospect');
  const [campaignId, setCampaignId] = useState('');
  const [expectedValue, setExpectedValue] = useState('');
  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);

  const openCreate = () => {
    setEditing(null);
    setOrganization('');
    setContactPerson('');
    setContactInfo('');
    setCategory(PARTNER_CATEGORIES[0]);
    setOpportunity('');
    setProposalStatus('Not sent');
    setLastContactDate('');
    setNextFollowUp('');
    setStage('Prospect');
    setCampaignId('');
    setExpectedValue('');
    setOutcome('');
    setNotes('');
    setAttachments([]);
    setHistoryEntry('');
    setModalOpen(true);
  };

  const openEdit = (p: Partnership) => {
    setEditing(p);
    setOrganization(p.organization);
    setContactPerson(p.contactPerson);
    setContactInfo(p.contactInfo);
    setCategory(p.category);
    setOpportunity(p.opportunity);
    setProposalStatus(p.proposalStatus || 'Not sent');
    setLastContactDate(p.lastContactDate);
    setNextFollowUp(p.nextFollowUp);
    setStage(p.stage);
    setCampaignId(p.campaignId || '');
    setExpectedValue(p.expectedValue);
    setOutcome(p.outcome);
    setNotes(p.notes);
    setAttachments(p.attachments ?? []);
    setHistoryEntry('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!organization.trim()) return;
    const payload = {
      organization: organization.trim(),
      contactPerson: contactPerson.trim(),
      contactInfo: contactInfo.trim(),
      category: category.trim() || 'Partner',
      opportunity: opportunity.trim(),
      proposalStatus: proposalStatus.trim() || 'Not sent',
      lastContactDate,
      nextFollowUp,
      stage,
      campaignId,
      expectedValue: expectedValue.trim(),
      outcome: outcome.trim(),
      attachments: attachments.length > 0 ? attachments : undefined,
      notes: notes.trim(),
      history: editing?.history ?? [],
    };
    if (editing) updatePartnership(editing.id, payload);
    else addPartnership(payload);
    setModalOpen(false);
  };

  const handleLogHistory = () => {
    if (!editing || !historyEntry.trim()) return;
    addPartnerHistory(editing.id, historyEntry.trim());
    setHistoryEntry('');
  };

  const counts = useMemo(() => ({
    all: state.partnerships.filter((p) => p.stage !== 'Archived').length,
    prospects: state.partnerships.filter((p) => p.stage === 'Prospect' || p.stage === 'Researching').length,
    active: state.partnerships.filter((p) => p.stage === 'Contacted' || p.stage === 'Conversation started' || p.stage === 'Negotiating').length,
    confirmed: state.partnerships.filter((p) => p.stage === 'Confirmed').length,
    archived: state.partnerships.filter((p) => p.stage === 'Archived').length,
  }), [state.partnerships]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.partnerships.filter((p) => {
      if (stageFilter === 'All') {
        if (p.stage === 'Archived') return false;
      } else if (stageFilter === 'Active') {
        if (!['Contacted', 'Conversation started', 'Negotiating'].includes(p.stage)) return false;
      } else if (p.stage !== stageFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && p.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${p.organization} ${p.contactPerson} ${p.category} ${p.opportunity} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.partnerships, search, stageFilter, categoryFilter]);

  const exportCsv = () => {
    downloadCsv(
      'radaa-partnerships.csv',
      ['Organisation', 'Category', 'Stage', 'Proposal Status', 'Opportunity', 'Next Follow-up', 'Expected Value'],
      state.partnerships.map((p) => [p.organization, p.category, p.stage, p.proposalStatus, p.opportunity, p.nextFollowUp, p.expectedValue])
    );
    showToast('Partnerships exported as CSV.');
  };

  const liveEditing = editing ? state.partnerships.find((p) => p.id === editing.id) ?? editing : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111318]">CRM Lite · Partners</h1>
          <p className="text-xs text-[#6A707C] mt-0.5">
            Track prospects, proposals &amp; outreach. Listed brands are prospects unless confirmed.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportCsv}
            aria-label="Export CSV"
            className="hidden sm:inline-flex w-10 h-10 rounded-full bg-white border border-[#E6E8EE] items-center justify-center text-[#111318] cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="h-10 px-4 rounded-xl bg-[var(--brand-accent)] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Lead
          </button>
        </div>
      </div>

      {/* CRM Lite 3-Column Quick Tiles (exact Screenshot 2 style) */}
      <section className="surface-card p-4">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {[
            { label: 'All Contacts', count: counts.all, icon: PhoneCall, well: 'bg-[#EFF6FF] text-[#2563EB]', filter: 'All' as const },
            { label: 'Prospects', count: counts.prospects, icon: Users, well: 'bg-[#FFF3EC] text-[#E85000]', filter: 'Prospect' as const },
            { label: 'Active Talks', count: counts.active, icon: MessageSquare, well: 'bg-[#FFFBEB] text-[#D97706]', filter: 'Active' as const },
            { label: 'Confirmed', count: counts.confirmed, icon: CheckCircle2, well: 'bg-[#ECFDF5] text-[#059669]', filter: 'Confirmed' as const },
            { label: 'Archived', count: counts.archived, icon: Archive, well: 'bg-[#F3F4F6] text-[#6A707C]', filter: 'Archived' as const },
            { label: 'New Lead', count: '+', icon: Plus, well: 'bg-[#F5F3FF] text-[#7C3AED]', action: openCreate },
          ].map((tile) => {
            const Icon = tile.icon;
            const active = !tile.action && stageFilter === tile.filter;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => (tile.action ? tile.action() : setStageFilter(tile.filter))}
                className={`min-h-[88px] p-2.5 rounded-2xl border crm-tile-shadow flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)]'
                    : 'border-[#ECEEF2] bg-white hover:bg-[#FAFBFD]'
                }`}
              >
                <span className={`w-9 h-9 rounded-full flex items-center justify-center ${tile.well}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-bold text-[#111318] leading-tight">{tile.label}</span>
                <span className="text-[10px] font-semibold text-[#6A707C] tabular-nums">{tile.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Rounded Search Bar + Category Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="relative sm:col-span-8">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brands, venues, contacts..."
            aria-label="Search partnerships"
            className="w-full h-11 pl-5 pr-11 rounded-full bg-[#ECEEF2] text-sm text-[#111318] placeholder:text-[#6A707C] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6A707C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Search className="w-4 h-4 text-[#111318] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          )}
        </div>
        <div className="sm:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by partner category"
            className="w-full h-11 px-4 rounded-full bg-[#ECEEF2] text-xs font-semibold text-[#111318] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
          >
            <option value="All">All categories (8)</option>
            {PARTNER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching partnerships"
          description="Add a prospect or clear your filters."
          action={<PrimaryButton onClick={openCreate}>Add Lead</PrimaryButton>}
        />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((p) => {
              const followOverdue = p.nextFollowUp && p.stage !== 'Confirmed' && p.stage !== 'Declined' && p.stage !== 'Archived' && isOverdue(p.nextFollowUp);
              return (
                <article key={p.id} className="surface-card p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-[#111318] truncate">{p.organization}</h3>
                      <div className="text-xs text-[#6A707C] mt-0.5">
                        {p.category} · Proposal: {p.proposalStatus || 'Not sent'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => openEdit(p)} className="p-2 text-[#6A707C] cursor-pointer"><Edit3 className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setDeleteTarget(p)} className="p-2 text-[#6A707C] hover:text-[#DC2626] cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  {p.opportunity && <p className="text-xs text-[#3E434E] leading-relaxed">{p.opportunity}</p>}
                  <AttachmentStrip attachments={p.attachments} maxVisible={3} />
                  <div className="pt-2 border-t border-[#ECEEF2] flex items-center justify-between gap-2">
                    <select
                      value={p.stage}
                      onChange={(e) => updatePartnership(p.id, { stage: e.target.value as PartnerStage })}
                      className="h-8 px-2.5 rounded-lg border border-[#E6E8EE] bg-[#F5F6FA] text-xs font-semibold text-[#111318]"
                    >
                      {STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <span className={`text-xs font-semibold tabular-nums ${followOverdue ? 'text-[#DC2626]' : 'text-[#6A707C]'}`}>
                      {p.nextFollowUp ? formatShortDate(p.nextFollowUp) : 'No date'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden md:block surface-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E8EE] bg-[#FAFBFD] text-xs font-semibold text-[#6A707C]">
                  <th className="py-3 px-4">Organisation</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Proposal</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Next follow-up</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF2] text-sm">
                {filtered.map((p) => {
                  const camp = state.campaigns.find((c) => c.id === p.campaignId);
                  const followOverdue = p.nextFollowUp && p.stage !== 'Confirmed' && p.stage !== 'Declined' && p.stage !== 'Archived' && isOverdue(p.nextFollowUp);
                  return (
                    <tr key={p.id} className="hover:bg-[#FAFBFD]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#111318]">{p.organization}</span>
                          <AttachmentCountBadge attachments={p.attachments} onClick={() => openEdit(p)} />
                        </div>
                        <div className="text-xs text-[#6A707C]">{p.opportunity}{camp ? ` · ${camp.name}` : ''}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#3E434E] whitespace-nowrap">{p.category}</td>
                      <td className="py-3 px-4 text-xs text-[#3E434E] whitespace-nowrap">{p.proposalStatus || 'Not sent'}</td>
                      <td className="py-3 px-4 whitespace-nowrap"><StatusText label={p.stage} tone={partnerStageTone(p.stage)} /></td>
                      <td className={`py-3 px-4 text-xs tabular-nums whitespace-nowrap ${followOverdue ? 'text-[#DC2626] font-semibold' : 'text-[#3E434E]'}`}>{p.nextFollowUp ? formatShortDate(p.nextFollowUp) : '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button type="button" onClick={() => openEdit(p)} className="text-xs font-semibold text-[var(--brand-accent)] hover:underline mr-3 cursor-pointer">Open</button>
                        <button type="button" onClick={() => setDeleteTarget(p)} className="text-xs font-semibold text-[#6A707C] hover:text-[#DC2626] cursor-pointer">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? editing.organization : 'Add partnership prospect'}
        maxWidth="xl"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="prt-form">Save</PrimaryButton>
          </>
        }
      >
        <form id="prt-form" onSubmit={handleSave} className="space-y-4">
          <div><FieldLabel htmlFor="pr-org" required>Organisation / Brand</FieldLabel><input id="pr-org" value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Venue, brand, organizer, or creator..." className={inputClass} required /></div>
          <ExpandableDetails label="Add details" hint="Category, stage, contact, follow-ups & files" defaultOpen={Boolean(editing)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="pr-cat">Category</FieldLabel>
                <select id="pr-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                  {PARTNER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  {category && !PARTNER_CATEGORIES.includes(category as (typeof PARTNER_CATEGORIES)[number]) && (
                    <option value={category}>{category}</option>
                  )}
                </select>
              </div>
              <div><FieldLabel htmlFor="pr-st">Stage</FieldLabel><select id="pr-st" value={stage} onChange={(e) => setStage(e.target.value as PartnerStage)} className={inputClass}>{STAGES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="pr-cp">Contact person</FieldLabel><input id="pr-cp" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="pr-ci">Contact info</FieldLabel><input id="pr-ci" value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} className={inputClass} /></div>
            </div>
            <div><FieldLabel htmlFor="pr-opp">Opportunity</FieldLabel><textarea id="pr-opp" value={opportunity} onChange={(e) => setOpportunity(e.target.value)} className={textareaClass} /></div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div><FieldLabel htmlFor="pr-ps">Proposal</FieldLabel><input id="pr-ps" value={proposalStatus} onChange={(e) => setProposalStatus(e.target.value)} placeholder="Not sent, Sent..." className={inputClass} /></div>
              <div><FieldLabel htmlFor="pr-lc">Last contact</FieldLabel><input id="pr-lc" type="date" value={lastContactDate} onChange={(e) => setLastContactDate(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="pr-nf">Next follow-up</FieldLabel><input id="pr-nf" type="date" value={nextFollowUp} onChange={(e) => setNextFollowUp(e.target.value)} className={inputClass} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="pr-cmp">Linked campaign</FieldLabel><select id="pr-cmp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className={inputClass}><option value="">None</option>{state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><FieldLabel htmlFor="pr-val">Expected value</FieldLabel><input id="pr-val" value={expectedValue} onChange={(e) => setExpectedValue(e.target.value)} className={inputClass} /></div>
            </div>
            <div><FieldLabel htmlFor="pr-notes">Notes</FieldLabel><textarea id="pr-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className={textareaClass} /></div>
            <AttachmentField
              label="Venue photos, rate cards & proposals"
              value={attachments}
              onChange={setAttachments}
              category="Partnerships"
            />
          </ExpandableDetails>

          {liveEditing && (
            <div className="pt-3 border-t border-[#ECEEF2] space-y-2.5">
              <div className="text-xs font-bold text-[#111318]">Relationship history</div>
              <div className="flex gap-2">
                <input value={historyEntry} onChange={(e) => setHistoryEntry(e.target.value)} placeholder="Log call, DM, email, or meeting..." className={inputClass} />
                <SecondaryButton onClick={handleLogHistory}>Log</SecondaryButton>
              </div>
              {(liveEditing.history || []).length === 0 ? (
                <p className="text-xs text-[#6A707C]">No interactions logged yet.</p>
              ) : (
                <div className="divide-y divide-[#ECEEF2] text-xs">
                  {liveEditing.history.map((h) => (
                    <div key={h.id} className="py-1.5 flex gap-3">
                      <span className="tabular-nums text-[#6A707C] shrink-0">{formatShortDate(h.date)}</span>
                      <span className="text-[#111318]">{h.summary}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deletePartnership(deleteTarget.id);
        }}
        title="Delete partner?"
        description={`Remove "${deleteTarget?.organization ?? ''}"?`}
      />
    </div>
  );
}
