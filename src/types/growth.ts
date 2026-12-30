export type NavSection =
  | 'dashboard'
  | 'strategy'
  | 'community'
  | 'content'
  | 'planner'
  | 'campaigns'
  | 'partnerships'
  | 'product'
  | 'business'
  | 'tasks'
  | 'analytics'
  | 'notes'
  | 'settings';

export type Platform =
  | 'Instagram'
  | 'TikTok'
  | 'Facebook'
  | 'WhatsApp'
  | 'YouTube'
  | 'X'
  | 'Google Search'
  | 'Other';

export type ContentStatus = 'Idea' | 'Draft' | 'Ready' | 'Scheduled' | 'Published';

export type ProductionStage =
  | 'Idea'
  | 'Research'
  | 'Verification'
  | 'Design'
  | 'Review'
  | 'Scheduled'
  | 'Published';

export type ContentObjective =
  | 'Awareness'
  | 'Engagement'
  | 'Discovery'
  | 'Acquisition'
  | 'Retention';

export type EditorialSeries =
  | 'Places Worth Knowing'
  | 'Where To Go When…'
  | 'The Radaa Shortlist'
  | 'Nairobi, Explored';

export type WorkflowStage =
  | 'IDEA'
  | 'PLANNED'
  | 'IN PRODUCTION'
  | 'READY'
  | 'PUBLISHED'
  | 'REVIEWED';

export type RecurringSeries =
  | 'Radaa Top 10'
  | 'Where To Go When...'
  | 'The Radaa Shortlist'
  | 'Radaa Finds'
  | 'Your Next Move'
  | 'Radaa Community';

export type StoryPlatformTarget = 'Instagram' | 'TikTok' | 'Both';

export type StoryFormat =
  | 'image'
  | 'video'
  | 'text'
  | 'poll'
  | 'question'
  | 'countdown'
  | 'repost'
  | 'link';

export type StoryStatus = 'Idea' | 'Awaiting Asset' | 'Ready' | 'Published' | 'Reviewed';

export interface StoryFrame {
  id: string;
  order: number;
  text: string;
  platform: StoryPlatformTarget;
  format: StoryFormat;
  interactivePrompt?: string;
  assetRef: string;
  cta: string;
  plannedTime: string;
  status: StoryStatus;
  notes: string;
  assetsReady?: boolean;
}

export interface StoryPerformance {
  views: number;
  replies: number;
  linkClicks: number;
  pollParticipation: number;
  completionRate?: number;
  forwardTaps?: number;
  backTaps?: number;
  dataSource: 'manual';
}

export interface StorySequence {
  id: string;
  title: string;
  dayTheme: string;
  pillar: RecurringSeries;
  platform: StoryPlatformTarget;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: StoryStatus;
  notes: string;
  linkedContentId?: string;
  frames: StoryFrame[];
  publishedDate?: string;
  performance: StoryPerformance;
  createdAt: string;
  updatedAt: string;
}

export type ContentHqTab =
  | 'weekly'
  | 'feed'
  | 'stories'
  | 'performance'
  | 'library'
  | 'spots'
  | 'guidelines';

export type VenueVerificationStatus =
  | 'Not researched'
  | 'Researching'
  | 'Needs verification'
  | 'Verified'
  | 'Rejected';

export type RadaaListingStatus =
  | 'Unknown'
  | 'Listed on Radaa'
  | 'Not yet listed'
  | 'Pending check';

export interface VenueRecord {
  id: string;
  name: string;
  neighbourhood: string;
  category: string;
  address: string;
  officialUrl: string;
  radaaListingStatus: RadaaListingStatus;
  whyRecommended: string;
  priceRange: string;
  researchSource: string;
  imageSource: string;
  imagePermission: string;
  verificationStatus: VenueVerificationStatus;
  visitedByRadaa?: boolean;
  workFriendlyChecked?: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ContentApprovalStatus = 'Pending' | 'Approved' | 'Changes needed';

export type ContentShow =
  | "What's the Move?"
  | 'The Group Chat'
  | 'Radaa Finds'
  | 'Outside with Radaa'
  | 'Make a Plan'
  | 'General';

export type ContentCategory =
  | 'Discovery'
  | 'Social/community'
  | 'Product education'
  | 'Promotional'
  | 'Partnerships'
  | 'Founder-led';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export type CampaignStatus = 'Planned' | 'Active' | 'Paused' | 'Completed' | 'Archived';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export type TaskStatus = 'Not started' | 'In progress' | 'Blocked' | 'Completed' | 'Cancelled';

export type ProjectStatus = 'Not started' | 'In progress' | 'Blocked' | 'Completed' | 'Cancelled' | 'Archived';

export type PartnerStage =
  | 'Prospect'
  | 'Researching'
  | 'Contacted'
  | 'Conversation started'
  | 'Negotiating'
  | 'Confirmed'
  | 'Declined'
  | 'Archived';

export type NoteCategory =
  | 'Marketing idea'
  | 'Product growth'
  | 'Campaign concept'
  | 'Partnership'
  | 'Event concept'
  | 'Experiment'
  | 'Meeting note'
  | 'Strategy note'
  | 'Strategic question'
  | 'Lesson learned'
  | 'Parking lot'
  | 'Founder note';

export type ProductArea =
  | 'Discovery'
  | 'Social'
  | 'Events'
  | 'Spots'
  | 'Movies'
  | 'Radas'
  | 'Outings'
  | 'Groups'
  | 'Chat'
  | 'Dates'
  | 'Vault'
  | 'Business'
  | 'Experiences';

export type FeatureStage = 'Backlog' | 'Scoping' | 'In development' | 'Testing' | 'Released';

export type BugSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export interface AttachmentRef {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: string;
}

export type DashboardBannerStatus = 'active' | 'hidden' | 'archived';

export interface DashboardBanner {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  ctaLabel: string;
  destinationSection: NavSection;
  status: DashboardBannerStatus;
  builtInImageKey?: 'sprint' | 'underground';
  imageAttachmentId?: string;
  updatedAt: string;
}

export type QuickCreateTarget =
  | 'note'
  | 'content'
  | 'task'
  | 'project'
  | 'campaign'
  | 'partnership'
  | 'feature'
  | 'bug'
  | 'decision'
  | 'review'
  | 'expense'
  | 'metric'
  | null;

export interface BrandConfig {
  founderName: string;
  brandName: string;
  tagline: string;
  logoDataUrl: string | null;
  accentColor: string;
  accentHover: string;
  accentSoft: string;
  accentBorder: string;
  extractedPalette: string[];
  dashboardOrder: string[];
  hiddenWidgets: string[];
}

export interface StrategyPillar {
  id: string;
  number: string;
  name: string;
  summary: string;
  focusNote: string;
}

export interface RoadmapYear {
  id: string;
  year: string;
  title: string;
  objective: string;
  description?: string;
  category?: string;
  timeframe?: string;
  priority?: PriorityLevel;
  relatedProjects?: string[];
  relatedCampaigns?: string[];
  notes?: string;
  archived?: boolean;
  status: 'Current' | 'Planned' | 'Future' | 'Completed';
  progress: number;
  milestones: string[];
}

export interface ExpansionPhase {
  id: string;
  phase: string;
  region: string;
  status: 'Current' | 'Planned' | 'Future' | 'Completed';
  description: string;
  milestones: string[];
}

export interface StrategicRisk {
  id: string;
  title: string;
  severity: PriorityLevel;
  mitigation: string;
  status: 'Open' | 'Monitoring' | 'Mitigated';
}

export interface StrategicObjective {
  id: string;
  objective: string;
  timeframe?: string;
  baseline?: string;
  keyResults: string[];
  target: string;
  progress: number;
  owner: string;
  deadline: string;
  status: 'Not started' | 'In progress' | 'Blocked' | 'Completed' | 'Cancelled' | 'On track' | 'At risk' | 'Planned' | 'Achieved';
  initiativeIds: string[];
  projectIds: string[];
  campaignIds: string[];
}

export interface SignatureInitiative {
  id: string;
  name: string;
  category: string;
  stage: 'Concept' | 'Scoping' | 'Planning' | 'Active' | 'Complete';
  horizon: string;
  description: string;
  budget?: number;
  timeline?: string;
  partnerIds?: string[];
  campaignIds?: string[];
  objectiveIds?: string[];
}

export interface StrategyData {
  vision: string;
  mission: string;
  positioning: string;
  coreValues?: string[];
  brandIdentity?: string;
  longTermAmbition?: string;
  strategicPriorities?: string[];
  pillars: StrategyPillar[];
  phases: ExpansionPhase[];
  fiveYearRoadmap: RoadmapYear[];
  objectives?: StrategicObjective[];
  risks: StrategicRisk[];
  initiatives: SignatureInitiative[];
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  objective: string;
  department: string;
  owner?: string;
  dependencies?: string[];
  priority: PriorityLevel;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  progress: number;
  budget: number;
  campaignIds: string[];
  partnerIds: string[];
  objectiveId: string;
  initiativeId: string;
  milestones: ProjectMilestone[];
  attachments?: AttachmentRef[];
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContentItem {
  id: string;
  title: string;
  platform: Platform;
  platforms?: Platform[];
  format: string;
  category: ContentCategory;
  show?: ContentShow;
  editorialSeries?: EditorialSeries;
  editorialConcept?: string;
  description?: string;
  objective?: ContentObjective;
  tags?: string[];
  neighbourhood?: string;
  venueIds?: string[];
  researchNotes?: string;
  verificationStatus?: VenueVerificationStatus;
  priceInfo?: string;
  priceSource?: string;
  imageSource?: string;
  imagePermission?: string;
  stage?: ProductionStage;
  workflowStage?: WorkflowStage;
  socialPillar?: RecurringSeries;
  assetsReady?: boolean;
  scheduledTime?: string;
  reviewedDate?: string;
  adaptedFromId?: string;
  status: ContentStatus;
  approvalStatus?: ContentApprovalStatus;
  priority: PriorityLevel;
  targetAudience?: string;
  productDestination?: string;
  productionRequirements?: string;
  hook: string;
  script: string;
  supportingLine: string;
  caption: string;
  hashtags: string;
  creativeDirection: string;
  visualNotes?: string;
  callToAction: string;
  assetRef: string;
  attachments?: AttachmentRef[];
  plannedDate: string;
  scheduledDate?: string;
  publishedDate: string;
  archived?: boolean;
  campaignId: string;
  notes: string;
  performance: {
    reach: number;
    impressions: number;
    engagement: number;
    shares: number;
    saves: number;
    linkClicks: number;
    views?: number;
    likes?: number;
    comments?: number;
    profileVisits?: number;
    appConversions?: number;
    followerGrowth?: number;
    dataSource?: 'manual' | 'connected';
  };
  createdAt: string;
  updatedAt: string;
}

export interface ContentMixItem {
  label: string;
  percentage: number;
}

export interface Campaign {
  id: string;
  name: string;
  isSignature: boolean;
  objective: string;
  concept?: string;
  coreMessage?: string;
  targetMetrics?: string;
  description: string;
  targetAudience: string;
  platforms: Platform[];
  startDate: string;
  endDate: string;
  budget: number;
  status: CampaignStatus;
  goals: string[];
  deliverables: string[];
  marketingPlan: string;
  creativeDirection?: string;
  partnerIds: string[];
  projectId?: string;
  contentMix: ContentMixItem[];
  performanceNotes: string;
  resultsSummary: string;
  lessonsLearned?: string;
  attachments?: AttachmentRef[];
  createdAt: string;
  updatedAt: string;
}

export interface SubTask {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  owner?: string;
  estimatedEffort?: string;
  dependencies?: string[];
  completionCriteria?: string;
  linkUrl?: string;
  campaignId: string;
  featureId: string;
  contentId: string;
  partnerId: string;
  projectId?: string;
  department?: string;
  objectiveId?: string;
  project: string;
  subtasks: SubTask[];
  attachments?: AttachmentRef[];
  notes: string;
  completedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerHistoryItem {
  id: string;
  date: string;
  summary: string;
}

export interface Partnership {
  id: string;
  organization: string;
  contactPerson: string;
  contactInfo: string;
  category: string;
  opportunity: string;
  proposalStatus: string;
  lastContactDate: string;
  nextFollowUp: string;
  stage: PartnerStage;
  campaignId: string;
  expectedValue: string;
  outcome: string;
  attachments?: AttachmentRef[];
  notes: string;
  history: PartnerHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ChannelTargets {
  instagram: number;
  tiktok: number;
  x: number;
  registrations: number;
}

export interface NinetyDayTargets {
  instagram: number;
  tiktok: number;
  registrations: number;
  mau: number;
  venueRelationships: number;
  currentMau: number;
  currentVenueRelationships: number;
  firstMeaningfulActions?: number;
  returning7d?: number;
  returning30d?: number;
  freshEventsCount?: number;
  activeSpotsCount?: number;
  radasCreated?: number;
  outingsCreated?: number;
  referralsCount?: number;
  trafficSourcesNote?: string;
}

export interface MetricSnapshot {
  id: string;
  date: string;
  instagramFollowers: number;
  tiktokFollowers: number;
  xFollowers: number;
  appRegistrations: number;
  mau: number;
  reach: number;
  impressions: number;
  engagement: number;
  shares: number;
  saves: number;
  profileVisits: number;
  linkClicks: number;
  firstMeaningfulActions?: number;
  returning7d?: number;
  returning30d?: number;
  freshEventsCount?: number;
  activeSpotsCount?: number;
  radasCreated?: number;
  outingsCreated?: number;
  referralsCount?: number;
  trafficSourcesNote?: string;
  notes: string;
  createdAt: string;
}

export interface ProductFeature {
  id: string;
  name: string;
  area: ProductArea;
  stage: FeatureStage;
  priority: PriorityLevel;
  targetRelease: string;
  description: string;
  attachments?: AttachmentRef[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductBug {
  id: string;
  title: string;
  area: ProductArea;
  severity: BugSeverity;
  status: 'Open' | 'Investigating' | 'Resolved';
  reportedDate: string;
  attachments?: AttachmentRef[];
  notes: string;
}

export interface UserFeedback {
  id: string;
  source: string;
  area: ProductArea;
  summary: string;
  priority: PriorityLevel;
  status: 'New' | 'Reviewed' | 'Planned' | 'Done';
  date: string;
}

export interface ProductRelease {
  id: string;
  version: string;
  title: string;
  targetDate: string;
  status: 'Planned' | 'In progress' | 'Testing' | 'Released';
  featureIds: string[];
  notes: string;
}

export interface RevenueStream {
  id: string;
  name: string;
  category: string;
  stage: 'Planned' | 'Testing' | 'Active' | 'Future (licensed)';
  potentialMonthly: number;
  actualTotal: number;
  pricingModel: string;
  attachments?: AttachmentRef[];
  notes: string;
  partnerId: string;
  campaignId: string;
}

export interface ExpenseEntry {
  id: string;
  date: string;
  label: string;
  category: string;
  amount: number;
  campaignId: string;
  attachments?: AttachmentRef[];
  notes: string;
}

export interface GrowthExperiment {
  id: string;
  title: string;
  channel: string;
  audience?: string;
  implementation?: string;
  hypothesis: string;
  metricToWatch: string;
  status: 'Not started' | 'Planned' | 'Running' | 'Completed' | 'Paused';
  campaignId: string;
  outcome: string;
  startDate: string;
  endDate: string;
}

export interface ReferralProgramItem {
  id: string;
  name: string;
  type: 'Referral' | 'Ambassador' | 'Student outreach' | 'Retention';
  audience: string;
  status: 'Idea' | 'Planning' | 'Active' | 'Paused';
  targetCount: number;
  currentCount: number;
  notes: string;
}

export interface DecisionLogItem {
  id: string;
  date: string;
  title: string;
  context: string;
  decision: string;
  impact: 'High' | 'Medium' | 'Low';
  status: 'Decided' | 'Under review' | 'Revisited';
}

export interface ImportantLink {
  id: string;
  label: string;
  url: string;
  category: string;
  notes: string;
}

export interface PeriodicReview {
  id: string;
  periodType: 'Weekly' | 'Monthly';
  periodLabel: string;
  wins: string;
  blockers: string;
  nextPriorities: string;
  checklist?: Record<string, string>;
  createdAt: string;
}

export interface ChannelPlanChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ChannelPlan {
  id: string;
  platform: Platform;
  status: 'Active' | 'Launching' | 'Planned';
  profileUrl: string;
  cadence: string;
  primaryContent: string;
  distributionWorkflow: string;
  ctaPattern: string;
  manualChecklist: ChannelPlanChecklistItem[];
  notes: string;
  updatedAt: string;
}

export interface FounderRoutine {
  todayDate: string;
  topThreePriorities: string[];
  quickBlockers: string;
  dailyNotes: string;
  weeklyChecklist: { id: string; label: string; done: boolean }[];
  monthlyChecklist: { id: string; label: string; done: boolean }[];
  updatedAt: string;
}

export interface FounderNote {
  id: string;
  title: string;
  category: NoteCategory;
  body: string;
  attachments?: AttachmentRef[];
  archived: boolean;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  entity: string;
  detail: string;
  timestamp: string;
}

export interface AppState {
  schemaVersion: number;
  lastUpdated: string;
  brand: BrandConfig;
  targets: ChannelTargets;
  targets90d: NinetyDayTargets;
  strategy: StrategyData;
  projects: Project[];
  content: ContentItem[];
  campaigns: Campaign[];
  tasks: TaskItem[];
  partnerships: Partnership[];
  metrics: MetricSnapshot[];
  productFeatures: ProductFeature[];
  productBugs: ProductBug[];
  userFeedback: UserFeedback[];
  productReleases: ProductRelease[];
  revenueStreams: RevenueStream[];
  expenses: ExpenseEntry[];
  experiments: GrowthExperiment[];
  referrals: ReferralProgramItem[];
  decisions: DecisionLogItem[];
  links: ImportantLink[];
  reviews: PeriodicReview[];
  notes: FounderNote[];
  channelPlans?: ChannelPlan[];
  founderRoutine?: FounderRoutine;
  dashboardBanners?: DashboardBanner[];
  venues?: VenueRecord[];
  storySequences?: StorySequence[];
  activity: ActivityEntry[];
}
