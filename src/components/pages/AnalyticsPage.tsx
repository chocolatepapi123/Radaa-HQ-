import React, { useEffect, useMemo, useState } from 'react';
import { Download, Edit3, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGrowth } from '../../store/useGrowthStore';
import type { MetricSnapshot } from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  textareaClass,
} from '../ui/Primitives';

export function AnalyticsPage() {
  const {
    state,
    latestMetrics,
    addMetricSnapshot,
    updateMetricSnapshot,
    deleteMetricSnapshot,
    updateTargets,
    showToast,
    quickCreate,
    clearQuickCreate,
  } = useGrowth();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MetricSnapshot | null>(null);
  const [targetsModalOpen, setTargetsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MetricSnapshot | null>(null);

  const [date, setDate] = useState(getTodayISO());
  const [ig, setIg] = useState('0');
  const [tt, setTt] = useState('0');
  const [x, setX] = useState('0');
  const [reg, setReg] = useState('0');
  const [mau, setMau] = useState('0');
  const [reach, setReach] = useState('0');
  const [impressions, setImpressions] = useState('0');
  const [engagement, setEngagement] = useState('0');
  const [shares, setShares] = useState('0');
  const [saves, setSaves] = useState('0');
  const [profileVisits, setProfileVisits] = useState('0');
  const [linkClicks, setLinkClicks] = useState('0');
  const [notes, setNotes] = useState('');

  const [tIg, setTIg] = useState(String(state.targets.instagram));
  const [tTt, setTTt] = useState(String(state.targets.tiktok));
  const [tX, setTX] = useState(String(state.targets.x));
  const [tReg, setTReg] = useState(String(state.targets.registrations));

  const openCreate = () => {
    setEditing(null);
    setDate(getTodayISO());
    setIg(String(latestMetrics.instagramFollowers));
    setTt(String(latestMetrics.tiktokFollowers));
    setX(String(latestMetrics.xFollowers));
    setReg(String(latestMetrics.appRegistrations));
    setMau(String(latestMetrics.mau || 0));
    setReach('0');
    setImpressions('0');
    setEngagement('0');
    setShares('0');
    setSaves('0');
    setProfileVisits('0');
    setLinkClicks('0');
    setNotes('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (quickCreate === 'metric') {
      openCreate();
      clearQuickCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreate]);

  const openEdit = (snap: MetricSnapshot) => {
    setEditing(snap);
    setDate(snap.date);
    setIg(String(snap.instagramFollowers));
    setTt(String(snap.tiktokFollowers));
    setX(String(snap.xFollowers));
    setReg(String(snap.appRegistrations));
    setMau(String(snap.mau || 0));
    setReach(String(snap.reach));
    setImpressions(String(snap.impressions));
    setEngagement(String(snap.engagement));
    setShares(String(snap.shares));
    setSaves(String(snap.saves));
    setProfileVisits(String(snap.profileVisits));
    setLinkClicks(String(snap.linkClicks));
    setNotes(snap.notes);
    setModalOpen(true);
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      date,
      instagramFollowers: Math.max(0, Number(ig) || 0),
      tiktokFollowers: Math.max(0, Number(tt) || 0),
      xFollowers: Math.max(0, Number(x) || 0),
      appRegistrations: Math.max(0, Number(reg) || 0),
      mau: Math.max(0, Number(mau) || 0),
      reach: Math.max(0, Number(reach) || 0),
      impressions: Math.max(0, Number(impressions) || 0),
      engagement: Math.max(0, Number(engagement) || 0),
      shares: Math.max(0, Number(shares) || 0),
      saves: Math.max(0, Number(saves) || 0),
      profileVisits: Math.max(0, Number(profileVisits) || 0),
      linkClicks: Math.max(0, Number(linkClicks) || 0),
      notes: notes.trim(),
    };
    if (editing) updateMetricSnapshot(editing.id, payload);
    else addMetricSnapshot(payload);
    setModalOpen(false);
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    updateTargets({
      instagram: Math.max(1, Number(tIg) || 1),
      tiktok: Math.max(1, Number(tTt) || 1),
      x: Math.max(1, Number(tX) || 1),
      registrations: Math.max(1, Number(tReg) || 1),
    });
    setTargetsModalOpen(false);
  };

  const sortedMetrics = useMemo(() => [...state.metrics].sort((a, b) => a.date.localeCompare(b.date)), [state.metrics]);

  const trendData = useMemo(
    () => sortedMetrics.map((m) => ({ dateLabel: formatShortDate(m.date), Instagram: m.instagramFollowers, TikTok: m.tiktokFollowers, X: m.xFollowers, Registrations: m.appRegistrations })),
    [sortedMetrics]
  );

  const comparisonData = [
    { name: 'Instagram', Current: latestMetrics.instagramFollowers, Target: state.targets.instagram },
    { name: 'TikTok', Current: latestMetrics.tiktokFollowers, Target: state.targets.tiktok },
    { name: 'X', Current: latestMetrics.xFollowers, Target: state.targets.x },
    { name: 'App Reg.', Current: latestMetrics.appRegistrations, Target: state.targets.registrations },
  ];

  const exportCsv = () => {
    downloadCsv(
      'radaa-metrics-history.csv',
      ['Date', 'Instagram', 'TikTok', 'X', 'Registrations', 'MAU', 'Reach', 'Impressions', 'Engagement', 'Shares', 'Saves', 'Link Clicks', 'Notes'],
      sortedMetrics.map((m) => [m.date, m.instagramFollowers, m.tiktokFollowers, m.xFollowers, m.appRegistrations, m.mau, m.reach, m.impressions, m.engagement, m.shares, m.saves, m.linkClicks, m.notes])
    );
    showToast('Metrics history exported as CSV.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights & Analytics"
        subtitle="Manually entered figures only — no fabricated data. Compare current performance against 30 Dec 2026 and 90-day targets."
        action={
          <>
            <SecondaryButton onClick={exportCsv}><Download className="w-4 h-4" /> CSV</SecondaryButton>
            <SecondaryButton onClick={() => { setTIg(String(state.targets.instagram)); setTTt(String(state.targets.tiktok)); setTX(String(state.targets.x)); setTReg(String(state.targets.registrations)); setTargetsModalOpen(true); }}>Edit targets</SecondaryButton>
            <PrimaryButton onClick={openCreate}><Plus className="w-4 h-4" /> Log metrics</PrimaryButton>
          </>
        }
      />

      {/* Immediate Target Progress */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#0C0D0F]">Progress toward 30 Dec 2026 targets</h2>
          <span className="text-xs text-[#626975]">Baseline 16 Dec 2026: IG 4 · TT 17 · X 0 · 11 users</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {comparisonData.map((row) => {
            const pct = row.Target > 0 ? Math.min(100, Math.round((row.Current / row.Target) * 100)) : 0;
            return (
              <div key={row.name} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold text-[#0C0D0F]">{row.name}</span>
                  <span className="font-mono-num text-xs text-[#3F444D]">{row.Current.toLocaleString()} / {row.Target.toLocaleString()} ({pct}%)</span>
                </div>
                <ProgressBar value={row.Current} max={row.Target} />
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Series Charts (inspired by Biashara Store screenshot) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
          <h2 className="text-base font-bold text-[#0C0D0F]">Growth trend over time</h2>
          <p className="text-xs text-[#626975] mt-0.5 mb-4">Add snapshots regularly to plot growth curves.</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" />
                <XAxis dataKey="dateLabel" tick={{ fill: '#3F444D', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#626975', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E3E6EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="Instagram" stroke="#E85000" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="TikTok" stroke="#0C0D0F" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Registrations" stroke="#15803D" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
          <h2 className="text-base font-bold text-[#0C0D0F]">Current vs 30 Dec target</h2>
          <p className="text-xs text-[#626975] mt-0.5 mb-4">Side-by-side channel comparison</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#3F444D', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#626975', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E3E6EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Current" fill="var(--brand-accent)" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Target" fill="#D4D8DF" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Linked Experiments Rollup */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
        <h2 className="text-base font-bold text-[#0C0D0F] pb-3 border-b border-[#ECEEF2]">Growth experiments measured</h2>
        {state.experiments.length === 0 ? (
          <p className="py-4 text-sm text-[#626975]">Add experiments in Community &amp; Growth to track learnings alongside metrics.</p>
        ) : (
          <div className="divide-y divide-[#ECEEF2]">
            {state.experiments.map((exp) => (
              <div key={exp.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-sm text-[#0C0D0F]">{exp.title}</div>
                  <div className="text-[#626975] mt-0.5">{exp.channel} · Metric: {exp.metricToWatch}</div>
                </div>
                <span className="font-semibold text-[var(--brand-accent)] shrink-0">{exp.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Company Execution: Projects, OKRs & Releases */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#ECEEF2]">
          <h2 className="text-base font-bold text-[#0C0D0F]">Execution &amp; Strategic Objectives Snapshot</h2>
          <span className="text-xs text-[#626975]">
            {state.projects.filter((p) => !p.archived).length} active projects · {(state.strategy.objectives ?? []).length} OKRs · {state.productReleases.length} releases
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#626975]">Active projects</h3>
            {state.projects.filter((p) => !p.archived).length === 0 ? (
              <p className="text-xs text-[#626975]">No active projects recorded yet.</p>
            ) : (
              state.projects
                .filter((p) => !p.archived)
                .map((proj) => {
                  const linked = state.tasks.filter((t) => t.projectId === proj.id);
                  const doneTasks = linked.filter((t) => t.status === 'Completed').length;
                  const doneMs = proj.milestones.filter((m) => m.done).length;
                  const total = linked.length + proj.milestones.length;
                  const pct = total > 0 ? Math.round(((doneTasks + doneMs) / total) * 100) : 0;
                  return (
                    <div key={proj.id} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#0C0D0F] truncate">{proj.name}</span>
                        <span className="font-mono-num text-[#3F444D] shrink-0">
                          {proj.status} · {pct}%
                        </span>
                      </div>
                      <ProgressBar value={pct} max={100} />
                    </div>
                  );
                })
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#626975]">Strategic Objectives &amp; Releases</h3>
            {(state.strategy.objectives ?? []).map((obj) => (
              <div key={obj.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0C0D0F] truncate">{obj.objective}</span>
                  <span className="font-mono-num text-[#3F444D] shrink-0">{obj.progress}%</span>
                </div>
                <ProgressBar value={obj.progress} max={100} />
              </div>
            ))}
            {state.productReleases.length > 0 && (
              <div className="pt-2 border-t border-[#ECEEF2] flex flex-wrap gap-2">
                {state.productReleases.map((rel) => (
                  <span key={rel.id} className="text-[11px] font-medium text-[#3F444D] bg-[#F5F6FA] px-2.5 py-1 rounded-lg">
                    {rel.version} · {rel.status}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Historical Entries */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0C0D0F]">Historical metric entries</h2>
          <SecondaryButton onClick={openCreate}>Log entry</SecondaryButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-xs font-semibold text-[#626975]">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-3 text-right">IG</th>
                <th className="py-2.5 px-3 text-right">TikTok</th>
                <th className="py-2.5 px-3 text-right">X</th>
                <th className="py-2.5 px-3 text-right">Users</th>
                <th className="py-2.5 px-3 text-right">MAU</th>
                <th className="py-2.5 px-3 text-right">Reach</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF2]">
              {[...sortedMetrics].reverse().map((m) => (
                <tr key={m.id} className="hover:bg-[#F8F9FA]">
                  <td className="py-3 px-4 font-mono-num text-xs text-[#0C0D0F] whitespace-nowrap">{m.date}</td>
                  <td className="py-3 px-3 text-right font-mono-num">{m.instagramFollowers}</td>
                  <td className="py-3 px-3 text-right font-mono-num">{m.tiktokFollowers}</td>
                  <td className="py-3 px-3 text-right font-mono-num">{m.xFollowers}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-bold text-[#0C0D0F]">{m.appRegistrations}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#3F444D]">{m.mau || 0}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#3F444D]">{m.reach}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(m)} className="text-xs font-semibold text-[var(--brand-accent)] hover:underline mr-2.5 cursor-pointer"><Edit3 className="w-3.5 h-3.5 inline" /></button>
                    {sortedMetrics.length > 1 && <button type="button" onClick={() => setDeleteTarget(m)} className="text-xs text-[#626975] hover:text-red-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit metric entry' : 'Log metrics entry'} maxWidth="xl" footer={<><SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="an-form">Save</PrimaryButton></>}>
        <form id="an-form" onSubmit={handleSaveEntry} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="an-d" required>Date</FieldLabel><input id="an-d" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} required /></div>
            <div><FieldLabel htmlFor="an-mau">Monthly Active Users (MAU)</FieldLabel><input id="an-mau" type="number" min="0" value={mau} onChange={(e) => setMau(e.target.value)} className={inputClass} /></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div><FieldLabel htmlFor="an-ig">Instagram</FieldLabel><input id="an-ig" type="number" min="0" value={ig} onChange={(e) => setIg(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-tt">TikTok</FieldLabel><input id="an-tt" type="number" min="0" value={tt} onChange={(e) => setTt(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-x">X followers</FieldLabel><input id="an-x" type="number" min="0" value={x} onChange={(e) => setX(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-reg">Registrations</FieldLabel><input id="an-reg" type="number" min="0" value={reg} onChange={(e) => setReg(e.target.value)} className={inputClass} /></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div><FieldLabel htmlFor="an-r">Reach</FieldLabel><input id="an-r" type="number" min="0" value={reach} onChange={(e) => setReach(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-im">Impressions</FieldLabel><input id="an-im" type="number" min="0" value={impressions} onChange={(e) => setImpressions(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-e">Engagement</FieldLabel><input id="an-e" type="number" min="0" value={engagement} onChange={(e) => setEngagement(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-lc">Link clicks</FieldLabel><input id="an-lc" type="number" min="0" value={linkClicks} onChange={(e) => setLinkClicks(e.target.value)} className={inputClass} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><FieldLabel htmlFor="an-sh">Shares</FieldLabel><input id="an-sh" type="number" min="0" value={shares} onChange={(e) => setShares(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-sv">Saves</FieldLabel><input id="an-sv" type="number" min="0" value={saves} onChange={(e) => setSaves(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="an-pv">Profile visits</FieldLabel><input id="an-pv" type="number" min="0" value={profileVisits} onChange={(e) => setProfileVisits(e.target.value)} className={inputClass} /></div>
          </div>
          <div><FieldLabel htmlFor="an-n">Notes</FieldLabel><textarea id="an-n" value={notes} onChange={(e) => setNotes(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <Modal open={targetsModalOpen} onClose={() => setTargetsModalOpen(false)} title="Edit immediate targets" maxWidth="md" footer={<><SecondaryButton onClick={() => setTargetsModalOpen(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="tg-form">Save</PrimaryButton></>}>
        <form id="tg-form" onSubmit={handleSaveTargets} className="grid grid-cols-2 gap-3">
          <div><FieldLabel htmlFor="tg-ig">Instagram</FieldLabel><input id="tg-ig" type="number" min="1" value={tIg} onChange={(e) => setTIg(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="tg-tt">TikTok</FieldLabel><input id="tg-tt" type="number" min="1" value={tTt} onChange={(e) => setTTt(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="tg-x">X</FieldLabel><input id="tg-x" type="number" min="1" value={tX} onChange={(e) => setTX(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="tg-r">Registrations</FieldLabel><input id="tg-r" type="number" min="1" value={tReg} onChange={(e) => setTReg(e.target.value)} className={inputClass} /></div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) deleteMetricSnapshot(deleteTarget.id); setDeleteTarget(null); }} title="Delete metric entry?" description={`Remove snapshot ${deleteTarget?.date ?? ''}?`} />
    </div>
  );
}
