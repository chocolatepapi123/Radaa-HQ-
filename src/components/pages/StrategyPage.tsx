import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  Edit3,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  ExpansionPhase,
  PriorityLevel,
  RoadmapYear,
  SignatureInitiative,
  StrategicObjective,
  StrategicRisk,
  StrategyPillar,
} from '../../types/growth';
import { formatCurrencyKES, formatShortDate } from '../../utils/dates';
import { makeId } from '../../utils/dates';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  EmptyState,
  FieldLabel,
  inputClass,
  PageHeader,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  StatusText,
  textareaClass,
} from '../ui/Primitives';

type StrategyTab = 'roadmap' | 'objectives' | 'pillars' | 'initiatives' | 'phases' | 'risks';

export function StrategyPage() {
  const { state, updateStrategy, navigate } = useGrowth();
  const { strategy } = state;

  const objectives = strategy.objectives ?? [];
  const coreValues = strategy.coreValues ?? [];
  const strategicPriorities = strategy.strategicPriorities ?? [];

  const [tab, setTab] = useState<StrategyTab>('roadmap');
  const [showArchivedRoadmap, setShowArchivedRoadmap] = useState(false);

  // Core Vision / Identity Modal
  const [editingCore, setEditingCore] = useState(false);
  const [vision, setVision] = useState(strategy.vision);
  const [mission, setMission] = useState(strategy.mission);
  const [positioning, setPositioning] = useState(strategy.positioning);
  const [brandIdentity, setBrandIdentity] = useState(strategy.brandIdentity ?? '');
  const [longTermAmbition, setLongTermAmbition] = useState(strategy.longTermAmbition ?? '');
  const [valuesText, setValuesText] = useState(coreValues.join('\n'));
  const [prioritiesText, setPrioritiesText] = useState(strategicPriorities.join('\n'));

  // Roadmap Year Modal
  const [yearModal, setYearModal] = useState<{ open: boolean; editing: RoadmapYear | null }>({ open: false, editing: null });
  const [yrCode, setYrCode] = useState('2026');
  const [yrTitle, setYrTitle] = useState('');
  const [yrObj, setYrObj] = useState('');
  const [yrDesc, setYrDesc] = useState('');
  const [yrCategory, setYrCategory] = useState('Growth & Market');
  const [yrTimeframe, setYrTimeframe] = useState('');
  const [yrPriority, setYrPriority] = useState<PriorityLevel>('High');
  const [yrStatus, setYrStatus] = useState<RoadmapYear['status']>('Planned');
  const [yrProgress, setYrProgress] = useState('0');
  const [yrMilestones, setYrMilestones] = useState('');
  const [yrRelatedProjects, setYrRelatedProjects] = useState<string[]>([]);
  const [yrRelatedCampaigns, setYrRelatedCampaigns] = useState<string[]>([]);
  const [yrNotes, setYrNotes] = useState('');

  // Objective (OKR) Modal
  const [objModal, setObjModal] = useState<{ open: boolean; editing: StrategicObjective | null }>({ open: false, editing: null });
  const [objTitle, setObjTitle] = useState('');
  const [objTimeframe, setObjTimeframe] = useState('');
  const [objBaseline, setObjBaseline] = useState('');
  const [objTarget, setObjTarget] = useState('');
  const [objProgress, setObjProgress] = useState('0');
  const [objOwner, setObjOwner] = useState('Founder');
  const [objDeadline, setObjDeadline] = useState('');
  const [objStatus, setObjStatus] = useState<StrategicObjective['status']>('Not started');
  const [objKeyResults, setObjKeyResults] = useState('');
  const [objProjectIds, setObjProjectIds] = useState<string[]>([]);
  const [objCampaignIds, setObjCampaignIds] = useState<string[]>([]);
  const [objInitiativeIds, setObjInitiativeIds] = useState<string[]>([]);

  // Pillar Modal
  const [pillarModal, setPillarModal] = useState<{ open: boolean; editing: StrategyPillar | null }>({ open: false, editing: null });
  const [pName, setPName] = useState('');
  const [pSummary, setPSummary] = useState('');
  const [pFocus, setPFocus] = useState('');

  // Signature Initiative Modal
  const [initModal, setInitModal] = useState<{ open: boolean; editing: SignatureInitiative | null }>({ open: false, editing: null });
  const [iniName, setIniName] = useState('');
  const [iniCategory, setIniCategory] = useState('Music & Culture');
  const [iniStage, setIniStage] = useState<SignatureInitiative['stage']>('Concept');
  const [iniHorizon, setIniHorizon] = useState('2027');
  const [iniTimeline, setIniTimeline] = useState('');
  const [iniBudget, setIniBudget] = useState('0');
  const [iniDesc, setIniDesc] = useState('');
  const [iniPartnerIds, setIniPartnerIds] = useState<string[]>([]);
  const [iniCampaignIds, setIniCampaignIds] = useState<string[]>([]);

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

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'year' | 'objective' | 'pillar' | 'initiative' | 'phase' | 'risk';
    id: string;
    label: string;
  } | null>(null);

  const openCoreEdit = () => {
    setVision(strategy.vision);
    setMission(strategy.mission);
    setPositioning(strategy.positioning);
    setBrandIdentity(strategy.brandIdentity ?? '');
    setLongTermAmbition(strategy.longTermAmbition ?? '');
    setValuesText((strategy.coreValues ?? []).join('\n'));
    setPrioritiesText((strategy.strategicPriorities ?? []).join('\n'));
    setEditingCore(true);
  };

  const saveCore = (e: React.FormEvent) => {
    e.preventDefault();
    updateStrategy({
      ...strategy,
      vision: vision.trim(),
      mission: mission.trim(),
      positioning: positioning.trim(),
      brandIdentity: brandIdentity.trim(),
      longTermAmbition: longTermAmbition.trim(),
      coreValues: valuesText.split('\n').map((s) => s.trim()).filter(Boolean),
      strategicPriorities: prioritiesText.split('\n').map((s) => s.trim()).filter(Boolean),
    });
    setEditingCore(false);
  };

  const openYearEdit = (yr: RoadmapYear | null) => {
    setYrCode(yr?.year ?? String(2026 + strategy.fiveYearRoadmap.length));
    setYrTitle(yr?.title ?? '');
    setYrObj(yr?.objective ?? '');
    setYrDesc(yr?.description ?? '');
    setYrCategory(yr?.category ?? 'Growth & Market');
    setYrTimeframe(yr?.timeframe ?? '');
    setYrPriority(yr?.priority ?? 'Medium');
    setYrStatus(yr?.status ?? 'Planned');
    setYrProgress(String(yr?.progress ?? 0));
    setYrMilestones(yr?.milestones.join('\n') ?? '');
    setYrRelatedProjects(yr?.relatedProjects ?? []);
    setYrRelatedCampaigns(yr?.relatedCampaigns ?? []);
    setYrNotes(yr?.notes ?? '');
    setYearModal({ open: true, editing: yr });
  };

  const saveYear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yrCode.trim() || !yrTitle.trim()) return;
    const milestones = yrMilestones.split('\n').map((s) => s.trim()).filter(Boolean);
    const progress = Math.max(0, Math.min(100, Number(yrProgress) || 0));
    const nextItem: Omit<RoadmapYear, 'id'> = {
      year: yrCode.trim(),
      title: yrTitle.trim(),
      objective: yrObj.trim(),
      description: yrDesc.trim(),
      category: yrCategory.trim(),
      timeframe: yrTimeframe.trim(),
      priority: yrPriority,
      relatedProjects: yrRelatedProjects,
      relatedCampaigns: yrRelatedCampaigns,
      notes: yrNotes.trim(),
      archived: yearModal.editing?.archived ?? false,
      status: yrStatus,
      progress,
      milestones,
    };
    if (yearModal.editing) {
      updateStrategy({
        ...strategy,
        fiveYearRoadmap: strategy.fiveYearRoadmap.map((y) =>
          y.id === yearModal.editing!.id ? { ...y, ...nextItem } : y
        ),
      });
    } else {
      updateStrategy({
        ...strategy,
        fiveYearRoadmap: [...strategy.fiveYearRoadmap, { id: makeId('yr'), ...nextItem }],
      });
    }
    setYearModal({ open: false, editing: null });
  };

  const moveRoadmapItem = (id: string, dir: -1 | 1) => {
    const list = [...strategy.fiveYearRoadmap];
    const idx = list.findIndex((y) => y.id === id);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    updateStrategy({ ...strategy, fiveYearRoadmap: list });
  };

  const toggleArchiveRoadmap = (id: string) => {
    updateStrategy({
      ...strategy,
      fiveYearRoadmap: strategy.fiveYearRoadmap.map((y) =>
        y.id === id ? { ...y, archived: !y.archived } : y
      ),
    });
  };

  const visibleRoadmap = useMemo(() => {
    return strategy.fiveYearRoadmap.filter((yr) => (showArchivedRoadmap ? true : !yr.archived));
  }, [strategy.fiveYearRoadmap, showArchivedRoadmap]);

  const archivedRoadmapCount = useMemo(
    () => strategy.fiveYearRoadmap.filter((yr) => Boolean(yr.archived)).length,
    [strategy.fiveYearRoadmap]
  );

  // Objectives (OKRs)
  const openObjectiveEdit = (obj: StrategicObjective | null) => {
    setObjTitle(obj?.objective ?? '');
    setObjTimeframe(obj?.timeframe ?? '');
    setObjBaseline(obj?.baseline ?? '');
    setObjTarget(obj?.target ?? '');
    setObjProgress(String(obj?.progress ?? 0));
    setObjOwner(obj?.owner ?? 'Founder');
    setObjDeadline(obj?.deadline ?? '');
    setObjStatus(obj?.status ?? 'Not started');
    setObjKeyResults((obj?.keyResults ?? []).join('\n'));
    setObjProjectIds(obj?.projectIds ?? []);
    setObjCampaignIds(obj?.campaignIds ?? []);
    setObjInitiativeIds(obj?.initiativeIds ?? []);
    setObjModal({ open: true, editing: obj });
  };

  const saveObjective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!objTitle.trim()) return;
    const keyResults = objKeyResults.split('\n').map((s) => s.trim()).filter(Boolean);
    const progress = Math.max(0, Math.min(100, Number(objProgress) || 0));
    const payload: Omit<StrategicObjective, 'id'> = {
      objective: objTitle.trim(),
      timeframe: objTimeframe.trim(),
      baseline: objBaseline.trim(),
      target: objTarget.trim(),
      progress,
      owner: objOwner.trim() || 'Founder',
      deadline: objDeadline,
      status: objStatus,
      keyResults,
      projectIds: objProjectIds,
      campaignIds: objCampaignIds,
      initiativeIds: objInitiativeIds,
    };
    if (objModal.editing) {
      updateStrategy({
        ...strategy,
        objectives: objectives.map((o) => (o.id === objModal.editing!.id ? { ...o, ...payload } : o)),
      });
    } else {
      updateStrategy({
        ...strategy,
        objectives: [{ id: makeId('obj'), ...payload }, ...objectives],
      });
    }
    setObjModal({ open: false, editing: null });
  };

  // Pillars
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
        pillars: [
          ...strategy.pillars,
          { id: makeId('pil'), number: String(strategy.pillars.length + 1).padStart(2, '0'), name: pName.trim(), summary: pSummary.trim(), focusNote: pFocus.trim() },
        ],
      });
    }
    setPillarModal({ open: false, editing: null });
  };

  // Signature Initiatives
  const openInitiativeEdit = (ini: SignatureInitiative | null) => {
    setIniName(ini?.name ?? '');
    setIniCategory(ini?.category ?? 'Culture & Events');
    setIniStage(ini?.stage ?? 'Concept');
    setIniHorizon(ini?.horizon ?? '2027');
    setIniTimeline(ini?.timeline ?? ini?.horizon ?? '');
    setIniBudget(String(ini?.budget ?? 0));
    setIniDesc(ini?.description ?? '');
    setIniPartnerIds(ini?.partnerIds ?? []);
    setIniCampaignIds(ini?.campaignIds ?? []);
    setInitModal({ open: true, editing: ini });
  };

  const saveInitiative = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iniName.trim()) return;
    const payload: Omit<SignatureInitiative, 'id'> = {
      name: iniName.trim(),
      category: iniCategory.trim() || 'Growth',
      stage: iniStage,
      horizon: iniHorizon.trim(),
      timeline: iniTimeline.trim() || iniHorizon.trim(),
      budget: Math.max(0, Number(iniBudget) || 0),
      description: iniDesc.trim(),
      partnerIds: iniPartnerIds,
      campaignIds: iniCampaignIds,
      objectiveIds: initModal.editing?.objectiveIds ?? [],
    };
    if (initModal.editing) {
      updateStrategy({
        ...strategy,
        initiatives: strategy.initiatives.map((i) => (i.id === initModal.editing!.id ? { ...i, ...payload } : i)),
      });
    } else {
      updateStrategy({
        ...strategy,
        initiatives: [...strategy.initiatives, { id: makeId('ini'), ...payload }],
      });
    }
    setInitModal({ open: false, editing: null });
  };

  // Phases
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
          p.id === phaseModal.editing!.id
            ? { ...p, phase: phPhase.trim(), region: phRegion.trim(), status: phStatus, description: phDesc.trim(), milestones }
            : p
        ),
      });
    } else {
      updateStrategy({
        ...strategy,
        phases: [
          ...strategy.phases,
          { id: makeId('phs'), phase: phPhase.trim(), region: phRegion.trim(), status: phStatus, description: phDesc.trim(), milestones },
        ],
      });
    }
    setPhaseModal({ open: false, editing: null });
  };

  // Risks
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
          r.id === riskModal.editing!.id
            ? { ...r, title: rkTitle.trim(), severity: rkSeverity, status: rkStatus, mitigation: rkMit.trim() }
            : r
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
    } else if (deleteTarget.type === 'objective') {
      updateStrategy({ ...strategy, objectives: objectives.filter((o) => o.id !== deleteTarget.id) });
    } else if (deleteTarget.type === 'pillar') {
      updateStrategy({ ...strategy, pillars: strategy.pillars.filter((p) => p.id !== deleteTarget.id) });
    } else if (deleteTarget.type === 'initiative') {
      updateStrategy({ ...strategy, initiatives: strategy.initiatives.filter((i) => i.id !== deleteTarget.id) });
    } else if (deleteTarget.type === 'phase') {
      updateStrategy({ ...strategy, phases: strategy.phases.filter((p) => p.id !== deleteTarget.id) });
    } else {
      updateStrategy({ ...strategy, risks: strategy.risks.filter((r) => r.id !== deleteTarget.id) });
    }
    setDeleteTarget(null);
  };

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Company Strategy & Five-Year Vision"
        subtitle="Radaa's mission, vision, values, OKRs, 2026–2031 roadmap, signature initiatives, and expansion phases."
        action={
          <>
            <SecondaryButton onClick={() => navigate('notes')}>Decision log</SecondaryButton>
            <PrimaryButton onClick={openCoreEdit}>
              <Edit3 className="w-4 h-4" />
              Edit identity & vision
            </PrimaryButton>
          </>
        }
      />

      {/* Mission / Vision / Positioning / Values / Ambition Banner */}
      <section className="surface-card p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <div className="text-xs font-semibold text-[var(--brand-accent)] mb-1.5">Mission</div>
            <p className="text-sm font-medium text-[#111318] leading-relaxed">{strategy.mission}</p>
          </div>
          <div>
            <div className="text-xs font-semibold text-[#6A707C] mb-1.5">Vision</div>
            <p className="text-sm text-[#3E434E] leading-relaxed">{strategy.vision}</p>
          </div>
          <div>
            <div className="text-xs font-semibold text-[#6A707C] mb-1.5">Positioning</div>
            <p className="text-sm text-[#3E434E] leading-relaxed">{strategy.positioning}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECEEF2] grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <div className="text-xs font-semibold text-[#6A707C] mb-1.5">Brand identity</div>
            <p className="text-xs text-[#3E434E] leading-relaxed">
              {strategy.brandIdentity || 'Editorial clarity, Radaa orange (#E85000), and real Nairobi energy.'}
            </p>
            {strategy.longTermAmbition && (
              <div className="mt-3">
                <div className="text-xs font-semibold text-[#6A707C] mb-1">Long-term ambition</div>
                <p className="text-xs text-[#3E434E] leading-relaxed">{strategy.longTermAmbition}</p>
              </div>
            )}
          </div>
          <div>
            <div className="text-xs font-semibold text-[#6A707C] mb-1.5">Core values</div>
            {coreValues.length === 0 ? (
              <p className="text-xs text-[#6A707C]">No core values added yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#3E434E]">
                {coreValues.map((v, i) => (
                  <li key={`val_${i}`} className="flex items-start gap-2">
                    <Compass className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0 mt-0.5" />
                    <span>{v}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <div className="text-xs font-semibold text-[#6A707C] mb-1.5">Strategic priorities</div>
            {strategicPriorities.length === 0 ? (
              <p className="text-xs text-[#6A707C]">No priorities defined yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#3E434E]">
                {strategicPriorities.map((p, i) => (
                  <li key={`pri_${i}`} className="flex items-start gap-2">
                    <span className="font-mono-num text-[11px] font-bold text-[#111318] shrink-0">{i + 1}.</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Section Tabs */}
      <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max">
          {(
            [
              { id: 'roadmap', label: '2026–2031 Roadmap' },
              { id: 'objectives', label: `Objectives (${objectives.length})` },
              { id: 'initiatives', label: `Signature (${strategy.initiatives.length})` },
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
                tab === t.id ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E] hover:text-[#111318]'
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#6A707C]">
              Planned ambitions are clearly separated from active focus and completed achievements.
            </p>
            <div className="flex items-center gap-2">
              {archivedRoadmapCount > 0 && (
                <SecondaryButton onClick={() => setShowArchivedRoadmap((v) => !v)}>
                  {showArchivedRoadmap ? 'Hide archived' : `Archived (${archivedRoadmapCount})`}
                </SecondaryButton>
              )}
              <SecondaryButton onClick={() => openYearEdit(null)}>
                <Plus className="w-4 h-4" />
                Add milestone year
              </SecondaryButton>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleRoadmap.map((yr, idx) => (
              <article key={yr.id} className={`surface-card p-4 sm:p-5 flex flex-col gap-3 ${yr.archived ? 'opacity-70' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs flex flex-wrap items-center gap-2">
                      <span className="font-mono-num font-bold text-[#111318]">{yr.year}</span>
                      <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                      <StatusText
                        label={yr.status === 'Completed' ? 'Completed' : yr.status === 'Current' ? 'Active focus' : 'Planned ambition'}
                        tone={yr.status === 'Completed' ? 'positive' : yr.status === 'Current' ? 'accent' : 'neutral'}
                      />
                      {yr.priority && (
                        <>
                          <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                          <span className="text-[11px] font-medium text-[#6A707C]">{yr.priority}</span>
                        </>
                      )}
                      {yr.category && (
                        <>
                          <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                          <span className="text-[11px] text-[#6A707C]">{yr.category}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#111318] mt-1 leading-snug">{yr.title}</h3>
                    {yr.timeframe && <div className="text-[11px] text-[#6A707C] mt-0.5">{yr.timeframe}</div>}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveRoadmapItem(yr.id, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${yr.year} up`}
                      className="p-1.5 text-[#6A707C] hover:text-[#111318] disabled:opacity-30 rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRoadmapItem(yr.id, 1)}
                      disabled={idx === visibleRoadmap.length - 1}
                      aria-label={`Move ${yr.year} down`}
                      className="p-1.5 text-[#6A707C] hover:text-[#111318] disabled:opacity-30 rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArchiveRoadmap(yr.id)}
                      aria-label={yr.archived ? `Restore ${yr.year}` : `Archive ${yr.year}`}
                      className="p-1.5 text-[#6A707C] hover:text-[#111318] rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      {yr.archived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openYearEdit(yr)}
                      aria-label={`Edit ${yr.year}`}
                      className="p-1.5 text-[#6A707C] hover:text-[#111318] rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'year', id: yr.id, label: `${yr.year} ${yr.title}` })}
                      aria-label={`Delete ${yr.year}`}
                      className="p-1.5 text-[#6A707C] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#3E434E] leading-relaxed">{yr.objective}</p>
                {yr.description && <p className="text-xs text-[#6A707C] leading-relaxed">{yr.description}</p>}

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#6A707C]">
                    <span>Progress</span>
                    <span className="font-mono-num font-semibold text-[#111318]">{yr.progress}%</span>
                  </div>
                  <ProgressBar value={yr.progress} max={100} />
                </div>

                {yr.milestones.length > 0 && (
                  <ul className="pt-2 border-t border-[#ECEEF2] space-y-1.5 text-xs text-[#3E434E]">
                    {yr.milestones.map((m, mIdx) => (
                      <li key={`${yr.id}_m_${mIdx}`} className="flex items-start gap-2">
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${yr.status === 'Completed' ? 'text-[#15803D]' : 'text-[#9AA1AC]'}`} />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {((yr.relatedProjects && yr.relatedProjects.length > 0) || (yr.relatedCampaigns && yr.relatedCampaigns.length > 0) || yr.notes) && (
                  <div className="pt-2 border-t border-[#ECEEF2] text-[11px] text-[#6A707C] space-y-1">
                    {yr.relatedProjects && yr.relatedProjects.length > 0 && (
                      <div>
                        <strong className="text-[#111318]">Projects:</strong>{' '}
                        {yr.relatedProjects
                          .map((pid) => state.projects.find((p) => p.id === pid)?.name || pid)
                          .join(', ')}
                      </div>
                    )}
                    {yr.relatedCampaigns && yr.relatedCampaigns.length > 0 && (
                      <div>
                        <strong className="text-[#111318]">Campaigns:</strong>{' '}
                        {yr.relatedCampaigns
                          .map((cid) => state.campaigns.find((c) => c.id === cid)?.name || cid)
                          .join(', ')}
                      </div>
                    )}
                    {yr.notes && <div>{yr.notes}</div>}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Strategic Objectives (OKRs) */}
      {tab === 'objectives' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#6A707C]">
              Track company-level Objectives & Key Results linked to projects, signature initiatives, and campaigns.
            </p>
            <SecondaryButton onClick={() => openObjectiveEdit(null)}>
              <Plus className="w-4 h-4" />
              Add objective
            </SecondaryButton>
          </div>
          {objectives.length === 0 ? (
            <EmptyState
              title="No strategic objectives yet"
              description="Define measurable OKRs linking company strategy to active projects and campaigns."
              action={<PrimaryButton onClick={() => openObjectiveEdit(null)}>Add objective</PrimaryButton>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {objectives.map((obj) => (
                <article key={obj.id} className="surface-card p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#FFF4EC] text-[var(--brand-accent)] flex items-center justify-center shrink-0 mt-0.5">
                        <Target className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <StatusText
                            label={obj.status}
                            tone={
                              obj.status === 'Achieved' || obj.status === 'Completed'
                                ? 'positive'
                                : obj.status === 'On track' || obj.status === 'In progress'
                                  ? 'accent'
                                  : obj.status === 'At risk' || obj.status === 'Blocked'
                                    ? 'danger'
                                    : 'neutral'
                            }
                          />
                          <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                          <span className="text-[#6A707C]">{obj.owner}</span>
                          {obj.timeframe && (
                            <>
                              <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                              <span className="text-[#6A707C]">{obj.timeframe}</span>
                            </>
                          )}
                          {obj.deadline && (
                            <>
                              <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                              <span className="text-[#6A707C]">Due {formatShortDate(obj.deadline)}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-[#111318] mt-1 leading-snug">{obj.objective}</h3>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openObjectiveEdit(obj)}
                        aria-label={`Edit "${obj.objective}"`}
                        className="p-1.5 text-[#6A707C] hover:text-[#111318] rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'objective', id: obj.id, label: obj.objective })}
                        aria-label={`Delete "${obj.objective}"`}
                        className="p-1.5 text-[#6A707C] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(obj.baseline || obj.target) && (
                    <div className="text-xs text-[#3E434E] bg-[#F5F6FA] px-3 py-2 rounded-lg space-y-1">
                      {obj.baseline && (
                        <div><strong className="text-[#111318]">Baseline:</strong> {obj.baseline}</div>
                      )}
                      {obj.target && (
                        <div><strong className="text-[#111318]">Target:</strong> {obj.target}</div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-[#6A707C]">
                      <span>Completion</span>
                      <span className="font-mono-num font-semibold text-[#111318]">{obj.progress}%</span>
                    </div>
                    <ProgressBar value={obj.progress} max={100} />
                  </div>

                  {obj.keyResults.length > 0 && (
                    <ul className="pt-2 border-t border-[#ECEEF2] space-y-1 text-xs text-[#3E434E]">
                      {obj.keyResults.map((kr, idx) => (
                        <li key={`${obj.id}_kr_${idx}`} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9AA1AC]" />
                          <span>{kr}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {(obj.projectIds.length > 0 || obj.campaignIds.length > 0 || obj.initiativeIds.length > 0) && (
                    <div className="pt-2 border-t border-[#ECEEF2] text-[11px] text-[#6A707C] space-y-1">
                      {obj.projectIds.length > 0 && (
                        <div>
                          <strong className="text-[#111318]">Projects:</strong>{' '}
                          {obj.projectIds.map((pid) => state.projects.find((p) => p.id === pid)?.name || pid).join(', ')}
                        </div>
                      )}
                      {obj.campaignIds.length > 0 && (
                        <div>
                          <strong className="text-[#111318]">Campaigns:</strong>{' '}
                          {obj.campaignIds.map((cid) => state.campaigns.find((c) => c.id === cid)?.name || cid).join(', ')}
                        </div>
                      )}
                      {obj.initiativeIds.length > 0 && (
                        <div>
                          <strong className="text-[#111318]">Initiatives:</strong>{' '}
                          {obj.initiativeIds.map((iid) => strategy.initiatives.find((i) => i.id === iid)?.name || iid).join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Signature Initiatives (7) */}
      {tab === 'initiatives' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#6A707C]">
              Flagship future cultural & product initiatives — scoped independently from confirmed metrics.
            </p>
            <SecondaryButton onClick={() => openInitiativeEdit(null)}>
              <Plus className="w-4 h-4" />
              Add initiative
            </SecondaryButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {strategy.initiatives.map((ini) => (
              <article key={ini.id} className="surface-card p-4 sm:p-5 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#FFF4EC] text-[var(--brand-accent)] flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <StatusText
                          label={ini.stage}
                          tone={ini.stage === 'Active' || ini.stage === 'Complete' ? 'positive' : ini.stage === 'Planning' ? 'accent' : 'neutral'}
                        />
                        <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                        <span className="text-[#6A707C]">{ini.category}</span>
                        {(ini.timeline || ini.horizon) && (
                          <>
                            <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                            <span className="font-mono-num text-[#6A707C]">{ini.timeline || ini.horizon}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[#111318] mt-1">{ini.name}</h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openInitiativeEdit(ini)}
                      aria-label={`Edit "${ini.name}"`}
                      className="p-1.5 text-[#6A707C] hover:text-[#111318] rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'initiative', id: ini.id, label: ini.name })}
                      aria-label={`Delete "${ini.name}"`}
                      className="p-1.5 text-[#6A707C] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[#3E434E] leading-relaxed">{ini.description}</p>

                <div className="mt-auto pt-2.5 border-t border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6A707C]">
                  <div>
                    Budget: <strong className="text-[#111318] font-mono-num">{formatCurrencyKES(ini.budget ?? 0)}</strong>
                    {ini.partnerIds && ini.partnerIds.length > 0 && (
                      <span> · {ini.partnerIds.length} partner prospect(s)</span>
                    )}
                  </div>
                  {ini.campaignIds && ini.campaignIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => navigate('campaigns')}
                      className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
                    >
                      Open in Campaigns →
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Core Pillars */}
      {tab === 'pillars' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#6A707C]">
              Radaa&apos;s {strategy.pillars.length} Strategic Operating Model Pillars governing brand, supply, product, and execution.
            </p>
            <SecondaryButton onClick={() => openPillarEdit(null)}>
              <Plus className="w-4 h-4" />
              Add pillar
            </SecondaryButton>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {strategy.pillars.map((pillar) => (
              <div key={pillar.id} className="surface-card p-4 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-mono-num font-bold text-[var(--brand-accent)]">
                    {pillar.number}. {pillar.name}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openPillarEdit(pillar)}
                      aria-label={`Edit ${pillar.name}`}
                      className="p-1.5 text-[#6A707C] hover:text-[#111318] rounded-md hover:bg-[#F4F5F7] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'pillar', id: pillar.id, label: pillar.name })}
                      aria-label={`Delete ${pillar.name}`}
                      className="p-1.5 text-[#6A707C] hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#111318] leading-snug font-medium">{pillar.summary}</p>
                {pillar.focusNote && (
                  <p className="text-xs text-[#6A707C] mt-auto pt-2 border-t border-[#ECEEF2]">{pillar.focusNote}</p>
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
          <div className="surface-card divide-y divide-[#ECEEF2]">
            {strategy.phases.map((phase) => (
              <div key={phase.id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-bold text-[#111318]">{phase.phase}: {phase.region}</span>
                    <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                    <StatusText
                      label={phase.status}
                      tone={phase.status === 'Completed' ? 'positive' : phase.status === 'Current' ? 'accent' : phase.status === 'Planned' ? 'warning' : 'neutral'}
                    />
                  </div>
                  <p className="text-sm text-[#3E434E] leading-relaxed">{phase.description}</p>
                  {phase.milestones.length > 0 && (
                    <ul className="pt-1.5 space-y-1 text-xs text-[#3E434E] list-disc list-inside">
                      {phase.milestones.map((m, idx) => <li key={`${phase.id}_m_${idx}`}>{m}</li>)}
                    </ul>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openPhaseEdit(phase)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#D4D8DF] text-xs font-medium text-[#111318] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'phase', id: phase.id, label: phase.phase })}
                    aria-label={`Delete ${phase.phase}`}
                    className="min-h-[36px] px-2.5 rounded-lg text-[#6A707C] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              <div key={risk.id} className="surface-card p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs flex flex-wrap items-center gap-2">
                      <StatusText
                        label={`${risk.severity} severity`}
                        tone={risk.severity === 'High' ? 'danger' : risk.severity === 'Medium' ? 'warning' : 'neutral'}
                      />
                      <span aria-hidden="true" className="text-[#9AA1AC]">·</span>
                      <span className="font-medium text-[#6A707C]">{risk.status}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#111318] mt-0.5">{risk.title}</h3>
                    <p className="text-xs text-[#3E434E] mt-1 leading-relaxed">
                      <strong className="text-[#111318]">Mitigation:</strong> {risk.mitigation}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openRiskEdit(risk)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#D4D8DF] text-xs font-medium text-[#111318] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'risk', id: risk.id, label: risk.title })}
                    aria-label={`Delete ${risk.title}`}
                    className="min-h-[36px] px-2.5 rounded-lg text-[#6A707C] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Core Vision & Brand Identity Modal */}
      <Modal
        open={editingCore}
        onClose={() => setEditingCore(false)}
        title="Edit company identity, vision & priorities"
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setEditingCore(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="core-strat-form">Save</PrimaryButton>
          </>
        }
      >
        <form id="core-strat-form" onSubmit={saveCore} className="space-y-4">
          <div><FieldLabel htmlFor="s-mission" required>Mission</FieldLabel><textarea id="s-mission" value={mission} onChange={(e) => setMission(e.target.value)} className={textareaClass} required /></div>
          <div><FieldLabel htmlFor="s-vision" required>Vision</FieldLabel><textarea id="s-vision" value={vision} onChange={(e) => setVision(e.target.value)} className={textareaClass} required /></div>
          <div><FieldLabel htmlFor="s-pos" required>Positioning</FieldLabel><textarea id="s-pos" value={positioning} onChange={(e) => setPositioning(e.target.value)} className={textareaClass} required /></div>
          <div><FieldLabel htmlFor="s-ambition">Long-term ambition</FieldLabel><textarea id="s-ambition" value={longTermAmbition} onChange={(e) => setLongTermAmbition(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="s-brand">Brand identity</FieldLabel><textarea id="s-brand" value={brandIdentity} onChange={(e) => setBrandIdentity(e.target.value)} className={textareaClass} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="s-vals">Core values (one per line)</FieldLabel><textarea id="s-vals" value={valuesText} onChange={(e) => setValuesText(e.target.value)} className={textareaClass} /></div>
            <div><FieldLabel htmlFor="s-pris">Strategic priorities (one per line)</FieldLabel><textarea id="s-pris" value={prioritiesText} onChange={(e) => setPrioritiesText(e.target.value)} className={textareaClass} /></div>
          </div>
        </form>
      </Modal>

      {/* Roadmap Modal */}
      <Modal
        open={yearModal.open}
        onClose={() => setYearModal({ open: false, editing: null })}
        title={yearModal.editing ? 'Edit roadmap item' : 'Add roadmap item'}
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setYearModal({ open: false, editing: null })}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="yr-form">Save</PrimaryButton>
          </>
        }
      >
        <form id="yr-form" onSubmit={saveYear} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div><FieldLabel htmlFor="yr-code" required>Year</FieldLabel><input id="yr-code" value={yrCode} onChange={(e) => setYrCode(e.target.value)} className={inputClass} required /></div>
            <div><FieldLabel htmlFor="yr-status">Status</FieldLabel><select id="yr-status" value={yrStatus} onChange={(e) => setYrStatus(e.target.value as RoadmapYear['status'])} className={inputClass}><option value="Current">Current</option><option value="Planned">Planned</option><option value="Future">Future</option><option value="Completed">Completed</option></select></div>
            <div><FieldLabel htmlFor="yr-pri">Priority</FieldLabel><select id="yr-pri" value={yrPriority} onChange={(e) => setYrPriority(e.target.value as PriorityLevel)} className={inputClass}><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
            <div><FieldLabel htmlFor="yr-prog">Progress %</FieldLabel><input id="yr-prog" type="number" min="0" max="100" value={yrProgress} onChange={(e) => setYrProgress(e.target.value)} className={inputClass} /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="yr-cat">Category</FieldLabel><input id="yr-cat" value={yrCategory} onChange={(e) => setYrCategory(e.target.value)} className={inputClass} placeholder="Market / Product / Culture" /></div>
            <div><FieldLabel htmlFor="yr-tf">Timeframe</FieldLabel><input id="yr-tf" value={yrTimeframe} onChange={(e) => setYrTimeframe(e.target.value)} className={inputClass} placeholder="e.g. Q1–Q2 2027" /></div>
          </div>
          <div><FieldLabel htmlFor="yr-title" required>Focus title</FieldLabel><input id="yr-title" value={yrTitle} onChange={(e) => setYrTitle(e.target.value)} className={inputClass} required /></div>
          <div><FieldLabel htmlFor="yr-obj">Objective</FieldLabel><textarea id="yr-obj" value={yrObj} onChange={(e) => setYrObj(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="yr-desc">Description</FieldLabel><textarea id="yr-desc" value={yrDesc} onChange={(e) => setYrDesc(e.target.value)} className={textareaClass} /></div>
          <div><FieldLabel htmlFor="yr-ms">Milestones (one per line)</FieldLabel><textarea id="yr-ms" value={yrMilestones} onChange={(e) => setYrMilestones(e.target.value)} className={textareaClass} /></div>
          {state.projects.length > 0 && (
            <div>
              <FieldLabel>Related projects</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1">
                {state.projects.map((p) => (
                  <label key={p.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={yrRelatedProjects.includes(p.id)} onChange={() => toggleId(yrRelatedProjects, p.id, setYrRelatedProjects)} className="accent-[var(--brand-accent)]" />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {state.campaigns.length > 0 && (
            <div>
              <FieldLabel>Related campaigns</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1">
                {state.campaigns.map((c) => (
                  <label key={c.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={yrRelatedCampaigns.includes(c.id)} onChange={() => toggleId(yrRelatedCampaigns, c.id, setYrRelatedCampaigns)} className="accent-[var(--brand-accent)]" />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div><FieldLabel htmlFor="yr-notes">Notes</FieldLabel><textarea id="yr-notes" value={yrNotes} onChange={(e) => setYrNotes(e.target.value)} className={textareaClass} /></div>
        </form>
      </Modal>

      {/* Strategic Objective Modal */}
      <Modal
        open={objModal.open}
        onClose={() => setObjModal({ open: false, editing: null })}
        title={objModal.editing ? 'Edit strategic objective' : 'New strategic objective (OKR)'}
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setObjModal({ open: false, editing: null })}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="obj-form">Save Objective</PrimaryButton>
          </>
        }
      >
        <form id="obj-form" onSubmit={saveObjective} className="space-y-4">
          <div><FieldLabel htmlFor="o-title" required>Objective</FieldLabel><input id="o-title" value={objTitle} onChange={(e) => setObjTitle(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <FieldLabel htmlFor="o-st">Status</FieldLabel>
              <select id="o-st" value={objStatus} onChange={(e) => setObjStatus(e.target.value as StrategicObjective['status'])} className={inputClass}>
                <option value="Not started">Not started</option>
                <option value="In progress">In progress</option>
                <option value="Blocked">Blocked</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
                <option value="On track">On track</option>
                <option value="At risk">At risk</option>
                <option value="Planned">Planned</option>
                <option value="Achieved">Achieved</option>
              </select>
            </div>
            <div><FieldLabel htmlFor="o-prog">Progress %</FieldLabel><input id="o-prog" type="number" min="0" max="100" value={objProgress} onChange={(e) => setObjProgress(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="o-own">Owner</FieldLabel><input id="o-own" value={objOwner} onChange={(e) => setObjOwner(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="o-dl">Deadline</FieldLabel><input id="o-dl" type="date" value={objDeadline} onChange={(e) => setObjDeadline(e.target.value)} className={inputClass} /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><FieldLabel htmlFor="o-tf">Timeframe</FieldLabel><input id="o-tf" value={objTimeframe} onChange={(e) => setObjTimeframe(e.target.value)} className={inputClass} placeholder="e.g. 17–30 Dec 2026 (14-Day Sprint)" /></div>
            <div><FieldLabel htmlFor="o-base">Baseline</FieldLabel><input id="o-base" value={objBaseline} onChange={(e) => setObjBaseline(e.target.value)} className={inputClass} placeholder="e.g. IG 4 · TikTok 17 · X 0 · Reg 11" /></div>
          </div>
          <div><FieldLabel htmlFor="o-tgt">Summary target</FieldLabel><input id="o-tgt" value={objTarget} onChange={(e) => setObjTarget(e.target.value)} className={inputClass} placeholder="e.g. 50+ registrations · 100 IG · 200 TikTok" /></div>
          <div><FieldLabel htmlFor="o-kr">Key results (one per line)</FieldLabel><textarea id="o-kr" value={objKeyResults} onChange={(e) => setObjKeyResults(e.target.value)} className={textareaClass} /></div>
          {state.projects.length > 0 && (
            <div>
              <FieldLabel>Linked projects</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1">
                {state.projects.map((p) => (
                  <label key={p.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={objProjectIds.includes(p.id)} onChange={() => toggleId(objProjectIds, p.id, setObjProjectIds)} className="accent-[var(--brand-accent)]" />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {state.campaigns.length > 0 && (
            <div>
              <FieldLabel>Linked campaigns</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1">
                {state.campaigns.map((c) => (
                  <label key={c.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={objCampaignIds.includes(c.id)} onChange={() => toggleId(objCampaignIds, c.id, setObjCampaignIds)} className="accent-[var(--brand-accent)]" />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {strategy.initiatives.length > 0 && (
            <div>
              <FieldLabel>Linked signature initiatives</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1">
                {strategy.initiatives.map((i) => (
                  <label key={i.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={objInitiativeIds.includes(i.id)} onChange={() => toggleId(objInitiativeIds, i.id, setObjInitiativeIds)} className="accent-[var(--brand-accent)]" />
                    <span>{i.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Signature Initiative Modal */}
      <Modal
        open={initModal.open}
        onClose={() => setInitModal({ open: false, editing: null })}
        title={initModal.editing ? 'Edit signature initiative' : 'Add signature initiative'}
        maxWidth="lg"
        footer={
          <>
            <SecondaryButton onClick={() => setInitModal({ open: false, editing: null })}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="ini-form">Save Initiative</PrimaryButton>
          </>
        }
      >
        <form id="ini-form" onSubmit={saveInitiative} className="space-y-4">
          <div><FieldLabel htmlFor="ini-name" required>Initiative name</FieldLabel><input id="ini-name" value={iniName} onChange={(e) => setIniName(e.target.value)} className={inputClass} required /></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div><FieldLabel htmlFor="ini-cat">Category</FieldLabel><input id="ini-cat" value={iniCategory} onChange={(e) => setIniCategory(e.target.value)} className={inputClass} /></div>
            <div><FieldLabel htmlFor="ini-stage">Stage</FieldLabel><select id="ini-stage" value={iniStage} onChange={(e) => setIniStage(e.target.value as SignatureInitiative['stage'])} className={inputClass}><option value="Concept">Concept</option><option value="Scoping">Scoping</option><option value="Planning">Planning</option><option value="Active">Active</option><option value="Complete">Complete</option></select></div>
            <div><FieldLabel htmlFor="ini-tl">Timeline</FieldLabel><input id="ini-tl" value={iniTimeline} onChange={(e) => setIniTimeline(e.target.value)} className={inputClass} placeholder="e.g. 2027 Q1" /></div>
            <div><FieldLabel htmlFor="ini-bud">Budget (KES)</FieldLabel><input id="ini-bud" type="number" min="0" value={iniBudget} onChange={(e) => setIniBudget(e.target.value)} className={inputClass} /></div>
          </div>
          <div><FieldLabel htmlFor="ini-hor">Horizon</FieldLabel><input id="ini-hor" value={iniHorizon} onChange={(e) => setIniHorizon(e.target.value)} className={inputClass} /></div>
          <div><FieldLabel htmlFor="ini-desc">Description</FieldLabel><textarea id="ini-desc" value={iniDesc} onChange={(e) => setIniDesc(e.target.value)} className={textareaClass} /></div>
          {state.partnerships.length > 0 && (
            <div>
              <FieldLabel>Prospect / linked partners</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1 max-h-28 overflow-y-auto">
                {state.partnerships.map((p) => (
                  <label key={p.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={iniPartnerIds.includes(p.id)} onChange={() => toggleId(iniPartnerIds, p.id, setIniPartnerIds)} className="accent-[var(--brand-accent)]" />
                    <span>{p.organization}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {state.campaigns.length > 0 && (
            <div>
              <FieldLabel>Linked campaigns</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1 max-h-28 overflow-y-auto">
                {state.campaigns.map((c) => (
                  <label key={c.id} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F6FA] px-2.5 py-1.5 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={iniCampaignIds.includes(c.id)} onChange={() => toggleId(iniCampaignIds, c.id, setIniCampaignIds)} className="accent-[var(--brand-accent)]" />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={`Remove ${deleteTarget?.type ?? 'item'}?`}
        description={`Remove "${deleteTarget?.label ?? ''}" from your strategy?`}
      />
    </div>
  );
}
