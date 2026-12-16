import { createStarterState, CURRENT_SCHEMA_VERSION, DEFAULT_DASHBOARD_ORDER } from '../data/seedData';
import type {
  ActivityEntry,
  AppState,
  BrandConfig,
  Campaign,
  ChannelTargets,
  ContentItem,
  DecisionLogItem,
  ExpenseEntry,
  FounderNote,
  GrowthExperiment,
  ImportantLink,
  MetricSnapshot,
  NinetyDayTargets,
  Partnership,
  PeriodicReview,
  ProductBug,
  ProductFeature,
  ReferralProgramItem,
  RevenueStream,
  StrategyData,
  TaskItem,
  UserFeedback,
} from '../types/growth';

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

    // If same ID and identical title/label, drop the duplicate record
    if (label && seenLabelsById.get(baseId) === label) {
      continue;
    }

    // Different record that happened to share a starter ID (e.g., v1 vs v2): assign a unique ID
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

const VALID_PLATFORMS = new Set(['Instagram', 'TikTok', 'X', 'WhatsApp', 'Other']);
const VALID_CONTENT_STATUS = new Set(['Idea', 'Draft', 'Ready', 'Scheduled', 'Published']);
const VALID_CONTENT_CATEGORY = new Set(['Discovery', 'Social/community', 'Product education', 'Promotional', 'Partnerships', 'Founder-led']);
const VALID_PRIORITY = new Set(['High', 'Medium', 'Low']);
const VALID_CAMPAIGN_STATUS = new Set(['Planned', 'Active', 'Paused', 'Completed', 'Archived']);
const VALID_TASK_STATUS = new Set(['Open', 'In progress', 'Completed']);
const VALID_PARTNER_STAGE = new Set(['Prospect', 'Researching', 'Contacted', 'Conversation started', 'Negotiating', 'Confirmed', 'Declined']);
const VALID_NOTE_CATEGORY = new Set([
  'Marketing idea',
  'Product growth',
  'Campaign concept',
  'Partnership',
  'Event concept',
  'Experiment',
  'Meeting note',
  'Strategy note',
  'Parking lot',
  'Founder note',
]);
const VALID_AREAS = new Set(['Discovery', 'Social', 'Events', 'Business', 'Experiences']);
const VALID_FEATURE_STAGES = new Set(['Backlog', 'Scoping', 'In development', 'Testing', 'Released']);
const VALID_BUG_SEV = new Set(['Critical', 'High', 'Medium', 'Low']);

function sanitizeBrand(raw: unknown, fallback: BrandConfig): BrandConfig {
  if (!isObject(raw)) return fallback;
  const accentColor = /^#[0-9A-Fa-f]{6}$/.test(asString(raw.accentColor))
    ? asString(raw.accentColor).toUpperCase()
    : fallback.accentColor;
  const order = asStringArray(raw.dashboardOrder, []);
  const mergedOrder = order.length > 0
    ? [...order, ...DEFAULT_DASHBOARD_ORDER.filter((id) => !order.includes(id))]
    : fallback.dashboardOrder;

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
  };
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

  const fiveYearRoadmap = Array.isArray(raw.fiveYearRoadmap) && raw.fiveYearRoadmap.length > 0
    ? raw.fiveYearRoadmap.filter(isObject).map((yr, idx) => {
        const s = asString(yr.status, 'Planned');
        return {
          id: asString(yr.id, `yr_${idx + 1}`),
          year: asString(yr.year, String(2026 + idx)),
          title: asString(yr.title, ''),
          objective: asString(yr.objective, ''),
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
        return {
          id: asString(i.id, `ini_${idx + 1}`),
          name: asString(i.name, 'Initiative'),
          category: asString(i.category, 'Growth'),
          stage: (['Concept', 'Scoping', 'Planning', 'Active', 'Complete'].includes(st) ? st : 'Concept') as StrategyData['initiatives'][number]['stage'],
          horizon: asString(i.horizon, ''),
          description: asString(i.description, ''),
        };
      })
    : fallback.initiatives;

  return {
    vision: asString(raw.vision, fallback.vision),
    mission: asString(raw.mission, fallback.mission),
    positioning: asString(raw.positioning, fallback.positioning),
    pillars,
    phases,
    fiveYearRoadmap,
    risks,
    initiatives,
    updatedAt: asString(raw.updatedAt, fallback.updatedAt),
  };
}

function sanitizeContent(raw: unknown): ContentItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((c) => asString(c.title).trim().length > 0)
    .map((c, idx) => {
      const perf = isObject(c.performance) ? c.performance : {};
      const platform = asString(c.platform, 'Instagram');
      const status = asString(c.status, 'Idea');
      const category = asString(c.category, 'Discovery');
      const priority = asString(c.priority, 'Medium');
      return {
        id: asString(c.id, `cnt_imp_${idx}`),
        title: asString(c.title),
        platform: (VALID_PLATFORMS.has(platform) ? platform : 'Instagram') as ContentItem['platform'],
        format: asString(c.format, 'Post'),
        category: (VALID_CONTENT_CATEGORY.has(category) ? category : 'Discovery') as ContentItem['category'],
        status: (VALID_CONTENT_STATUS.has(status) ? status : 'Idea') as ContentItem['status'],
        priority: (VALID_PRIORITY.has(priority) ? priority : 'Medium') as ContentItem['priority'],
        hook: asString(c.hook),
        script: asString(c.script),
        supportingLine: asString(c.supportingLine),
        caption: asString(c.caption),
        hashtags: asString(c.hashtags),
        creativeDirection: asString(c.creativeDirection),
        callToAction: asString(c.callToAction),
        assetRef: asString(c.assetRef),
        plannedDate: asString(c.plannedDate),
        publishedDate: asString(c.publishedDate),
        campaignId: asString(c.campaignId),
        notes: asString(c.notes),
        performance: {
          reach: Math.max(0, asNumber(perf.reach)),
          impressions: Math.max(0, asNumber(perf.impressions)),
          engagement: Math.max(0, asNumber(perf.engagement)),
          shares: Math.max(0, asNumber(perf.shares)),
          saves: Math.max(0, asNumber(perf.saves)),
          linkClicks: Math.max(0, asNumber(perf.linkClicks)),
        },
        createdAt: asString(c.createdAt, new Date().toISOString()),
        updatedAt: asString(c.updatedAt, new Date().toISOString()),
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
        ? c.contentMix.filter(isObject).map((m) => ({ label: asString(m.label), percentage: Math.max(0, asNumber(m.percentage)) })).filter((m) => m.label.trim().length > 0)
        : [];
      return {
        id: asString(c.id, `camp_imp_${idx}`),
        name: asString(c.name),
        isSignature: Boolean(c.isSignature),
        objective: asString(c.objective),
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
        partnerIds: asStringArray(c.partnerIds, []),
        contentMix,
        performanceNotes: asString(c.performanceNotes),
        resultsSummary: asString(c.resultsSummary),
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
      const status = asString(t.status, 'Open');
      const priority = asString(t.priority, 'Medium');
      const subtasks = Array.isArray(t.subtasks)
        ? t.subtasks.filter(isObject).map((st, sIdx) => ({
            id: asString(st.id, `st_${idx}_${sIdx}`),
            text: asString(st.text),
            done: Boolean(st.done),
          })).filter((st) => st.text.trim().length > 0)
        : [];
      return {
        id: asString(t.id, `tsk_imp_${idx}`),
        title: asString(t.title),
        status: (VALID_TASK_STATUS.has(status) ? status : 'Open') as TaskItem['status'],
        priority: (VALID_PRIORITY.has(priority) ? priority : 'Medium') as TaskItem['priority'],
        dueDate: asString(t.dueDate),
        campaignId: asString(t.campaignId),
        featureId: asString(t.featureId),
        contentId: asString(t.contentId),
        partnerId: asString(t.partnerId),
        project: asString(t.project, 'General'),
        subtasks,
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
        ? p.history.filter(isObject).map((h, hIdx) => ({
            id: asString(h.id, `ph_${idx}_${hIdx}`),
            date: asString(h.date),
            summary: asString(h.summary),
          })).filter((h) => h.summary.trim().length > 0)
        : [];
      return {
        id: asString(p.id, `prt_imp_${idx}`),
        organization: asString(p.organization),
        contactPerson: asString(p.contactPerson),
        contactInfo: asString(p.contactInfo),
        category: asString(p.category, 'Brand / Partner'),
        opportunity: asString(p.opportunity),
        proposalStatus: asString(p.proposalStatus, 'Not sent'),
        lastContactDate: asString(p.lastContactDate),
        nextFollowUp: asString(p.nextFollowUp),
        stage: (VALID_PARTNER_STAGE.has(stage) ? stage : 'Prospect') as Partnership['stage'],
        campaignId: asString(p.campaignId),
        expectedValue: asString(p.expectedValue),
        outcome: asString(p.outcome),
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
    notes: asString(e.notes),
  }));
}

function sanitizeExperiments(raw: unknown, fallback: GrowthExperiment[]): GrowthExperiment[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(isObject).map((e, idx) => {
    const status = asString(e.status, 'Planned');
    return {
      id: asString(e.id, `gexp_${idx}`),
      title: asString(e.title, 'Experiment'),
      channel: asString(e.channel),
      hypothesis: asString(e.hypothesis),
      metricToWatch: asString(e.metricToWatch),
      status: (['Planned', 'Running', 'Completed', 'Paused'].includes(status) ? status : 'Planned') as GrowthExperiment['status'],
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
  return raw.filter(isObject).map((r, idx) => ({
    id: asString(r.id, `revw_${idx}`),
    periodType: (asString(r.periodType) === 'Monthly' ? 'Monthly' : 'Weekly') as PeriodicReview['periodType'],
    periodLabel: asString(r.periodLabel, 'Review'),
    wins: asString(r.wins),
    blockers: asString(r.blockers),
    nextPriorities: asString(r.nextPriorities),
    createdAt: asString(r.createdAt, new Date().toISOString()),
  }));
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
        archived: Boolean(n.archived),
        pinned: Boolean(n.pinned),
        createdAt: asString(n.createdAt, new Date().toISOString()),
        updatedAt: asString(n.updatedAt, new Date().toISOString()),
      };
    });
}

function sanitizeActivity(raw: unknown): ActivityEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isObject).map((a, idx) => ({
    id: asString(a.id, `act_imp_${idx}`),
    action: asString(a.action, 'Updated'),
    entity: asString(a.entity, 'Workspace'),
    detail: asString(a.detail),
    timestamp: asString(a.timestamp, new Date().toISOString()),
  })).slice(0, 80);
}

/**
 * Safely validates and migrates v1 or v2 saved data without losing ANY existing user records.
 * When upgrading from v1 -> v2, new departments & missing signature campaigns/ideas are appended cleanly.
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
    'strategy' in raw;

  if (!hasAnyDomainKey) return null;

  const prevVersion = asNumber(raw.schemaVersion, 1);

  let content = Array.isArray(raw.content) ? sanitizeContent(raw.content) : starter.content;
  let campaigns = Array.isArray(raw.campaigns) ? sanitizeCampaigns(raw.campaigns) : starter.campaigns;

  // Non-destructive v1 -> v2 seed enrichment (never deletes or overwrites user items)
  if (prevVersion < 2) {
    const existingCampaignIds = new Set(campaigns.map((c) => c.id));
    const existingCampaignNames = new Set(campaigns.map((c) => c.name.trim().toLowerCase()));
    const missingSignature = starter.campaigns.filter(
      (c) => !existingCampaignIds.has(c.id) && !existingCampaignNames.has(c.name.trim().toLowerCase())
    );
    if (missingSignature.length > 0) {
      campaigns = [...campaigns, ...missingSignature];
    }

    const existingContentIds = new Set(content.map((c) => c.id));
    const existingTitles = new Set(content.map((c) => c.title.trim().toLowerCase()));
    const missingIdeas = starter.content.filter(
      (c) => !existingContentIds.has(c.id) && !existingTitles.has(c.title.trim().toLowerCase())
    );
    if (missingIdeas.length > 0) {
      content = [...content, ...missingIdeas];
    }
  }

  content = ensureUniqueIds(content, (c) => c.title);
  campaigns = ensureUniqueIds(campaigns, (c) => c.name);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated: asString(raw.lastUpdated, new Date().toISOString()),
    brand: sanitizeBrand(raw.brand, starter.brand),
    targets: sanitizeTargets(raw.targets, starter.targets),
    targets90d: sanitizeTargets90d(raw.targets90d, starter.targets90d),
    strategy: sanitizeStrategy(raw.strategy, starter.strategy),
    content,
    campaigns,
    tasks: ensureUniqueIds(Array.isArray(raw.tasks) ? sanitizeTasks(raw.tasks) : starter.tasks, (t) => t.title),
    partnerships: ensureUniqueIds(
      Array.isArray(raw.partnerships) ? sanitizePartnerships(raw.partnerships) : starter.partnerships,
      (p) => p.organization
    ),
    metrics: ensureUniqueIds(sanitizeMetrics(raw.metrics, starter.metrics), (m) => m.date),
    productFeatures: ensureUniqueIds(sanitizeFeatures(raw.productFeatures, starter.productFeatures), (f) => f.name),
    productBugs: ensureUniqueIds(sanitizeBugs(raw.productBugs), (b) => b.title),
    userFeedback: ensureUniqueIds(sanitizeFeedback(raw.userFeedback), (f) => f.summary),
    revenueStreams: ensureUniqueIds(sanitizeRevenue(raw.revenueStreams, starter.revenueStreams), (r) => r.name),
    expenses: ensureUniqueIds(sanitizeExpenses(raw.expenses), (e) => `${e.date}:${e.label}`),
    experiments: ensureUniqueIds(sanitizeExperiments(raw.experiments, starter.experiments), (e) => e.title),
    referrals: ensureUniqueIds(sanitizeReferrals(raw.referrals, starter.referrals), (r) => r.name),
    decisions: ensureUniqueIds(sanitizeDecisions(raw.decisions, starter.decisions), (d) => d.title),
    links: ensureUniqueIds(sanitizeLinks(raw.links, starter.links), (l) => l.label),
    reviews: ensureUniqueIds(sanitizeReviews(raw.reviews), (r) => r.periodLabel),
    notes: ensureUniqueIds(Array.isArray(raw.notes) ? sanitizeNotes(raw.notes) : starter.notes, (n) => n.title),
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

export function savePersistedState(state: AppState): { ok: boolean; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Local storage unavailable.' };
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save data to browser storage.',
    };
  }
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
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJson(text: string): { state?: AppState; error?: string } {
  try {
    const parsed: unknown = JSON.parse(text);
    const candidate = isObject(parsed) && isObject(parsed.data) ? parsed.data : parsed;
    const validated = validateAndMigrateState(candidate);
    if (!validated) {
      return { error: 'This JSON file does not contain valid RADAA HQ workspace data.' };
    }
    return { state: validated };
  } catch {
    return { error: 'Could not parse JSON file. Please select a valid backup exported from RADAA HQ.' };
  }
}
