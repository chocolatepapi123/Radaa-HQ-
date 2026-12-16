import React, { useState } from 'react';
import { Edit3, FlaskConical, Plus, Trash2, Users } from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { GrowthExperiment, ReferralProgramItem } from '../../types/growth';
import { getTodayISO } from '../../utils/dates';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

export function CommunityPage() {
  const {
    state,
    latestMetrics,
    updateTargets90d,
    addExperiment,
    updateExperiment,
    deleteExperiment,
    addReferral,
    updateReferral,
    deleteReferral,
  } = useGrowth();

  const [edit90Open, setEdit90Open] = useState(false);
  const [tIg, setTIg] = useState(String(state.targets90d.instagram));
  const [tTt, setTTt] = useState(String(state.targets90d.tiktok));
  const [tReg, setTReg] = useState(String(state.targets90d.registrations));
  const [tMau, setTMau] = useState(String(state.targets90d.mau));
  const [tVen, setTVen] = useState(String(state.targets90d.venueRelationships));
  const [cMau, setCMau] = useState(String(state.targets90d.currentMau));
  const [cVen, setCVen] = useState(String(state.targets90d.currentVenueRelationships));
  const [tFirstAction, setTFirstAction] = useState(String(state.targets90d.firstMeaningfulActions ?? 600));
  const [tRet7, setTRet7] = useState(String(state.targets90d.returning7d ?? 250));
  const [tRet30, setTRet30] = useState(String(state.targets90d.returning30d ?? 180));
  const [tEvents, setTEvents] = useState(String(state.targets90d.freshEventsCount ?? 40));
  const [tSpots, setTSpots] = useState(String(state.targets90d.activeSpotsCount ?? 80));
  const [tRadas, setTRadas] = useState(String(state.targets90d.radasCreated ?? 120));
  const [tOutings, setTOutings] = useState(String(state.targets90d.outingsCreated ?? 60));
  const [tRefs, setTRefs] = useState(String(state.targets90d.referralsCount ?? 100));

  const [expModal, setExpModal] = useState<{ open: boolean; editing: GrowthExperiment | null }>({ open: false, editing: null });
  const [exTitle, setExTitle] = useState('');
  const [exChannel, setExChannel] = useState('Instagram & TikTok');
  const [exAudience, setExAudience] = useState('');
  const [exImpl, setExImpl] = useState('');
  const [exHyp, setExHyp] = useState('');
  const [exMetric, setExMetric] = useState('');
  const [exStatus, setExStatus] = useState<GrowthExperiment['status']>('Not started');
  const [exCamp, setExCamp] = useState('');
  const [exOutcome, setExOutcome] = useState('');

  const [refModal, setRefModal] = useState<{ open: boolean; editing: ReferralProgramItem | null }>({ open: false, editing: null });
  const [rfName, setRfName] = useState('');
  const [rfType, setRfType] = useState<ReferralProgramItem['type']>('Referral');
  const [rfAud, setRfAud] = useState('');
  const [rfStatus, setRfStatus] = useState<ReferralProgramItem['status']>('Idea');
  const [rfTarget, setRfTarget] = useState('50');
  const [rfCurr, setRfCurr] = useState('0');
  const [rfNotes, setRfNotes] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'exp' | 'ref'; id: string; label: string } | null>(null);

  const save90d = (e: React.FormEvent) => {
    e.preventDefault();
    updateTargets90d({
      instagram: Math.max(1, Number(tIg) || 5000),
      tiktok: Math.max(1, Number(tTt) || 10000),
      registrations: Math.max(1, Number(tReg) || 1000),
      mau: Math.max(1, Number(tMau) || 300),
      venueRelationships: Math.max(1, Number(tVen) || 20),
      currentMau: Math.max(0, Number(cMau) || 0),
      currentVenueRelationships: Math.max(0, Number(cVen) || 0),
      firstMeaningfulActions: Math.max(0, Number(tFirstAction) || 0),
      returning7d: Math.max(0, Number(tRet7) || 0),
      returning30d: Math.max(0, Number(tRet30) || 0),
      freshEventsCount: Math.max(0, Number(tEvents) || 0),
      activeSpotsCount: Math.max(0, Number(tSpots) || 0),
      radasCreated: Math.max(0, Number(tRadas) || 0),
      outingsCreated: Math.max(0, Number(tOutings) || 0),
      referralsCount: Math.max(0, Number(tRefs) || 0),
    });
    setEdit90Open(false);
  };

  const openExpEdit = (exp: GrowthExperiment | null) => {
    setExTitle(exp?.title ?? '');
    setExChannel(exp?.channel ?? 'Instagram & TikTok');
    setExAudience(exp?.audience ?? '');
    setExImpl(exp?.implementation ?? '');
    setExHyp(exp?.hypothesis ?? '');
    setExMetric(exp?.metricToWatch ?? '');
    setExStatus(exp?.status ?? 'Not started');
    setExCamp(exp?.campaignId ?? state.campaigns[0]?.id ?? '');
    setExOutcome(exp?.outcome ?? '');
    setExpModal({ open: true, editing: exp });
  };

  const saveExp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;
    const payload = {
      title: exTitle.trim(),
      channel: exChannel.trim(),
      audience: exAudience.trim(),
      implementation: exImpl.trim(),
      hypothesis: exHyp.trim(),
      metricToWatch: exMetric.trim(),
      status: exStatus,
      campaignId: exCamp,
      outcome: exOutcome.trim(),
      startDate: expModal.editing?.startDate || getTodayISO(),
      endDate: expModal.editing?.endDate || '',
    };
    if (expModal.editing) updateExperiment(expModal.editing.id, payload);
    else addExperiment(payload);
    setExpModal({ open: false, editing: null });
  };

  const openRefEdit = (r: ReferralProgramItem | null) => {
    setRfName(r?.name ?? '');
    setRfType(r?.type ?? 'Referral');
    setRfAud(r?.audience ?? '');
    setRfStatus(r?.status ?? 'Idea');
    setRfTarget(String(r?.targetCount ?? 50));
    setRfCurr(String(r?.currentCount ?? 0));
    setRfNotes(r?.notes ?? '');
    setRefModal({ open: true, editing: r });
  };

  const saveRef = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rfName.trim()) return;
    const payload = {
      name: rfName.trim(),
      type: rfType,
      audience: rfAud.trim(),
      status: rfStatus,
      targetCount: Math.max(0, Number(rfTarget) || 0),
      currentCount: Math.max(0, Number(rfCurr) || 0),
      notes: rfNotes.trim(),
    };
    if (refModal.editing) updateReferral(refModal.editing.id, payload);
    else addReferral(payload);
    setRefModal({ open: false, editing: null });
  };

  const ninetyDayRows = [
    { label: 'Instagram followers', current: latestMetrics.instagramFollowers, immediate: state.targets.instagram, ninety: state.targets90d.instagram, known: true },
    { label: 'TikTok followers', current: latestMetrics.tiktokFollowers, immediate: state.targets.tiktok, ninety: state.targets90d.tiktok, known: true },
    { label: 'Registered users', current: latestMetrics.appRegistrations, immediate: state.targets.registrations, ninety: state.targets90d.registrations, known: true },
    { label: 'Monthly active users (MAU)', current: Math.max(latestMetrics.mau, state.targets90d.currentMau), immediate: 0, ninety: state.targets90d.mau, known: latestMetrics.mau > 0 || state.targets90d.currentMau > 0 },
    { label: 'Venue & organiser relationships', current: state.targets90d.currentVenueRelationships, immediate: 0, ninety: state.targets90d.venueRelationships, known: true },
  ];

  const activationSupplyRows = [
    { label: 'First meaningful action (save, Rada, outing)', current: latestMetrics.firstMeaningfulActions, target: state.targets90d.firstMeaningfulActions ?? 600 },
    { label: 'Returning users (7-day)', current: latestMetrics.returning7d, target: state.targets90d.returning7d ?? 250 },
    { label: 'Returning users (30-day)', current: latestMetrics.returning30d, target: state.targets90d.returning30d ?? 180 },
    { label: 'Fresh Nairobi events live', current: latestMetrics.freshEventsCount, target: state.targets90d.freshEventsCount ?? 40 },
    { label: 'Active spots curated', current: latestMetrics.activeSpotsCount, target: state.targets90d.activeSpotsCount ?? 80 },
    { label: 'Radas & outings created', current: (latestMetrics.radasCreated ?? 0) + (latestMetrics.outingsCreated ?? 0) > 0 ? (latestMetrics.radasCreated ?? 0) + (latestMetrics.outingsCreated ?? 0) : undefined, target: (state.targets90d.radasCreated ?? 120) + (state.targets90d.outingsCreated ?? 60) },
    { label: 'Referrals tracked', current: latestMetrics.referralsCount, target: state.targets90d.referralsCount ?? 100 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Community & User Growth"
        subtitle="Track baseline (16 Dec 2026), immediate sprint goals (30 Dec 2026), 90-day milestones, experiments, and ambassador programs."
        action={
          <SecondaryButton
            onClick={() => {
              setTIg(String(state.targets90d.instagram));
              setTTt(String(state.targets90d.tiktok));
              setTReg(String(state.targets90d.registrations));
              setTMau(String(state.targets90d.mau));
              setTVen(String(state.targets90d.venueRelationships));
              setCMau(String(state.targets90d.currentMau));
              setCVen(String(state.targets90d.currentVenueRelationships));
              setTFirstAction(String(state.targets90d.firstMeaningfulActions ?? 600));
              setTRet7(String(state.targets90d.returning7d ?? 250));
              setTRet30(String(state.targets90d.returning30d ?? 180));
              setTEvents(String(state.targets90d.freshEventsCount ?? 40));
              setTSpots(String(state.targets90d.activeSpotsCount ?? 80));
              setTRadas(String(state.targets90d.radasCreated ?? 120));
              setTOutings(String(state.targets90d.outingsCreated ?? 60));
              setTRefs(String(state.targets90d.referralsCount ?? 100));
              setEdit90Open(true);
            }}
          >
            <Edit3 className="w-4 h-4" /> Edit 90-day targets
          </SecondaryButton>
        }
      />

      {/* Baseline -> 30 Dec -> 90-Day Milestone Ladder */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#0C0D0F]">Growth milestone ladder</h2>
          <p className="text-xs text-[#626975] mt-0.5">All figures are editable actuals and targets — zero fabricated metrics.</p>
        </div>

        <div className="space-y-4">
          {ninetyDayRows.map((row) => {
            const pct90 = row.ninety > 0 ? Math.min(100, Math.round((row.current / row.ninety) * 100)) : 0;
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="text-sm font-semibold text-[#0C0D0F]">{row.label}</span>
                  <div className="text-xs font-mono-num text-[#626975] flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>Current: <strong className="text-[#0C0D0F]">{row.current.toLocaleString()}</strong></span>
                    {row.immediate > 0 && <span>30 Dec: <strong className="text-[var(--brand-accent)]">{row.immediate.toLocaleString()}</strong></span>}
                    <span>90-day: <strong className="text-[#0C0D0F]">{row.ninety.toLocaleString()}</strong> ({pct90}%)</span>
                  </div>
                </div>
                <ProgressBar value={row.current} max={row.ninety} />
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[#ECEEF2] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#626975]">Activation, Retention &amp; Supply Density (90-Day Targets)</h3>
            <span className="text-[11px] text-[#626975]">Unmeasured telemetry stays marked Unknown until logged</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activationSupplyRows.map((item) => (
              <div key={item.label} className="rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] p-3">
                <div className="text-[11px] font-semibold text-[#3F444D] leading-snug">{item.label}</div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs font-mono-num">
                  <span className={item.current === undefined ? 'text-[#626975] italic' : 'font-bold text-[#0C0D0F]'}>
                    {item.current === undefined ? 'Unknown' : item.current.toLocaleString()}
                  </span>
                  <span className="text-[#626975]">Target {item.target.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Growth Experiments */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[var(--brand-accent)]" />
            <h2 className="text-base font-bold text-[#0C0D0F]">Growth experiments</h2>
          </div>
          <PrimaryButton onClick={() => openExpEdit(null)}>
            <Plus className="w-4 h-4" /> Add experiment
          </PrimaryButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.experiments.map((exp) => {
            const camp = state.campaigns.find((c) => c.id === exp.campaignId);
            return (
              <article key={exp.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#626975] flex flex-wrap items-center gap-x-2">
                      <span>{exp.channel}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText label={exp.status} tone={exp.status === 'Running' ? 'accent' : exp.status === 'Completed' ? 'positive' : 'neutral'} />
                      {camp && <><span>·</span><span>{camp.name}</span></>}
                    </div>
                    <h3 className="text-sm font-bold text-[#0C0D0F] mt-1">{exp.title}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openExpEdit(exp)} className="p-1.5 text-[#626975] hover:text-[#0C0D0F] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => setDeleteTarget({ type: 'exp', id: exp.id, label: exp.title })} className="p-1.5 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <p className="text-xs text-[#3F444D] leading-relaxed">{exp.hypothesis}</p>
                {exp.audience && (
                  <p className="text-xs text-[#626975]"><strong className="text-[#0C0D0F]">Audience:</strong> {exp.audience}</p>
                )}
                {exp.implementation && (
                  <p className="text-xs text-[#626975] leading-relaxed"><strong className="text-[#0C0D0F]">Execution:</strong> {exp.implementation}</p>
                )}
                {exp.metricToWatch && (
                  <p className="text-xs text-[#626975]"><strong className="text-[#0C0D0F]">Metric:</strong> {exp.metricToWatch}</p>
                )}
                {exp.outcome && (
                  <p className="text-xs bg-[#F8F9FA] rounded-lg px-2.5 py-1.5 text-[#3F444D]"><strong className="text-[#0C0D0F]">Outcome:</strong> {exp.outcome}</p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Referrals, Ambassadors, Student Outreach & Retention */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--brand-accent)]" />
            <h2 className="text-base font-bold text-[#0C0D0F]">Referrals, ambassadors & retention</h2>
          </div>
          <SecondaryButton onClick={() => openRefEdit(null)}>
            <Plus className="w-4 h-4" /> Add program
          </SecondaryButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.referrals.map((r) => (
            <article key={r.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 space-y-2.5 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-[#626975]">{r.type} · <StatusText label={r.status} tone={r.status === 'Active' ? 'positive' : r.status === 'Planning' ? 'accent' : 'neutral'} /></div>
                  <h3 className="text-sm font-bold text-[#0C0D0F] mt-0.5">{r.name}</h3>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button type="button" onClick={() => openRefEdit(r)} className="p-1 text-[#626975] hover:text-[#0C0D0F] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setDeleteTarget({ type: 'ref', id: r.id, label: r.name })} className="p-1 text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <p className="text-xs text-[#3F444D] leading-relaxed">{r.notes}</p>
              <div className="mt-auto pt-2 space-y-1">
                <div className="flex justify-between text-xs font-mono-num text-[#626975]">
                  <span>{r.audience}</span>
                  <strong className="text-[#0C0D0F]">{r.currentCount}/{r.targetCount}</strong>
                </div>
                <ProgressBar value={r.currentCount} max={r.targetCount || 1} />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Modals */}
      <Modal open={edit90Open} onClose={() => setEdit90Open(false)} title="Edit 90-day community targets" maxWidth="xl" footer={<><SecondaryButton onClick={() => setEdit90Open(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="t90-form">Save</PrimaryButton></>}>
        <form id="t90-form" onSubmit={save90d} className="grid grid-cols-2 gap-3">
          <div><FieldLabel htmlFor="t90-ig">Instagram target</FieldLabel><input id="t90-ig" type="number" min="1" value={tIg} onChange={(e) => setTIg(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-tt">TikTok target</FieldLabel><input id="t90-tt" type="number" min="1" value={tTt} onChange={(e) => setTTt(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-reg">Registered users target</FieldLabel><input id="t90-reg" type="number" min="1" value={tReg} onChange={(e) => setTReg(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-mau">MAU target</FieldLabel><input id="t90-mau" type="number" min="1" value={tMau} onChange={(e) => setTMau(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-cmau">Current MAU</FieldLabel><input id="t90-cmau" type="number" min="0" value={cMau} onChange={(e) => setCMau(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-ven">Venue/organiser target</FieldLabel><input id="t90-ven" type="number" min="1" value={tVen} onChange={(e) => setTVen(e.target.value)} className={inputClass} /></div>
          <div className="col-span-2"><FieldLabel htmlFor="t90-cven">Current active venue/organiser relationships</FieldLabel><input id="t90-cven" type="number" min="0" value={cVen} onChange={(e) => setCVen(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-fa">First meaningful actions (90d)</FieldLabel><input id="t90-fa" type="number" min="0" value={tFirstAction} onChange={(e) => setTFirstAction(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-r7">7-day returning users (90d)</FieldLabel><input id="t90-r7" type="number" min="0" value={tRet7} onChange={(e) => setTRet7(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-r30">30-day returning users (90d)</FieldLabel><input id="t90-r30" type="number" min="0" value={tRet30} onChange={(e) => setTRet30(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-ev">Fresh events target (90d)</FieldLabel><input id="t90-ev" type="number" min="0" value={tEvents} onChange={(e) => setTEvents(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-sp">Active spots target (90d)</FieldLabel><input id="t90-sp" type="number" min="0" value={tSpots} onChange={(e) => setTSpots(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-rd">Radas created target (90d)</FieldLabel><input id="t90-rd" type="number" min="0" value={tRadas} onChange={(e) => setTRadas(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-ot">Outings created target (90d)</FieldLabel><input id="t90-ot" type="number" min="0" value={tOutings} onChange={(e) => setTOutings(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="t90-rf">Referrals target (90d)</FieldLabel><input id="t90-rf" type="number" min="0" value={tRefs} onChange={(e) => setTRefs(e.target.value)} className={inputClass} /></div>
        </form>
      </Modal>

      <Modal open={expModal.open} onClose={() => setExpModal({ open: false, editing: null })} title={expModal.editing ? 'Edit experiment' : 'Add growth experiment'} footer={<><SecondaryButton onClick={() => setExpModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="gexp-form">Save</PrimaryButton></>}>
        <form id="gexp-form" onSubmit={saveExp} className="space-y-4">
          <div><FieldLabel htmlFor="ge-title" required>Experiment title</FieldLabel><input id="ge-title" value={exTitle} onChange={(e) => setExTitle(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="ge-ch">Channel</FieldLabel><input id="ge-ch" value={exChannel} onChange={(e) => setExChannel(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="ge-st">Status</FieldLabel><select id="ge-st" value={exStatus} onChange={(e) => setExStatus(e.target.value as GrowthExperiment['status'])} className={inputClass}><option value="Not started">Not started</option><option value="Planned">Planned</option><option value="Running">Running</option><option value="Completed">Completed</option><option value="Paused">Paused</option></select></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="ge-aud">Target audience</FieldLabel><input id="ge-aud" value={exAudience} onChange={(e) => setExAudience(e.target.value)} placeholder="e.g. Nairobi campus groups" className={inputClass} /></div>
            <div><FieldLabel htmlFor="ge-camp">Linked campaign</FieldLabel><select id="ge-camp" value={exCamp} onChange={(e) => setExCamp(e.target.value)} className={inputClass}><option value="">None</option>{state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          </div>
          <div><FieldLabel htmlFor="ge-hyp">Hypothesis</FieldLabel><textarea id="ge-hyp" value={exHyp} onChange={(e) => setExHyp(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="ge-imp">Implementation plan</FieldLabel><textarea id="ge-imp" value={exImpl} onChange={(e) => setExImpl(e.target.value)} placeholder="How to run this test manually" className={textareaClass} /></div>
          <div><FieldLabel htmlFor="ge-met">Metric to watch</FieldLabel><input id="ge-met" value={exMetric} onChange={(e) => setExMetric(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="ge-out">Outcome / learning</FieldLabel><textarea id="ge-out" value={exOutcome} onChange={(e) => setExOutcome(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <Modal open={refModal.open} onClose={() => setRefModal({ open: false, editing: null })} title={refModal.editing ? 'Edit program' : 'Add community program'} footer={<><SecondaryButton onClick={() => setRefModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="rf-form">Save</PrimaryButton></>}>
        <form id="rf-form" onSubmit={saveRef} className="space-y-4">
          <div><FieldLabel htmlFor="rf-n" required>Program name</FieldLabel><input id="rf-n" value={rfName} onChange={(e) => setRfName(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="rf-t">Type</FieldLabel><select id="rf-t" value={rfType} onChange={(e) => setRfType(e.target.value as ReferralProgramItem['type'])} className={inputClass}><option value="Referral">Referral</option><option value="Ambassador">Ambassador</option><option value="Student outreach">Student outreach</option><option value="Retention">Retention</option></select></div>
            <div><FieldLabel htmlFor="rf-s">Status</FieldLabel><select id="rf-s" value={rfStatus} onChange={(e) => setRfStatus(e.target.value as ReferralProgramItem['status'])} className={inputClass}><option value="Idea">Idea</option><option value="Planning">Planning</option><option value="Active">Active</option><option value="Paused">Paused</option></select></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="rf-cur">Current</FieldLabel><input id="rf-cur" type="number" min="0" value={rfCurr} onChange={(e) => setRfCurr(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="rf-tgt">Target</FieldLabel><input id="rf-tgt" type="number" min="0" value={rfTarget} onChange={(e) => setRfTarget(e.target.value)} className={inputClass} /></div>
          </div>
          <div><FieldLabel htmlFor="rf-aud">Audience / campuses</FieldLabel><input id="rf-aud" value={rfAud} onChange={(e) => setRfAud(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="rf-notes">Notes</FieldLabel><textarea id="rf-notes" value={rfNotes} onChange={(e) => setRfNotes(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={() => { if (!deleteTarget) return; if (deleteTarget.type === 'exp') deleteExperiment(deleteTarget.id); else deleteReferral(deleteTarget.id); setDeleteTarget(null); }} title="Delete item?" description={`Remove "${deleteTarget?.label ?? ''}"?`} />
    </div>
  );
}
