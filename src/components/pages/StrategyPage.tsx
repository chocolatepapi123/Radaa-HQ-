import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type { ExpansionPhase, PriorityLevel, RoadmapYear, StrategicRisk, StrategyPillar } from '../../types/growth';
import { makeId } from '../../utils/dates';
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

type StrategyTab = 'roadmap' | 'pillars' | 'phases' | 'risks';

export function StrategyPage() {
  const { state, updateStrategy, navigate } = useGrowth();
  const { strategy } = state;

  const [tab, setTab] = useState<StrategyTab>('roadmap');
  const [editingCore, setEditingCore] = useState(false);
  const [vision, setVision] = useState(strategy.vision);
  const [mission, setMission] = useState(strategy.mission);
  const [positioning, setPositioning] = useState(strategy.positioning);

  // Roadmap Year Modal
  const [yearModal, setYearModal] = useState<{ open: boolean; editing: RoadmapYear | null }>({ open: false, editing: null });
  const [yrCode, setYrCode] = useState('2026');
  const [yrTitle, setYrTitle] = useState('');
  const [yrObj, setYrObj] = useState('');
  const [yrStatus, setYrStatus] = useState<RoadmapYear['status']>('Planned');
  const [yrProgress, setYrProgress] = useState('0');
  const [yrMilestones, setYrMilestones] = useState('');

  // Pillar Modal
  const [pillarModal, setPillarModal] = useState<{ open: boolean; editing: StrategyPillar | null }>({ open: false, editing: null });
  const [pName, setPName] = useState('');
  const [pSummary, setPSummary] = useState('');
  const [pFocus, setPFocus] = useState('');

  // Phase Modal
  const [phaseModal, setPhaseModal] = useState<{ open: boolean; editing: ExpansionPhase | null }>({ open: false, editing: null });
  const [phPhase, setPhPhase] = useState('');
  const [phRegion, setPhRegion] = useState('');
  const [phStatus, setPhStatus] = useState<ExpansionPhase['status']>('Planned');
  const [phDesc, setPhDesc] = useState('');
  const [phMilestones, setPhMilestones] = useState('');

  // Risk Modal
  const [riskModal, setRiskModal] = useState<{ open: boolean; editing: StrategicRisk | null }>({ open: false, editing: null });
  const [rkTitle, setRkTitle] = useState('');
  const [rkSeverity, setRkSeverity] = useState<PriorityLevel>('Medium');
  const [rkStatus, setRkStatus] = useState<StrategicRisk['status']>('Open');
  const [rkMit, setRkMit] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'year' | 'pillar' | 'phase' | 'risk'; id: string; label: string } | null>(null);

  const openCoreEdit = () => {
    setVision(strategy.vision);
    setMission(strategy.mission);
    setPositioning(strategy.positioning);
    setEditingCore(true);
  };

  const saveCore = (e: React.FormEvent) => {
    e.preventDefault();
    updateStrategy({ ...strategy, vision: vision.trim(), mission: mission.trim(), positioning: positioning.trim() });
    setEditingCore(false);
  };

  const openYearEdit = (yr: RoadmapYear | null) => {
    setYrCode(yr?.year ?? String(2026 + strategy.fiveYearRoadmap.length));
    setYrTitle(yr?.title ?? '');
    setYrObj(yr?.objective ?? '');
    setYrStatus(yr?.status ?? 'Planned');
    setYrProgress(String(yr?.progress ?? 0));
    setYrMilestones(yr?.milestones.join('\n') ?? '');
    setYearModal({ open: true, editing: yr });
  };

  const saveYear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yrCode.trim() || !yrTitle.trim()) return;
    const milestones = yrMilestones.split('\n').map((s) => s.trim()).filter(Boolean);
    const progress = Math.max(0, Math.min(100, Number(yrProgress) || 0));
    if (yearModal.editing) {
      updateStrategy({
        ...strategy,
        fiveYearRoadmap: strategy.fiveYearRoadmap.map((y) =>
          y.id === yearModal.editing!.id
            ? { ...y, year: yrCode.trim(), title: yrTitle.trim(), objective: yrObj.trim(), status: yrStatus, progress, milestones }
            : y
        ),
      });
    } else {
      updateStrategy({
        ...strategy,
        fiveYearRoadmap: [
          ...strategy.fiveYearRoadmap,
          { id: makeId('yr'), year: yrCode.trim(), title: yrTitle.trim(), objective: yrObj.trim(), status: yrStatus, progress, milestones },
        ],
      });
    }
    setYearModal({ open: false, editing: null });
  };

  const openPillarEdit = (pillar: StrategyPillar | null) => {
    setPName(pillar?.name ?? '');
    setPSummary(pillar?.summary ?? '');
    setPFocus(pillar?.focusNote ?? '');
    setPillarModal({ open: true, editing: pillar });
  };

  const savePillar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    if (pillarModal.editing) {
      updateStrategy({
        ...strategy,
        pillars: strategy.pillars.map((p) =>
          p.id === pillarModal.editing!.id ? { ...p, name: pName.trim(), summary: pSummary.trim(), focusNote: pFocus.trim() } : p
        ),
      });
    } else {
      updateStrategy({
        ...strategy,
        pillars: [...strategy.pillars, { id: makeId('pil'), number: String(strategy.pillars.length + 1).padStart(2, '0'), name: pName.trim(), summary: pSummary.trim(), focusNote: pFocus.trim() }],
      });
    }
    setPillarModal({ open: false, editing: null });
  };

  const openPhaseEdit = (phase: ExpansionPhase | null) => {
    setPhPhase(phase?.phase ?? `Phase ${strategy.phases.length + 1}`);
    setPhRegion(phase?.region ?? '');
    setPhStatus(phase?.status ?? 'Planned');
    setPhDesc(phase?.description ?? '');
    setPhMilestones(phase?.milestones.join('\n') ?? '');
    setPhaseModal({ open: true, editing: phase });
  };

  const savePhase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phPhase.trim() || !phRegion.trim()) return;
    const milestones = phMilestones.split('\n').map((l) => l.trim()).filter(Boolean);
    if (phaseModal.editing) {
      updateStrategy({
        ...strategy,
        phases: strategy.phases.map((p) =>
          p.id === phaseModal.editing!.id ? { ...p, phase: phPhase.trim(), region: phRegion.trim(), status: phStatus, description: phDesc.trim(), milestones } : p
        ),
      });
    } else {
      updateStrategy({
        ...strategy,
        phases: [...strategy.phases, { id: makeId('phs'), phase: phPhase.trim(), region: phRegion.trim(), status: phStatus, description: phDesc.trim(), milestones }],
      });
    }
    setPhaseModal({ open: false, editing: null });
  };

  const openRiskEdit = (risk: StrategicRisk | null) => {
    setRkTitle(risk?.title ?? '');
    setRkSeverity(risk?.severity ?? 'Medium');
    setRkStatus(risk?.status ?? 'Open');
    setRkMit(risk?.mitigation ?? '');
    setRiskModal({ open: true, editing: risk });
  };

  const saveRisk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rkTitle.trim()) return;
    if (riskModal.editing) {
      updateStrategy({
        ...strategy,
        risks: strategy.risks.map((r) =>
          r.id === riskModal.editing!.id ? { ...r, title: rkTitle.trim(), severity: rkSeverity, status: rkStatus, mitigation: rkMit.trim() } : r
        ),
      });
    } else {
      updateStrategy({
        ...strategy,
        risks: [...strategy.risks, { id: makeId('rsk'), title: rkTitle.trim(), severity: rkSeverity, status: rkStatus, mitigation: rkMit.trim() }],
      });
    }
    setRiskModal({ open: false, editing: null });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'year') {
      updateStrategy({ ...strategy, fiveYearRoadmap: strategy.fiveYearRoadmap.filter((y) => y.id !== deleteTarget.id) });
    } else if (deleteTarget.type === 'pillar') {
      updateStrategy({ ...strategy, pillars: strategy.pillars.filter((p) => p.id !== deleteTarget.id) });
    } else if (deleteTarget.type === 'phase') {
      updateStrategy({ ...strategy, phases: strategy.phases.filter((p) => p.id !== deleteTarget.id) });
    } else {
      updateStrategy({ ...strategy, risks: strategy.risks.filter((r) => r.id !== deleteTarget.id) });
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Company Strategy & Five-Year Vision"
        subtitle="Radaa's mission, vision, 2026–2031 roadmap, core pillars, expansion phases, and risk mitigation."
        action={
          <>
            <SecondaryButton onClick={() => navigate('notes')}>Decision log</SecondaryButton>
            <PrimaryButton onClick={openCoreEdit}>
              <Edit3 className="w-4 h-4" />
              Edit vision
            </PrimaryButton>
          </>
        }
      />

      {/* Mission / Vision / Positioning Banner */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5 shadow-[0_1px_2px_rgba(12,13,15,0.03)]">
        <div>
          <div className="text-xs font-semibold text-[var(--brand-accent)] mb-1.5">Mission</div>
          <p className="text-sm font-medium text-[#0C0D0F] leading-relaxed">{strategy.mission}</p>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#626975] mb-1.5">Vision</div>
          <p className="text-sm text-[#3F444D] leading-relaxed">{strategy.vision}</p>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#626975] mb-1.5">Positioning</div>
          <p className="text-sm text-[#3F444D] leading-relaxed">{strategy.positioning}</p>
        </div>
      </section>

      {/* Section Tabs */}
      <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
          {(
            [
              { id: 'roadmap', label: '2026–2031 Roadmap' },
              { id: 'pillars', label: `Core Pillars (${strategy.pillars.length})` },
              { id: 'phases', label: 'Expansion Phases' },
              { id: 'risks', label: `Risks (${strategy.risks.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5-Year Roadmap */}
      {tab === 'roadmap' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#626975]">
              Planned ambitions are clearly separated from completed achievements.
            </p>
            <SecondaryButton onClick={() => openYearEdit(null)}>
              <Plus className="w-4 h-4" />
              Add milestone year
            </SecondaryButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {strategy.fiveYearRoadmap.map((yr) => (
              <article key={yr.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs flex items-center gap-2">
                      <span className="font-mono-num font-bold text-[#0C0D0F]">{yr.year}</span>
                      <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                      <StatusText
                        label={yr.status === 'Completed' ? 'Completed' : yr.status === 'Current' ? 'Active focus' : 'Planned ambition'}
                        tone={yr.status === 'Completed' ? 'positive' : yr.status === 'Current' ? 'accent' : 'neutral'}
                      />
                    </div>
                    <h3 className="text-base font-bold text-[#0C0D0F] mt-1 leading-snug">{yr.title}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openYearEdit(yr)}
                      aria-label={`Edit ${yr.year}`}
                      className="p-1.5 text-[#626975] hover:text-[#0C0D0F] rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'year', id: yr.id, label: `${yr.year} ${yr.title}` })}
                      aria-label={`Delete ${yr.year}`}
                      className="p-1.5 text-[#626975] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#3F444D] leading-relaxed">{yr.objective}</p>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#626975]">
                    <span>Progress</span>
                    <span className="font-mono-num font-semibold text-[#0C0D0F]">{yr.progress}%</span>
                  </div>
                  <ProgressBar value={yr.progress} max={100} />
                </div>

                {yr.milestones.length > 0 && (
                  <ul className="pt-2 border-t border-[#ECEEF2] space-y-1.5 text-xs text-[#3F444D]">
                    {yr.milestones.map((m, idx) => (
                      <li key={`${yr.id}_m_${idx}`} className="flex items-start gap-2">
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${yr.status === 'Completed' ? 'text-[#15803D]' : 'text-[#9AA1AC]'}`} />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Core Pillars */}
      {tab === 'pillars' && (
        <section className="space-y-3">
          <div className="flex justify-end">
            <SecondaryButton onClick={() => openPillarEdit(null)}>
              <Plus className="w-4 h-4" />
              Add pillar
            </SecondaryButton>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {strategy.pillars.map((pillar) => (
              <div key={pillar.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-mono-num font-bold text-[var(--brand-accent)]">
                    {pillar.number}. {pillar.name}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openPillarEdit(pillar)} aria-label={`Edit ${pillar.name}`} className="p-1.5 text-[#626975] hover:text-[#0C0D0F] rounded-md hover:bg-[#F4F5F7] cursor-pointer">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ type: 'pillar', id: pillar.id, label: pillar.name })} aria-label={`Delete ${pillar.name}`} className="p-1.5 text-[#626975] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#0C0D0F] leading-snug font-medium">{pillar.summary}</p>
                {pillar.focusNote && (
                  <p className="text-xs text-[#626975] mt-auto pt-2 border-t border-[#ECEEF2]">{pillar.focusNote}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Expansion Phases */}
      {tab === 'phases' && (
        <section className="space-y-3">
          <div className="flex justify-end">
            <SecondaryButton onClick={() => openPhaseEdit(null)}>
              <Plus className="w-4 h-4" />
              Add phase
            </SecondaryButton>
          </div>
          <div className="bg-white border border-[#E3E6EB] rounded-xl divide-y divide-[#ECEEF2]">
            {strategy.phases.map((phase) => (
              <div key={phase.id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-bold text-[#0C0D0F]">{phase.phase}: {phase.region}</span>
                    <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                    <StatusText label={phase.status} tone={phase.status === 'Completed' ? 'positive' : phase.status === 'Current' ? 'accent' : phase.status === 'Planned' ? 'warning' : 'neutral'} />
                  </div>
                  <p className="text-sm text-[#3F444D] leading-relaxed">{phase.description}</p>
                  {phase.milestones.length > 0 && (
                    <ul className="pt-1.5 space-y-1 text-xs text-[#3F444D] list-disc list-inside">
                      {phase.milestones.map((m, idx) => <li key={`${phase.id}_m_${idx}`}>{m}</li>)}
                    </ul>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => openPhaseEdit(phase)} className="min-h-[36px] px-3 rounded-lg border border-[#D4D8DF] text-xs font-medium text-[#0C0D0F] hover:bg-[#F4F5F7] cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget({ type: 'phase', id: phase.id, label: phase.phase })} aria-label={`Delete ${phase.phase}`} className="min-h-[36px] px-2.5 rounded-lg text-[#626975] hover:text-red-700 hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Strategic Risks */}
      {tab === 'risks' && (
        <section className="space-y-3">
          <div className="flex justify-end">
            <SecondaryButton onClick={() => openRiskEdit(null)}>
              <Plus className="w-4 h-4" />
              Add risk
            </SecondaryButton>
          </div>
          <div className="space-y-3">
            {strategy.risks.map((risk) => (
              <div key={risk.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs flex flex-wrap items-center gap-2">
                      <StatusText label={`${risk.severity} severity`} tone={risk.severity === 'High' ? 'danger' : risk.severity === 'Medium' ? 'warning' : 'neutral'} />
                      <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                      <span className="font-medium text-[#626975]">{risk.status}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0C0D0F] mt-0.5">{risk.title}</h3>
                    <p className="text-xs text-[#3F444D] mt-1 leading-relaxed">
                      <strong className="text-[#0C0D0F]">Mitigation:</strong> {risk.mitigation}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => openRiskEdit(risk)} className="min-h-[36px] px-3 rounded-lg border border-[#D4D8DF] text-xs font-medium text-[#0C0D0F] hover:bg-[#F4F5F7] cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget({ type: 'risk', id: risk.id, label: risk.title })} aria-label={`Delete ${risk.title}`} className="min-h-[36px] px-2.5 rounded-lg text-[#626975] hover:text-red-700 hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modals */}
      <Modal open={editingCore} onClose={() => setEditingCore(false)} title="Edit mission, vision & positioning" footer={<><SecondaryButton onClick={() => setEditingCore(false)}>Cancel</SecondaryButton><PrimaryButton type="submit" form="core-strat-form">Save</PrimaryButton></>}>
        <form id="core-strat-form" onSubmit={saveCore} className="space-y-4">
          <div><FieldLabel htmlFor="s-mission" required>Mission</FieldLabel><textarea id="s-mission" value={mission} onChange={(e) => setMission(e.target.value)} className={textareaClass} required /></div>
          <div><FieldLabel htmlFor="s-vision" required>Vision</FieldLabel><textarea id="s-vision" value={vision} onChange={(e) => setVision(e.target.value)} className={textareaClass} required /></div>
          <div><FieldLabel htmlFor="s-pos" required>Positioning</FieldLabel><textarea id="s-pos" value={positioning} onChange={(e) => setPositioning(e.target.value)} className={textareaClass} required /></div>
        </form>
      </Modal>

      <Modal open={yearModal.open} onClose={() => setYearModal({ open: false, editing: null })} title={yearModal.editing ? 'Edit roadmap year' : 'Add roadmap year'} footer={<><SecondaryButton onClick={() => setYearModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="yr-form">Save</PrimaryButton></>}>
        <form id="yr-form" onSubmit={saveYear} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div><FieldLabel htmlFor="yr-code" required>Year</FieldLabel><input id="yr-code" value={yrCode} onChange={(e) => setYrCode(e.target.value)} className={inputClass} required /></div>
            <div><FieldLabel htmlFor="yr-status">Status</FieldLabel><select id="yr-status" value={yrStatus} onChange={(e) => setYrStatus(e.target.value as RoadmapYear['status'])} className={inputClass}><option value="Current">Current</option><option value="Planned">Planned</option><option value="Future">Future</option><option value="Completed">Completed</option></select></div>
            <div><FieldLabel htmlFor="yr-prog">Progress %</FieldLabel><input id="yr-prog" type="number" min="0" max="100" value={yrProgress} onChange={(e) => setYrProgress(e.target.value)} className={inputClass} /></div>
          </div>
          <div><FieldLabel htmlFor="yr-title" required>Focus title</FieldLabel><input id="yr-title" value={yrTitle} onChange={(e) => setYrTitle(e.target.value)} className={inputClass} required /></div>
          <div><FieldLabel htmlFor="yr-obj">Objective</FieldLabel><textarea id="yr-obj" value={yrObj} onChange={(e) => setYrObj(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="yr-ms">Milestones (one per line)</FieldLabel><textarea id="yr-ms" value={yrMilestones} onChange={(e) => setYrMilestones(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <Modal open={pillarModal.open} onClose={() => setPillarModal({ open: false, editing: null })} title={pillarModal.editing ? 'Edit pillar' : 'Add pillar'} footer={<><SecondaryButton onClick={() => setPillarModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="pil-form">Save</PrimaryButton></>}>
        <form id="pil-form" onSubmit={savePillar} className="space-y-4">
          <div><FieldLabel htmlFor="pil-name" required>Pillar name</FieldLabel><input id="pil-name" value={pName} onChange={(e) => setPName(e.target.value)} className={inputClass} required /></div>
          <div><FieldLabel htmlFor="pil-sum" required>Summary</FieldLabel><textarea id="pil-sum" value={pSummary} onChange={(e) => setPSummary(e.target.value)} className={textareaClass} required /></div>
          <div><FieldLabel htmlFor="pil-foc">Strategic focus</FieldLabel><input id="pil-foc" value={pFocus} onChange={(e) => setPFocus(e.target.value)} className={inputClass} /></div>
        </form>
      </Modal>

      <Modal open={phaseModal.open} onClose={() => setPhaseModal({ open: false, editing: null })} title={phaseModal.editing ? 'Edit expansion phase' : 'Add expansion phase'} footer={<><SecondaryButton onClick={() => setPhaseModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="ph-form">Save</PrimaryButton></>}>
        <form id="ph-form" onSubmit={savePhase} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="ph-p" required>Phase</FieldLabel><input id="ph-p" value={phPhase} onChange={(e) => setPhPhase(e.target.value)} className={inputClass} required /></div>
            <div><FieldLabel htmlFor="ph-s">Status</FieldLabel><select id="ph-s" value={phStatus} onChange={(e) => setPhStatus(e.target.value as ExpansionPhase['status'])} className={inputClass}><option value="Current">Current</option><option value="Planned">Planned</option><option value="Future">Future</option><option value="Completed">Completed</option></select></div>
          </div>
          <div><FieldLabel htmlFor="ph-r" required>Region / market</FieldLabel><input id="ph-r" value={phRegion} onChange={(e) => setPhRegion(e.target.value)} className={inputClass} required /></div>
          <div><FieldLabel htmlFor="ph-d">Description</FieldLabel><textarea id="ph-d" value={phDesc} onChange={(e) => setPhDesc(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="ph-m">Milestones (one per line)</FieldLabel><textarea id="ph-m" value={phMilestones} onChange={(e) => setPhMilestones(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <Modal open={riskModal.open} onClose={() => setRiskModal({ open: false, editing: null })} title={riskModal.editing ? 'Edit risk' : 'Add strategic risk'} footer={<><SecondaryButton onClick={() => setRiskModal({ open: false, editing: null })}>Cancel</SecondaryButton><PrimaryButton type="submit" form="rk-form">Save</PrimaryButton></>}>
        <form id="rk-form" onSubmit={saveRisk} className="space-y-4">
          <div><FieldLabel htmlFor="rk-t" required>Risk title</FieldLabel><input id="rk-t" value={rkTitle} onChange={(e) => setRkTitle(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="rk-sev">Severity</FieldLabel><select id="rk-sev" value={rkSeverity} onChange={(e) => setRkSeverity(e.target.value as PriorityLevel)} className={inputClass}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
            <div><FieldLabel htmlFor="rk-st">Status</FieldLabel><select id="rk-st" value={rkStatus} onChange={(e) => setRkStatus(e.target.value as StrategicRisk['status'])} className={inputClass}><option value="Open">Open</option><option value="Monitoring">Monitoring</option><option value="Mitigated">Mitigated</option></select></div>
          </div>
          <div><FieldLabel htmlFor="rk-mit">Mitigation plan</FieldLabel><textarea id="rk-mit" value={rkMit} onChange={(e) => setRkMit(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete} title={`Remove ${deleteTarget?.type ?? 'item'}?`} description={`Remove "${deleteTarget?.label ?? ''}" from your strategy?`} />
    </div>
  );
}
