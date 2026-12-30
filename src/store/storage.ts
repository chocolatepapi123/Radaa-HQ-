import {
  CONTENT_OBJECTIVES,
  EDITORIAL_SERIES_LIST,
  PRODUCTION_STAGES,
  RADAA_LISTING_STATUSES,
  resolveContentStage,
  starterCandidateVenues,
  starterSpotsEditorialContent,
  VENUE_VERIFICATION_STATUSES,
} from '../data/contentHqSeeds';
import { CONTENT_ENRICHMENT } from '../data/executionSeeds';
import { createStarterState, CURRENT_SCHEMA_VERSION, DEFAULT_DASHBOARD_ORDER } from '../data/seedData';
import {
  createStarterStorySequences,
  RECURRING_SERIES_LIST,
  resolveWorkflowStage,
  STORY_FORMATS,
  STORY_PLATFORM_TARGETS,
  STORY_STATUSES,
  WORKFLOW_STAGES,
} from '../data/weeklySocialSeeds';
import type {
  ActivityEntry,
  AppState,
  AttachmentRef,
  BrandConfig,
  Campaign,
  ChannelPlan,
  ChannelTargets,
  ContentItem,
  ContentObjective,
  ContentShow,
  DashboardBanner,
  DashboardBannerStatus,
  DecisionLogItem,
  EditorialSeries,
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
  RadaaListingStatus,
  RecurringSeries,
  ReferralProgramItem,
  RevenueStream,
  StoryFormat,
  StoryFrame,
  StoryPlatformTarget,
  StorySequence,
  StoryStatus,
  StrategicObjective,
  StrategyData,
  TaskItem,
  UserFeedback,
  VenueRecord,
  VenueVerificationStatus,
  WorkflowStage,
} from '../types/growth';
import { exportMediaAsEntries } from './mediaVault';

export const STORAGE_KEY = 'radaa_growth_hq_state_v1';

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '' && Number.isFinite(Number(val))) return Number(val);
  return fallback;
}

function asStringArray(val: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(val)) return fallback;
  return val.filter((item): item is string => typeof item === 'string');
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizeAttachments(raw: unknown): AttachmentRef[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const cleaned: AttachmentRef[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!isObject(item)) continue;
    const id = asString(item.id).trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    cleaned.push({
      id,
      name: asString(item.name, 'attachment'),
      mimeType: asString(item.mimeType, 'application/octet-stream'),
      size: Math.max(0, asNumber(item.size, 0)),
      width: item.width !== undefined ? Math.max(0, asNumber(item.width, 0)) : undefined,
      height: item.height !== undefined ? Math.max(0, asNumber(item.height, 0)) : undefined,
      createdAt: asString(item.createdAt, new Date().toISOString()),
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function ensureUniqueIds<T extends { id: string }>(
  items: T[],
  getLabel?: (item: T) => string
): T[] {
  const seenIds = new Set<string>();
  const seenLabelsById = new Map<string, string>();
  const result: T[] = [];

  for (const item of items) {
    const baseId = item.id || 'item';
    const label = getLabel ? getLabel(item).trim().toLowerCase() : '';

    if (!seenIds.has(baseId)) {
      seenIds.add(baseId);
      if (label) seenLabelsById.set(baseId, label);
      result.push(item);
      continue;
    }

    if (label && seenLabelsById.get(baseId) === label) {
      continue;
    }

    let suffix = 2;
    let candidate = `${baseId}_v${suffix}`;
    while (seenIds.has(candidate)) {
      suffix += 1;
      candidate = `${baseId}_v${suffix}`;
    }
    seenIds.add(candidate);
    if (label) seenLabelsById.set(candidate, label);
    result.push({ ...item, id: candidate });
  }

  return result;
}

const VALID_PLATFORMS = new Set([
  'Instagram',
  'TikTok',
  'Facebook',
  'WhatsApp',
  'YouTube',
  'X',
  'Google Search',
  'Other',
]);
const VALID_CONTENT_SHOWS = new Set<ContentShow>([
  "What's the Move?",
  'The Group Chat',
  'Radaa Finds',
  'Outside with Radaa',
  'Make a Plan',
  'General',
]);
const VALID_CONTENT_STATUS = new Set(['Idea', 'Draft', 'Ready', 'Scheduled', 'Published']);
const VALID_PRODUCTION_STAGE = new Set<string>(PRODUCTION_STAGES);
const VALID_WORKFLOW_STAGE = new Set<string>(WORKFLOW_STAGES);
const VALID_RECURRING_SERIES = new Set<string>(RECURRING_SERIES_LIST);
const VALID_STORY_PLATFORM = new Set<string>(STORY_PLATFORM_TARGETS);
const VALID_STORY_FORMAT = new Set<string>(STORY_FORMATS);
const VALID_STORY_STATUS = new Set<string>(STORY_STATUSES);
const VALID_CONTENT_OBJECTIVE = new Set<string>(CONTENT_OBJECTIVES);
const VALID_EDITORIAL_SERIES = new Set<string>(EDITORIAL_SERIES_LIST);
const VALID_VERIFICATION_STATUS = new Set<string>(VENUE_VERIFICATION_STATUSES);
const VALID_LISTING_STATUS = new Set<string>(RADAA_LISTING_STATUSES);
const VALID_APPROVAL_STATUS = new Set(['Pending', 'Approved', 'Changes needed']);
const VALID_CONTENT_CATEGORY = new Set([
  'Discovery',
  'Social/community',
  'Product education',
  'Promotional',
  'Partnerships',
  'Founder-led',
]);
const VALID_PRIORITY = new Set(['High', 'Medium', 'Low']);
const VALID_CAMPAIGN_STATUS = new Set(['Planned', 'Active', 'Paused', 'Completed', 'Archived']);
const VALID_PROJECT_STATUS = new Set(['Not started', 'In progress', 'Blocked', 'Completed', 'Cancelled', 'Archived']);
const VALID_TASK_STATUS = new Set(['Not started', 'In progress', 'Blocked', 'Completed', 'Cancelled']);

function normalizeTaskStatus(raw: string): TaskItem['status'] {
  if (raw === 'Open') return 'Not started';
  return (VALID_TASK_STATUS.has(raw) ? raw : 'Not started') as TaskItem['status'];
}

function normalizeProjectStatus(raw: string): Project['status'] {
  if (raw === 'Planned') return 'Not started';
  if (raw === 'Active') return 'In progress';
  if (raw === 'Paused') return 'Blocked';
  return (VALID_PROJECT_STATUS.has(raw) ? raw : 'Not started') as Project['status'];
}

function mergeMissingById<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  getKey: (item: T) => string
): T[] {
  const existingIds = new Set(existing.map((item) => item.id));
  const existingKeys = new Set(existing.map((item) => getKey(item).trim().toLowerCase()));
  const additions = incoming.filter(
    (item) => !existingIds.has(item.id) && !existingKeys.has(getKey(item).trim().toLowerCase())
  );
  return additions.length > 0 ? [...existing, ...additions] : existing;
}

const VALID_PARTNER_STAGE = new Set([
  'Prospect',
  'Researching',
  'Contacted',
  'Conversation started',
  'Negotiating',
  'Confirmed',
  'Declined',
  'Archived',
]);
const VALID_NOTE_CATEGORY = new Set([
  'Marketing idea',
  'Product growth',
  'Campaign concept',
  'Partnership',
  'Event concept',
  'Experiment',
  'Meeting note',
  'Strategy note',
  'Strategic question',
  'Lesson learned',
  'Parking lot',
  'Founder note',
]);
const VALID_AREAS = new Set([
  'Discovery',
  'Social',
  'Events',
  'Spots',
  'Movies',
  'Radas',
  'Outings',
  'Groups',
  'Chat',
  'Dates',
  'Vault',
  'Business',
  'Experiences',
]);
const VALID_FEATURE_STAGES = new Set(['Backlog', 'Scoping', 'In development', 'Testing', 'Released']);
const VALID_BUG_SEV = new Set(['Critical', 'High', 'Medium', 'Low']);
const VALID_RELEASE_STATUS = new Set(['Planned', 'In progress', 'Testing', 'Released']);

const VALID_SECTIONS_SET = new Set<NavSection>([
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
]);

const VALID_BANNER_STATUS = new Set<DashboardBannerStatus>(['active', 'hidden', 'archived']);

function sanitizeDashboardBanners(raw: unknown, fallback: DashboardBanner[]): DashboardBanner[] {
  if (!Array.isArray(raw)) return fallback;
  return ensureUniqueIds(
    raw
      .filter(isObject)
      .map((b, idx) => {
        const dest = asString(b.destinationSection, 'campaigns') as NavSection;
        const statusRaw = asString(b.status, 'active') as DashboardBannerStatus;
        const builtInKey =
          b.builtInImageKey === 'sprint' || b.builtInImageKey === 'underground'
            ? b.builtInImageKey
            : undefined;
        const imgAttId = asString(b.imageAttachmentId).trim();
        return {
          id: asString(b.id, `bnr_${idx + 1}`),
          title: asString(b.title, 'Featured Card'),
          subtitle: asString(b.subtitle),
          meta: asString(b.meta),
          ctaLabel: asString(b.ctaLabel, 'Open'),
          destinationSection: VALID_SECTIONS_SET.has(dest) ? dest : 'campaigns',
          status: VALID_BANNER_STATUS.has(statusRaw) ? statusRaw : 'active',
          builtInImageKey: imgAttId ? undefined : builtInKey,
          imageAttachmentId: imgAttId || undefined,
          updatedAt: asString(b.updatedAt, new Date().toISOString()),
        };
      }),
    (b) => b.title
  );
}

function sanitizeBrand(raw: unknown, fallback: BrandConfig): BrandConfig {
  if (!isObject(raw)) return fallback;
  const accentColor = /^#[0-9A-Fa-f]{6}$/.test(asString(raw.accentColor))
    ? asString(raw.accentColor).toUpperCase()
    : fallback.accentColor;
  const order = asStringArray(raw.dashboardOrder, []);
  let mergedOrder: string[] = fallback.dashboardOrder;
  if (order.length > 0) {
    mergedOrder = [...order];
    if (!mergedOrder.includes('analyticsPreview')) {
      const prioIdx = mergedOrder.indexOf('priorities');
      if (prioIdx >= 0) {
        mergedOrder.splice(prioIdx + 1, 0, 'analyticsPreview');
      } else {
        mergedOrder.unshift('analyticsPreview');
      }
    }
    const missing = DEFAULT_DASHBOARD_ORDER.filter((id) => !mergedOrder.includes(id));
    mergedOrder = [...mergedOrder, ...missing];
  }

  return {
    founderName: asString(raw.founderName, fallback.founderName),
    brandName: asString(raw.brandName, fallback.brandName),
    tagline: asString(raw.tagline, fallback.tagline),
    logoDataUrl:
      typeof raw.logoDataUrl === 'string' && raw.logoDataUrl.startsWith('data:image/')
        ? raw.logoDataUrl
        : null,
    accentColor,
    accentHover: /^#[0-9A-Fa-f]{6}$/.test(asString(raw.accentHover))
      ? asString(raw.accentHover).toUpperCase()
      : fallback.accentHover,
    accentSoft: /^#[0-9A-Fa-f]{6}$/.test(asString(raw.accentSoft))
      ? asString(raw.accentSoft).toUpperCase()
      : fallback.accentSoft,
    accentBorder: /^#[0-9A-Fa-f]{6}$/.test(asString(raw.accentBorder))
      ? asString(raw.accentBorder).toUpperCase()
      : fallback.accentBorder,
    extractedPalette: Array.isArray(raw.extractedPalette)
      ? raw.extractedPalette.filter((c): c is string => typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c))
      : fallback.extractedPalette,
    dashboardOrder: mergedOrder,
    hiddenWidgets: asStringArray(raw.hiddenWidgets, []),
  };
}

function sanitizeTargets(raw: unknown, fallback: ChannelTargets): ChannelTargets {
  if (!isObject(raw)) return fallback;
  return {
    instagram: Math.max(1, asNumber(raw.instagram, fallback.instagram)),
    tiktok: Math.max(1, asNumber(raw.tiktok, fallback.tiktok)),
    x: Math.max(1, asNumber(raw.x, fallback.x)),
    registrations: Math.max(1, asNumber(raw.registrations, fallback.registrations)),
  };
}

function sanitizeTargets90d(raw: unknown, fallback: NinetyDayTargets): NinetyDayTargets {
  if (!isObject(raw)) return fallback;
  return {
    instagram: Math.max(1, asNumber(raw.instagram, fallback.instagram)),
    tiktok: Math.max(1, asNumber(raw.tiktok, fallback.tiktok)),
    registrations: Math.max(1, asNumber(raw.registrations, fallback.registrations)),
    mau: Math.max(1, asNumber(raw.mau, fallback.mau)),
    venueRelationships: Math.max(1, asNumber(raw.venueRelationships, fallback.venueRelationships)),
    currentMau: Math.max(0, asNumber(raw.currentMau, fallback.currentMau)),
    currentVenueRelationships: Math.max(0, asNumber(raw.currentVenueRelationships, fallback.currentVenueRelationships)),
    firstMeaningfulActions:
      raw.firstMeaningfulActions !== undefined ? Math.max(0, asNumber(raw.firstMeaningfulActions)) : fallback.firstMeaningfulActions,
    returning7d: raw.returning7d !== undefined ? Math.max(0, asNumber(raw.returning7d)) : fallback.returning7d,
    returning30d: raw.returning30d !== undefined ? Math.max(0, asNumber(raw.returning30d)) : fallback.returning30d,
    freshEventsCount:
      raw.freshEventsCount !== undefined ? Math.max(0, asNumber(raw.freshEventsCount)) : fallback.freshEventsCount,
    activeSpotsCount:
      raw.activeSpotsCount !== undefined ? Math.max(0, asNumber(raw.activeSpotsCount)) : fallback.activeSpotsCount,
    radasCreated: raw.radasCreated !== undefined ? Math.max(0, asNumber(raw.radasCreated)) : fallback.radasCreated,
    outingsCreated: raw.outingsCreated !== undefined ? Math.max(0, asNumber(raw.outingsCreated)) : fallback.outingsCreated,
    referralsCount: raw.referralsCount !== undefined ? Math.max(0, asNumber(raw.referralsCount)) : fallback.referralsCount,
    trafficSourcesNote: asString(raw.trafficSourcesNote, fallback.trafficSourcesNote ?? ''),
  };
}

const VALID_OBJECTIVE_STATUS = new Set([
  'Not started',
  'In progress',
  'Blocked',
  'Completed',
  'Cancelled',
  'On track',
  'At risk',
  'Planned',
  'Achieved',
]);

function sanitizeObjectives(raw: unknown, fallback: StrategicObjective[]): StrategicObjective[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((o, idx) => {
    const st = asString(o.status, 'Not started');
    return {
      id: asString(o.id, `obj_${idx + 1}`),
      objective: asString(o.objective, 'Strategic objective'),
      timeframe: asString(o.timeframe),
      baseline: asString(o.baseline),
      keyResults: asStringArray(o.keyResults, []),
      target: asString(o.target, ''),
      progress: Math.max(0, Math.min(100, asNumber(o.progress, 0))),
      owner: asString(o.owner, 'Founder'),
      deadline: asString(o.deadline, ''),
      status: (VALID_OBJECTIVE_STATUS.has(st) ? st : 'Not started') as StrategicObjective['status'],
      initiativeIds: asStringArray(o.initiativeIds, []),
      projectIds: asStringArray(o.projectIds, []),
      campaignIds: asStringArray(o.campaignIds, []),
    };
  });
}

function sanitizeStrategy(raw: unknown, fallback: StrategyData): StrategyData {
  if (!isObject(raw)) return fallback;
  const pillars = Array.isArray(raw.pillars)
    ? raw.pillars.filter(isObject).map((p, idx) => ({
        id: asString(p.id, `pil_${idx + 1}`),
        number: asString(p.number, String(idx + 1).padStart(2, '0')),
        name: asString(p.name, 'Pillar'),
        summary: asString(p.summary, ''),
        focusNote: asString(p.focusNote, ''),
      }))
    : fallback.pillars;

  const phases = Array.isArray(raw.phases)
    ? raw.phases.filter(isObject).map((ph, idx) => {
        const s = asString(ph.status, 'Planned');
        return {
          id: asString(ph.id, `phs_${idx + 1}`),
          phase: asString(ph.phase, `Phase ${idx + 1}`),
          region: asString(ph.region, ''),
          status: (['Current', 'Planned', 'Future', 'Completed'].includes(s) ? s : 'Planned') as StrategyData['phases'][number]['status'],
          description: asString(ph.description, ''),
          milestones: asStringArray(ph.milestones, []),
        };
      })
    : fallback.phases;

  const fiveYearRoadmap =
    Array.isArray(raw.fiveYearRoadmap) && raw.fiveYearRoadmap.length > 0
      ? raw.fiveYearRoadmap.filter(isObject).map((yr, idx) => {
          const s = asString(yr.status, 'Planned');
          const pri = asString(yr.priority, 'Medium');
          return {
            id: asString(yr.id, `yr_${idx + 1}`),
            year: asString(yr.year, String(2026 + idx)),
            title: asString(yr.title, ''),
            objective: asString(yr.objective, ''),
            description: asString(yr.description, ''),
            category: asString(yr.category, 'Roadmap'),
            timeframe: asString(yr.timeframe, ''),
            priority: (VALID_PRIORITY.has(pri) ? pri : 'Medium') as StrategyData['risks'][number]['severity'],
            relatedProjects: asStringArray(yr.relatedProjects, []),
            relatedCampaigns: asStringArray(yr.relatedCampaigns, []),
            notes: asString(yr.notes, ''),
            archived: Boolean(yr.archived),
            status: (['Current', 'Planned', 'Future', 'Completed'].includes(s) ? s : 'Planned') as StrategyData['fiveYearRoadmap'][number]['status'],
            progress: Math.max(0, Math.min(100, asNumber(yr.progress, 0))),
            milestones: asStringArray(yr.milestones, []),
          };
        })
      : fallback.fiveYearRoadmap;

  const risks = Array.isArray(raw.risks)
    ? raw.risks.filter(isObject).map((r, idx) => {
        const sev = asString(r.severity, 'Medium');
        const st = asString(r.status, 'Open');
        return {
          id: asString(r.id, `rsk_${idx + 1}`),
          title: asString(r.title, 'Risk'),
          severity: (VALID_PRIORITY.has(sev) ? sev : 'Medium') as StrategyData['risks'][number]['severity'],
          mitigation: asString(r.mitigation, ''),
          status: (['Open', 'Monitoring', 'Mitigated'].includes(st) ? st : 'Open') as StrategyData['risks'][number]['status'],
        };
      })
    : fallback.risks;

  const initiatives = Array.isArray(raw.initiatives)
    ? raw.initiatives.filter(isObject).map((i, idx) => {
        const st = asString(i.stage, 'Concept');
        const fallbackIni = fallback.initiatives.find((fi) => fi.id === asString(i.id));
        return {
          id: asString(i.id, `ini_${idx + 1}`),
          name: asString(i.name, 'Initiative'),
          category: asString(i.category, 'Growth'),
          stage: (['Concept', 'Scoping', 'Planning', 'Active', 'Complete'].includes(st) ? st : 'Concept') as StrategyData['initiatives'][number]['stage'],
          horizon: asString(i.horizon, ''),
          description: asString(i.description, ''),
          budget: Math.max(0, asNumber(i.budget, fallbackIni?.budget ?? 0)),
          timeline: asString(i.timeline, fallbackIni?.timeline ?? asString(i.horizon, '')),
          partnerIds: Array.isArray(i.partnerIds) ? asStringArray(i.partnerIds) : (fallbackIni?.partnerIds ?? []),
          campaignIds: Array.isArray(i.campaignIds) ? asStringArray(i.campaignIds) : (fallbackIni?.campaignIds ?? []),
          objectiveIds: Array.isArray(i.objectiveIds) ? asStringArray(i.objectiveIds) : (fallbackIni?.objectiveIds ?? []),
        };
      })
    : fallback.initiatives;

  const objectives = ensureUniqueIds(
    sanitizeObjectives(raw.objectives, fallback.objectives ?? []),
    (o) => o.objective
  );

  const coreValues = Array.isArray(raw.coreValues) ? asStringArray(raw.coreValues) : fallback.coreValues;
  const strategicPriorities = Array.isArray(raw.strategicPriorities)
    ? asStringArray(raw.strategicPriorities)
    : fallback.strategicPriorities;

  return {
    vision: asString(raw.vision, fallback.vision),
    mission: asString(raw.mission, fallback.mission),
    positioning: asString(raw.positioning, fallback.positioning),
    coreValues: coreValues && coreValues.length > 0 ? coreValues : fallback.coreValues,
    brandIdentity: asString(raw.brandIdentity, fallback.brandIdentity ?? ''),
    longTermAmbition: asString(raw.longTermAmbition, fallback.longTermAmbition ?? ''),
    strategicPriorities: strategicPriorities && strategicPriorities.length > 0 ? strategicPriorities : fallback.strategicPriorities,
    pillars,
    phases,
    fiveYearRoadmap,
    objectives,
    risks,
    initiatives,
    updatedAt: asString(raw.updatedAt, fallback.updatedAt),
  };
}

function sanitizeProjects(raw: unknown): Project[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((p) => asString(p.name).trim().length > 0)
    .map((p, idx) => {
      const pri = asString(p.priority, 'Medium');
      const st = asString(p.status, 'Planned');
      const milestones = Array.isArray(p.milestones)
        ? p.milestones
            .filter(isObject)
            .map((m, mIdx) => ({
              id: asString(m.id, `pm_${idx}_${mIdx}`),
              title: asString(m.title),
              dueDate: asString(m.dueDate),
              done: Boolean(m.done),
            }))
            .filter((m) => m.title.trim().length > 0)
        : [];
      return {
        id: asString(p.id, `proj_imp_${idx}`),
        name: asString(p.name),
        description: asString(p.description),
        objective: asString(p.objective),
        department: asString(p.department, 'Operations'),
        owner: asString(p.owner, 'Founder'),
        dependencies: asStringArray(p.dependencies, []),
        priority: (VALID_PRIORITY.has(pri) ? pri : 'Medium') as Project['priority'],
        startDate: asString(p.startDate),
        endDate: asString(p.endDate),
        status: normalizeProjectStatus(st),
        progress: Math.max(0, Math.min(100, asNumber(p.progress, 0))),
        budget: Math.max(0, asNumber(p.budget, 0)),
        campaignIds: asStringArray(p.campaignIds, []),
        partnerIds: asStringArray(p.partnerIds, []),
        objectiveId: asString(p.objectiveId),
        initiativeId: asString(p.initiativeId),
        milestones,
        attachments: sanitizeAttachments(p.attachments),
        notes: asString(p.notes),
        archived: Boolean(p.archived),
        createdAt: asString(p.createdAt, new Date().toISOString()),
        updatedAt: asString(p.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeVenues(raw: unknown): VenueRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((v) => asString(v.name).trim().length > 0)
    .map((v, idx) => {
      const ver = asString(v.verificationStatus, 'Not researched');
      const lst = asString(v.radaaListingStatus, 'Unknown');
      return {
        id: asString(v.id, `ven_imp_${idx}`),
        name: asString(v.name).trim(),
        neighbourhood: asString(v.neighbourhood),
        category: asString(v.category),
        address: asString(v.address),
        officialUrl: asString(v.officialUrl),
        radaaListingStatus: (VALID_LISTING_STATUS.has(lst) ? lst : 'Unknown') as RadaaListingStatus,
        whyRecommended: asString(v.whyRecommended),
        priceRange: asString(v.priceRange),
        researchSource: asString(v.researchSource),
        imageSource: asString(v.imageSource),
        imagePermission: asString(v.imagePermission),
        verificationStatus: (VALID_VERIFICATION_STATUS.has(ver) ? ver : 'Not researched') as VenueVerificationStatus,
        visitedByRadaa: Boolean(v.visitedByRadaa),
        workFriendlyChecked: Boolean(v.workFriendlyChecked),
        notes: asString(v.notes),
        createdAt: asString(v.createdAt, new Date().toISOString()),
        updatedAt: asString(v.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeContent(raw: unknown): ContentItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((c) => asString(c.title).trim().length > 0)
    .map((c, idx) => {
      const perf = isObject(c.performance) ? c.performance : {};
      const platform = asString(c.platform, 'Instagram');
      const safePlatform = (VALID_PLATFORMS.has(platform) ? platform : 'Instagram') as Platform;
      const rawPlatforms = Array.isArray(c.platforms)
        ? (c.platforms.filter((p): p is Platform => typeof p === 'string' && VALID_PLATFORMS.has(p)) as Platform[])
        : undefined;
      const status = (VALID_CONTENT_STATUS.has(asString(c.status, 'Idea')) ? asString(c.status, 'Idea') : 'Idea') as ContentItem['status'];
      const stageRaw = asString(c.stage);
      const stage = VALID_PRODUCTION_STAGE.has(stageRaw)
        ? (stageRaw as ProductionStage)
        : resolveContentStage({ status, stage: undefined });
      const approval = asString(c.approvalStatus);
      const category = asString(c.category, 'Discovery');
      const priority = asString(c.priority, 'Medium');
      const showRaw = asString(c.show, 'General');
      const seriesRaw = asString(c.editorialSeries);
      const objectiveRaw = asString(c.objective);
      const verificationRaw = asString(c.verificationStatus);
      const plannedDate = asString(c.plannedDate);
      const scheduledDate = asString(c.scheduledDate) || (status === 'Scheduled' || status === 'Published' ? plannedDate : '');
      const defaultApproval: ContentItem['approvalStatus'] =
        status === 'Ready' || status === 'Scheduled' || status === 'Published' ? 'Approved' : 'Pending';
      return {
        id: asString(c.id, `cnt_imp_${idx}`),
        title: asString(c.title),
        platform: safePlatform,
        platforms: rawPlatforms && rawPlatforms.length > 0 ? rawPlatforms : undefined,
        format: asString(c.format, 'Post'),
        category: (VALID_CONTENT_CATEGORY.has(category) ? category : 'Discovery') as ContentItem['category'],
        show: (VALID_CONTENT_SHOWS.has(showRaw as ContentShow) ? showRaw : 'General') as ContentShow,
        editorialSeries: VALID_EDITORIAL_SERIES.has(seriesRaw) ? (seriesRaw as EditorialSeries) : undefined,
        editorialConcept: asString(c.editorialConcept) || undefined,
        description: asString(c.description) || undefined,
        objective: VALID_CONTENT_OBJECTIVE.has(objectiveRaw) ? (objectiveRaw as ContentObjective) : undefined,
        tags: Array.isArray(c.tags) ? asStringArray(c.tags).filter((t) => t.trim().length > 0) : undefined,
        neighbourhood: asString(c.neighbourhood) || undefined,
        venueIds: Array.isArray(c.venueIds) ? asStringArray(c.venueIds).filter((v) => v.trim().length > 0) : undefined,
        researchNotes: asString(c.researchNotes) || undefined,
        verificationStatus: VALID_VERIFICATION_STATUS.has(verificationRaw)
          ? (verificationRaw as VenueVerificationStatus)
          : undefined,
        priceInfo: asString(c.priceInfo) || undefined,
        priceSource: asString(c.priceSource) || undefined,
        imageSource: asString(c.imageSource) || undefined,
        imagePermission: asString(c.imagePermission) || undefined,
        stage,
        workflowStage: VALID_WORKFLOW_STAGE.has(asString(c.workflowStage))
          ? (asString(c.workflowStage) as WorkflowStage)
          : resolveWorkflowStage({ status, stage, workflowStage: undefined }),
        socialPillar: VALID_RECURRING_SERIES.has(asString(c.socialPillar))
          ? (asString(c.socialPillar) as RecurringSeries)
          : undefined,
        assetsReady: typeof c.assetsReady === 'boolean' ? c.assetsReady : undefined,
        scheduledTime: asString(c.scheduledTime) || undefined,
        reviewedDate: asString(c.reviewedDate) || undefined,
        adaptedFromId: asString(c.adaptedFromId) || undefined,
        status,
        approvalStatus: (VALID_APPROVAL_STATUS.has(approval) ? approval : defaultApproval) as ContentItem['approvalStatus'],
        priority: (VALID_PRIORITY.has(priority) ? priority : 'Medium') as ContentItem['priority'],
        targetAudience: asString(c.targetAudience),
        productDestination: asString(c.productDestination),
        productionRequirements: asString(c.productionRequirements),
        hook: asString(c.hook),
        script: asString(c.script),
        supportingLine: asString(c.supportingLine),
        caption: asString(c.caption),
        hashtags: asString(c.hashtags),
        creativeDirection: asString(c.creativeDirection),
        visualNotes: asString(c.visualNotes),
        callToAction: asString(c.callToAction),
        assetRef: asString(c.assetRef),
        attachments: sanitizeAttachments(c.attachments),
        plannedDate,
        scheduledDate: scheduledDate || undefined,
        publishedDate: asString(c.publishedDate),
        archived: Boolean(c.archived),
        campaignId: asString(c.campaignId),
        notes: asString(c.notes),
        performance: {
          reach: Math.max(0, asNumber(perf.reach)),
          impressions: Math.max(0, asNumber(perf.impressions)),
          engagement: Math.max(0, asNumber(perf.engagement)),
          shares: Math.max(0, asNumber(perf.shares)),
          saves: Math.max(0, asNumber(perf.saves)),
          linkClicks: Math.max(0, asNumber(perf.linkClicks)),
          views: perf.views !== undefined ? Math.max(0, asNumber(perf.views)) : undefined,
          likes: perf.likes !== undefined ? Math.max(0, asNumber(perf.likes)) : undefined,
          comments: perf.comments !== undefined ? Math.max(0, asNumber(perf.comments)) : undefined,
          profileVisits: perf.profileVisits !== undefined ? Math.max(0, asNumber(perf.profileVisits)) : undefined,
          appConversions: perf.appConversions !== undefined ? Math.max(0, asNumber(perf.appConversions)) : undefined,
          followerGrowth: perf.followerGrowth !== undefined ? Math.max(0, asNumber(perf.followerGrowth)) : undefined,
          dataSource: perf.dataSource === 'connected' ? 'connected' : perf.dataSource === 'manual' ? 'manual' : undefined,
        },
        createdAt: asString(c.createdAt, new Date().toISOString()),
        updatedAt: asString(c.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeStoryFrames(raw: unknown, seqId: string): StoryFrame[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .map((f, idx) => {
      const platform = asString(f.platform, 'Both');
      const format = asString(f.format, 'image');
      const status = asString(f.status, 'Idea');
      return {
        id: asString(f.id, `${seqId}_f_${idx + 1}`),
        order: typeof f.order === 'number' && Number.isFinite(f.order) ? f.order : idx,
        text: asString(f.text),
        platform: (VALID_STORY_PLATFORM.has(platform) ? platform : 'Both') as StoryPlatformTarget,
        format: (VALID_STORY_FORMAT.has(format) ? format : 'image') as StoryFormat,
        interactivePrompt: asString(f.interactivePrompt) || undefined,
        assetRef: asString(f.assetRef),
        cta: asString(f.cta),
        plannedTime: asString(f.plannedTime),
        status: (VALID_STORY_STATUS.has(status) ? status : 'Idea') as StoryStatus,
        notes: asString(f.notes),
        assetsReady: typeof f.assetsReady === 'boolean' ? f.assetsReady : undefined,
      };
    })
    .sort((a, b) => a.order - b.order)
    .map((f, idx) => ({ ...f, order: idx }));
}

function sanitizeStorySequences(raw: unknown): StorySequence[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((s) => asString(s.title).trim().length > 0)
    .map((s, idx) => {
      const id = asString(s.id, `str_imp_${idx + 1}`);
      const pillar = asString(s.pillar, 'Radaa Top 10');
      const platform = asString(s.platform, 'Both');
      const status = asString(s.status, 'Idea');
      const perf = isObject(s.performance) ? s.performance : {};
      return {
        id,
        title: asString(s.title),
        dayTheme: asString(s.dayTheme),
        pillar: (VALID_RECURRING_SERIES.has(pillar) ? pillar : 'Radaa Top 10') as RecurringSeries,
        platform: (VALID_STORY_PLATFORM.has(platform) ? platform : 'Both') as StoryPlatformTarget,
        scheduledDate: asString(s.scheduledDate),
        scheduledTime: asString(s.scheduledTime, '09:00'),
        status: (VALID_STORY_STATUS.has(status) ? status : 'Idea') as StoryStatus,
        notes: asString(s.notes),
        linkedContentId: asString(s.linkedContentId) || undefined,
        frames: sanitizeStoryFrames(s.frames, id),
        publishedDate: asString(s.publishedDate) || undefined,
        performance: {
          views: Math.max(0, asNumber(perf.views)),
          replies: Math.max(0, asNumber(perf.replies)),
          linkClicks: Math.max(0, asNumber(perf.linkClicks)),
          pollParticipation: Math.max(0, asNumber(perf.pollParticipation)),
          completionRate: perf.completionRate !== undefined ? Math.max(0, Math.min(100, asNumber(perf.completionRate))) : undefined,
          forwardTaps: perf.forwardTaps !== undefined ? Math.max(0, asNumber(perf.forwardTaps)) : undefined,
          backTaps: perf.backTaps !== undefined ? Math.max(0, asNumber(perf.backTaps)) : undefined,
          dataSource: 'manual' as const,
        },
        createdAt: asString(s.createdAt, new Date().toISOString()),
        updatedAt: asString(s.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeCampaigns(raw: unknown): Campaign[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((c) => asString(c.name).trim().length > 0)
    .map((c, idx) => {
      const status = asString(c.status, 'Planned');
      const platforms = Array.isArray(c.platforms)
        ? (c.platforms.filter((p): p is Campaign['platforms'][number] => typeof p === 'string' && VALID_PLATFORMS.has(p)) as Campaign['platforms'])
        : [];
      const contentMix = Array.isArray(c.contentMix)
        ? c.contentMix
            .filter(isObject)
            .map((m) => ({ label: asString(m.label), percentage: Math.max(0, asNumber(m.percentage)) }))
            .filter((m) => m.label.trim().length > 0)
        : [];
      return {
        id: asString(c.id, `camp_imp_${idx}`),
        name: asString(c.name),
        isSignature: Boolean(c.isSignature),
        objective: asString(c.objective),
        concept: asString(c.concept),
        coreMessage: asString(c.coreMessage),
        targetMetrics: asString(c.targetMetrics),
        description: asString(c.description),
        targetAudience: asString(c.targetAudience),
        platforms: platforms.length > 0 ? platforms : ['Instagram'],
        startDate: asString(c.startDate),
        endDate: asString(c.endDate),
        budget: Math.max(0, asNumber(c.budget)),
        status: (VALID_CAMPAIGN_STATUS.has(status) ? status : 'Planned') as Campaign['status'],
        goals: asStringArray(c.goals, []),
        deliverables: asStringArray(c.deliverables, []),
        marketingPlan: asString(c.marketingPlan),
        creativeDirection: asString(c.creativeDirection),
        partnerIds: asStringArray(c.partnerIds, []),
        projectId: asString(c.projectId),
        contentMix,
        performanceNotes: asString(c.performanceNotes),
        resultsSummary: asString(c.resultsSummary),
        lessonsLearned: asString(c.lessonsLearned),
        attachments: sanitizeAttachments(c.attachments),
        createdAt: asString(c.createdAt, new Date().toISOString()),
        updatedAt: asString(c.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeTasks(raw: unknown): TaskItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((t) => asString(t.title).trim().length > 0)
    .map((t, idx) => {
      const status = asString(t.status, 'Not started');
      const priority = asString(t.priority, 'Medium');
      const subtasks = Array.isArray(t.subtasks)
        ? t.subtasks
            .filter(isObject)
            .map((st, sIdx) => ({
              id: asString(st.id, `st_${idx}_${sIdx}`),
              text: asString(st.text),
              done: Boolean(st.done),
            }))
            .filter((st) => st.text.trim().length > 0)
        : [];
      return {
        id: asString(t.id, `tsk_imp_${idx}`),
        title: asString(t.title),
        description: asString(t.description),
        status: normalizeTaskStatus(status),
        priority: (VALID_PRIORITY.has(priority) ? priority : 'Medium') as TaskItem['priority'],
        dueDate: asString(t.dueDate),
        owner: asString(t.owner, 'Founder'),
        estimatedEffort: asString(t.estimatedEffort),
        dependencies: asStringArray(t.dependencies, []),
        completionCriteria: asString(t.completionCriteria),
        linkUrl: asString(t.linkUrl),
        campaignId: asString(t.campaignId),
        featureId: asString(t.featureId),
        contentId: asString(t.contentId),
        partnerId: asString(t.partnerId),
        projectId: asString(t.projectId),
        department: asString(t.department),
        objectiveId: asString(t.objectiveId),
        project: asString(t.project, 'General'),
        subtasks,
        attachments: sanitizeAttachments(t.attachments),
        notes: asString(t.notes),
        completedAt: asString(t.completedAt),
        createdAt: asString(t.createdAt, new Date().toISOString()),
        updatedAt: asString(t.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizePartnerships(raw: unknown): Partnership[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((p) => asString(p.organization).trim().length > 0)
    .map((p, idx) => {
      const stage = asString(p.stage, 'Prospect');
      const history = Array.isArray(p.history)
        ? p.history
            .filter(isObject)
            .map((h, hIdx) => ({
              id: asString(h.id, `ph_${idx}_${hIdx}`),
              date: asString(h.date),
              summary: asString(h.summary),
            }))
            .filter((h) => h.summary.trim().length > 0)
        : [];
      return {
        id: asString(p.id, `prt_imp_${idx}`),
        organization: asString(p.organization),
        contactPerson: asString(p.contactPerson),
        contactInfo: asString(p.contactInfo),
        category: asString(p.category, 'Brands'),
        opportunity: asString(p.opportunity),
        proposalStatus: asString(p.proposalStatus, 'Not sent'),
        lastContactDate: asString(p.lastContactDate),
        nextFollowUp: asString(p.nextFollowUp),
        stage: (VALID_PARTNER_STAGE.has(stage) ? stage : 'Prospect') as Partnership['stage'],
        campaignId: asString(p.campaignId),
        expectedValue: asString(p.expectedValue),
        outcome: asString(p.outcome),
        attachments: sanitizeAttachments(p.attachments),
        notes: asString(p.notes),
        history,
        createdAt: asString(p.createdAt, new Date().toISOString()),
        updatedAt: asString(p.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeMetrics(raw: unknown, fallback: MetricSnapshot[]): MetricSnapshot[] {
  if (!Array.isArray(raw)) return fallback;
  const cleaned = raw
    .filter(isObject)
    .filter((m) => asString(m.date).trim().length > 0)
    .map((m, idx) => ({
      id: asString(m.id, `met_imp_${idx}`),
      date: asString(m.date),
      instagramFollowers: Math.max(0, asNumber(m.instagramFollowers)),
      tiktokFollowers: Math.max(0, asNumber(m.tiktokFollowers)),
      xFollowers: Math.max(0, asNumber(m.xFollowers)),
      appRegistrations: Math.max(0, asNumber(m.appRegistrations)),
      mau: Math.max(0, asNumber(m.mau)),
      reach: Math.max(0, asNumber(m.reach)),
      impressions: Math.max(0, asNumber(m.impressions)),
      engagement: Math.max(0, asNumber(m.engagement)),
      shares: Math.max(0, asNumber(m.shares)),
      saves: Math.max(0, asNumber(m.saves)),
      profileVisits: Math.max(0, asNumber(m.profileVisits)),
      linkClicks: Math.max(0, asNumber(m.linkClicks)),
      firstMeaningfulActions:
        m.firstMeaningfulActions !== undefined ? Math.max(0, asNumber(m.firstMeaningfulActions)) : undefined,
      returning7d: m.returning7d !== undefined ? Math.max(0, asNumber(m.returning7d)) : undefined,
      returning30d: m.returning30d !== undefined ? Math.max(0, asNumber(m.returning30d)) : undefined,
      freshEventsCount: m.freshEventsCount !== undefined ? Math.max(0, asNumber(m.freshEventsCount)) : undefined,
      activeSpotsCount: m.activeSpotsCount !== undefined ? Math.max(0, asNumber(m.activeSpotsCount)) : undefined,
      radasCreated: m.radasCreated !== undefined ? Math.max(0, asNumber(m.radasCreated)) : undefined,
      outingsCreated: m.outingsCreated !== undefined ? Math.max(0, asNumber(m.outingsCreated)) : undefined,
      referralsCount: m.referralsCount !== undefined ? Math.max(0, asNumber(m.referralsCount)) : undefined,
      trafficSourcesNote: typeof m.trafficSourcesNote === 'string' ? m.trafficSourcesNote : undefined,
      notes: asString(m.notes),
      createdAt: asString(m.createdAt, new Date().toISOString()),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeFeatures(raw: unknown, fallback: ProductFeature[]): ProductFeature[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((f, idx) => {
    const area = asString(f.area, 'Discovery');
    const stage = asString(f.stage, 'Backlog');
    const priority = asString(f.priority, 'Medium');
    return {
      id: asString(f.id, `feat_${idx}`),
      name: asString(f.name, 'Untitled feature'),
      area: (VALID_AREAS.has(area) ? area : 'Discovery') as ProductFeature['area'],
      stage: (VALID_FEATURE_STAGES.has(stage) ? stage : 'Backlog') as ProductFeature['stage'],
      priority: (VALID_PRIORITY.has(priority) ? priority : 'Medium') as ProductFeature['priority'],
      targetRelease: asString(f.targetRelease),
      description: asString(f.description),
      attachments: sanitizeAttachments(f.attachments),
      notes: asString(f.notes),
      createdAt: asString(f.createdAt, new Date().toISOString()),
      updatedAt: asString(f.updatedAt, new Date().toISOString()),
    };
  });
}

function sanitizeBugs(raw: unknown): ProductBug[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isObject).map((b, idx) => {
    const area = asString(b.area, 'Discovery');
    const sev = asString(b.severity, 'Medium');
    const status = asString(b.status, 'Open');
    return {
      id: asString(b.id, `bug_${idx}`),
      title: asString(b.title, 'Issue'),
      area: (VALID_AREAS.has(area) ? area : 'Discovery') as ProductBug['area'],
      severity: (VALID_BUG_SEV.has(sev) ? sev : 'Medium') as ProductBug['severity'],
      status: (['Open', 'Investigating', 'Resolved'].includes(status) ? status : 'Open') as ProductBug['status'],
      reportedDate: asString(b.reportedDate),
      attachments: sanitizeAttachments(b.attachments),
      notes: asString(b.notes),
    };
  });
}

function sanitizeFeedback(raw: unknown): UserFeedback[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isObject).map((f, idx) => {
    const area = asString(f.area, 'Discovery');
    const priority = asString(f.priority, 'Medium');
    const status = asString(f.status, 'New');
    return {
      id: asString(f.id, `fb_${idx}`),
      source: asString(f.source, 'User'),
      area: (VALID_AREAS.has(area) ? area : 'Discovery') as UserFeedback['area'],
      summary: asString(f.summary),
      priority: (VALID_PRIORITY.has(priority) ? priority : 'Medium') as UserFeedback['priority'],
      status: (['New', 'Reviewed', 'Planned', 'Done'].includes(status) ? status : 'New') as UserFeedback['status'],
      date: asString(f.date),
    };
  });
}

function sanitizeReleases(raw: unknown, fallback: ProductRelease[]): ProductRelease[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((r, idx) => {
    const status = asString(r.status, 'Planned');
    return {
      id: asString(r.id, `rel_${idx}`),
      version: asString(r.version, 'v1.0'),
      title: asString(r.title, 'Release'),
      targetDate: asString(r.targetDate),
      status: (VALID_RELEASE_STATUS.has(status) ? status : 'Planned') as ProductRelease['status'],
      featureIds: asStringArray(r.featureIds, []),
      notes: asString(r.notes),
    };
  });
}

function sanitizeRevenue(raw: unknown, fallback: RevenueStream[]): RevenueStream[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((r, idx) => {
    const stage = asString(r.stage, 'Planned');
    return {
      id: asString(r.id, `rev_${idx}`),
      name: asString(r.name, 'Revenue stream'),
      category: asString(r.category, 'General'),
      stage: (['Planned', 'Testing', 'Active', 'Future (licensed)'].includes(stage) ? stage : 'Planned') as RevenueStream['stage'],
      potentialMonthly: Math.max(0, asNumber(r.potentialMonthly)),
      actualTotal: Math.max(0, asNumber(r.actualTotal)),
      pricingModel: asString(r.pricingModel),
      attachments: sanitizeAttachments(r.attachments),
      notes: asString(r.notes),
      partnerId: asString(r.partnerId),
      campaignId: asString(r.campaignId),
    };
  });
}

function sanitizeExpenses(raw: unknown): ExpenseEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isObject).map((e, idx) => ({
    id: asString(e.id, `exp_${idx}`),
    date: asString(e.date),
    label: asString(e.label, 'Expense'),
    category: asString(e.category, 'Operations'),
    amount: Math.max(0, asNumber(e.amount)),
    campaignId: asString(e.campaignId),
    attachments: sanitizeAttachments(e.attachments),
    notes: asString(e.notes),
  }));
}

function sanitizeExperiments(raw: unknown, fallback: GrowthExperiment[]): GrowthExperiment[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((e, idx) => {
    const status = asString(e.status, 'Not started');
    return {
      id: asString(e.id, `gexp_${idx}`),
      title: asString(e.title, 'Experiment'),
      channel: asString(e.channel),
      audience: asString(e.audience),
      implementation: asString(e.implementation),
      hypothesis: asString(e.hypothesis),
      metricToWatch: asString(e.metricToWatch),
      status: (['Not started', 'Planned', 'Running', 'Completed', 'Paused'].includes(status)
        ? status
        : 'Not started') as GrowthExperiment['status'],
      campaignId: asString(e.campaignId),
      outcome: asString(e.outcome),
      startDate: asString(e.startDate),
      endDate: asString(e.endDate),
    };
  });
}

function sanitizeReferrals(raw: unknown, fallback: ReferralProgramItem[]): ReferralProgramItem[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((r, idx) => {
    const type = asString(r.type, 'Referral');
    const status = asString(r.status, 'Idea');
    return {
      id: asString(r.id, `ref_${idx}`),
      name: asString(r.name, 'Program'),
      type: (['Referral', 'Ambassador', 'Student outreach', 'Retention'].includes(type) ? type : 'Referral') as ReferralProgramItem['type'],
      audience: asString(r.audience),
      status: (['Idea', 'Planning', 'Active', 'Paused'].includes(status) ? status : 'Idea') as ReferralProgramItem['status'],
      targetCount: Math.max(0, asNumber(r.targetCount)),
      currentCount: Math.max(0, asNumber(r.currentCount)),
      notes: asString(r.notes),
    };
  });
}

function sanitizeDecisions(raw: unknown, fallback: DecisionLogItem[]): DecisionLogItem[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((d, idx) => {
    const impact = asString(d.impact, 'Medium');
    const status = asString(d.status, 'Decided');
    return {
      id: asString(d.id, `dec_${idx}`),
      date: asString(d.date),
      title: asString(d.title, 'Decision'),
      context: asString(d.context),
      decision: asString(d.decision),
      impact: (VALID_PRIORITY.has(impact) ? impact : 'Medium') as DecisionLogItem['impact'],
      status: (['Decided', 'Under review', 'Revisited'].includes(status) ? status : 'Decided') as DecisionLogItem['status'],
    };
  });
}

function sanitizeLinks(raw: unknown, fallback: ImportantLink[]): ImportantLink[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((l, idx) => ({
    id: asString(l.id, `lnk_${idx}`),
    label: asString(l.label, 'Link'),
    url: asString(l.url),
    category: asString(l.category, 'Reference'),
    notes: asString(l.notes),
  }));
}

function sanitizeReviews(raw: unknown): PeriodicReview[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isObject).map((r, idx) => {
    const checklist: Record<string, string> | undefined = isObject(r.checklist)
      ? Object.fromEntries(Object.entries(r.checklist).filter(([, v]) => typeof v === 'string')) as Record<string, string>
      : undefined;
    return {
      id: asString(r.id, `revw_${idx}`),
      periodType: (asString(r.periodType) === 'Monthly' ? 'Monthly' : 'Weekly') as PeriodicReview['periodType'],
      periodLabel: asString(r.periodLabel, 'Review'),
      wins: asString(r.wins),
      blockers: asString(r.blockers),
      nextPriorities: asString(r.nextPriorities),
      checklist,
      createdAt: asString(r.createdAt, new Date().toISOString()),
    };
  });
}

function sanitizeChannelPlans(raw: unknown, fallback: ChannelPlan[]): ChannelPlan[] {
  if (!Array.isArray(raw) || raw.length === 0) return fallback;
  const parsed = raw.filter(isObject).map((cp, idx) => {
    const plat = asString(cp.platform, 'Instagram');
    const st = asString(cp.status, 'Planned');
    const checklist = Array.isArray(cp.manualChecklist)
      ? cp.manualChecklist
          .filter(isObject)
          .map((item, cIdx) => ({
            id: asString(item.id, `cc_${idx}_${cIdx}`),
            label: asString(item.label),
            done: Boolean(item.done),
          }))
          .filter((item) => item.label.trim().length > 0)
      : [];
    return {
      id: asString(cp.id, `chn_${idx}`),
      platform: (VALID_PLATFORMS.has(plat) ? plat : 'Instagram') as ChannelPlan['platform'],
      status: (['Active', 'Launching', 'Planned'].includes(st) ? st : 'Planned') as ChannelPlan['status'],
      profileUrl: asString(cp.profileUrl),
      cadence: asString(cp.cadence),
      primaryContent: asString(cp.primaryContent),
      distributionWorkflow: asString(cp.distributionWorkflow),
      ctaPattern: asString(cp.ctaPattern),
      manualChecklist: checklist,
      notes: asString(cp.notes),
      updatedAt: asString(cp.updatedAt, new Date().toISOString()),
    };
  });
  return mergeMissingById(parsed, fallback, (c) => c.platform);
}

function sanitizeFounderRoutine(raw: unknown, fallback?: FounderRoutine): FounderRoutine | undefined {
  if (!isObject(raw)) return fallback;
  const sanitizeList = (arr: unknown, defList: { id: string; label: string; done: boolean }[]) =>
    Array.isArray(arr) && arr.length > 0
      ? arr
          .filter(isObject)
          .map((i, idx) => ({ id: asString(i.id, `chk_${idx}`), label: asString(i.label), done: Boolean(i.done) }))
          .filter((i) => i.label.trim().length > 0)
      : defList;

  const priorities = asStringArray(raw.topThreePriorities, fallback?.topThreePriorities ?? ['', '', '']);
  while (priorities.length < 3) priorities.push('');

  return {
    todayDate: asString(raw.todayDate, fallback?.todayDate ?? '2026-12-17'),
    topThreePriorities: priorities.slice(0, 3),
    quickBlockers: asString(raw.quickBlockers, fallback?.quickBlockers ?? ''),
    dailyNotes: asString(raw.dailyNotes, fallback?.dailyNotes ?? ''),
    weeklyChecklist: sanitizeList(raw.weeklyChecklist, fallback?.weeklyChecklist ?? []),
    monthlyChecklist: sanitizeList(raw.monthlyChecklist, fallback?.monthlyChecklist ?? []),
    updatedAt: asString(raw.updatedAt, new Date().toISOString()),
  };
}

function sanitizeNotes(raw: unknown): FounderNote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((n) => asString(n.title).trim().length > 0 || asString(n.body).trim().length > 0)
    .map((n, idx) => {
      const cat = asString(n.category, 'Founder note');
      return {
        id: asString(n.id, `nte_imp_${idx}`),
        title: asString(n.title, 'Untitled note'),
        category: (VALID_NOTE_CATEGORY.has(cat) ? cat : 'Founder note') as FounderNote['category'],
        body: asString(n.body),
        attachments: sanitizeAttachments(n.attachments),
        archived: Boolean(n.archived),
        pinned: Boolean(n.pinned),
        createdAt: asString(n.createdAt, new Date().toISOString()),
        updatedAt: asString(n.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeActivity(raw: unknown): ActivityEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .map((a, idx) => ({
      id: asString(a.id, `act_imp_${idx}`),
      action: asString(a.action, 'Updated'),
      entity: asString(a.entity, 'Workspace'),
      detail: asString(a.detail),
      timestamp: asString(a.timestamp, new Date().toISOString()),
    }))
    .slice(0, 80);
}

/**
 * Safely validates and migrates v1 or v2 saved data to v3 without losing ANY existing user records.
 * Appends missing starter entities cleanly and preserves all user edits.
 */
export function validateAndMigrateState(raw: unknown): AppState | null {
  if (!isObject(raw)) return null;
  const starter = createStarterState();

  const hasAnyDomainKey =
    'content' in raw ||
    'tasks' in raw ||
    'campaigns' in raw ||
    'partnerships' in raw ||
    'metrics' in raw ||
    'strategy' in raw ||
    'projects' in raw;

  if (!hasAnyDomainKey) return null;

  const prevVersion = asNumber(raw.schemaVersion, 1);

  let content = Array.isArray(raw.content) ? sanitizeContent(raw.content) : starter.content;
  let campaigns = Array.isArray(raw.campaigns) ? sanitizeCampaigns(raw.campaigns) : starter.campaigns;
  let projects = Array.isArray(raw.projects) ? sanitizeProjects(raw.projects) : starter.projects;
  let tasks = Array.isArray(raw.tasks) ? sanitizeTasks(raw.tasks) : starter.tasks;
  let partnerships = Array.isArray(raw.partnerships) ? sanitizePartnerships(raw.partnerships) : starter.partnerships;
  let experiments = sanitizeExperiments(raw.experiments, starter.experiments);
  let productFeatures = sanitizeFeatures(raw.productFeatures, starter.productFeatures);
  let strategy = sanitizeStrategy(raw.strategy, starter.strategy);

  // Non-destructive v1/v2/v3 -> v4 additive upgrade (preserves all user records & edits)
  if (prevVersion < 4) {
    campaigns = mergeMissingById(campaigns, starter.campaigns, (c) => c.name);
    projects = mergeMissingById(projects, starter.projects, (p) => p.name);
    partnerships = mergeMissingById(partnerships, starter.partnerships, (p) => p.organization);
    experiments = mergeMissingById(experiments, starter.experiments, (e) => e.title);
    productFeatures = mergeMissingById(productFeatures, starter.productFeatures, (f) => f.name);

    // Enrich existing cnt_01..cnt_32 with show/audience/destination if still General/blank, then append missing v4 content
    content = content.map((item) => {
      const enrich = CONTENT_ENRICHMENT[item.id];
      if (!enrich) return item;
      return {
        ...item,
        show: !item.show || item.show === 'General' ? enrich.show : item.show,
        targetAudience: item.targetAudience || enrich.targetAudience,
        productDestination: item.productDestination || enrich.productDestination,
        productionRequirements: item.productionRequirements || enrich.productionRequirements,
      };
    });
    content = mergeMissingById(content, starter.content, (c) => c.title);
    tasks = mergeMissingById(tasks, starter.tasks, (t) => t.title);

    // Auto-link legacy tasks whose project string matches a project name when projectId is blank
    const projByName = new Map(projects.map((p) => [p.name.trim().toLowerCase(), p.id]));
    tasks = tasks.map((t) => {
      if (t.projectId) return t;
      const matchedId = projByName.get(t.project.trim().toLowerCase());
      return matchedId ? { ...t, projectId: matchedId } : t;
    });

    // Upgrade untouched old 6-pillar list to the 10 Operating Model Pillars (A–J) & add missing OKRs
    const isOldDefaultPillars =
      strategy.pillars.length === 6 && strategy.pillars.every((p) => /^pil_[1-6]$/.test(p.id));
    strategy = {
      ...strategy,
      pillars: isOldDefaultPillars ? starter.strategy.pillars : strategy.pillars,
      objectives: mergeMissingById(strategy.objectives ?? [], starter.strategy.objectives ?? [], (o) => o.objective),
    };
  }

  let venues: VenueRecord[] = Array.isArray(raw.venues) ? sanitizeVenues(raw.venues) : [];

  // Non-destructive v5 -> v6 Content HQ additive migration:
  // append initial Spots Editorial ideas & unverified candidate venues without overwriting user data.
  if (prevVersion < 6) {
    content = mergeMissingById(content, starterSpotsEditorialContent, (c) => c.title);
    venues = mergeMissingById(venues, starterCandidateVenues, (v) => v.name);
  } else if (!Array.isArray(raw.venues)) {
    venues = starterCandidateVenues;
  }

  let storySequences: StorySequence[] = Array.isArray(raw.storySequences)
    ? sanitizeStorySequences(raw.storySequences)
    : [];

  // Non-destructive v6 -> v7 Weekly Social OS additive migration:
  // seed Mon-Sun Story sequence templates only when none exist yet.
  if (prevVersion < 7) {
    if (storySequences.length === 0) {
      storySequences = createStarterStorySequences();
    }
  } else if (!Array.isArray(raw.storySequences)) {
    storySequences = createStarterStorySequences();
  }

  content = ensureUniqueIds(content, (c) => c.title);
  venues = ensureUniqueIds(venues, (v) => v.name);
  storySequences = ensureUniqueIds(storySequences, (s) => `${s.scheduledDate}:${s.title}`);
  campaigns = ensureUniqueIds(campaigns, (c) => c.name);
  projects = ensureUniqueIds(projects, (p) => p.name);
  tasks = ensureUniqueIds(tasks, (t) => t.title);
  partnerships = ensureUniqueIds(partnerships, (p) => p.organization);
  experiments = ensureUniqueIds(experiments, (e) => e.title);
  productFeatures = ensureUniqueIds(productFeatures, (f) => f.name);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated: asString(raw.lastUpdated, new Date().toISOString()),
    brand: sanitizeBrand(raw.brand, starter.brand),
    targets: sanitizeTargets(raw.targets, starter.targets),
    targets90d: sanitizeTargets90d(raw.targets90d, starter.targets90d),
    strategy,
    projects,
    content,
    campaigns,
    tasks,
    partnerships,
    metrics: ensureUniqueIds(sanitizeMetrics(raw.metrics, starter.metrics), (m) => m.date),
    productFeatures,
    productBugs: ensureUniqueIds(sanitizeBugs(raw.productBugs), (b) => b.title),
    userFeedback: ensureUniqueIds(sanitizeFeedback(raw.userFeedback), (f) => f.summary),
    productReleases: ensureUniqueIds(sanitizeReleases(raw.productReleases, starter.productReleases), (r) => `${r.version}:${r.title}`),
    revenueStreams: ensureUniqueIds(sanitizeRevenue(raw.revenueStreams, starter.revenueStreams), (r) => r.name),
    expenses: ensureUniqueIds(sanitizeExpenses(raw.expenses), (e) => `${e.date}:${e.label}`),
    experiments,
    referrals: ensureUniqueIds(sanitizeReferrals(raw.referrals, starter.referrals), (r) => r.name),
    decisions: ensureUniqueIds(sanitizeDecisions(raw.decisions, starter.decisions), (d) => d.title),
    links: ensureUniqueIds(sanitizeLinks(raw.links, starter.links), (l) => l.label),
    reviews: ensureUniqueIds(sanitizeReviews(raw.reviews), (r) => r.periodLabel),
    notes: ensureUniqueIds(Array.isArray(raw.notes) ? sanitizeNotes(raw.notes) : starter.notes, (n) => n.title),
    channelPlans: sanitizeChannelPlans(raw.channelPlans, starter.channelPlans ?? []),
    founderRoutine: sanitizeFounderRoutine(raw.founderRoutine, starter.founderRoutine),
    dashboardBanners: sanitizeDashboardBanners(raw.dashboardBanners, starter.dashboardBanners ?? []),
    venues,
    storySequences,
    activity: ensureUniqueIds(Array.isArray(raw.activity) ? sanitizeActivity(raw.activity) : starter.activity),
  };
}

export function loadPersistedState(): { state: AppState; recoveredFromError: boolean; migratedFromV1: boolean } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { state: createStarterState(), recoveredFromError: false, migratedFromV1: false };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter = createStarterState();
      savePersistedState(starter);
      return { state: starter, recoveredFromError: false, migratedFromV1: false };
    }
    const parsed: unknown = JSON.parse(raw);
    const oldVer = isObject(parsed) ? asNumber(parsed.schemaVersion, 1) : 1;
    const rawContentLen = isObject(parsed) && Array.isArray(parsed.content) ? parsed.content.length : 0;
    const validated = validateAndMigrateState(parsed);
    if (!validated) {
      const starter = createStarterState();
      savePersistedState(starter);
      return { state: starter, recoveredFromError: true, migratedFromV1: false };
    }
    if (oldVer < CURRENT_SCHEMA_VERSION) {
      savePersistedState(validated);
      return { state: validated, recoveredFromError: false, migratedFromV1: true };
    }
    if (validated.content.length !== rawContentLen || JSON.stringify(validated) !== raw) {
      savePersistedState(validated);
    }
    return { state: validated, recoveredFromError: false, migratedFromV1: false };
  } catch {
    const starter = createStarterState();
    savePersistedState(starter);
    return { state: starter, recoveredFromError: true, migratedFromV1: false };
  }
}

export function savePersistedState(state: AppState): { ok: boolean; error?: string; bytes?: number } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Local storage unavailable.' };
    }
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, bytes: serialized.length };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save data to browser storage.',
    };
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore storage persistence errors on unsupported browsers
  }
  return false;
}

export function getStoredPayloadBytes(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    return (window.localStorage.getItem(STORAGE_KEY) ?? '').length;
  } catch {
    return 0;
  }
}

export function collectReferencedAttachmentIds(state: AppState): Set<string> {
  const ids = new Set<string>();
  const addFrom = (items?: Array<{ attachments?: AttachmentRef[] }>) => {
    items?.forEach((item) => item.attachments?.forEach((att) => ids.add(att.id)));
  };
  addFrom(state.content);
  addFrom(state.campaigns);
  addFrom(state.projects);
  addFrom(state.tasks);
  addFrom(state.partnerships);
  addFrom(state.productFeatures);
  addFrom(state.productBugs);
  addFrom(state.revenueStreams);
  addFrom(state.expenses);
  addFrom(state.notes);
  (state.dashboardBanners ?? []).forEach((b) => {
    if (b.imageAttachmentId) ids.add(b.imageAttachmentId);
  });
  return ids;
}

export function exportStateAsJson(state: AppState): void {
  const payload = {
    app: 'RADAA HQ',
    exportedAt: new Date().toISOString(),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `radaa-hq-backup-${stamp}.json`;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportFullBackupWithMedia(state: AppState): Promise<number> {
  const mediaBlobs = await exportMediaAsEntries();
  const payload = {
    app: 'RADAA HQ',
    exportedAt: new Date().toISOString(),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    data: state,
    mediaBlobs,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `radaa-hq-full-backup-${stamp}.json`;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return mediaBlobs.length;
}

export function parseImportedJson(text: string): { state?: AppState; mediaEntries?: unknown; error?: string } {
  try {
    const parsed: unknown = JSON.parse(text);
    const candidate = isObject(parsed) && isObject(parsed.data) ? parsed.data : parsed;
    const validated = validateAndMigrateState(candidate);
    if (!validated) {
      return { error: 'This JSON file does not contain valid RADAA HQ workspace data.' };
    }
    const mediaEntries = isObject(parsed) ? parsed.mediaBlobs : undefined;
    return { state: validated, mediaEntries };
  } catch {
    return { error: 'Could not parse JSON file. Please select a valid backup exported from RADAA HQ.' };
  }
}
