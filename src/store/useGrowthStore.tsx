import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { resolveContentStage, stageToContentStatus } from '../data/contentHqSeeds';
import { computeSequenceStatus, workflowStageToLegacyFields } from '../data/weeklySocialSeeds';
import { createStarterState, starterDashboardBanners } from '../data/seedData';
import { useAnalyticsIntegrations } from '../hooks/useAnalyticsIntegrations';
import { consumeOverlayForNavigation, subscribeRoutePopState } from '../hooks/useBackHandler';
import type {
  ActivityEntry,
  AppState,
  BrandConfig,
  Campaign,
  ChannelPlan,
  ChannelTargets,
  ContentHqTab,
  ContentItem,
  ContentStatus,
  DashboardBanner,
  DecisionLogItem,
  ExpenseEntry,
  FounderNote,
  FounderRoutine,
  GrowthExperiment,
  ImportantLink,
  MetricSnapshot,
  NavSection,
  NinetyDayTargets,
  Partnership,
  PeriodicReview,
  Platform,
  ProductBug,
  ProductFeature,
  ProductRelease,
  ProductionStage,
  Project,
  QuickCreateTarget,
  ReferralProgramItem,
  RevenueStream,
  StorySequence,
  StrategyData,
  TaskItem,
  UserFeedback,
  VenueRecord,
  WorkflowStage,
} from '../types/growth';
import { applyAccentCssVars } from '../utils/colorExtract';
import { getTodayISO, makeId } from '../utils/dates';
import { importMediaFromEntries } from './mediaVault';
import {
  getStoredPayloadBytes,
  loadPersistedState,
  parseImportedJson,
  requestPersistentStorage,
  savePersistedState,
  STORAGE_KEY,
  validateAndMigrateState,
} from './storage';

const VALID_SECTIONS: NavSection[] = [
  'dashboard',
  'strategy',
  'community',
  'content',
  'planner',
  'campaigns',
  'partnerships',
  'product',
  'business',
  'tasks',
  'analytics',
  'notes',
  'settings',
];

function readHashSection(): NavSection {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  return VALID_SECTIONS.includes(raw as NavSection) ? (raw as NavSection) : 'dashboard';
}

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'success' | 'error' | 'info';
}

export type { QuickCreateTarget };

interface GrowthContextValue {
  state: AppState;
  activeSection: NavSection;
  navigate: (section: NavSection) => void;
  goBack: () => void;
  canGoBack: boolean;
  storageStatus: { persisted: boolean; bytes: number; error: string | null };
  toast: ToastMessage | null;
  showToast: (text: string, kind?: ToastMessage['kind']) => void;
  dismissToast: () => void;
  quickCreate: QuickCreateTarget;
  openQuickCreate: (target: QuickCreateTarget) => void;
  clearQuickCreate: () => void;
  latestMetrics: MetricSnapshot;
  analyticsLive: ReturnType<typeof useAnalyticsIntegrations>;
  // Dashboard Banners
  addBanner: (item: Omit<DashboardBanner, 'id' | 'updatedAt'>, insertAtIndex?: number) => DashboardBanner;
  updateBanner: (id: string, patch: Partial<DashboardBanner>) => void;
  deleteBanner: (id: string) => void;
  moveBanner: (id: string, targetIndex: number) => void;
  resetBannersToDefault: () => void;
  // Content
  addContent: (item: Omit<ContentItem, 'id' | 'createdAt' | 'updatedAt'>) => ContentItem;
  updateContent: (id: string, patch: Partial<ContentItem>) => void;
  updateContentStatus: (id: string, status: ContentStatus) => void;
  moveContentStage: (id: string, stage: ProductionStage, scheduledDateOverride?: string) => void;
  moveContentWorkflowStage: (id: string, workflowStage: WorkflowStage, scheduledDateOverride?: string) => void;
  duplicateContentForPlatform: (id: string, targetPlatform: Platform) => ContentItem | null;
  deleteContent: (id: string) => void;
  convertContentToTask: (contentId: string) => TaskItem | null;
  // Content HQ Tab Deep-Link
  contentHqTab: ContentHqTab;
  setContentHqTab: (tab: ContentHqTab) => void;
  openContentHqTab: (tab: ContentHqTab) => void;
  // Story Sequences (Stories Planner)
  addStorySequence: (item: Omit<StorySequence, 'id' | 'createdAt' | 'updatedAt'>) => StorySequence;
  updateStorySequence: (id: string, patch: Partial<StorySequence>) => void;
  deleteStorySequence: (id: string) => void;
  moveStoryFrame: (sequenceId: string, frameId: string, direction: 'up' | 'down') => void;
  // Venues (Spots Editorial Research)
  addVenue: (item: Omit<VenueRecord, 'id' | 'createdAt' | 'updatedAt'>) => VenueRecord;
  updateVenue: (id: string, patch: Partial<VenueRecord>) => void;
  deleteVenue: (id: string) => void;
  // Campaigns
  addCampaign: (item: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  deleteCampaign: (id: string) => void;
  // Projects
  addProject: (item: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  deleteProject: (id: string) => void;
  // Tasks
  addTask: (item: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'completedAt'>) => TaskItem;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  toggleTaskComplete: (id: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteTask: (id: string) => void;
  // Partnerships
  addPartnership: (item: Omit<Partnership, 'id' | 'createdAt' | 'updatedAt'>) => Partnership;
  updatePartnership: (id: string, patch: Partial<Partnership>) => void;
  addPartnerHistory: (id: string, summary: string) => void;
  deletePartnership: (id: string) => void;
  // Product Ecosystem
  addFeature: (item: Omit<ProductFeature, 'id' | 'createdAt' | 'updatedAt'>) => ProductFeature;
  updateFeature: (id: string, patch: Partial<ProductFeature>) => void;
  deleteFeature: (id: string) => void;
  addBug: (item: Omit<ProductBug, 'id'>) => ProductBug;
  updateBug: (id: string, patch: Partial<ProductBug>) => void;
  deleteBug: (id: string) => void;
  addFeedback: (item: Omit<UserFeedback, 'id'>) => void;
  updateFeedback: (id: string, patch: Partial<UserFeedback>) => void;
  deleteFeedback: (id: string) => void;
  addRelease: (item: Omit<ProductRelease, 'id'>) => ProductRelease;
  updateRelease: (id: string, patch: Partial<ProductRelease>) => void;
  deleteRelease: (id: string) => void;
  // Business Dev & Revenue
  addRevenueStream: (item: Omit<RevenueStream, 'id'>) => void;
  updateRevenueStream: (id: string, patch: Partial<RevenueStream>) => void;
  deleteRevenueStream: (id: string) => void;
  addExpense: (item: Omit<ExpenseEntry, 'id'>) => ExpenseEntry;
  updateExpense: (id: string, patch: Partial<ExpenseEntry>) => void;
  deleteExpense: (id: string) => void;
  // Community & Experiments
  addExperiment: (item: Omit<GrowthExperiment, 'id'>) => void;
  updateExperiment: (id: string, patch: Partial<GrowthExperiment>) => void;
  deleteExperiment: (id: string) => void;
  addReferral: (item: Omit<ReferralProgramItem, 'id'>) => void;
  updateReferral: (id: string, patch: Partial<ReferralProgramItem>) => void;
  deleteReferral: (id: string) => void;
  updateTargets90d: (patch: Partial<NinetyDayTargets>) => void;
  // Metrics & Targets
  addMetricSnapshot: (item: Omit<MetricSnapshot, 'id' | 'createdAt'>) => void;
  updateMetricSnapshot: (id: string, patch: Partial<MetricSnapshot>) => void;
  deleteMetricSnapshot: (id: string) => void;
  updateTargets: (targets: ChannelTargets) => void;
  // Strategy
  updateStrategy: (strategy: StrategyData) => void;
  // Founder Workspace (Notes, Decisions, Links, Reviews)
  addNote: (item: Omit<FounderNote, 'id' | 'createdAt' | 'updatedAt'>) => FounderNote;
  updateNote: (id: string, patch: Partial<FounderNote>) => void;
  deleteNote: (id: string) => void;
  convertNoteToTask: (noteId: string) => TaskItem | null;
  convertNoteToContent: (noteId: string) => ContentItem | null;
  addDecision: (item: Omit<DecisionLogItem, 'id'>) => DecisionLogItem;
  updateDecision: (id: string, patch: Partial<DecisionLogItem>) => void;
  deleteDecision: (id: string) => void;
  addLink: (item: Omit<ImportantLink, 'id'>) => void;
  deleteLink: (id: string) => void;
  addReview: (item: Omit<PeriodicReview, 'id' | 'createdAt'>) => PeriodicReview;
  deleteReview: (id: string) => void;
  updateChannelPlan: (id: string, patch: Partial<ChannelPlan>) => void;
  updateFounderRoutine: (patch: Partial<FounderRoutine>, silent?: boolean) => void;
  // Brand & Settings
  updateBrand: (patch: Partial<BrandConfig>) => void;
  importBackupJson: (text: string) => { ok: boolean; error?: string };
  resetToStarterData: () => void;
}

const GrowthContext = createContext<GrowthContextValue | null>(null);

function prependActivity(existing: ActivityEntry[], action: string, entity: string, detail: string): ActivityEntry[] {
  const entry: ActivityEntry = {
    id: makeId('act'),
    action,
    entity,
    detail,
    timestamp: new Date().toISOString(),
  };
  return [entry, ...existing].slice(0, 60);
}

export function GrowthProvider({ children }: { children: React.ReactNode }) {
  const initialLoad = useMemo(() => loadPersistedState(), []);
  const [state, setState] = useState<AppState>(initialLoad.state);
  const [activeSection, setActiveSection] = useState<NavSection>(() => readHashSection());
  const activeSectionRef = useRef<NavSection>(activeSection);
  activeSectionRef.current = activeSection;
  const [toast, setToast] = useState<ToastMessage | null>(() => {
    if (initialLoad.recoveredFromError) {
      return { id: makeId('tst'), text: 'Saved data could not be read. Starter workspace safely restored.', kind: 'info' };
    }
    if (initialLoad.migratedFromV1) {
      return { id: makeId('tst'), text: 'Upgraded to full RADAA HQ. All existing records preserved.', kind: 'success' };
    }
    return null;
  });
  const [quickCreate, setQuickCreate] = useState<QuickCreateTarget>(null);
  const [contentHqTab, setContentHqTab] = useState<ContentHqTab>('weekly');
  const analyticsLive = useAnalyticsIntegrations();
  const [historyDepth, setHistoryDepth] = useState<number>(0);
  const historyDepthRef = useRef<number>(0);
  const latestStateRef = useRef<AppState>(state);
  latestStateRef.current = state;
  const [storageStatus, setStorageStatus] = useState<{ persisted: boolean; bytes: number; error: string | null }>({
    persisted: false,
    bytes: getStoredPayloadBytes(),
    error: null,
  });

  const showToast = useCallback((text: string, kind: ToastMessage['kind'] = 'success') => {
    setToast({ id: makeId('tst'), text, kind });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === toast.id ? null : curr));
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const result = savePersistedState(state);
    if (!result.ok && result.error) {
      setStorageStatus((prev) => ({ ...prev, error: result.error ?? 'Save failed' }));
      showToast(`Storage warning: ${result.error}`, 'error');
    } else {
      setStorageStatus((prev) => ({
        ...prev,
        bytes: result.bytes ?? prev.bytes,
        error: null,
      }));
    }
  }, [state, showToast]);

  useEffect(() => {
    let mounted = true;
    requestPersistentStorage().then((persisted) => {
      if (mounted) {
        setStorageStatus((prev) => ({ ...prev, persisted }));
      }
    });

    const flushSave = () => {
      savePersistedState(latestStateRef.current);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushSave();
    };
    const onStorageSync = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed: unknown = JSON.parse(e.newValue);
        const migrated = validateAndMigrateState(parsed);
        if (migrated && migrated.lastUpdated !== latestStateRef.current.lastUpdated) {
          setState(migrated);
        }
      } catch {
        // Ignore malformed external storage events
      }
    };

    window.addEventListener('beforeunload', flushSave);
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('storage', onStorageSync);

    return () => {
      mounted = false;
      window.removeEventListener('beforeunload', flushSave);
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  useEffect(() => {
    applyAccentCssVars(
      state.brand.accentColor,
      state.brand.accentHover,
      state.brand.accentSoft,
      state.brand.accentBorder
    );
  }, [state.brand.accentColor, state.brand.accentHover, state.brand.accentSoft, state.brand.accentBorder]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initial = readHashSection();
    try {
      const currentState =
        window.history.state && typeof window.history.state === 'object'
          ? window.history.state
          : {};
      const existingDepth =
        typeof (currentState as { __radaaDepth?: unknown }).__radaaDepth === 'number'
          ? (currentState as { __radaaDepth: number }).__radaaDepth
          : 0;
      historyDepthRef.current = existingDepth;
      setHistoryDepth(existingDepth);
      window.history.replaceState(
        { ...currentState, __radaaSection: initial, __radaaDepth: existingDepth },
        '',
        `#/${initial}`
      );
    } catch {
      if (!window.location.hash) {
        window.location.hash = `#/${initial}`;
      }
    }

    const unsubscribePop = subscribeRoutePopState((popState) => {
      const next = readHashSection();
      activeSectionRef.current = next;
      setActiveSection(next);
      const nextDepth =
        popState && typeof popState === 'object' && typeof (popState as { __radaaDepth?: unknown }).__radaaDepth === 'number'
          ? Math.max(0, (popState as { __radaaDepth: number }).__radaaDepth)
          : Math.max(0, historyDepthRef.current - 1);
      historyDepthRef.current = nextDepth;
      setHistoryDepth(nextDepth);
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    const onHashChange = () => {
      const next = readHashSection();
      activeSectionRef.current = next;
      setActiveSection(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      unsubscribePop();
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const navigate = useCallback((section: NavSection) => {
    if (typeof window !== 'undefined') {
      const targetHash = `#/${section}`;
      if (activeSectionRef.current !== section || window.location.hash !== targetHash) {
        const nextDepth = historyDepthRef.current + 1;
        historyDepthRef.current = nextDepth;
        setHistoryDepth(nextDepth);
        const replacedOverlay = consumeOverlayForNavigation();
        const nextState = { __radaaSection: section, __radaaDepth: nextDepth };
        try {
          if (replacedOverlay) {
            window.history.replaceState(nextState, '', targetHash);
          } else {
            window.history.pushState(nextState, '', targetHash);
          }
        } catch {
          window.location.hash = targetHash;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    activeSectionRef.current = section;
    setActiveSection(section);
  }, []);

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && historyDepthRef.current > 0) {
      window.history.back();
      return;
    }
    navigate('dashboard');
  }, [navigate]);

  const canGoBack = historyDepth > 0 || activeSection !== 'dashboard';

  const openQuickCreate = useCallback((target: QuickCreateTarget) => {
    if (!target) return;
    setQuickCreate(target);
  }, []);

  const clearQuickCreate = useCallback(() => setQuickCreate(null), []);

  const latestMetrics = useMemo<MetricSnapshot>(() => {
    if (state.metrics.length === 0) {
      return {
        id: 'empty',
        date: getTodayISO(),
        instagramFollowers: 0,
        tiktokFollowers: 0,
        xFollowers: 0,
        appRegistrations: 0,
        mau: 0,
        reach: 0,
        impressions: 0,
        engagement: 0,
        shares: 0,
        saves: 0,
        profileVisits: 0,
        linkClicks: 0,
        notes: '',
        createdAt: '',
      };
    }
    const sorted = [...state.metrics].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    return sorted[sorted.length - 1];
  }, [state.metrics]);

  // Dashboard Banner CRUD & Ordering
  const addBanner = useCallback(
    (item: Omit<DashboardBanner, 'id' | 'updatedAt'>, insertAtIndex?: number): DashboardBanner => {
      const now = new Date().toISOString();
      const created: DashboardBanner = { ...item, id: makeId('bnr'), updatedAt: now };
      setState((prev) => {
        const list = [...(prev.dashboardBanners ?? starterDashboardBanners)];
        if (typeof insertAtIndex === 'number' && insertAtIndex >= 0 && insertAtIndex <= list.length) {
          list.splice(insertAtIndex, 0, created);
        } else {
          list.push(created);
        }
        return {
          ...prev,
          lastUpdated: now,
          dashboardBanners: list,
          activity: prependActivity(prev.activity, 'Added banner card', 'Command Centre', created.title),
        };
      });
      showToast('Featured card added.');
      return created;
    },
    [showToast]
  );

  const updateBanner = useCallback(
    (id: string, patch: Partial<DashboardBanner>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const base = prev.dashboardBanners ?? starterDashboardBanners;
        const target = base.find((b) => b.id === id);
        if (!target) return prev;
        return {
          ...prev,
          lastUpdated: now,
          dashboardBanners: base.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: now } : b)),
          activity: prependActivity(prev.activity, 'Updated banner card', 'Command Centre', patch.title ?? target.title),
        };
      });
      showToast('Featured card updated.');
    },
    [showToast]
  );

  const deleteBanner = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const base = prev.dashboardBanners ?? starterDashboardBanners;
        const target = base.find((b) => b.id === id);
        return {
          ...prev,
          lastUpdated: now,
          dashboardBanners: base.filter((b) => b.id !== id),
          activity: target ? prependActivity(prev.activity, 'Removed banner card', 'Command Centre', target.title) : prev.activity,
        };
      });
      showToast('Featured card deleted.');
    },
    [showToast]
  );

  const moveBanner = useCallback(
    (id: string, targetIndex: number) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const list = [...(prev.dashboardBanners ?? starterDashboardBanners)];
        const currentIndex = list.findIndex((b) => b.id === id);
        if (currentIndex === -1) return prev;
        const clamped = Math.max(0, Math.min(list.length - 1, targetIndex));
        if (clamped === currentIndex) return prev;
        const [item] = list.splice(currentIndex, 1);
        list.splice(clamped, 0, item);
        return {
          ...prev,
          lastUpdated: now,
          dashboardBanners: list,
        };
      });
      showToast('Card order updated.');
    },
    [showToast]
  );

  const resetBannersToDefault = useCallback(() => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      dashboardBanners: starterDashboardBanners.map((b) => ({ ...b, updatedAt: now })),
      activity: prependActivity(prev.activity, 'Restored default banners', 'Command Centre', 'Sprint & Underground'),
    }));
    showToast('Default featured cards restored.');
  }, [showToast]);

  // Content CRUD
  const addContent = useCallback(
    (item: Omit<ContentItem, 'id' | 'createdAt' | 'updatedAt'>): ContentItem => {
      const now = new Date().toISOString();
      const created: ContentItem = { ...item, id: makeId('cnt'), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        content: [created, ...prev.content],
        activity: prependActivity(prev.activity, 'Created content', 'Content Studio', created.title),
      }));
      showToast('Content idea added.');
      return created;
    },
    [showToast]
  );

  const updateContent = useCallback(
    (id: string, patch: Partial<ContentItem>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.content.find((c) => c.id === id);
        if (!target) return prev;
        return {
          ...prev,
          lastUpdated: now,
          content: prev.content.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now } : c)),
          activity: prependActivity(prev.activity, 'Updated content', 'Content Studio', patch.title ?? target.title),
        };
      });
      showToast('Content updated.');
    },
    [showToast]
  );

  const updateContentStatus = useCallback(
    (id: string, status: ContentStatus) => {
      const now = new Date().toISOString();
      const today = getTodayISO();
      setState((prev) => {
        const target = prev.content.find((c) => c.id === id);
        if (!target) return prev;
        const nextStage = resolveContentStage({ status, stage: undefined });
        const keptScheduled =
          target.scheduledDate || target.plannedDate || (status === 'Scheduled' ? today : '');
        return {
          ...prev,
          lastUpdated: now,
          content: prev.content.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status,
                  stage: nextStage,
                  plannedDate: status === 'Scheduled' ? keptScheduled : c.plannedDate,
                  scheduledDate:
                    status === 'Scheduled' || status === 'Published'
                      ? keptScheduled || c.scheduledDate
                      : c.scheduledDate,
                  publishedDate: status === 'Published' ? c.publishedDate || today : c.publishedDate,
                  updatedAt: now,
                }
              : c
          ),
          activity: prependActivity(prev.activity, `Moved to ${status}`, 'Content HQ', target.title),
        };
      });
      showToast(`Status changed to ${status}.`);
    },
    [showToast]
  );

  const moveContentStage = useCallback(
    (id: string, stage: ProductionStage, scheduledDateOverride?: string) => {
      const now = new Date().toISOString();
      const today = getTodayISO();
      setState((prev) => {
        const target = prev.content.find((c) => c.id === id);
        if (!target) return prev;
        const status = stageToContentStatus(stage);
        const nextPlanned =
          stage === 'Scheduled'
            ? scheduledDateOverride || target.scheduledDate || target.plannedDate || today
            : target.plannedDate || target.scheduledDate || '';
        const nextScheduled =
          stage === 'Scheduled'
            ? nextPlanned
            : stage === 'Published'
              ? target.scheduledDate || target.plannedDate || ''
              : target.scheduledDate;
        const nextPublished =
          stage === 'Published' ? target.publishedDate || today : target.publishedDate;
        return {
          ...prev,
          lastUpdated: now,
          content: prev.content.map((c) =>
            c.id === id
              ? {
                  ...c,
                  stage,
                  status,
                  plannedDate: stage === 'Scheduled' ? nextPlanned : c.plannedDate,
                  scheduledDate: nextScheduled || undefined,
                  publishedDate: nextPublished,
                  updatedAt: now,
                }
              : c
          ),
          activity: prependActivity(prev.activity, `Moved to ${stage}`, 'Content HQ', target.title),
        };
      });
      showToast(
        stage === 'Scheduled'
          ? 'Scheduled — now visible in Content Calendar.'
          : stage === 'Published'
            ? 'Marked Published — scheduled date preserved.'
            : `Moved to ${stage}.`
      );
    },
    [showToast]
  );

  const openContentHqTab = useCallback(
    (tab: ContentHqTab) => {
      setContentHqTab(tab);
      navigate('content');
    },
    [navigate]
  );

  const moveContentWorkflowStage = useCallback(
    (id: string, workflowStage: WorkflowStage, scheduledDateOverride?: string) => {
      const now = new Date().toISOString();
      const today = getTodayISO();
      setState((prev) => {
        const target = prev.content.find((c) => c.id === id);
        if (!target) return prev;
        const nextScheduled =
          scheduledDateOverride || target.scheduledDate || target.plannedDate || (workflowStage === 'PLANNED' ? today : '');
        const hasDate = Boolean(nextScheduled);
        const mapped = workflowStageToLegacyFields(workflowStage, hasDate);
        const nextPublished =
          workflowStage === 'PUBLISHED' || workflowStage === 'REVIEWED'
            ? target.publishedDate || today
            : target.publishedDate;
        const nextReviewed = workflowStage === 'REVIEWED' ? target.reviewedDate || today : target.reviewedDate;
        const nextAssetsReady =
          workflowStage === 'READY' || workflowStage === 'PUBLISHED' || workflowStage === 'REVIEWED'
            ? true
            : target.assetsReady;
        return {
          ...prev,
          lastUpdated: now,
          content: prev.content.map((c) =>
            c.id === id
              ? {
                  ...c,
                  workflowStage,
                  stage: mapped.stage,
                  status: mapped.status,
                  plannedDate: workflowStage === 'PLANNED' && scheduledDateOverride ? scheduledDateOverride : c.plannedDate || (workflowStage === 'PLANNED' ? nextScheduled : c.plannedDate),
                  scheduledDate: nextScheduled || c.scheduledDate,
                  publishedDate: nextPublished,
                  reviewedDate: nextReviewed,
                  assetsReady: nextAssetsReady,
                  updatedAt: now,
                }
              : c
          ),
          activity: prependActivity(prev.activity, `Workflow → ${workflowStage}`, 'Content Studio', target.title),
        };
      });
      showToast(`Moved to ${workflowStage}.`);
    },
    [showToast]
  );

  const duplicateContentForPlatform = useCallback(
    (id: string, targetPlatform: Platform): ContentItem | null => {
      const source = latestStateRef.current.content.find((c) => c.id === id);
      if (!source) return null;
      const now = new Date().toISOString();
      const adaptedFormat =
        targetPlatform === 'TikTok'
          ? 'TikTok video'
          : targetPlatform === 'Instagram'
            ? 'Carousel'
            : source.format;
      const created: ContentItem = {
        ...source,
        id: makeId('cnt'),
        title: `${source.title} (${targetPlatform} cut)`,
        platform: targetPlatform,
        platforms: [targetPlatform],
        format: adaptedFormat,
        adaptedFromId: source.id,
        workflowStage: 'PLANNED',
        stage: 'Design',
        status: 'Draft',
        assetsReady: false,
        publishedDate: '',
        reviewedDate: undefined,
        notes: targetPlatform === 'TikTok'
          ? `TikTok adaptation of "${source.title}". Rewrite hook for first 2 seconds & keep casual discovery pacing.`
          : `Instagram adaptation of "${source.title}". Polish slides/caption & add venue tags + save CTA.`,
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
          followerGrowth: 0,
          dataSource: 'manual',
        },
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        content: [created, ...prev.content],
        activity: prependActivity(prev.activity, `Adapted for ${targetPlatform}`, 'Content Studio', created.title),
      }));
      showToast(`Created separate ${targetPlatform} adaptation.`);
      return created;
    },
    [showToast]
  );

  // Story Sequences CRUD (Stories Planner)
  const addStorySequence = useCallback(
    (item: Omit<StorySequence, 'id' | 'createdAt' | 'updatedAt'>): StorySequence => {
      const now = new Date().toISOString();
      const created: StorySequence = {
        ...item,
        id: makeId('str'),
        frames: item.frames.map((f, idx) => ({ ...f, order: idx })),
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        storySequences: [created, ...(prev.storySequences ?? [])],
        activity: prependActivity(prev.activity, 'Added Story sequence', 'Stories Planner', created.title),
      }));
      showToast('Story sequence saved.');
      return created;
    },
    [showToast]
  );

  const updateStorySequence = useCallback(
    (id: string, patch: Partial<StorySequence>) => {
      const now = new Date().toISOString();
      const today = getTodayISO();
      setState((prev) => {
        const list = prev.storySequences ?? [];
        const target = list.find((s) => s.id === id);
        if (!target) return prev;
        const nextFrames = patch.frames
          ? patch.frames.map((f, idx) => ({ ...f, order: idx }))
          : target.frames;
        const nextStatus = patch.status ?? computeSequenceStatus(nextFrames, target.status);
        const nextPublishedDate =
          nextStatus === 'Published' || nextStatus === 'Reviewed'
            ? patch.publishedDate ?? target.publishedDate ?? today
            : patch.publishedDate ?? target.publishedDate;
        return {
          ...prev,
          lastUpdated: now,
          storySequences: list.map((s) =>
            s.id === id
              ? {
                  ...s,
                  ...patch,
                  frames: nextFrames,
                  status: nextStatus,
                  publishedDate: nextPublishedDate,
                  updatedAt: now,
                }
              : s
          ),
          activity: prependActivity(prev.activity, 'Updated Story sequence', 'Stories Planner', patch.title ?? target.title),
        };
      });
      showToast('Story sequence updated.');
    },
    [showToast]
  );

  const deleteStorySequence = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const list = prev.storySequences ?? [];
        const target = list.find((s) => s.id === id);
        return {
          ...prev,
          lastUpdated: now,
          storySequences: list.filter((s) => s.id !== id),
          activity: target ? prependActivity(prev.activity, 'Deleted Story sequence', 'Stories Planner', target.title) : prev.activity,
        };
      });
      showToast('Story sequence deleted.', 'info');
    },
    [showToast]
  );

  const moveStoryFrame = useCallback(
    (sequenceId: string, frameId: string, direction: 'up' | 'down') => {
      const now = new Date().toISOString();
      setState((prev) => {
        const list = prev.storySequences ?? [];
        return {
          ...prev,
          lastUpdated: now,
          storySequences: list.map((seq) => {
            if (seq.id !== sequenceId) return seq;
            const idx = seq.frames.findIndex((f) => f.id === frameId);
            if (idx < 0) return seq;
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (targetIdx < 0 || targetIdx >= seq.frames.length) return seq;
            const next = [...seq.frames];
            const [moved] = next.splice(idx, 1);
            next.splice(targetIdx, 0, moved);
            return {
              ...seq,
              frames: next.map((f, i) => ({ ...f, order: i })),
              updatedAt: now,
            };
          }),
        };
      });
    },
    []
  );

  // Venues CRUD (Spots Editorial research)
  const addVenue = useCallback(
    (item: Omit<VenueRecord, 'id' | 'createdAt' | 'updatedAt'>): VenueRecord => {
      const now = new Date().toISOString();
      const created: VenueRecord = { ...item, id: makeId('ven'), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        venues: [created, ...(prev.venues ?? [])],
        activity: prependActivity(prev.activity, 'Added venue', 'Content HQ · Venues', created.name),
      }));
      showToast('Venue added for research.');
      return created;
    },
    [showToast]
  );

  const updateVenue = useCallback(
    (id: string, patch: Partial<VenueRecord>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const list = prev.venues ?? [];
        const target = list.find((v) => v.id === id);
        if (!target) return prev;
        return {
          ...prev,
          lastUpdated: now,
          venues: list.map((v) => (v.id === id ? { ...v, ...patch, updatedAt: now } : v)),
          activity: prependActivity(prev.activity, 'Updated venue', 'Content HQ · Venues', patch.name ?? target.name),
        };
      });
      showToast('Venue updated.');
    },
    [showToast]
  );

  const deleteVenue = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const list = prev.venues ?? [];
        const target = list.find((v) => v.id === id);
        return {
          ...prev,
          lastUpdated: now,
          venues: list.filter((v) => v.id !== id),
          content: prev.content.map((c) =>
            c.venueIds?.includes(id)
              ? { ...c, venueIds: c.venueIds.filter((vid) => vid !== id), updatedAt: now }
              : c
          ),
          activity: target ? prependActivity(prev.activity, 'Removed venue', 'Content HQ · Venues', target.name) : prev.activity,
        };
      });
      showToast('Venue removed.');
    },
    [showToast]
  );

  const deleteContent = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.content.find((c) => c.id === id);
        return {
          ...prev,
          lastUpdated: now,
          content: prev.content.filter((c) => c.id !== id),
          tasks: prev.tasks.map((t) => (t.contentId === id ? { ...t, contentId: '' } : t)),
          activity: target ? prependActivity(prev.activity, 'Deleted content', 'Content Studio', target.title) : prev.activity,
        };
      });
      showToast('Content removed.');
    },
    [showToast]
  );

  const convertContentToTask = useCallback(
    (contentId: string): TaskItem | null => {
      const now = new Date().toISOString();
      let createdTask: TaskItem | null = null;
      setState((prev) => {
        const item = prev.content.find((c) => c.id === contentId);
        if (!item) return prev;
        const task: TaskItem = {
          id: makeId('tsk'),
          title: `Produce & publish: ${item.title}`,
          description: item.creativeDirection || item.hook,
          status: 'Not started',
          priority: item.priority,
          dueDate: item.plannedDate || getTodayISO(),
          owner: 'Founder',
          estimatedEffort: '45 mins',
          dependencies: [],
          completionCriteria: `${item.format} published on ${item.platform} with CTA to ${item.productDestination || 'radaa.app'}.`,
          campaignId: item.campaignId,
          featureId: '',
          contentId: item.id,
          partnerId: '',
          projectId: '',
          department: 'Content',
          project: 'Content Production System',
          subtasks: [
            { id: makeId('st'), text: `Prepare creative (${item.format})`, done: false },
            { id: makeId('st'), text: `Write final caption for ${item.platform}`, done: Boolean(item.caption) },
            { id: makeId('st'), text: 'Publish & log metrics', done: false },
          ],
          attachments: item.attachments,
          notes: item.creativeDirection || item.hook,
          completedAt: '',
          createdAt: now,
          updatedAt: now,
        };
        createdTask = task;
        return {
          ...prev,
          lastUpdated: now,
          tasks: [task, ...prev.tasks],
          activity: prependActivity(prev.activity, 'Converted to task', 'Content → Tasks', item.title),
        };
      });
      showToast('Content task created in Tasks & Operations.');
      return createdTask;
    },
    [showToast]
  );

  // Campaign CRUD
  const addCampaign = useCallback(
    (item: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>): Campaign => {
      const now = new Date().toISOString();
      const created: Campaign = { ...item, id: makeId('camp'), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        campaigns: [created, ...prev.campaigns],
        activity: prependActivity(prev.activity, 'Created campaign', 'Campaigns', created.name),
      }));
      showToast('Campaign created.');
      return created;
    },
    [showToast]
  );

  const updateCampaign = useCallback(
    (id: string, patch: Partial<Campaign>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.campaigns.find((c) => c.id === id);
        if (!target) return prev;
        return {
          ...prev,
          lastUpdated: now,
          campaigns: prev.campaigns.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now } : c)),
          activity: prependActivity(prev.activity, 'Updated campaign', 'Campaigns', patch.name ?? target.name),
        };
      });
      showToast('Campaign saved.');
    },
    [showToast]
  );

  const deleteCampaign = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.campaigns.find((c) => c.id === id);
        return {
          ...prev,
          lastUpdated: now,
          campaigns: prev.campaigns.filter((c) => c.id !== id),
          content: prev.content.map((c) => (c.campaignId === id ? { ...c, campaignId: '' } : c)),
          tasks: prev.tasks.map((t) => (t.campaignId === id ? { ...t, campaignId: '' } : t)),
          projects: prev.projects.map((p) => ({ ...p, campaignIds: p.campaignIds.filter((cid) => cid !== id) })),
          expenses: prev.expenses.map((e) => (e.campaignId === id ? { ...e, campaignId: '' } : e)),
          activity: target ? prependActivity(prev.activity, 'Deleted campaign', 'Campaigns', target.name) : prev.activity,
        };
      });
      showToast('Campaign deleted.');
    },
    [showToast]
  );

  // Project CRUD
  const addProject = useCallback(
    (item: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project => {
      const now = new Date().toISOString();
      const created: Project = { ...item, id: makeId('proj'), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        projects: [created, ...prev.projects],
        activity: prependActivity(prev.activity, 'Created project', 'Projects & Operations', created.name),
      }));
      showToast('Project created.');
      return created;
    },
    [showToast]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        if (!target) return prev;
        return {
          ...prev,
          lastUpdated: now,
          projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p)),
          activity: prependActivity(prev.activity, 'Updated project', 'Projects & Operations', patch.name ?? target.name),
        };
      });
      showToast('Project saved.');
    },
    [showToast]
  );

  const toggleProjectMilestone = useCallback((projectId: string, milestoneId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const milestones = p.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m));
        const doneCount = milestones.filter((m) => m.done).length;
        const nextProgress = milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : p.progress;
        return { ...p, milestones, progress: nextProgress, updatedAt: now };
      }),
    }));
  }, []);

  const deleteProject = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        return {
          ...prev,
          lastUpdated: now,
          projects: prev.projects.filter((p) => p.id !== id),
          tasks: prev.tasks.map((t) => (t.projectId === id ? { ...t, projectId: '' } : t)),
          campaigns: prev.campaigns.map((c) => (c.projectId === id ? { ...c, projectId: '' } : c)),
          activity: target ? prependActivity(prev.activity, 'Deleted project', 'Projects & Operations', target.name) : prev.activity,
        };
      });
      showToast('Project deleted.');
    },
    [showToast]
  );

  // Task CRUD
  const addTask = useCallback(
    (item: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'completedAt'>): TaskItem => {
      const now = new Date().toISOString();
      const created: TaskItem = {
        ...item,
        id: makeId('tsk'),
        completedAt: item.status === 'Completed' ? now : '',
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        tasks: [created, ...prev.tasks],
        activity: prependActivity(prev.activity, 'Added task', 'Operations', created.title),
      }));
      showToast('Task added.');
      return created;
    },
    [showToast]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<TaskItem>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const nextStatus = patch.status ?? target.status;
        return {
          ...prev,
          lastUpdated: now,
          tasks: prev.tasks.map((t) =>
            t.id === id ? { ...t, ...patch, completedAt: nextStatus === 'Completed' ? t.completedAt || now : '', updatedAt: now } : t
          ),
          activity: prependActivity(prev.activity, 'Updated task', 'Operations', patch.title ?? target.title),
        };
      });
      showToast('Task updated.');
    },
    [showToast]
  );

  const toggleTaskComplete = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      let completedNow = false;
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const isDone = target.status === 'Completed';
        completedNow = !isDone;
        return {
          ...prev,
          lastUpdated: now,
          tasks: prev.tasks.map((t) =>
            t.id === id ? { ...t, status: isDone ? 'Not started' : 'Completed', completedAt: isDone ? '' : now, updatedAt: now } : t
          ),
          activity: prependActivity(prev.activity, isDone ? 'Reopened task' : 'Completed task', 'Operations', target.title),
        };
      });
      showToast(completedNow ? 'Task marked complete.' : 'Task reopened.');
    },
    [showToast]
  );

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
              updatedAt: now,
            }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        return {
          ...prev,
          lastUpdated: now,
          tasks: prev.tasks.filter((t) => t.id !== id),
          activity: target ? prependActivity(prev.activity, 'Deleted task', 'Operations', target.title) : prev.activity,
        };
      });
      showToast('Task deleted.');
    },
    [showToast]
  );

  // Partnership CRUD
  const addPartnership = useCallback(
    (item: Omit<Partnership, 'id' | 'createdAt' | 'updatedAt'>): Partnership => {
      const now = new Date().toISOString();
      const created: Partnership = { ...item, id: makeId('prt'), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        partnerships: [created, ...prev.partnerships],
        activity: prependActivity(prev.activity, 'Added partner', 'Partnerships', created.organization),
      }));
      showToast('Partnership record added.');
      return created;
    },
    [showToast]
  );

  const updatePartnership = useCallback(
    (id: string, patch: Partial<Partnership>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.partnerships.find((p) => p.id === id);
        if (!target) return prev;
        return {
          ...prev,
          lastUpdated: now,
          partnerships: prev.partnerships.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p)),
          activity: prependActivity(prev.activity, 'Updated partner', 'Partnerships', patch.organization ?? target.organization),
        };
      });
      showToast('Partnership updated.');
    },
    [showToast]
  );

  const addPartnerHistory = useCallback(
    (id: string, summary: string) => {
      const now = new Date().toISOString();
      const today = getTodayISO();
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        partnerships: prev.partnerships.map((p) =>
          p.id === id
            ? {
                ...p,
                lastContactDate: today,
                history: [{ id: makeId('ph'), date: today, summary }, ...p.history],
                updatedAt: now,
              }
            : p
        ),
        activity: prependActivity(prev.activity, 'Logged outreach', 'Partnerships', summary),
      }));
      showToast('Interaction logged.');
    },
    [showToast]
  );

  const deletePartnership = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.partnerships.find((p) => p.id === id);
        return {
          ...prev,
          lastUpdated: now,
          partnerships: prev.partnerships.filter((p) => p.id !== id),
          projects: prev.projects.map((pr) => ({ ...pr, partnerIds: pr.partnerIds.filter((pid) => pid !== id) })),
          activity: target ? prependActivity(prev.activity, 'Deleted partner', 'Partnerships', target.organization) : prev.activity,
        };
      });
      showToast('Partnership deleted.');
    },
    [showToast]
  );

  // Product Ecosystem
  const addFeature = useCallback(
    (item: Omit<ProductFeature, 'id' | 'createdAt' | 'updatedAt'>): ProductFeature => {
      const now = new Date().toISOString();
      const created: ProductFeature = { ...item, id: makeId('feat'), createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        productFeatures: [created, ...prev.productFeatures],
        activity: prependActivity(prev.activity, 'Added feature', 'Product', created.name),
      }));
      showToast('Product feature added.');
      return created;
    },
    [showToast]
  );

  const updateFeature = useCallback(
    (id: string, patch: Partial<ProductFeature>) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        productFeatures: prev.productFeatures.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: now } : f)),
      }));
      showToast('Feature updated.');
    },
    [showToast]
  );

  const deleteFeature = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        productFeatures: prev.productFeatures.filter((f) => f.id !== id),
        productReleases: prev.productReleases.map((r) => ({ ...r, featureIds: r.featureIds.filter((fid) => fid !== id) })),
        tasks: prev.tasks.map((t) => (t.featureId === id ? { ...t, featureId: '' } : t)),
      }));
      showToast('Feature removed.');
    },
    [showToast]
  );

  const addBug = useCallback((item: Omit<ProductBug, 'id'>): ProductBug => {
    const now = new Date().toISOString();
    const created: ProductBug = { ...item, id: makeId('bug') };
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      productBugs: [created, ...prev.productBugs],
      activity: prependActivity(prev.activity, 'Logged bug', 'Product', item.title),
    }));
    showToast('Bug recorded.');
    return created;
  }, [showToast]);

  const updateBug = useCallback((id: string, patch: Partial<ProductBug>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      productBugs: prev.productBugs.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    showToast('Bug updated.');
  }, [showToast]);

  const deleteBug = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      productBugs: prev.productBugs.filter((b) => b.id !== id),
    }));
    showToast('Bug removed.');
  }, [showToast]);

  const addFeedback = useCallback((item: Omit<UserFeedback, 'id'>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      userFeedback: [{ ...item, id: makeId('fb') }, ...prev.userFeedback],
      activity: prependActivity(prev.activity, 'Logged feedback', 'Product', item.summary),
    }));
    showToast('User feedback saved.');
  }, [showToast]);

  const updateFeedback = useCallback((id: string, patch: Partial<UserFeedback>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      userFeedback: prev.userFeedback.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
    showToast('Feedback updated.');
  }, [showToast]);

  const deleteFeedback = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      userFeedback: prev.userFeedback.filter((f) => f.id !== id),
    }));
    showToast('Feedback deleted.');
  }, [showToast]);

  const addRelease = useCallback(
    (item: Omit<ProductRelease, 'id'>): ProductRelease => {
      const now = new Date().toISOString();
      const created: ProductRelease = { ...item, id: makeId('rel') };
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        productReleases: [created, ...prev.productReleases],
        activity: prependActivity(prev.activity, 'Created release', 'Product', `${created.version} · ${created.title}`),
      }));
      showToast('Release created.');
      return created;
    },
    [showToast]
  );

  const updateRelease = useCallback(
    (id: string, patch: Partial<ProductRelease>) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        productReleases: prev.productReleases.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
      showToast('Release updated.');
    },
    [showToast]
  );

  const deleteRelease = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        lastUpdated: now,
        productReleases: prev.productReleases.filter((r) => r.id !== id),
      }));
      showToast('Release deleted.');
    },
    [showToast]
  );

  // Business Dev & Revenue
  const addRevenueStream = useCallback((item: Omit<RevenueStream, 'id'>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      revenueStreams: [...prev.revenueStreams, { ...item, id: makeId('rev') }],
      activity: prependActivity(prev.activity, 'Added revenue stream', 'Business Dev', item.name),
    }));
    showToast('Revenue stream added.');
  }, [showToast]);

  const updateRevenueStream = useCallback((id: string, patch: Partial<RevenueStream>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      revenueStreams: prev.revenueStreams.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
    showToast('Revenue stream updated.');
  }, [showToast]);

  const deleteRevenueStream = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      revenueStreams: prev.revenueStreams.filter((r) => r.id !== id),
    }));
    showToast('Revenue stream deleted.');
  }, [showToast]);

  const addExpense = useCallback((item: Omit<ExpenseEntry, 'id'>): ExpenseEntry => {
    const now = new Date().toISOString();
    const created: ExpenseEntry = { ...item, id: makeId('exp') };
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      expenses: [created, ...prev.expenses],
      activity: prependActivity(prev.activity, 'Recorded expense', 'Business Dev', `${item.label} · KES ${item.amount}`),
    }));
    showToast('Expense logged.');
    return created;
  }, [showToast]);

  const updateExpense = useCallback((id: string, patch: Partial<ExpenseEntry>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    showToast('Expense updated.');
  }, [showToast]);

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    showToast('Expense deleted.');
  }, [showToast]);

  // Community & Experiments
  const addExperiment = useCallback((item: Omit<GrowthExperiment, 'id'>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      experiments: [{ ...item, id: makeId('gexp') }, ...prev.experiments],
      activity: prependActivity(prev.activity, 'Added experiment', 'Community', item.title),
    }));
    showToast('Growth experiment created.');
  }, [showToast]);

  const updateExperiment = useCallback((id: string, patch: Partial<GrowthExperiment>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      experiments: prev.experiments.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    showToast('Experiment updated.');
  }, [showToast]);

  const deleteExperiment = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      experiments: prev.experiments.filter((e) => e.id !== id),
    }));
    showToast('Experiment deleted.');
  }, [showToast]);

  const addReferral = useCallback((item: Omit<ReferralProgramItem, 'id'>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      referrals: [{ ...item, id: makeId('ref') }, ...prev.referrals],
      activity: prependActivity(prev.activity, 'Added program', 'Community', item.name),
    }));
    showToast('Community program added.');
  }, [showToast]);

  const updateReferral = useCallback((id: string, patch: Partial<ReferralProgramItem>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      referrals: prev.referrals.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
    showToast('Program updated.');
  }, [showToast]);

  const deleteReferral = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      referrals: prev.referrals.filter((r) => r.id !== id),
    }));
    showToast('Program deleted.');
  }, [showToast]);

  const updateTargets90d = useCallback((patch: Partial<NinetyDayTargets>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      targets90d: { ...prev.targets90d, ...patch },
    }));
    showToast('90-day targets updated.');
  }, [showToast]);

  // Metrics & Targets
  const addMetricSnapshot = useCallback((item: Omit<MetricSnapshot, 'id' | 'createdAt'>) => {
    const now = new Date().toISOString();
    const created: MetricSnapshot = { ...item, id: makeId('met'), createdAt: now };
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      metrics: [...prev.metrics, created].sort((a, b) => a.date.localeCompare(b.date)),
      activity: prependActivity(
        prev.activity,
        'Recorded metrics',
        'Analytics',
        `${created.date} · IG ${created.instagramFollowers} · TikTok ${created.tiktokFollowers} · Reg ${created.appRegistrations}`
      ),
    }));
    showToast('Metrics snapshot saved.');
  }, [showToast]);

  const updateMetricSnapshot = useCallback((id: string, patch: Partial<MetricSnapshot>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      metrics: prev.metrics.map((m) => (m.id === id ? { ...m, ...patch } : m)).sort((a, b) => a.date.localeCompare(b.date)),
      activity: prependActivity(prev.activity, 'Updated metrics', 'Analytics', patch.date ?? 'Entry edited'),
    }));
    showToast('Metrics updated.');
  }, [showToast]);

  const deleteMetricSnapshot = useCallback((id: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (prev.metrics.length <= 1) return prev;
      return {
        ...prev,
        lastUpdated: now,
        metrics: prev.metrics.filter((m) => m.id !== id),
      };
    });
    showToast('Metric entry deleted.');
  }, [showToast]);

  const updateTargets = useCallback((targets: ChannelTargets) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      targets,
      activity: prependActivity(prev.activity, 'Updated targets', 'Analytics', `IG ${targets.instagram} · TikTok ${targets.tiktok} · X ${targets.x} · Reg ${targets.registrations}`),
    }));
    showToast('Targets saved.');
  }, [showToast]);

  // Strategy
  const updateStrategy = useCallback((strategy: StrategyData) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      strategy: { ...strategy, updatedAt: now },
      activity: prependActivity(prev.activity, 'Updated strategy', 'Strategy', 'Company strategy or roadmap saved'),
    }));
    showToast('Strategy saved.');
  }, [showToast]);

  // Notes, Decisions, Links, Reviews
  const addNote = useCallback((item: Omit<FounderNote, 'id' | 'createdAt' | 'updatedAt'>): FounderNote => {
    const now = new Date().toISOString();
    const created: FounderNote = { ...item, id: makeId('nte'), createdAt: now, updatedAt: now };
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      notes: [created, ...prev.notes],
      activity: prependActivity(prev.activity, 'Added note', 'Founder Workspace', created.title),
    }));
    showToast('Note saved.');
    return created;
  }, [showToast]);

  const updateNote = useCallback((id: string, patch: Partial<FounderNote>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)),
    }));
    showToast('Note updated.');
  }, [showToast]);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    showToast('Note deleted.');
  }, [showToast]);

  const convertNoteToTask = useCallback((noteId: string): TaskItem | null => {
    const now = new Date().toISOString();
    let createdTask: TaskItem | null = null;
    setState((prev) => {
      const note = prev.notes.find((n) => n.id === noteId);
      if (!note) return prev;
      const task: TaskItem = {
        id: makeId('tsk'),
        title: note.title,
        description: note.body,
        status: 'Not started',
        priority: 'Medium',
        dueDate: getTodayISO(),
        owner: 'Founder',
        estimatedEffort: '30 mins',
        dependencies: [],
        completionCriteria: 'Action note resolved and documented.',
        campaignId: '',
        featureId: '',
        contentId: '',
        partnerId: '',
        project: note.category,
        subtasks: [],
        attachments: note.attachments,
        notes: note.body,
        completedAt: '',
        createdAt: now,
        updatedAt: now,
      };
      createdTask = task;
      return {
        ...prev,
        lastUpdated: now,
        tasks: [task, ...prev.tasks],
        activity: prependActivity(prev.activity, 'Converted note to task', 'Founder → Tasks', note.title),
      };
    });
    showToast('Note converted to task.');
    return createdTask;
  }, [showToast]);

  const convertNoteToContent = useCallback((noteId: string): ContentItem | null => {
    const now = new Date().toISOString();
    let createdItem: ContentItem | null = null;
    setState((prev) => {
      const note = prev.notes.find((n) => n.id === noteId);
      if (!note) return prev;
      const item: ContentItem = {
        id: makeId('cnt'),
        title: note.title,
        platform: 'Instagram',
        format: 'Post',
        category: 'Discovery',
        status: 'Idea',
        approvalStatus: 'Pending',
        priority: 'Medium',
        hook: note.body.slice(0, 140),
        script: '',
        supportingLine: '',
        caption: '',
        hashtags: '#Radaa #Nairobi',
        creativeDirection: '',
        visualNotes: '',
        callToAction: '',
        assetRef: '',
        attachments: note.attachments,
        plannedDate: '',
        publishedDate: '',
        campaignId: prev.campaigns[0]?.id ?? '',
        notes: note.body,
        performance: { reach: 0, impressions: 0, engagement: 0, shares: 0, saves: 0, linkClicks: 0 },
        createdAt: now,
        updatedAt: now,
      };
      createdItem = item;
      return {
        ...prev,
        lastUpdated: now,
        content: [item, ...prev.content],
        activity: prependActivity(prev.activity, 'Sent note to Content Studio', 'Founder → Content', note.title),
      };
    });
    showToast('Note added to Content Studio.');
    return createdItem;
  }, [showToast]);

  const addDecision = useCallback((item: Omit<DecisionLogItem, 'id'>): DecisionLogItem => {
    const now = new Date().toISOString();
    const created: DecisionLogItem = { ...item, id: makeId('dec') };
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      decisions: [created, ...prev.decisions],
      activity: prependActivity(prev.activity, 'Logged decision', 'Founder Workspace', item.title),
    }));
    showToast('Decision logged.');
    return created;
  }, [showToast]);

  const updateDecision = useCallback((id: string, patch: Partial<DecisionLogItem>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      decisions: prev.decisions.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
    showToast('Decision updated.');
  }, [showToast]);

  const deleteDecision = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      decisions: prev.decisions.filter((d) => d.id !== id),
    }));
    showToast('Decision deleted.');
  }, [showToast]);

  const addLink = useCallback((item: Omit<ImportantLink, 'id'>) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      links: [{ ...item, id: makeId('lnk') }, ...prev.links],
    }));
    showToast('Link saved.');
  }, [showToast]);

  const deleteLink = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      links: prev.links.filter((l) => l.id !== id),
    }));
    showToast('Link removed.');
  }, [showToast]);

  const addReview = useCallback((item: Omit<PeriodicReview, 'id' | 'createdAt'>): PeriodicReview => {
    const now = new Date().toISOString();
    const created: PeriodicReview = { ...item, id: makeId('revw'), createdAt: now };
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      reviews: [created, ...prev.reviews],
      activity: prependActivity(prev.activity, `Logged ${item.periodType} review`, 'Founder Workspace', item.periodLabel),
    }));
    showToast('Review saved.');
    return created;
  }, [showToast]);

  const deleteReview = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      reviews: prev.reviews.filter((r) => r.id !== id),
    }));
    showToast('Review deleted.');
  }, [showToast]);

  const updateChannelPlan = useCallback((id: string, patch: Partial<ChannelPlan>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      channelPlans: (prev.channelPlans ?? []).map((cp) => (cp.id === id ? { ...cp, ...patch, updatedAt: now } : cp)),
    }));
    showToast('Channel plan updated.');
  }, [showToast]);

  const updateFounderRoutine = useCallback((patch: Partial<FounderRoutine>, silent = false) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const current: FounderRoutine = prev.founderRoutine ?? {
        todayDate: getTodayISO(),
        topThreePriorities: ['', '', ''],
        quickBlockers: '',
        dailyNotes: '',
        weeklyChecklist: [],
        monthlyChecklist: [],
        updatedAt: now,
      };
      return {
        ...prev,
        lastUpdated: now,
        founderRoutine: { ...current, ...patch, updatedAt: now },
      };
    });
    if (!silent) {
      showToast('Founder cadence updated.');
    }
  }, [showToast]);

  const updateBrand = useCallback((patch: Partial<BrandConfig>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      lastUpdated: now,
      brand: { ...prev.brand, ...patch },
      activity: prependActivity(prev.activity, 'Updated settings', 'Settings', 'Workspace configuration saved'),
    }));
    showToast('Settings saved.');
  }, [showToast]);

  const importBackupJson = useCallback((text: string): { ok: boolean; error?: string } => {
    const result = parseImportedJson(text);
    if (!result.state) {
      showToast(result.error ?? 'Import failed.', 'error');
      return { ok: false, error: result.error };
    }
    setState({
      ...result.state,
      lastUpdated: new Date().toISOString(),
      activity: prependActivity(result.state.activity, 'Imported backup', 'Settings', 'Workspace restored from JSON'),
    });
    if (Array.isArray(result.mediaEntries) && result.mediaEntries.length > 0) {
      void importMediaFromEntries(result.mediaEntries).then((count) => {
        showToast(`Backup imported (${count} image/file attachment${count === 1 ? '' : 's'} restored).`);
      });
    } else {
      showToast('Backup imported successfully.');
    }
    return { ok: true };
  }, [showToast]);

  const resetToStarterData = useCallback(() => {
    const starter = createStarterState();
    setState({
      ...starter,
      lastUpdated: new Date().toISOString(),
      activity: prependActivity(starter.activity, 'Reset workspace', 'Settings', 'Restored starter data'),
    });
    showToast('Workspace reset to starter data.');
  }, [showToast]);

  const value = useMemo<GrowthContextValue>(
    () => ({
      state,
      activeSection,
      navigate,
      goBack,
      canGoBack,
      storageStatus,
      toast,
      showToast,
      dismissToast,
      quickCreate,
      openQuickCreate,
      clearQuickCreate,
      latestMetrics,
      analyticsLive,
      addBanner,
      updateBanner,
      deleteBanner,
      moveBanner,
      resetBannersToDefault,
      addContent,
      updateContent,
      updateContentStatus,
      moveContentStage,
      moveContentWorkflowStage,
      duplicateContentForPlatform,
      deleteContent,
      convertContentToTask,
      contentHqTab,
      setContentHqTab,
      openContentHqTab,
      addStorySequence,
      updateStorySequence,
      deleteStorySequence,
      moveStoryFrame,
      addVenue,
      updateVenue,
      deleteVenue,
      addCampaign,
      updateCampaign,
      deleteCampaign,
      addProject,
      updateProject,
      toggleProjectMilestone,
      deleteProject,
      addTask,
      updateTask,
      toggleTaskComplete,
      toggleSubtask,
      deleteTask,
      addPartnership,
      updatePartnership,
      addPartnerHistory,
      deletePartnership,
      addFeature,
      updateFeature,
      deleteFeature,
      addBug,
      updateBug,
      deleteBug,
      addFeedback,
      updateFeedback,
      deleteFeedback,
      addRelease,
      updateRelease,
      deleteRelease,
      addRevenueStream,
      updateRevenueStream,
      deleteRevenueStream,
      addExpense,
      updateExpense,
      deleteExpense,
      addExperiment,
      updateExperiment,
      deleteExperiment,
      addReferral,
      updateReferral,
      deleteReferral,
      updateTargets90d,
      addMetricSnapshot,
      updateMetricSnapshot,
      deleteMetricSnapshot,
      updateTargets,
      updateStrategy,
      addNote,
      updateNote,
      deleteNote,
      convertNoteToTask,
      convertNoteToContent,
      addDecision,
      updateDecision,
      deleteDecision,
      addLink,
      deleteLink,
      addReview,
      deleteReview,
      updateChannelPlan,
      updateFounderRoutine,
      updateBrand,
      importBackupJson,
      resetToStarterData,
    }),
    [
      state,
      activeSection,
      navigate,
      goBack,
      canGoBack,
      storageStatus,
      toast,
      showToast,
      dismissToast,
      quickCreate,
      openQuickCreate,
      clearQuickCreate,
      latestMetrics,
      analyticsLive,
      addBanner,
      updateBanner,
      deleteBanner,
      moveBanner,
      resetBannersToDefault,
      addContent,
      updateContent,
      updateContentStatus,
      moveContentStage,
      moveContentWorkflowStage,
      duplicateContentForPlatform,
      deleteContent,
      convertContentToTask,
      contentHqTab,
      setContentHqTab,
      openContentHqTab,
      addStorySequence,
      updateStorySequence,
      deleteStorySequence,
      moveStoryFrame,
      addVenue,
      updateVenue,
      deleteVenue,
      addCampaign,
      updateCampaign,
      deleteCampaign,
      addProject,
      updateProject,
      toggleProjectMilestone,
      deleteProject,
      addTask,
      updateTask,
      toggleTaskComplete,
      toggleSubtask,
      deleteTask,
      addPartnership,
      updatePartnership,
      addPartnerHistory,
      deletePartnership,
      addFeature,
      updateFeature,
      deleteFeature,
      addBug,
      updateBug,
      deleteBug,
      addFeedback,
      updateFeedback,
      deleteFeedback,
      addRelease,
      updateRelease,
      deleteRelease,
      addRevenueStream,
      updateRevenueStream,
      deleteRevenueStream,
      addExpense,
      updateExpense,
      deleteExpense,
      addExperiment,
      updateExperiment,
      deleteExperiment,
      addReferral,
      updateReferral,
      deleteReferral,
      updateTargets90d,
      addMetricSnapshot,
      updateMetricSnapshot,
      deleteMetricSnapshot,
      updateTargets,
      updateStrategy,
      addNote,
      updateNote,
      deleteNote,
      convertNoteToTask,
      convertNoteToContent,
      addDecision,
      updateDecision,
      deleteDecision,
      addLink,
      deleteLink,
      addReview,
      deleteReview,
      updateChannelPlan,
      updateFounderRoutine,
      updateBrand,
      importBackupJson,
      resetToStarterData,
    ]
  );

  return <GrowthContext.Provider value={value}>{children}</GrowthContext.Provider>;
}

export function useGrowth(): GrowthContextValue {
  const ctx = useContext(GrowthContext);
  if (!ctx) throw new Error('useGrowth must be used within GrowthProvider');
  return ctx;
}
