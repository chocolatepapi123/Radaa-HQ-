import type {
  ContentItem,
  ContentObjective,
  ContentStatus,
  EditorialSeries,
  Platform,
  ProductionStage,
  RadaaListingStatus,
  VenueRecord,
  VenueVerificationStatus,
} from '../types/growth';

const SEED_TS = '2026-12-21T08:00:00.000Z';

export const PRODUCTION_STAGES: ProductionStage[] = [
  'Idea',
  'Research',
  'Verification',
  'Design',
  'Review',
  'Scheduled',
  'Published',
];

export const CONTENT_OBJECTIVES: ContentObjective[] = [
  'Awareness',
  'Engagement',
  'Discovery',
  'Acquisition',
  'Retention',
];

export const EDITORIAL_SERIES_LIST: EditorialSeries[] = [
  'Places Worth Knowing',
  'Where To Go When…',
  'The Radaa Shortlist',
  'Nairobi, Explored',
];

export const VENUE_VERIFICATION_STATUSES: VenueVerificationStatus[] = [
  'Not researched',
  'Researching',
  'Needs verification',
  'Verified',
  'Rejected',
];

export const RADAA_LISTING_STATUSES: RadaaListingStatus[] = [
  'Unknown',
  'Listed on Radaa',
  'Not yet listed',
  'Pending check',
];

export const CONTENT_PLATFORMS: Platform[] = [
  'Instagram',
  'TikTok',
  'X',
  'WhatsApp',
  'Facebook',
  'YouTube',
  'Google Search',
  'Other',
];

export const EDITORIAL_SERIES_META: Array<{
  name: EditorialSeries;
  shortDesc: string;
  angle: string;
  subTopics: string[];
}> = [
  {
    name: 'Places Worth Knowing',
    shortDesc: 'Individual venue spotlights.',
    angle: 'Focused single-spot features explaining what makes one Nairobi venue genuinely worth visiting.',
    subTopics: [
      'Signature vibe & standout dish or drink',
      'Exact neighbourhood & practical access notes',
      'Verified price range & best time to go',
    ],
  },
  {
    name: 'Where To Go When…',
    shortDesc: 'Occasion-based recommendations.',
    angle: 'Practical picks matched to real Nairobi moments, moods, and budgets.',
    subTopics: [
      'Places for a first date',
      'Somewhere quiet for a date',
      'When friends visit Nairobi',
      'Places to work outside the house',
      'Where to go with KSh 1,000',
      'Birthday venues',
      'Places for a group hangout',
    ],
  },
  {
    name: 'The Radaa Shortlist',
    shortDesc: 'Curated comparisons.',
    angle: 'Side-by-side picks that help people decide faster instead of scrolling endlessly.',
    subTopics: [
      'Three brunch spots, three different moods',
      'Coffee shops for different moods',
      'Date-night restaurants',
      'Kilimani vs Westlands',
      'Same budget, different experiences',
    ],
  },
  {
    name: 'Nairobi, Explored',
    shortDesc: 'Neighbourhood guides, hidden gems and experiences.',
    angle: 'Editorial guides to pockets of Nairobi — routes, lesser-known finds, and full day/evening plans.',
    subTopics: [
      'Neighbourhood pocket guides',
      'Hidden gems beyond the obvious spots',
      'Multi-stop outing itineraries',
    ],
  },
];

export const EDITORIAL_GUIDELINES = {
  brandPositioning:
    'Radaa helps people discover places, events and things to do around Nairobi.',
  voice:
    'Kenyan English, natural, confident, interesting and conversational. Some Sheng is acceptable where it feels natural, but avoid forced slang and excessive Swahili.',
  principles: [
    'Every recommendation must have a reason.',
    'Mention neighbourhoods.',
    'Verify prices before publishing.',
    'Be honest about research and visits.',
    'Mix popular venues with less obvious discoveries.',
    'Use real venue imagery from official or permitted sources.',
    'Clearly disclose sponsored content.',
    'Avoid generic AI-sounding captions.',
    'Make every post useful enough to save or share.',
  ],
  visualDirection: [
    'Clean editorial layouts.',
    'Radaa orange as an accent.',
    'Strong photography.',
    'Restrained branding.',
    'Readable typography.',
    'Avoid overcrowded slides.',
  ],
};

/**
 * Bidirectional mapping so Kanban stages and legacy ContentStatus stay
 * synchronized on the exact same ContentItem record.
 */
export function stageToContentStatus(stage: ProductionStage): ContentStatus {
  if (stage === 'Idea') return 'Idea';
  if (stage === 'Research' || stage === 'Verification' || stage === 'Design') return 'Draft';
  if (stage === 'Review') return 'Ready';
  if (stage === 'Scheduled') return 'Scheduled';
  return 'Published';
}

export function resolveContentStage(item: Pick<ContentItem, 'stage' | 'status'>): ProductionStage {
  if (item.stage && PRODUCTION_STAGES.includes(item.stage)) {
    return item.stage;
  }
  if (item.status === 'Idea') return 'Idea';
  if (item.status === 'Draft') return 'Design';
  if (item.status === 'Ready') return 'Review';
  if (item.status === 'Scheduled') return 'Scheduled';
  return 'Published';
}

export function getItemPlatforms(item: Pick<ContentItem, 'platform' | 'platforms'>): Platform[] {
  if (item.platforms && item.platforms.length > 0) {
    return item.platforms;
  }
  return [item.platform];
}

export function isAwaitingResearch(item: ContentItem): boolean {
  const stage = resolveContentStage(item);
  if (item.archived) return false;
  if (stage === 'Published' || stage === 'Scheduled') return false;
  return (
    stage === 'Research' ||
    stage === 'Verification' ||
    item.verificationStatus === 'Not researched' ||
    item.verificationStatus === 'Needs verification' ||
    item.verificationStatus === 'Researching'
  );
}

/**
 * Candidate Nairobi venues seeded for editorial research.
 * Deliberately left unverified with no invented prices, addresses, or visit claims.
 */
export const starterCandidateVenues: VenueRecord[] = [
  ['ven_mode_cafe', 'Mode Cafe'],
  ['ven_about_thyme', 'About Thyme'],
  ['ven_rumi_cafe', 'Rumi Cafe'],
  ['ven_the_view', 'The View'],
  ['ven_amaica', 'Amaica Restaurant'],
  ['ven_unseen_nairobi', 'Unseen Nairobi'],
  ['ven_connect_coffee', 'Connect Coffee Hurlingham'],
  ['ven_diletto_coffee', 'Diletto Coffee Specialty'],
  ['ven_kosewe_ranalo', "K'Osewe Ranalo Foods"],
  ['ven_smothers_dishes', 'Smothers Dishes'],
  ['ven_malindi_dishes', 'Malindi Dishes'],
  ['ven_fifteen_rooftop', 'Fifteen Rooftop'],
  ['ven_mawimbi_seafood', 'Mawimbi Seafood Restaurant'],
  ['ven_tamarind_karen', 'Tamarind Restaurant Karen'],
].map(([id, name]) => ({
  id,
  name,
  neighbourhood: '',
  category: '',
  address: '',
  officialUrl: '',
  radaaListingStatus: 'Unknown',
  whyRecommended: '',
  priceRange: '',
  researchSource: '',
  imageSource: '',
  imagePermission: '',
  verificationStatus: 'Not researched',
  visitedByRadaa: false,
  workFriendlyChecked: false,
  notes: 'Candidate venue awaiting research. Do not publish prices, address, or listing status until verified.',
  createdAt: SEED_TS,
  updatedAt: SEED_TS,
}));

const emptyPerf = {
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
  appConversions: 0,
  dataSource: 'manual' as const,
};

function makeEditorialSeed(
  id: string,
  title: string,
  editorialSeries: EditorialSeries,
  objective: ContentObjective,
  editorialConcept: string,
  format: string,
  neighbourhood: string,
  tags: string[]
): ContentItem {
  return {
    id,
    title,
    platform: 'Instagram',
    platforms: ['Instagram', 'TikTok'],
    format,
    category: 'Discovery',
    show: 'Radaa Finds',
    editorialSeries,
    editorialConcept,
    description: editorialConcept,
    objective,
    tags,
    neighbourhood,
    venueIds: [],
    researchNotes: 'Awaiting research. Confirm venue details, Radaa listing status, pricing, and image permissions before moving to Design.',
    verificationStatus: 'Not researched',
    priceInfo: '',
    priceSource: '',
    imageSource: '',
    imagePermission: '',
    stage: 'Research',
    status: 'Idea',
    approvalStatus: 'Pending',
    priority: 'Medium',
    targetAudience: 'People exploring places and plans in Nairobi',
    productDestination: 'Spots',
    productionRequirements: 'Verified venue details + permitted real imagery',
    hook: '',
    script: '',
    supportingLine: '',
    caption: '',
    hashtags: '',
    creativeDirection: 'Clean editorial layout with strong real venue photography and restrained Radaa orange accents.',
    visualNotes: '',
    callToAction: '',
    assetRef: '',
    plannedDate: '',
    scheduledDate: '',
    publishedDate: '',
    archived: false,
    campaignId: '',
    notes: 'Seeded initial Spots Editorial idea — awaiting research, not yet verified.',
    performance: { ...emptyPerf },
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  };
}

/**
 * First batch of 9 Spots Editorial ideas.
 * These are IDEAS awaiting research — NOT verified recommendations.
 */
export const starterSpotsEditorialContent: ContentItem[] = [
  makeEditorialSeed(
    'cnt_ed_01',
    'Places for a First Date in Nairobi',
    'Where To Go When…',
    'Discovery',
    'First-date spots in Nairobi selected for easy conversation, approachable atmosphere, and clear neighbourhood context.',
    'Carousel',
    'Nairobi',
    ['spots-editorial', 'first-date', 'dates']
  ),
  makeEditorialSeed(
    'cnt_ed_02',
    'Three Brunch Spots, Three Different Moods',
    'The Radaa Shortlist',
    'Engagement',
    'Side-by-side comparison of three brunch venues with genuinely distinct moods so readers can pick the right fit.',
    'Carousel',
    'Nairobi',
    ['spots-editorial', 'brunch', 'shortlist']
  ),
  makeEditorialSeed(
    'cnt_ed_03',
    'Coffee Spot Worth Knowing in Kilimani',
    'Places Worth Knowing',
    'Discovery',
    'Focused spotlight on a standout Kilimani coffee spot with verified menu notes and honest atmosphere details.',
    'Reel / Carousel',
    'Kilimani',
    ['spots-editorial', 'coffee', 'kilimani']
  ),
  makeEditorialSeed(
    'cnt_ed_04',
    'When Friends Come to Nairobi',
    'Where To Go When…',
    'Discovery',
    'Go-to list for hosting out-of-town friends across food, atmosphere, and memorable Nairobi neighbourhoods.',
    'Carousel',
    'Nairobi',
    ['spots-editorial', 'visiting-friends', 'guide']
  ),
  makeEditorialSeed(
    'cnt_ed_05',
    'Coffee Shops for Different Moods',
    'The Radaa Shortlist',
    'Engagement',
    'Curated comparison of coffee spots matched to distinct moods (catch-up, quiet reading, or focused work — only claim work-friendly after checking facilities).',
    'Carousel',
    'Nairobi',
    ['spots-editorial', 'coffee', 'shortlist']
  ),
  makeEditorialSeed(
    'cnt_ed_06',
    'Where To Go When You Have KSh 1,000',
    'Where To Go When…',
    'Acquisition',
    'Practical Nairobi outing options built around verified KSh 1,000 pricing with source confirmation before publishing.',
    'Carousel / Short Video',
    'Nairobi',
    ['spots-editorial', 'budget', 'ksh-1000']
  ),
  makeEditorialSeed(
    'cnt_ed_07',
    'Places for a Quiet Date',
    'Where To Go When…',
    'Discovery',
    'Calm, low-noise date recommendations where conversation actually comes first — verify ambiance before publishing.',
    'Carousel',
    'Nairobi',
    ['spots-editorial', 'quiet-date', 'dates']
  ),
  makeEditorialSeed(
    'cnt_ed_08',
    'Birthday Venues Worth Considering',
    'Where To Go When…',
    'Discovery',
    'Group-friendly Nairobi venues worth considering for birthdays, with verified booking and budget notes.',
    'Carousel',
    'Nairobi',
    ['spots-editorial', 'birthdays', 'groups']
  ),
  makeEditorialSeed(
    'cnt_ed_09',
    'Kilimani vs Westlands: Where Should You Go?',
    'The Radaa Shortlist',
    'Engagement',
    'Practical neighbourhood comparison helping Nairobians choose between Kilimani and Westlands depending on their plan.',
    'Carousel / Poll',
    'Kilimani & Westlands',
    ['spots-editorial', 'kilimani', 'westlands', 'comparison']
  ),
];
