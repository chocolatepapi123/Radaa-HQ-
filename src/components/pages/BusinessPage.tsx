import React, { useMemo, useState } from 'react';
import {
  Banknote,
  ChevronDown,
  CreditCard,
  Download,
  Edit3,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { AttachmentRef, ExpenseEntry, RevenueStream } from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { AttachmentField, AttachmentStrip } from '../ui/AttachmentField';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  textareaClass,
} from '../ui/Primitives';

export function BusinessPage() {
  const {
    state,
    addRevenueStream,
    updateRevenueStream,
    deleteRevenueStream,
    addExpense,
    updateExpense,
    deleteExpense,
    showToast,
  } = useGrowth();

  const [tab, setTab] = useState<'revenue' | 'expenses'>('revenue');
  const [search, setSearch] = useState('');
  const [revModal, setRevModal] = useState<{ open: boolean; editing: RevenueStream | null }>({ open: false, editing: null });
  const [rName, setRName] = useState('');
  const [rCat, setRCat] = useState('Recurring B2B');
  const [rStage, setRStage] = useState<RevenueStream['stage']>('Planned');
  const [rPotential, setRPotential] = useState('0');
  const [rActual, setRActual] = useState('0');
  const [rPricing, setRPricing] = useState('');
  const [rPartner, setRPartner] = useState('');
  const [rCampaign, setRCampaign] = useState('');
  const [rNotes, setRNotes] = useState('');
  const [rAttachments, setRAttachments] = useState<AttachmentRef[]>([]);

  const [expModal, setExpModal] = useState<{ open: boolean; editing: ExpenseEntry | null }>({ open: false, editing: null });
  const [eDate, setEDate] = useState(getTodayISO());
  const [eLabel, setELabel] = useState('');
  const [eCat, setECat] = useState('Operations');
  const [eAmount, setEAmount] = useState('');
  const [eCampaign, setECampaign] = useState('');
  const [eNotes, setENotes] = useState('');
  const [eAttachments, setEAttachments] = useState<AttachmentRef[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'rev' | 'exp'; id: string; label: string } | null>(null);

  const openExpEdit = (exp: ExpenseEntry | null) => {
    setEDate(exp?.date ?? getTodayISO());
    setELabel(exp?.label ?? '');
    setECat(exp?.category ?? 'Operations');
    setEAmount(exp ? String(exp.amount) : '');
    setECampaign(exp?.campaignId ?? '');
    setENotes(exp?.notes ?? '');
    setEAttachments(exp?.attachments ?? []);
    setExpModal({ open: true, editing: exp });
  };

  const totals = useMemo(() => {
    const potentialMonthly = state.revenueStreams.reduce((s, r) => s + r.potentialMonthly, 0);
    const actualRevenue = state.revenueStreams.reduce((s, r) => s + r.actualTotal, 0);
    const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);
    return {
      potentialMonthly,
      actualRevenue,
      totalExpenses,
      net: actualRevenue - totalExpenses,
    };
  }, [state.revenueStreams, state.expenses]);

  const filteredStreams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.revenueStreams.filter((r) =>
      !q || `${r.name} ${r.category} ${r.pricingModel} ${r.notes}`.toLowerCase().includes(q)
    );
  }, [state.revenueStreams, search]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.expenses.filter((e) =>
      !q || `${e.label} ${e.category} ${e.notes}`.toLowerCase().includes(q)
    );
  }, [state.expenses, search]);

  const openRevEdit = (r: RevenueStream | null) => {
    setRName(r?.name ?? '');
    setRCat(r?.category ?? 'Recurring B2B');
    setRStage(r?.stage ?? 'Planned');
    setRPotential(String(r?.potentialMonthly ?? 0));
    setRActual(String(r?.actualTotal ?? 0));
    setRPricing(r?.pricingModel ?? '');
    setRPartner(r?.partnerId ?? '');
    setRCampaign(r?.campaignId ?? '');
    setRNotes(r?.notes ?? '');
    setRAttachments(r?.attachments ?? []);
    setRevModal({ open: true, editing: r });
  };

  const saveRev = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rName.trim()) return;
    const payload = {
      name: rName.trim(),
      category: rCat.trim(),
      stage: rStage,
      potentialMonthly: Math.max(0, Number(rPotential) || 0),
      actualTotal: Math.max(0, Number(rActual) || 0),
      pricingModel: rPricing.trim(),
      partnerId: rPartner,
      campaignId: rCampaign,
      attachments: rAttachments.length > 0 ? rAttachments : undefined,
      notes: rNotes.trim(),
    };
    if (revModal.editing) updateRevenueStream(revModal.editing.id, payload);
    else addRevenueStream(payload);
    setRevModal({ open: false, editing: null });
  };

  const saveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eLabel.trim()) return;
    const payload = {
      date: eDate,
      label: eLabel.trim(),
      category: eCat.trim() || 'Operations',
      amount: Math.max(0, Number(eAmount) || 0),
      campaignId: eCampaign,
      attachments: eAttachments.length > 0 ? eAttachments : undefined,
      notes: eNotes.trim(),
    };
    if (expModal.editing) updateExpense(expModal.editing.id, payload);
    else addExpense(payload);
    setELabel('');
    setEAmount('');
    setENotes('');
    setEAttachments([]);
    setExpModal({ open: false, editing: null });
  };

  const exportCsv = () => {
    if (tab === 'revenue') {
      downloadCsv(
        'radaa-revenue-streams.csv',
        ['Name', 'Category', 'Stage', 'Potential Monthly (KES)', 'Actual Total (KES)', 'Pricing Model', 'Notes'],
        state.revenueStreams.map((r) => [r.name, r.category, r.stage, r.potentialMonthly, r.actualTotal, r.pricingModel, r.notes])
      );
    } else {
      downloadCsv(
        'radaa-expenses.csv',
        ['Date', 'Label', 'Category', 'Amount (KES)', 'Notes'],
        state.expenses.map((e) => [e.date, e.label, e.category, e.amount, e.notes])
      );
    }
    showToast('CSV downloaded.');
  };

  return (
    <div className="space-y-4">
      {/* Underline Tabs matching Screenshot 4 ("Orders | Sales") */}
      <div className="flex items-center justify-between border-b border-[#E6E8EE] pt-1">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setTab('revenue')}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'revenue'
                ? 'border-[var(--brand-accent)] text-[#111318]'
                : 'border-transparent text-[#8A919E]'
            }`}
          >
            Revenue Streams
          </button>
          <button
            type="button"
            onClick={() => setTab('expenses')}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'expenses'
                ? 'border-[var(--brand-accent)] text-[#111318]'
                : 'border-transparent text-[#8A919E]'
            }`}
          >
            Expenses
          </button>
        </div>

        <div className="flex items-center gap-2 pb-2">
          <button
            type="button"
            onClick={exportCsv}
            aria-label="Export CSV"
            className="w-9 h-9 rounded-full bg-white border border-[#E6E8EE] flex items-center justify-center text-[#111318] cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => (tab === 'expenses' ? openExpEdit(null) : openRevEdit(null))}
            className="h-9 px-3.5 rounded-full bg-[var(--brand-accent)] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {tab === 'expenses' ? 'Expense' : 'Stream'}
          </button>
        </div>
      </div>

      {/* Rounded-full Search Bar matching Screenshot 4 */}
      <div className="relative">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tab === 'revenue' ? 'Search revenue streams or pricing...' : 'Search expenses or categories...'}
          className="w-full h-11 pl-5 pr-11 rounded-full bg-[#ECEEF2] text-sm text-[#111318] placeholder:text-[#6A707C] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
        />
        <Search className="w-4 h-4 text-[#111318] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* Summary Block matching Screenshot 4 ("Last 30 days v / Total: ...") */}
      <div className="pt-1 pb-1">
        <div className="inline-flex items-center gap-1 text-2xl font-bold text-[#111318] tracking-tight">
          {tab === 'revenue' ? 'Revenue Ledger' : 'Expense Ledger'}
          <ChevronDown className="w-5 h-5 text-[#6A707C]" />
        </div>
        <div className="text-sm font-semibold text-[#111318] tabular-nums mt-0.5">
          {tab === 'revenue'
            ? `Actual: KES ${totals.actualRevenue.toLocaleString()} · Potential: KES ${totals.potentialMonthly.toLocaleString()}/mo`
            : `Total: KES ${totals.totalExpenses.toLocaleString()} · Net: KES ${totals.net.toLocaleString()}`}
        </div>
      </div>

      {/* Centered Date Divider Pill matching Screenshot 4 */}
      <div className="flex flex-col items-center gap-1.5 py-1">
        <span className="px-3.5 py-1 rounded-lg border border-[#CFD4DD] bg-white text-xs font-bold text-[#111318]">
          {formatShortDate(getTodayISO())}
        </span>
        <span className="text-xs font-medium text-[#6A707C] tabular-nums">
          {tab === 'revenue'
            ? `${filteredStreams.length} streams · KES ${totals.actualRevenue.toLocaleString()} actual`
            : `${filteredExpenses.length} entries · KES ${totals.totalExpenses.toLocaleString()}`}
        </span>
      </div>

      {tab === 'revenue' ? (
        <div className="space-y-3">
          {filteredStreams.map((stream, index) => {
            const partner = state.partnerships.find((p) => p.id === stream.partnerId);
            const iconWell =
              stream.stage === 'Active'
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : stream.stage === 'Testing'
                  ? 'bg-[#FFF3EC] text-[#E85000]'
                  : 'bg-[#FEF9C3] text-[#854D0E]';
            const Icon = index % 2 === 0 ? CreditCard : Banknote;
            return (
              <article
                key={stream.id}
                className="surface-card p-4 flex items-start gap-3.5"
              >
                <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${iconWell}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-medium text-[#6A707C]">
                      {stream.category} · {stream.stage}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openRevEdit(stream)}
                        aria-label={`Edit ${stream.name}`}
                        className="p-1 text-[#6A707C] hover:text-[#111318] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'rev', id: stream.id, label: stream.name })}
                        aria-label={`Delete ${stream.name}`}
                        className="p-1 text-[#6A707C] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-[15px] font-bold text-[#111318] tabular-nums mt-0.5">
                    KES {stream.actualTotal.toLocaleString()} : <span className="font-semibold text-[#6A707C]">est. {stream.potentialMonthly.toLocaleString()}/mo</span>
                  </div>
                  <div className="text-sm font-semibold text-[#111318] mt-1 leading-snug">
                    {stream.name}
                  </div>
                  {stream.pricingModel && (
                    <div className="text-xs text-[#6A707C] mt-0.5 leading-snug">{stream.pricingModel}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    <span className="px-2 py-0.5 rounded bg-[#F1F3F6] text-[11px] font-semibold text-[#3E434E]">
                      {stream.stage}
                    </span>
                    {partner && (
                      <span className="px-2 py-0.5 rounded bg-[#FFF3EC] text-[11px] font-semibold text-[#C74300]">
                        {partner.organization}
                      </span>
                    )}
                  </div>
                  <AttachmentStrip attachments={stream.attachments} maxVisible={3} />
                </div>
              </article>
            );
          })}
        </div>
      ) : filteredExpenses.length === 0 ? (
        <EmptyState
          title="No expenses recorded yet"
          description="Log campaign spend, printing, venue deposits, or software tools to track real cashflow."
          action={<PrimaryButton onClick={() => openExpEdit(null)}>Log first expense</PrimaryButton>}
        />
      ) : (
        <div className="space-y-3">
          {filteredExpenses.map((exp) => {
            const camp = state.campaigns.find((c) => c.id === exp.campaignId);
            return (
              <article key={exp.id} className="surface-card p-4 flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0 mt-0.5">
                  <Receipt className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs text-[#6A707C]">{formatShortDate(exp.date)} · {exp.category}</div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openExpEdit(exp)}
                        aria-label={`Edit ${exp.label}`}
                        className="p-1 text-[#6A707C] hover:text-[#111318] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'exp', id: exp.id, label: exp.label })}
                        aria-label={`Delete ${exp.label}`}
                        className="p-1 text-[#6A707C] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-[15px] font-bold text-[#111318] tabular-nums mt-0.5">
                    KES {exp.amount.toLocaleString()}
                  </div>
                  <div className="text-sm font-semibold text-[#111318] mt-0.5">{exp.label}</div>
                  {exp.notes && <div className="text-xs text-[#6A707C] mt-0.5">{exp.notes}</div>}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="px-2 py-0.5 rounded bg-[#F1F3F6] text-[11px] font-semibold text-[#3E434E]">
                      {exp.category}
                    </span>
                    {camp && (
                      <span className="px-2 py-0.5 rounded bg-[#FFF3EC] text-[11px] font-semibold text-[#C74300]">
                        {camp.name}
                      </span>
                    )}
                  </div>
                  <AttachmentStrip attachments={exp.attachments} maxVisible={3} />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <Modal
        open={revModal.open}
        onClose={() => setRevModal({ open: false, editing: null })}
        title={revModal.editing ? 'Edit revenue stream' : 'Add revenue stream'}
        footer={
          <>
            <SecondaryButton onClick={() => setRevModal({ open: false, editing: null })}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="rev-form">Save</PrimaryButton>
          </>
        }
      >
        <form id="rev-form" onSubmit={saveRev} className="space-y-4">
          <div><FieldLabel htmlFor="rv-name" required>Stream name</FieldLabel><input id="rv-name" value={rName} onChange={(e) => setRName(e.target.value)} className={inputClass} required /></div>
          <ExpandableDetails
            key={revModal.editing?.id ?? (revModal.open ? 'new-rev' : 'closed-rev')}
            label="Add details"
            hint="Category, pricing, partner & files"
            defaultOpen={Boolean(revModal.editing)}
          >
            <div className="grid grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="rv-cat">Category</FieldLabel><input id="rv-cat" value={rCat} onChange={(e) => setRCat(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="rv-st">Stage</FieldLabel><select id="rv-st" value={rStage} onChange={(e) => setRStage(e.target.value as RevenueStream['stage'])} className={inputClass}><option value="Planned">Planned</option><option value="Testing">Testing</option><option value="Active">Active</option><option value="Future (licensed)">Future (licensed)</option></select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="rv-pot">Potential monthly (KES)</FieldLabel><input id="rv-pot" type="number" min="0" value={rPotential} onChange={(e) => setRPotential(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="rv-act">Actual total earned (KES)</FieldLabel><input id="rv-act" type="number" min="0" value={rActual} onChange={(e) => setRActual(e.target.value)} className={inputClass} /></div>
            </div>
            <div><FieldLabel htmlFor="rv-price">Pricing model</FieldLabel><input id="rv-price" value={rPricing} onChange={(e) => setRPricing(e.target.value)} className={inputClass} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="rv-p">Linked partner</FieldLabel><select id="rv-p" value={rPartner} onChange={(e) => setRPartner(e.target.value)} className={inputClass}><option value="">None</option>{state.partnerships.map((p) => <option key={p.id} value={p.id}>{p.organization}</option>)}</select></div>
              <div><FieldLabel htmlFor="rv-c">Linked campaign</FieldLabel><select id="rv-c" value={rCampaign} onChange={(e) => setRCampaign(e.target.value)} className={inputClass}><option value="">None</option>{state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            </div>
            <div><FieldLabel htmlFor="rv-notes">Notes</FieldLabel><textarea id="rv-notes" value={rNotes} onChange={(e) => setRNotes(e.target.value)} className={textareaClass} /></div>
            <AttachmentField
              label="Rate cards, invoices & agreements"
              value={rAttachments}
              onChange={setRAttachments}
              category="Business Revenue"
            />
          </ExpandableDetails>
        </form>
      </Modal>

      <Modal
        open={expModal.open}
        onClose={() => setExpModal({ open: false, editing: null })}
        title={expModal.editing ? 'Edit expense' : 'Log expense'}
        maxWidth="md"
        footer={
          <>
            <SecondaryButton onClick={() => setExpModal({ open: false, editing: null })}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="exp-form">{expModal.editing ? 'Save changes' : 'Save expense'}</PrimaryButton>
          </>
        }
      >
        <form id="exp-form" onSubmit={saveExpense} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2"><FieldLabel htmlFor="ex-label" required>Label</FieldLabel><input id="ex-label" value={eLabel} onChange={(e) => setELabel(e.target.value)} placeholder="e.g. Posters, Venue deposit" className={inputClass} required /></div>
            <div><FieldLabel htmlFor="ex-amt" required>Amount (KES)</FieldLabel><input id="ex-amt" type="number" min="0" value={eAmount} onChange={(e) => setEAmount(e.target.value)} className={inputClass} required /></div>
          </div>
          <ExpandableDetails
            key={expModal.editing?.id ?? (expModal.open ? 'new-exp' : 'closed-exp')}
            label="Add details"
            hint="Date, category, campaign & receipt"
            defaultOpen={Boolean(expModal.editing)}
          >
            <div><FieldLabel htmlFor="ex-date">Date</FieldLabel><input id="ex-date" type="date" value={eDate} onChange={(e) => setEDate(e.target.value)} className={inputClass} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><FieldLabel htmlFor="ex-cat">Category</FieldLabel><input id="ex-cat" value={eCat} onChange={(e) => setECat(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="ex-camp">Campaign</FieldLabel><select id="ex-camp" value={eCampaign} onChange={(e) => setECampaign(e.target.value)} className={inputClass}><option value="">None</option>{state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            </div>
            <div><FieldLabel htmlFor="ex-notes">Notes</FieldLabel><textarea id="ex-notes" value={eNotes} onChange={(e) => setENotes(e.target.value)} className={textareaClass} /></div>
            <AttachmentField
              label="Receipts & M-Pesa screenshots"
              value={eAttachments}
              onChange={setEAttachments}
              category="Expenses"
            />
          </ExpandableDetails>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'rev') deleteRevenueStream(deleteTarget.id);
          else deleteExpense(deleteTarget.id);
        }}
        title="Delete entry?"
        description={`Remove "${deleteTarget?.label ?? ''}"?`}
      />
    </div>
  );
}
