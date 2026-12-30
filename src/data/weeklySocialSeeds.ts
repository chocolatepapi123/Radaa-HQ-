import type {
  ContentItem,
  ContentStatus,
  Platform,
  ProductionStage,
  RecurringSeries,
  StoryFormat,
  StoryFrame,
  StoryPlatformTarget,
  StorySequence,
  StoryStatus,
  WorkflowStage,
} from '../types/growth';

export const PRIMARY_SOCIAL_ACCOUNTS = [
  {
    platform: 'Instagram' as Platform,
    handle: 'radaa.app',
    url: 'https://www.instagram.com/radaa.app',
    role: 'Polished carousels, clean Reels, interactive Stories (polls, questions, countdowns & link stickers).',
    accent: '#E1306C',
  },
  {
    platform: 'TikTok' as Platform,
    handle: '@radaa_app',
    url: 'https://www.tiktok.com/@radaa_app',
    role: 'Discovery-led short videos with sharp hooks, casual Stories, reposts & community engagement.',
    accent: '#111318',
  },
];

export const WORKFLOW_STAGES: WorkflowStage[] = [
  'IDEA',
  'PLANNED',
  'IN PRODUCTION',
  'READY',
  'PUBLISHED',
  'REVIEWED',
];

export const WORKFLOW_STAGE_LABELS: Record<WorkflowStage, string> = {
  IDEA: 'Idea',
  PLANNED: 'Planned',
  'IN PRODUCTION': 'In Production',
  READY: 'Ready',
  PUBLISHED: 'Published',
  REVIEWED: 'Reviewed',
};

export const RECURRING_SERIES_LIST: RecurringSeries[] = [
  'Radaa Top 10',
  'Where To Go When...',
  'The Radaa Shortlist',
  'Radaa Finds',
  'Your Next Move',
  'Radaa Community',
];

export const STORY_FORMATS: StoryFormat[] = [
  'image',
  'video',
  'text',
  'poll',
  'question',
  'countdown',
  'repost',
  'link',
];

export const STORY_FORMAT_LABELS: Record<StoryFormat, string> = {
  image: 'Image',
  video: 'Video',
  text: 'Text',
  poll: 'Poll',
  question: 'Question',
  countdown: 'Countdown',
  repost: 'Repost',
  link: 'Link',
};

export const STORY_STATUSES: StoryStatus[] = [
  'Idea',
  'Awaiting Asset',
  'Ready',
  'Published',
  'Reviewed',
];

export const STORY_PLATFORM_TARGETS: StoryPlatformTarget[] = ['Instagram', 'TikTok', 'Both'];

export interface WeeklyDayBlueprint {
  dayIndex: number; // 0 = Monday ... 6 = Sunday
  dayName: string;
  shortName: string;
  theme: string;
  pillar: RecurringSeries;
  defaultFormat: string;
  defaultPlatform: Platform;
  lighterDay?: boolean;
  feedSummary: string;
  feedExamples: string[];
  storyPrompts: Array<{
    text: string;
    format: StoryFormat;
    platform: StoryPlatformTarget;
    cta: string;
    interactivePrompt?: string;
    plannedTime: string;
  }>;
}

export const WEEKLY_SOCIAL_OPERATING_SYSTEM: WeeklyDayBlueprint[] = [
  {
    dayIndex: 0,
    dayName: 'Monday',
    shortName: 'Mon',
    theme: "What's Happening This Week?",
    pillar: 'Radaa Top 10',
    defaultFormat: 'Carousel',
    defaultPlatform: 'Instagram',
    feedSummary: 'Radaa Top 10 Events This Week, In Cinema This Week & weekly rankings.',
    feedExamples: [
      'Radaa Top 10 Events This Week',
      'In Cinema This Week',
      'Relevant additional weekly rankings',
    ],
    storyPrompts: [
      { text: 'New week, new rada.', format: 'text', platform: 'Both', cta: '', plannedTime: '09:00' },
      { text: 'Events worth checking out this week.', format: 'image', platform: 'Both', cta: 'Check details on Radaa', plannedTime: '11:30' },
      { text: 'Cinema recommendations.', format: 'image', platform: 'Instagram', cta: 'See showtimes on Radaa', plannedTime: '13:30' },
      { text: 'Have you made plans yet?', format: 'poll', platform: 'Instagram', cta: 'Vote now', interactivePrompt: 'Locked in / Still figuring it out', plannedTime: '16:30' },
      { text: 'Explore more on Radaa.', format: 'link', platform: 'Instagram', cta: 'Open radaa.app', plannedTime: '19:00' },
    ],
  },
  {
    dayIndex: 1,
    dayName: 'Tuesday',
    shortName: 'Tue',
    theme: 'Where To Go When...',
    pillar: 'Where To Go When...',
    defaultFormat: 'Carousel',
    defaultPlatform: 'Instagram',
    feedSummary: 'Occasion-based venue recommendation carousel.',
    feedExamples: [
      'Places for a first date',
      'Where to go when you want a quiet date',
      'Where to take friends visiting Nairobi',
      'Where to work outside the house',
      'Where to go with KSh 1,000',
      'Where to celebrate your birthday',
    ],
    storyPrompts: [
      { text: 'Feature a venue.', format: 'image', platform: 'Both', cta: 'Save this spot', plannedTime: '10:00' },
      { text: 'Venue recommendations.', format: 'image', platform: 'Both', cta: 'See full list on Radaa', plannedTime: '12:30' },
      { text: 'Kilimani vs Westlands?', format: 'poll', platform: 'Instagram', cta: 'Pick your side', interactivePrompt: 'Kilimani / Westlands', plannedTime: '15:00' },
      { text: 'Ask followers for their favourite date spots.', format: 'question', platform: 'Instagram', cta: 'Drop your pick', interactivePrompt: 'Best date spot in Nairobi?', plannedTime: '17:30' },
      { text: 'Link to Radaa.', format: 'link', platform: 'Instagram', cta: 'Browse spots on radaa.app', plannedTime: '19:30' },
    ],
  },
  {
    dayIndex: 2,
    dayName: 'Wednesday',
    shortName: 'Wed',
    theme: 'Radaa Finds',
    pillar: 'Radaa Finds',
    defaultFormat: 'Reel / TikTok',
    defaultPlatform: 'TikTok',
    feedSummary: 'Short-form discovery content for Instagram Reels and TikTok.',
    feedExamples: [
      "A Nairobi spot you probably haven't tried",
      'Hidden gems worth checking out',
      'Interesting experiences',
      'Three things to do in Nairobi',
      'A place worth adding to your bucket list',
    ],
    storyPrompts: [
      { text: 'Midweek mood check.', format: 'text', platform: 'Both', cta: '', plannedTime: '09:30' },
      { text: 'Radaa Find of the Day.', format: 'video', platform: 'Both', cta: 'Watch the full find', plannedTime: '12:30' },
      { text: 'Staying in or stepping out?', format: 'poll', platform: 'Instagram', cta: 'Vote', interactivePrompt: 'Staying in / Stepping out', plannedTime: '15:30' },
      { text: 'Ukona Rada?', format: 'question', platform: 'Both', cta: 'Tell us your midweek plan', interactivePrompt: 'Ukona Rada? Drop yours', plannedTime: '18:00' },
      { text: 'Interesting venue or experience discovery.', format: 'video', platform: 'TikTok', cta: 'Follow @radaa_app for more', plannedTime: '20:00' },
    ],
  },
  {
    dayIndex: 3,
    dayName: 'Thursday',
    shortName: 'Thu',
    theme: 'The Radaa Shortlist',
    pillar: 'The Radaa Shortlist',
    defaultFormat: 'Carousel',
    defaultPlatform: 'Instagram',
    feedSummary: 'Comparison-based recommendation carousels.',
    feedExamples: [
      'Three brunch spots, different budgets',
      'Four date-night restaurants',
      'Kilimani vs Westlands: where to eat?',
      'Coffee shops for different moods',
      'Rooftops worth visiting',
      'Three ways to spend your Saturday',
    ],
    storyPrompts: [
      { text: 'Weekend is almost here.', format: 'text', platform: 'Both', cta: '', plannedTime: '09:30' },
      { text: 'Share one or two shortlist recommendations.', format: 'image', platform: 'Both', cta: 'Save the shortlist', plannedTime: '12:00' },
      { text: 'Dinner date or night out?', format: 'poll', platform: 'Instagram', cta: 'Vote your vibe', interactivePrompt: 'Dinner date / Night out', plannedTime: '15:00' },
      { text: 'Weekend countdown.', format: 'countdown', platform: 'Instagram', cta: 'Tap to remind yourself', interactivePrompt: 'Weekend Rada', plannedTime: '17:30' },
      { text: 'Encourage followers to plan ahead on Radaa.', format: 'link', platform: 'Instagram', cta: 'Plan your weekend on radaa.app', plannedTime: '19:30' },
    ],
  },
  {
    dayIndex: 4,
    dayName: 'Friday',
    shortName: 'Fri',
    theme: 'Weekend Rada',
    pillar: 'Radaa Top 10',
    defaultFormat: 'Carousel',
    defaultPlatform: 'Instagram',
    feedSummary: 'Radaa Top 10 Events This Weekend, In Cinema This Weekend & last-minute picks.',
    feedExamples: [
      'Radaa Top 10 Events This Weekend',
      'In Cinema This Weekend',
      'Weekend experiences and activities',
      'Relevant last-minute recommendations',
    ],
    storyPrompts: [
      { text: 'RADA NI GANI THIS WEEKEND??', format: 'text', platform: 'Both', cta: '', plannedTime: '09:00' },
      { text: 'Events worth checking out.', format: 'image', platform: 'Both', cta: 'Save for tonight', plannedTime: '11:30' },
      { text: 'More weekend events.', format: 'image', platform: 'Both', cta: 'Check venue & time', plannedTime: '13:30' },
      { text: 'Movies and showtimes.', format: 'image', platform: 'Instagram', cta: 'View cinemas on Radaa', plannedTime: '15:30' },
      { text: 'What are you attending?', format: 'question', platform: 'Instagram', cta: 'Reply with your plan', interactivePrompt: 'What are you attending this weekend?', plannedTime: '17:30' },
      { text: 'Explore more on Radaa.', format: 'link', platform: 'Instagram', cta: 'Browse events on radaa.app', plannedTime: '19:00' },
    ],
  },
  {
    dayIndex: 5,
    dayName: 'Saturday',
    shortName: 'Sat',
    theme: 'Your Next Move',
    pillar: 'Your Next Move',
    defaultFormat: 'Carousel',
    defaultPlatform: 'Instagram',
    feedSummary: 'Experience-led recommendation carousel.',
    feedExamples: [
      'Date Bila Pressure',
      'Choma Na Crew Yako',
      'Nairobi After Dark',
      "Coffee N' Catch-up",
      'Tokea Nje Kidogo',
      'Sunset Chasers',
      'A Little Adventure',
    ],
    storyPrompts: [
      { text: "So, what's the move?", format: 'text', platform: 'Both', cta: '', plannedTime: '10:00' },
      { text: 'Your Next Move recommendation.', format: 'image', platform: 'Both', cta: 'Share with your crew', plannedTime: '12:30' },
      { text: 'Feature a venue or experience.', format: 'video', platform: 'Both', cta: 'Save for later', plannedTime: '15:00' },
      { text: 'Repost relevant audience content.', format: 'repost', platform: 'Both', cta: 'Tag @radaa.app to get reposted', plannedTime: '17:30' },
      { text: 'Ukona Rada? Share your plans.', format: 'question', platform: 'Both', cta: 'Tag us in your move', interactivePrompt: 'Where are you outside today?', plannedTime: '19:30' },
    ],
  },
  {
    dayIndex: 6,
    dayName: 'Sunday',
    shortName: 'Sun',
    theme: 'The Radaa Community',
    pillar: 'Radaa Community',
    defaultFormat: 'Single image',
    defaultPlatform: 'Instagram',
    lighterDay: true,
    feedSummary: 'Optional community-led content depending on available material (lighter production day).',
    feedExamples: [
      'Weekend community recap & shoutouts',
      'Follower-recommended Nairobi spots',
      'Lighter brand or poll wrap-up',
    ],
    storyPrompts: [
      { text: 'How was your weekend?', format: 'text', platform: 'Both', cta: '', plannedTime: '11:00' },
      { text: 'Worth it or overrated?', format: 'poll', platform: 'Instagram', cta: 'Be honest', interactivePrompt: 'Worth it / Overrated', plannedTime: '13:30' },
      { text: 'Audience recommendations.', format: 'repost', platform: 'Both', cta: 'Thanks for sharing', plannedTime: '15:30' },
      { text: 'What place should we feature next?', format: 'question', platform: 'Instagram', cta: 'Nominate a spot', interactivePrompt: 'What place should we feature next?', plannedTime: '17:30' },
      { text: "Tease next week's discoveries.", format: 'text', platform: 'Both', cta: 'New Top 10 drops Monday', plannedTime: '19:30' },
    ],
  },
];

// ============================================================
// Workflow Stage <-> Production Stage <-> Legacy ContentStatus
// ============================================================

export function resolveWorkflowStage(
  item: Pick<ContentItem, 'workflowStage' | 'stage' | 'status'>
): WorkflowStage {
  if (item.workflowStage && WORKFLOW_STAGES.includes(item.workflowStage)) {
    return item.workflowStage;
  }
  if (item.status === 'Published' || item.stage === 'Published') return 'PUBLISHED';
  if (item.status === 'Ready' || item.stage === 'Review') return 'READY';
  if (item.status === 'Draft' || item.stage === 'Design' || item.stage === 'Verification') return 'IN PRODUCTION';
  if (item.status === 'Scheduled' || item.stage === 'Scheduled') return 'PLANNED';
  if (item.stage === 'Research') return 'IN PRODUCTION';
  return 'IDEA';
}

export function workflowStageToLegacyFields(
  workflowStage: WorkflowStage,
  hasScheduledDate: boolean
): { status: ContentStatus; stage: ProductionStage } {
  switch (workflowStage) {
    case 'IDEA':
      return { status: 'Idea', stage: 'Idea' };
    case 'PLANNED':
      return { status: hasScheduledDate ? 'Scheduled' : 'Idea', stage: hasScheduledDate ? 'Scheduled' : 'Research' };
    case 'IN PRODUCTION':
      return { status: 'Draft', stage: 'Design' };
    case 'READY':
      return { status: hasScheduledDate ? 'Scheduled' : 'Ready', stage: hasScheduledDate ? 'Scheduled' : 'Review' };
    case 'PUBLISHED':
      return { status: 'Published', stage: 'Published' };
    case 'REVIEWED':
      return { status: 'Published', stage: 'Published' };
  }
}

export function inferRecurringSeries(item: Pick<ContentItem, 'socialPillar' | 'editorialSeries' | 'show' | 'title'>): RecurringSeries | undefined {
  if (item.socialPillar) return item.socialPillar;
  if (item.editorialSeries === 'Where To Go When…') return 'Where To Go When...';
  if (item.editorialSeries === 'The Radaa Shortlist') return 'The Radaa Shortlist';
  if (item.show === 'Radaa Finds') return 'Radaa Finds';
  if (item.show === "What's the Move?") return 'Your Next Move';
  if (item.show === 'The Group Chat') return 'Radaa Community';
  const t = item.title.toLowerCase();
  if (t.includes('top 10') || t.includes('in cinema')) return 'Radaa Top 10';
  if (t.includes('where to go when')) return 'Where To Go When...';
  if (t.includes('shortlist')) return 'The Radaa Shortlist';
  if (t.includes('find') || t.includes('hidden gem')) return 'Radaa Finds';
  if (t.includes('next move') || t.includes('date bila pressure') || t.includes('choma na crew') || t.includes('after dark')) return 'Your Next Move';
  if (t.includes('community')) return 'Radaa Community';
  return undefined;
}

// ============================================================
// Date & Week Helpers (Monday-anchored YYYY-MM-DD)
// ============================================================

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function getMondayOfWeekISO(anchorIso: string): string {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const offsetToMon = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - offsetToMon);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function getWeekDatesISO(mondayIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDaysISO(mondayIso, i));
}

export function getDayIndexFromISO(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (dt.getDay() + 6) % 7; // 0 = Mon ... 6 = Sun
}

export function formatWeekRangeLabel(mondayIso: string): string {
  const sundayIso = addDaysISO(mondayIso, 6);
  const [sy, sm, sd] = mondayIso.split('-').map(Number);
  const [ey, em, ed] = sundayIso.split('-').map(Number);
  const s = new Date(sy, sm - 1, sd);
  const e = new Date(ey, em - 1, ed);
  const startLabel = s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const endLabel = e.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

export function buildFramesFromBlueprint(
  blueprint: WeeklyDayBlueprint,
  idPrefix: string
): StoryFrame[] {
  return blueprint.storyPrompts.map((prompt, idx) => ({
    id: `${idPrefix}_f${idx + 1}`,
    order: idx,
    text: prompt.text,
    platform: prompt.platform,
    format: prompt.format,
    interactivePrompt: prompt.interactivePrompt,
    assetRef: '',
    cta: prompt.cta,
    plannedTime: prompt.plannedTime,
    status: 'Idea',
    notes: '',
    assetsReady: false,
  }));
}

export function createStarterStorySequences(referenceIso?: string): StorySequence[] {
  const baseDate = referenceIso || (() => {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Nairobi',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  })();
  const monday = getMondayOfWeekISO(baseDate);
  const now = new Date().toISOString();

  return WEEKLY_SOCIAL_OPERATING_SYSTEM.map((bp, idx) => {
    const id = `str_wk_${bp.shortName.toLowerCase()}`;
    return {
      id,
      title: `${bp.dayName} — ${bp.theme}`,
      dayTheme: bp.theme,
      pillar: bp.pillar,
      platform: bp.dayIndex === 2 ? 'Both' : 'Both',
      scheduledDate: addDaysISO(monday, idx),
      scheduledTime: bp.storyPrompts[0]?.plannedTime ?? '09:30',
      status: 'Idea',
      notes: bp.lighterDay
        ? 'Lighter production day — prioritise audience engagement & next-week tease.'
        : 'Template sequence ready for assets & scheduling. Manual publishing only.',
      frames: buildFramesFromBlueprint(bp, id),
      performance: {
        views: 0,
        replies: 0,
        linkClicks: 0,
        pollParticipation: 0,
        dataSource: 'manual',
      },
      createdAt: now,
      updatedAt: now,
    };
  });
}

export function computeSequenceStatus(frames: StoryFrame[], currentStatus: StoryStatus): StoryStatus {
  if (frames.length === 0) return currentStatus;
  if (frames.every((f) => f.status === 'Reviewed')) return 'Reviewed';
  if (frames.every((f) => f.status === 'Published' || f.status === 'Reviewed')) return 'Published';
  if (frames.every((f) => f.status === 'Ready' || f.status === 'Published' || f.status === 'Reviewed')) return 'Ready';
  if (frames.some((f) => f.status === 'Awaiting Asset')) return 'Awaiting Asset';
  return currentStatus;
}
