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

export type Platform = 'Instagram' | 'TikTok' | 'X' | 'WhatsApp' | 'Other';

export type ContentStatus = 'Idea' | 'Draft' | 'Ready' | 'Scheduled' | 'Published';

export type ContentApprovalStatus = 'Pending' | 'Approved' | 'Changes needed';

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

export type TaskStatus = 'Open' | 'In progress' | 'Completed';

export type ProjectStatus = 'Planned' | 'Active' | 'Paused' | 'Completed' | 'Archived';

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
  keyResults: string[];
  target: string;
  progress: number;
  owner: string;
  deadline: string;
  status: 'On track' | 'At risk' | 'Planned' | 'Achieved';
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
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContentItem {
  id: string;
  title: string;
  platform: Platform;
  format: string;
  category: ContentCategory;
  status: ContentStatus;
  approvalStatus?: ContentApprovalStatus;
  priority: PriorityLevel;
  hook: string;
  script: string;
  supportingLine: string;
  caption: string;
  hashtags: string;
  creativeDirection: string;
  visualNotes?: string;
  callToAction: string;
  assetRef: string;
  plannedDate: string;
  publishedDate: string;
  campaignId: string;
  notes: string;
  performance: {
    reach: number;
    impressions: number;
    engagement: number;
    shares: number;
    saves: number;
    linkClicks: number;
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
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  campaignId: string;
  featureId: string;
  contentId: string;
  partnerId: string;
  projectId?: string;
  department?: string;
  objectiveId?: string;
  project: string;
  subtasks: SubTask[];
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
  notes: string;
}

export interface GrowthExperiment {
  id: string;
  title: string;
  channel: string;
  hypothesis: string;
  metricToWatch: string;
  status: 'Planned' | 'Running' | 'Completed' | 'Paused';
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
  createdAt: string;
}

export interface FounderNote {
  id: string;
  title: string;
  category: NoteCategory;
  body: string;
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
  activity: ActivityEntry[];
}
