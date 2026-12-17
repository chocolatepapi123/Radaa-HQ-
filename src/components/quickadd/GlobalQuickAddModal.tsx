import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bug,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  FileText,
  FolderKanban,
  GitCommit,
  Handshake,
  Layers,
  Megaphone,
  NotebookPen,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  AttachmentRef,
  BugSeverity,
  CampaignStatus,
  ContentCategory,
  ContentShow,
  ContentStatus,
  FeatureStage,
  NavSection,
  NoteCategory,
  PartnerStage,
  Platform,
  PriorityLevel,
  ProductArea,
  ProjectStatus,
  QuickCreateTarget,
  TaskStatus,
} from '../../types/growth';
import { getTodayISO } from '../../utils/dates';
import { AttachmentField } from '../ui/AttachmentField';
import { Modal } from '../ui/Modal';
import {
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  textareaClass,
} from '../ui/Primitives';

type QuickType = Exclude<QuickCreateTarget, null>;

interface QuickTypeMeta {
  id: QuickType;
  label: string;
  section: NavSection;
  sectionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const QUICK_TYPES: QuickTypeMeta[] = [
  { id: 'note', label: 'Note', section: 'notes', sectionLabel: 'Founder Workspace', icon: NotebookPen },
  { id: 'content', label: 'Content', section: 'content', sectionLabel: 'Content Studio', icon: FileText },
  { id: 'task', label: 'Task', section: 'tasks', sectionLabel: 'Projects & Tasks', icon: CheckSquare },
  { id: 'project', label: 'Project', section: 'tasks', sectionLabel: 'Projects & Tasks', icon: FolderKanban },
  { id: 'campaign', label: 'Campaign', section: 'campaigns', sectionLabel: 'Campaigns', icon: Megaphone },
  { id: 'partnership', label: 'Partner', section: 'partnerships', sectionLabel: 'Partnerships CRM', icon: Handshake },
  { id: 'feature', label: 'Product Idea', section: 'product', sectionLabel: 'Product & Tech', icon: Layers },
  { id: 'bug', label: 'Bug', section: 'product', sectionLabel: 'Product & Tech', icon: Bug },
  { id: 'decision', label: 'Decision', section: 'notes', sectionLabel: 'Founder Workspace', icon: GitCommit },
  { id: 'review', label: 'Review', section: 'notes', sectionLabel: 'Founder Workspace', icon: ClipboardCheck },
  { id: 'expense', label: 'Expense', section: 'business', sectionLabel: 'Business & Revenue', icon: Receipt },
  { id: 'metric', label: 'Metrics', section: 'analytics', sectionLabel: 'Insights & Analytics', icon: BarChart3 },
];

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook', 'WhatsApp', 'YouTube', 'X', 'Google Search', 'Other'];
const CONTENT_FORMATS = ['Carousel', 'Reel / Short Video', 'Static Post', 'Story', 'Thread / Post', 'TikTok Skits'];
const CONTENT_SHOWS: ContentShow[] = ["What's the Move?", 'The Group Chat', 'Radaa Finds', 'Outside with Radaa', 'Make a Plan', 'General'];
const PRODUCT_AREAS: ProductArea[] = ['Discovery', 'Social', 'Events', 'Spots', 'Movies', 'Radas', 'Outings', 'Groups', 'Chat', 'Dates', 'Vault', 'Business', 'Experiences'];
const NOTE_CATEGORIES: NoteCategory[] = ['Founder note', 'Marketing idea', 'Product growth', 'Campaign concept', 'Partnership', 'Event concept', 'Experiment', 'Meeting note', 'Strategy note'];

interface SavedOutcome {
  type: QuickType;
  id: string;
  label: string;
  destinationSection: NavSection;
  destinationLabel: string;
  taskCreated: boolean;
  contentCreated: boolean;
  decisionCreated: boolean;
  scheduledDate: string;
  assignedCampaignId: string;
  assignedProjectId: string;
  areaForBugOrFeature?: ProductArea;
}

export function GlobalQuickAddModal() {
  const {
    state,
    quickCreate,
    openQuickCreate,
    clearQuickCreate,
    navigate,
    latestMetrics,
    addNote,
    convertNoteToTask,
    convertNoteToContent,
    addContent,
    updateContent,
    convertContentToTask,
    addTask,
    updateTask,
    addProject,
    addCampaign,
    addPartnership,
    updatePartnership,
    addFeature,
    addBug,
    addDecision,
    addReview,
    addExpense,
    updateExpense,
    addMetricSnapshot,
    updateMetricSnapshot,
  } = useGrowth();

  const [savedOutcome, setSavedOutcome] = useState<SavedOutcome | null>(null);
  const [followUpDate, setFollowUpDate] = useState(getTodayISO());
  const [followUpCampaignId, setFollowUpCampaignId] = useState('');
  const [followUpProjectId, setFollowUpProjectId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form states across types
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Note
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('Founder note');
  const [notePinned, setNotePinned] = useState(false);

  // Content
  const [platform, setPlatform] = useState<Platform>('Instagram');
  const [format, setFormat] = useState('Carousel');
  const [showName, setShowName] = useState<ContentShow>("What's the Move?");
  const [contentStatus, setContentStatus] = useState<ContentStatus>('Idea');
  const [contentCategory, setContentCategory] = useState<ContentCategory>('Discovery');
  const [hook, setHook] = useState('');
  const [caption, setCaption] = useState('');
  const [cta, setCta] = useState('Discover more on radaa.app');
  const [campaignId, setCampaignId] = useState('');

  // Task / Project
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('Not started');
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>('In progress');
  const [department, setDepartment] = useState('Growth');
  const [projectId, setProjectId] = useState('');

  // Campaign
  const [campaignStatus, setCampaignStatus] = useState<CampaignStatus>('Planned');
  const [isSignature, setIsSignature] = useState(false);
  const [objective, setObjective] = useState('');

  // Partnership
  const [partnerCategory, setPartnerCategory] = useState('Venues / Clubs');
  const [partnerStage, setPartnerStage] = useState<PartnerStage>('Prospect');
  const [contactPerson, setContactPerson] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [expectedValue, setExpectedValue] = useState('');

  // Product Feature / Bug
  const [productArea, setProductArea] = useState<ProductArea>('Discovery');
  const [featureStage, setFeatureStage] = useState<FeatureStage>('Backlog');
  const [targetRelease, setTargetRelease] = useState('');
  const [bugSeverity, setBugSeverity] = useState<BugSeverity>('Medium');

  // Decision
  const [decisionMade, setDecisionMade] = useState('');
  const [decisionContext, setDecisionContext] = useState('');

  // Review
  const [reviewPeriodType, setReviewPeriodType] = useState<'Weekly' | 'Monthly'>('Weekly');
  const [reviewBlockers, setReviewBlockers] = useState('');
  const [reviewNext, setReviewNext] = useState('');

  // Expense
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Content & Creators');

  // Metrics
  const [mIg, setMIg] = useState('');
  const [mTt, setMTt] = useState('');
  const [mX, setMX] = useState('');
  const [mReg, setMReg] = useState('');
  const [mMau, setMMau] = useState('');
  const [mReach, setMReach] = useState('');
  const [mEngagement, setMEngagement] = useState('');

  const activeCampaigns = useMemo(
    () => state.campaigns.filter((c) => c.status !== 'Archived'),
    [state.campaigns]
  );
  const activeProjects = useMemo(
    () => state.projects.filter((p) => !p.archived && p.status !== 'Archived'),
    [state.projects]
  );

  // Deterministic starter templates derived from real workspace state
  const starterTemplates = useMemo(() => {
    const firstCamp = activeCampaigns[0];
    const firstProj = activeProjects[0];
    const campName = firstCamp?.name ?? '14-Day Organic Growth Sprint';
    const projName = firstProj?.name ?? 'Core Product';

    if (quickCreate === 'content') {
      return [
        {
          label: "What's the Move? Nairobi",
          apply: () => {
            setTitle("What's the Move? Weekend picks in Westlands & Kilimani");
            setShowName("What's the Move?");
            setPlatform('Instagram');
            setFormat('Carousel');
            setHook('Stop asking the group chat at 8pm. Here is what is moving this weekend.');
            if (firstCamp) setCampaignId(firstCamp.id);
          },
        },
        {
          label: 'Radaa Finds Spot',
          apply: () => {
            setTitle('Radaa Finds: Hidden Nairobi hangout spot');
            setShowName('Radaa Finds');
            setPlatform('TikTok');
            setFormat('Reel / Short Video');
            setHook('3 spots in Nairobi that actually deliver on the vibe.');
            if (firstCamp) setCampaignId(firstCamp.id);
          },
        },
        {
          label: `${campName.slice(0, 18)} promo`,
          apply: () => {
            setTitle(`${campName} — Founder highlight`);
            setShowName('Make a Plan');
            setPlatform('Instagram');
            setFormat('Reel / Short Video');
            if (firstCamp) setCampaignId(firstCamp.id);
          },
        },
      ];
    }

    if (quickCreate === 'task') {
      return [
        {
          label: `Follow up for ${campName.slice(0, 16)}`,
          apply: () => {
            setTitle(`Review & ship deliverable for ${campName}`);
            if (firstCamp) setCampaignId(firstCamp.id);
            if (firstProj) setProjectId(firstProj.id);
          },
        },
        {
          label: `Update ${projName.slice(0, 18)}`,
          apply: () => {
            setTitle(`Next action on ${projName}`);
            if (firstProj) setProjectId(firstProj.id);
          },
        },
        {
          label: 'Outreach batch (5 venues)',
          apply: () => {
            setTitle('Send DM + deck to 5 Nairobi venues & event hosts');
            setDepartment('Partnerships');
          },
        },
      ];
    }

    if (quickCreate === 'partnership') {
      return [
        {
          label: 'Venue / Rooftop host',
          apply: () => {
            setPartnerCategory('Venues / Clubs');
            setPartnerStage('Prospect');
            setExpectedValue('Event listings + co-hosted night');
          },
        },
        {
          label: 'Campus / Creator collab',
          apply: () => {
            setPartnerCategory('Creators / Media');
            setPartnerStage('Prospect');
            setExpectedValue('UGC reel & campus referral code');
          },
        },
      ];
    }

    if (quickCreate === 'note') {
      return [
        {
          label: 'Growth observation',
          apply: () => {
            setNoteCategory('Marketing idea');
            setTitle('Content angle observation');
          },
        },
        {
          label: 'Product friction note',
          apply: () => {
            setNoteCategory('Product growth');
            setTitle('Discovery UX friction spotted');
          },
        },
      ];
    }

    return [];
  }, [quickCreate, activeCampaigns, activeProjects]);

  const resetFieldsForType = (target: QuickCreateTarget) => {
    const today = getTodayISO();
    setSavedOutcome(null);
    setErrorMsg('');
    setTitle('');
    setBody('');
    setAttachments([]);
    setPriority('Medium');
    setDueDate('');
    setEndDate('');
    setNoteCategory('Founder note');
    setNotePinned(false);
    setPlatform('Instagram');
    setFormat('Carousel');
    setShowName("What's the Move?");
    setContentStatus('Idea');
    setContentCategory('Discovery');
    setHook('');
    setCaption('');
    setCta('Discover more on radaa.app');
    setCampaignId('');
    setTaskStatus('Not started');
    setProjectStatus('In progress');
    setDepartment('Growth');
    setProjectId('');
    setCampaignStatus('Planned');
    setIsSignature(false);
    setObjective('');
    setPartnerCategory('Venues / Clubs');
    setPartnerStage('Prospect');
    setContactPerson('');
    setContactInfo('');
    setExpectedValue('');
    setProductArea('Discovery');
    setFeatureStage('Backlog');
    setTargetRelease('');
    setBugSeverity('Medium');
    setDecisionMade('');
    setDecisionContext('');
    setReviewPeriodType('Weekly');
    setReviewBlockers('');
    setReviewNext('');
    setExpenseAmount('');
    setExpenseCategory('Content & Creators');
    setMIg(String(latestMetrics.instagramFollowers));
    setMTt(String(latestMetrics.tiktokFollowers));
    setMX(String(latestMetrics.xFollowers));
    setMReg(String(latestMetrics.appRegistrations));
    setMMau(String(latestMetrics.mau ?? 0));
    setMReach('0');
    setMEngagement('0');
    setFollowUpDate(today);
    setFollowUpCampaignId(state.campaigns[0]?.id ?? '');
    setFollowUpProjectId(state.projects[0]?.id ?? '');

    if (target === 'review') {
      setTitle(`Week of ${today}`);
    } else if (target === 'metric') {
      setDueDate(today);
    } else if (target === 'expense') {
      setDueDate(today);
    }
  };

  useEffect(() => {
    if (quickCreate) {
      resetFieldsForType(quickCreate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreate]);

  if (!quickCreate) return null;

  const meta = QUICK_TYPES.find((t) => t.id === quickCreate) ?? QUICK_TYPES[0];

  const handleClose = () => {
    setSavedOutcome(null);
    clearQuickCreate();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const today = getTodayISO();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();

    if (quickCreate === 'note') {
      if (!cleanTitle && !cleanBody && attachments.length === 0) {
        setErrorMsg('Add a title, a note, or an attachment.');
        return;
      }
      const derivedTitle =
        cleanTitle ||
        (cleanBody ? cleanBody.split('\n')[0].slice(0, 64) : attachments[0]?.name ?? 'Founder note');
      const created = addNote({
        title: derivedTitle,
        category: noteCategory,
        body: cleanBody,
        attachments,
        archived: false,
        pinned: notePinned,
      });
      setSavedOutcome({
        type: 'note',
        id: created.id,
        label: created.title,
        destinationSection: 'notes',
        destinationLabel: 'Founder Workspace',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: '',
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'content') {
      if (!cleanTitle) {
        setErrorMsg('Enter a content title or idea.');
        return;
      }
      const created = addContent({
        title: cleanTitle,
        platform,
        format,
        category: contentCategory,
        show: showName,
        status: dueDate && contentStatus === 'Idea' ? 'Scheduled' : contentStatus,
        approvalStatus: 'Pending',
        priority,
        hook: hook.trim(),
        script: '',
        supportingLine: '',
        caption: caption.trim(),
        hashtags: '#Radaa #Nairobi #WhatsTheMove',
        creativeDirection: '',
        callToAction: cta.trim(),
        assetRef: '',
        attachments,
        plannedDate: dueDate,
        publishedDate: '',
        campaignId,
        notes: cleanBody,
        performance: { reach: 0, impressions: 0, engagement: 0, shares: 0, saves: 0, linkClicks: 0 },
      });
      setSavedOutcome({
        type: 'content',
        id: created.id,
        label: created.title,
        destinationSection: 'content',
        destinationLabel: 'Content Studio',
        taskCreated: false,
        contentCreated: true,
        decisionCreated: false,
        scheduledDate: created.plannedDate,
        assignedCampaignId: created.campaignId,
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'task') {
      if (!cleanTitle) {
        setErrorMsg('Enter a task title.');
        return;
      }
      const chosenProj = state.projects.find((p) => p.id === projectId);
      const created = addTask({
        title: cleanTitle,
        description: cleanBody,
        status: taskStatus,
        priority,
        dueDate,
        owner: 'Founder',
        campaignId,
        featureId: '',
        contentId: '',
        partnerId: '',
        projectId,
        department,
        project: chosenProj?.name || department || 'General',
        subtasks: [],
        attachments,
        notes: '',
      });
      setSavedOutcome({
        type: 'task',
        id: created.id,
        label: created.title,
        destinationSection: 'tasks',
        destinationLabel: 'Projects & Tasks',
        taskCreated: true,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: created.dueDate,
        assignedCampaignId: created.campaignId,
        assignedProjectId: created.projectId ?? '',
      });
      return;
    }

    if (quickCreate === 'project') {
      if (!cleanTitle) {
        setErrorMsg('Enter a project name.');
        return;
      }
      const created = addProject({
        name: cleanTitle,
        description: cleanBody,
        objective: objective.trim() || 'Drive execution on key Radaa milestone.',
        department,
        priority,
        startDate: dueDate || today,
        endDate: endDate || '',
        status: projectStatus,
        progress: 0,
        budget: 0,
        campaignIds: [],
        partnerIds: [],
        objectiveId: '',
        initiativeId: '',
        milestones: [],
        attachments,
        notes: '',
        archived: false,
      });
      setSavedOutcome({
        type: 'project',
        id: created.id,
        label: created.name,
        destinationSection: 'tasks',
        destinationLabel: 'Projects & Tasks',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: '',
        assignedProjectId: created.id,
      });
      return;
    }

    if (quickCreate === 'campaign') {
      if (!cleanTitle) {
        setErrorMsg('Enter a campaign or initiative name.');
        return;
      }
      const created = addCampaign({
        name: cleanTitle,
        isSignature,
        objective: objective.trim() || 'Drive awareness and signups in Nairobi.',
        description: cleanBody,
        targetAudience: 'Nairobi Gen Z & young professionals',
        platforms: [platform],
        startDate: dueDate || today,
        endDate: endDate || today,
        budget: 0,
        status: campaignStatus,
        goals: [],
        deliverables: [],
        marketingPlan: '',
        partnerIds: [],
        contentMix: [
          { label: 'Discovery & Spots', percentage: 40 },
          { label: 'Events & Experiences', percentage: 35 },
          { label: 'Social & Community', percentage: 25 },
        ],
        performanceNotes: '',
        resultsSummary: '',
        attachments,
      });
      setSavedOutcome({
        type: 'campaign',
        id: created.id,
        label: created.name,
        destinationSection: 'campaigns',
        destinationLabel: 'Campaigns',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: created.id,
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'partnership') {
      if (!cleanTitle) {
        setErrorMsg('Enter a partner or business name.');
        return;
      }
      const created = addPartnership({
        organization: cleanTitle,
        contactPerson: contactPerson.trim(),
        contactInfo: contactInfo.trim(),
        category: partnerCategory,
        opportunity: cleanBody,
        proposalStatus: 'Not sent',
        lastContactDate: today,
        nextFollowUp: dueDate,
        stage: partnerStage,
        campaignId,
        expectedValue: expectedValue.trim(),
        outcome: '',
        attachments,
        notes: '',
        history: [
          {
            id: `hist_${Date.now()}`,
            date: today,
            summary: `Added partner lead (${partnerStage}).`,
          },
        ],
      });
      setSavedOutcome({
        type: 'partnership',
        id: created.id,
        label: created.organization,
        destinationSection: 'partnerships',
        destinationLabel: 'Partnerships CRM',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: created.nextFollowUp,
        assignedCampaignId: created.campaignId,
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'feature') {
      if (!cleanTitle) {
        setErrorMsg('Enter a feature or product idea title.');
        return;
      }
      const created = addFeature({
        name: cleanTitle,
        area: productArea,
        stage: featureStage,
        priority,
        targetRelease: targetRelease.trim(),
        description: cleanBody,
        attachments,
        notes: '',
      });
      setSavedOutcome({
        type: 'feature',
        id: created.id,
        label: created.name,
        destinationSection: 'product',
        destinationLabel: 'Product & Tech',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: '',
        assignedProjectId: '',
        areaForBugOrFeature: created.area,
      });
      return;
    }

    if (quickCreate === 'bug') {
      if (!cleanTitle) {
        setErrorMsg('Enter a short bug summary.');
        return;
      }
      const created = addBug({
        title: cleanTitle,
        area: productArea,
        severity: bugSeverity,
        status: 'Open',
        reportedDate: today,
        attachments,
        notes: cleanBody,
      });
      setSavedOutcome({
        type: 'bug',
        id: created.id,
        label: created.title,
        destinationSection: 'product',
        destinationLabel: 'Product & Tech',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: '',
        assignedProjectId: '',
        areaForBugOrFeature: created.area,
      });
      return;
    }

    if (quickCreate === 'decision') {
      if (!cleanTitle) {
        setErrorMsg('Enter the decision title.');
        return;
      }
      const created = addDecision({
        date: dueDate || today,
        title: cleanTitle,
        context: decisionContext.trim() || 'Captured from Quick Add.',
        decision: decisionMade.trim() || cleanTitle,
        impact: priority,
        status: 'Decided',
      });
      setSavedOutcome({
        type: 'decision',
        id: created.id,
        label: created.title,
        destinationSection: 'notes',
        destinationLabel: 'Founder Workspace',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: true,
        scheduledDate: '',
        assignedCampaignId: '',
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'review') {
      if (!cleanTitle && !cleanBody) {
        setErrorMsg('Enter a review period or key highlight.');
        return;
      }
      const created = addReview({
        periodType: reviewPeriodType,
        periodLabel: cleanTitle || `Week of ${today}`,
        wins: cleanBody || 'Reviewed progress and next priorities.',
        blockers: reviewBlockers.trim(),
        nextPriorities: reviewNext.trim(),
      });
      setSavedOutcome({
        type: 'review',
        id: created.id,
        label: created.periodLabel,
        destinationSection: 'notes',
        destinationLabel: 'Founder Workspace',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: '',
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'expense') {
      const amt = Number(expenseAmount);
      if (!cleanTitle || !Number.isFinite(amt) || amt < 0) {
        setErrorMsg('Enter an expense label and valid KES amount.');
        return;
      }
      const created = addExpense({
        date: dueDate || today,
        label: cleanTitle,
        category: expenseCategory,
        amount: amt,
        campaignId,
        attachments,
        notes: cleanBody,
      });
      setSavedOutcome({
        type: 'expense',
        id: created.id,
        label: `${created.label} (KES ${created.amount.toLocaleString('en-KE')})`,
        destinationSection: 'business',
        destinationLabel: 'Business & Revenue',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: '',
        assignedCampaignId: created.campaignId,
        assignedProjectId: '',
      });
      return;
    }

    if (quickCreate === 'metric') {
      const snapDate = dueDate || today;
      const payload = {
        date: snapDate,
        instagramFollowers: Math.max(0, Number(mIg) || 0),
        tiktokFollowers: Math.max(0, Number(mTt) || 0),
        xFollowers: Math.max(0, Number(mX) || 0),
        appRegistrations: Math.max(0, Number(mReg) || 0),
        mau: Math.max(0, Number(mMau) || 0),
        reach: Math.max(0, Number(mReach) || 0),
        impressions: 0,
        engagement: Math.max(0, Number(mEngagement) || 0),
        shares: 0,
        saves: 0,
        profileVisits: 0,
        linkClicks: 0,
        notes: cleanBody || 'Logged from Quick Add.',
      };
      const existing = state.metrics.find((m) => m.date === snapDate);
      if (existing) {
        updateMetricSnapshot(existing.id, payload);
      } else {
        addMetricSnapshot(payload);
      }
      setSavedOutcome({
        type: 'metric',
        id: existing?.id ?? snapDate,
        label: `Metrics snapshot (${snapDate})`,
        destinationSection: 'analytics',
        destinationLabel: 'Insights & Analytics',
        taskCreated: false,
        contentCreated: false,
        decisionCreated: false,
        scheduledDate: snapDate,
        assignedCampaignId: '',
        assignedProjectId: '',
      });
    }
  };

  return (
    <Modal
      open={Boolean(quickCreate)}
      onClose={handleClose}
      title={savedOutcome ? 'Saved!' : `Quick Add · ${meta.label}`}
      subtitle={
        savedOutcome
          ? `Added to ${savedOutcome.destinationLabel}. Continue turning it into work or close.`
          : 'Fast two-level capture — essentials first, optional details below.'
      }
      maxWidth="lg"
      footer={
        savedOutcome ? (
          <>
            <SecondaryButton
              onClick={() => {
                const target = savedOutcome.destinationSection;
                handleClose();
                navigate(target);
              }}
            >
              Open {savedOutcome.destinationLabel}
              <ArrowRight className="w-4 h-4" />
            </SecondaryButton>
            <PrimaryButton onClick={handleClose}>Done</PrimaryButton>
          </>
        ) : (
          <>
            <SecondaryButton onClick={handleClose}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="global-quick-add-form">
              Save {meta.label}
            </PrimaryButton>
          </>
        )
      }
    >
      {savedOutcome ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#0C0D0F] break-words">
                {savedOutcome.label}
              </div>
              <div className="text-xs text-[#166534] mt-0.5">
                Saved offline to {savedOutcome.destinationLabel}.
              </div>
            </div>
          </div>

          {/* Workflow follow-ups tailored per saved item type */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wide text-[#6A707C]">
              Next actions
            </div>

            <div className="flex flex-wrap gap-2">
              {savedOutcome.type === 'note' && (
                <>
                  <SecondaryButton
                    disabled={savedOutcome.taskCreated}
                    onClick={() => {
                      convertNoteToTask(savedOutcome.id);
                      setSavedOutcome((prev) => (prev ? { ...prev, taskCreated: true } : prev));
                    }}
                  >
                    <CheckSquare className="w-4 h-4 text-[#059669]" />
                    {savedOutcome.taskCreated ? 'Task created' : 'Turn into task'}
                  </SecondaryButton>
                  <SecondaryButton
                    disabled={savedOutcome.contentCreated}
                    onClick={() => {
                      convertNoteToContent(savedOutcome.id);
                      setSavedOutcome((prev) => (prev ? { ...prev, contentCreated: true } : prev));
                    }}
                  >
                    <FileText className="w-4 h-4 text-[#2563EB]" />
                    {savedOutcome.contentCreated ? 'Sent to Content' : 'Turn into content'}
                  </SecondaryButton>
                  <SecondaryButton
                    disabled={savedOutcome.decisionCreated}
                    onClick={() => {
                      addDecision({
                        date: getTodayISO(),
                        title: savedOutcome.label,
                        context: 'Promoted from Founder Note.',
                        decision: savedOutcome.label,
                        impact: 'Medium',
                        status: 'Decided',
                      });
                      setSavedOutcome((prev) => (prev ? { ...prev, decisionCreated: true } : prev));
                    }}
                  >
                    <GitCommit className="w-4 h-4 text-[var(--brand-accent)]" />
                    {savedOutcome.decisionCreated ? 'Logged as decision' : 'Log as decision'}
                  </SecondaryButton>
                </>
              )}

              {savedOutcome.type === 'content' && (
                <SecondaryButton
                  disabled={savedOutcome.taskCreated}
                  onClick={() => {
                    convertContentToTask(savedOutcome.id);
                    setSavedOutcome((prev) => (prev ? { ...prev, taskCreated: true } : prev));
                  }}
                >
                  <CheckSquare className="w-4 h-4 text-[#059669]" />
                  {savedOutcome.taskCreated ? 'Task created' : 'Turn into task'}
                </SecondaryButton>
              )}

              {(savedOutcome.type === 'project' ||
                savedOutcome.type === 'campaign' ||
                savedOutcome.type === 'partnership' ||
                savedOutcome.type === 'feature' ||
                savedOutcome.type === 'bug' ||
                savedOutcome.type === 'decision' ||
                savedOutcome.type === 'review') && (
                <SecondaryButton
                  disabled={savedOutcome.taskCreated}
                  onClick={() => {
                    addTask({
                      title:
                        savedOutcome.type === 'partnership'
                          ? `Follow up with ${savedOutcome.label}`
                          : savedOutcome.type === 'bug'
                            ? `Fix: ${savedOutcome.label}`
                            : savedOutcome.type === 'feature'
                              ? `Scope & build: ${savedOutcome.label}`
                              : `Follow-up: ${savedOutcome.label}`,
                      description: `Linked from ${savedOutcome.destinationLabel}.`,
                      status: 'Not started',
                      priority: savedOutcome.type === 'bug' ? 'High' : 'Medium',
                      dueDate: getTodayISO(),
                      owner: 'Founder',
                      campaignId: savedOutcome.type === 'campaign' ? savedOutcome.id : '',
                      featureId: savedOutcome.type === 'feature' ? savedOutcome.id : '',
                      contentId: '',
                      partnerId: savedOutcome.type === 'partnership' ? savedOutcome.id : '',
                      projectId: savedOutcome.type === 'project' ? savedOutcome.id : '',
                      department:
                        savedOutcome.type === 'partnership'
                          ? 'Partnerships'
                          : savedOutcome.type === 'bug' || savedOutcome.type === 'feature'
                            ? 'Product'
                            : 'Growth',
                      project: savedOutcome.type === 'project' ? savedOutcome.label : 'General',
                      subtasks: [],
                      notes: '',
                    });
                    setSavedOutcome((prev) => (prev ? { ...prev, taskCreated: true } : prev));
                  }}
                >
                  <CheckSquare className="w-4 h-4 text-[#059669]" />
                  {savedOutcome.taskCreated ? 'Follow-up task added' : 'Create follow-up task'}
                </SecondaryButton>
              )}

              {savedOutcome.type === 'campaign' && (
                <SecondaryButton
                  disabled={savedOutcome.contentCreated}
                  onClick={() => {
                    addContent({
                      title: `${savedOutcome.label} launch post`,
                      platform: 'Instagram',
                      format: 'Reel / Short Video',
                      category: 'Promotional',
                      show: "What's the Move?",
                      status: 'Idea',
                      approvalStatus: 'Pending',
                      priority: 'Medium',
                      hook: '',
                      script: '',
                      supportingLine: '',
                      caption: '',
                      hashtags: '#Radaa #Nairobi',
                      creativeDirection: '',
                      callToAction: 'Explore on radaa.app',
                      assetRef: '',
                      plannedDate: '',
                      publishedDate: '',
                      campaignId: savedOutcome.id,
                      notes: '',
                      performance: { reach: 0, impressions: 0, engagement: 0, shares: 0, saves: 0, linkClicks: 0 },
                    });
                    setSavedOutcome((prev) => (prev ? { ...prev, contentCreated: true } : prev));
                  }}
                >
                  <FileText className="w-4 h-4 text-[#2563EB]" />
                  {savedOutcome.contentCreated ? 'Campaign post added' : 'Draft campaign post'}
                </SecondaryButton>
              )}
            </div>

            {/* Inline schedule / assign without opening another modal */}
            {(savedOutcome.type === 'content' ||
              savedOutcome.type === 'task' ||
              savedOutcome.type === 'partnership') && (
              <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] flex flex-wrap items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#6A707C] shrink-0" />
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className={`${inputClass} w-auto flex-1 min-w-[140px]`}
                  aria-label="Schedule date"
                />
                <SecondaryButton
                  onClick={() => {
                    if (savedOutcome.type === 'content') {
                      updateContent(savedOutcome.id, { plannedDate: followUpDate, status: 'Scheduled' });
                    } else if (savedOutcome.type === 'task') {
                      updateTask(savedOutcome.id, { dueDate: followUpDate });
                    } else if (savedOutcome.type === 'partnership') {
                      updatePartnership(savedOutcome.id, { nextFollowUp: followUpDate });
                    }
                    setSavedOutcome((prev) =>
                      prev ? { ...prev, scheduledDate: followUpDate } : prev
                    );
                  }}
                >
                  {savedOutcome.scheduledDate === followUpDate ? 'Scheduled' : 'Schedule date'}
                </SecondaryButton>
              </div>
            )}

            {(savedOutcome.type === 'content' ||
              savedOutcome.type === 'task' ||
              savedOutcome.type === 'expense') &&
              activeCampaigns.length > 0 && (
                <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] flex flex-wrap items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#6A707C] shrink-0" />
                  <select
                    value={followUpCampaignId}
                    onChange={(e) => setFollowUpCampaignId(e.target.value)}
                    className={`${inputClass} w-auto flex-1 min-w-[160px]`}
                    aria-label="Assign campaign"
                  >
                    {activeCampaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <SecondaryButton
                    onClick={() => {
                      if (!followUpCampaignId) return;
                      if (savedOutcome.type === 'content') {
                        updateContent(savedOutcome.id, { campaignId: followUpCampaignId });
                      } else if (savedOutcome.type === 'task') {
                        updateTask(savedOutcome.id, { campaignId: followUpCampaignId });
                      } else if (savedOutcome.type === 'expense') {
                        updateExpense(savedOutcome.id, { campaignId: followUpCampaignId });
                      }
                      setSavedOutcome((prev) =>
                        prev ? { ...prev, assignedCampaignId: followUpCampaignId } : prev
                      );
                    }}
                  >
                    {savedOutcome.assignedCampaignId === followUpCampaignId && followUpCampaignId
                      ? 'Campaign linked'
                      : 'Add to campaign'}
                  </SecondaryButton>
                </div>
              )}

            {savedOutcome.type === 'task' && activeProjects.length > 0 && (
              <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] flex flex-wrap items-center gap-2">
                <FolderKanban className="w-4 h-4 text-[#6A707C] shrink-0" />
                <select
                  value={followUpProjectId}
                  onChange={(e) => setFollowUpProjectId(e.target.value)}
                  className={`${inputClass} w-auto flex-1 min-w-[160px]`}
                  aria-label="Link project"
                >
                  {activeProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <SecondaryButton
                  onClick={() => {
                    const proj = activeProjects.find((p) => p.id === followUpProjectId);
                    if (!proj) return;
                    updateTask(savedOutcome.id, { projectId: proj.id, project: proj.name });
                    setSavedOutcome((prev) =>
                      prev ? { ...prev, assignedProjectId: proj.id } : prev
                    );
                  }}
                >
                  {savedOutcome.assignedProjectId === followUpProjectId && followUpProjectId
                    ? 'Project linked'
                    : 'Link to project'}
                </SecondaryButton>
              </div>
            )}
          </div>
        </div>
      ) : (
        <form id="global-quick-add-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Quick-type horizontal switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {QUICK_TYPES.map((item) => {
              const Icon = item.icon;
              const active = quickCreate === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openQuickCreate(item.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                    active
                      ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent-border)] text-[var(--brand-accent)]'
                      : 'bg-white border-[#E3E6EB] text-[#3F444D] hover:bg-[#F5F6FA]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Starter templates derived from saved workspace context */}
          {starterTemplates.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#6A707C] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[var(--brand-accent)]" />
                <span>Starter templates</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {starterTemplates.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={tpl.apply}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#F5F6FA] hover:bg-[#ECEEF2] border border-[#E6E8EE] text-xs font-medium text-[#111318] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LEVEL 1: Minimal essentials per type */}
          {quickCreate === 'note' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-note-title">Title (optional if body has text)</FieldLabel>
                <input
                  id="qa-note-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Quick thought, observation, or reminder..."
                  className={inputClass}
                  autoFocus
                />
              </div>
              <div>
                <FieldLabel htmlFor="qa-note-body">Note</FieldLabel>
                <textarea
                  id="qa-note-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write freely — can be converted to task, content, or decision after saving."
                  className={textareaClass}
                />
              </div>
              <ExpandableDetails label="Add details" hint="Category, pin & attachments">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-note-cat">Category</FieldLabel>
                    <select
                      id="qa-note-cat"
                      value={noteCategory}
                      onChange={(e) => setNoteCategory(e.target.value as NoteCategory)}
                      className={inputClass}
                    >
                      {NOTE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <label className="min-h-[42px] px-3 rounded-lg border border-[#D4D8DF] bg-white inline-flex items-center gap-2 text-xs font-semibold text-[#111318] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notePinned}
                        onChange={(e) => setNotePinned(e.target.checked)}
                      />
                      Pin note in Founder Workspace
                    </label>
                  </div>
                </div>
                <AttachmentField value={attachments} onChange={setAttachments} category="Founder Notes" />
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'content' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-cnt-title" required>
                  Content idea or working title
                </FieldLabel>
                <input
                  id="qa-cnt-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Friday Nairobi plans under KES 2,000"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Platform, show, date, hook & media">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-cnt-plat">Platform</FieldLabel>
                    <select
                      id="qa-cnt-plat"
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value as Platform)}
                      className={inputClass}
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cnt-fmt">Format</FieldLabel>
                    <select
                      id="qa-cnt-fmt"
                      value={format}
                      onChange={(e) => setFormat(e.target.value)}
                      className={inputClass}
                    >
                      {CONTENT_FORMATS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cnt-show">Show / Series</FieldLabel>
                    <select
                      id="qa-cnt-show"
                      value={showName}
                      onChange={(e) => setShowName(e.target.value as ContentShow)}
                      className={inputClass}
                    >
                      {CONTENT_SHOWS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cnt-date">Planned date</FieldLabel>
                    <input
                      id="qa-cnt-date"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cnt-st">Stage</FieldLabel>
                    <select
                      id="qa-cnt-st"
                      value={contentStatus}
                      onChange={(e) => setContentStatus(e.target.value as ContentStatus)}
                      className={inputClass}
                    >
                      {(['Idea', 'Draft', 'Ready', 'Scheduled', 'Published'] as ContentStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cnt-camp">Campaign</FieldLabel>
                    <select
                      id="qa-cnt-camp"
                      value={campaignId}
                      onChange={(e) => setCampaignId(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">None</option>
                      {activeCampaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-cnt-hook">Hook</FieldLabel>
                  <input
                    id="qa-cnt-hook"
                    value={hook}
                    onChange={(e) => setHook(e.target.value)}
                    placeholder="Opening 2-second hook"
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-cnt-cap">Caption / Notes</FieldLabel>
                  <textarea
                    id="qa-cnt-cap"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className={textareaClass}
                  />
                </div>
                <AttachmentField value={attachments} onChange={setAttachments} category="Content" />
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'task' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-tsk-title" required>
                  Task title
                </FieldLabel>
                <input
                  id="qa-tsk-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What needs to happen next?"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Priority, due date, project & notes">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-tsk-pr">Priority</FieldLabel>
                    <select
                      id="qa-tsk-pr"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                      className={inputClass}
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-tsk-due">Due date</FieldLabel>
                    <input
                      id="qa-tsk-due"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-tsk-dept">Department</FieldLabel>
                    <select
                      id="qa-tsk-dept"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className={inputClass}
                    >
                      {['Growth', 'Content', 'Partnerships', 'Product', 'Operations', 'Revenue'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-tsk-proj">Project</FieldLabel>
                    <select
                      id="qa-tsk-proj"
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">General</option>
                      {activeProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-tsk-desc">Description</FieldLabel>
                  <textarea
                    id="qa-tsk-desc"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
                <AttachmentField value={attachments} onChange={setAttachments} category="Tasks" />
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'project' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-prj-title" required>
                  Project name
                </FieldLabel>
                <input
                  id="qa-prj-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Westlands Venue Supply Onboarding"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Department, status, dates & objective">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-prj-dept">Department</FieldLabel>
                    <select
                      id="qa-prj-dept"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className={inputClass}
                    >
                      {['Growth', 'Content', 'Partnerships', 'Product', 'Operations', 'Revenue'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prj-st">Status</FieldLabel>
                    <select
                      id="qa-prj-st"
                      value={projectStatus}
                      onChange={(e) => setProjectStatus(e.target.value as ProjectStatus)}
                      className={inputClass}
                    >
                      {(['Not started', 'In progress', 'Blocked', 'Completed'] as ProjectStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prj-sd">Start date</FieldLabel>
                    <input
                      id="qa-prj-sd"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prj-ed">End date</FieldLabel>
                    <input
                      id="qa-prj-ed"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-prj-obj">Objective</FieldLabel>
                  <input
                    id="qa-prj-obj"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-prj-desc">Description</FieldLabel>
                  <textarea
                    id="qa-prj-desc"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'campaign' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-cmp-title" required>
                  Campaign or sprint name
                </FieldLabel>
                <input
                  id="qa-cmp-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Campus Week Nairobi Activation"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Status, dates, objective & type">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-cmp-st">Status</FieldLabel>
                    <select
                      id="qa-cmp-st"
                      value={campaignStatus}
                      onChange={(e) => setCampaignStatus(e.target.value as CampaignStatus)}
                      className={inputClass}
                    >
                      {(['Planned', 'Active', 'Paused', 'Completed'] as CampaignStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <label className="min-h-[42px] px-3 rounded-lg border border-[#D4D8DF] bg-white inline-flex items-center gap-2 text-xs font-semibold text-[#111318] cursor-pointer w-full">
                      <input
                        type="checkbox"
                        checked={isSignature}
                        onChange={(e) => setIsSignature(e.target.checked)}
                      />
                      Signature experience concept
                    </label>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cmp-sd">Start date</FieldLabel>
                    <input
                      id="qa-cmp-sd"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-cmp-ed">End date</FieldLabel>
                    <input
                      id="qa-cmp-ed"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-cmp-obj">Objective</FieldLabel>
                  <input
                    id="qa-cmp-obj"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-cmp-desc">Description</FieldLabel>
                  <textarea
                    id="qa-cmp-desc"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'partnership' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-prt-org" required>
                  Brand, venue, or creator name
                </FieldLabel>
                <input
                  id="qa-prt-org"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Alchemist Bar, Nairobi Street Kitchen, Broadwalk..."
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Category, stage, contact & follow-up">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-prt-cat">Category</FieldLabel>
                    <select
                      id="qa-prt-cat"
                      value={partnerCategory}
                      onChange={(e) => setPartnerCategory(e.target.value)}
                      className={inputClass}
                    >
                      {['Venues / Clubs', 'Event Organizers', 'Restaurants / Cafes', 'Creators / Media', 'Cinemas / Experiences', 'Brands / Sponsors'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prt-stg">Stage</FieldLabel>
                    <select
                      id="qa-prt-stg"
                      value={partnerStage}
                      onChange={(e) => setPartnerStage(e.target.value as PartnerStage)}
                      className={inputClass}
                    >
                      {(['Prospect', 'Researching', 'Contacted', 'Conversation started', 'Negotiating', 'Confirmed'] as PartnerStage[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prt-cp">Contact person</FieldLabel>
                    <input
                      id="qa-prt-cp"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prt-ci">Phone / IG / Email</FieldLabel>
                    <input
                      id="qa-prt-ci"
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prt-fu">Next follow-up</FieldLabel>
                    <input
                      id="qa-prt-fu"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-prt-val">Expected value</FieldLabel>
                    <input
                      id="qa-prt-val"
                      value={expectedValue}
                      onChange={(e) => setExpectedValue(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-prt-opp">Opportunity / Notes</FieldLabel>
                  <textarea
                    id="qa-prt-opp"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'feature' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-ftr-title" required>
                  Product idea or feature title
                </FieldLabel>
                <input
                  id="qa-ftr-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekend map filter by vibe & budget"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="qa-ftr-desc">Short description (optional)</FieldLabel>
                <textarea
                  id="qa-ftr-desc"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Why users need this and what it improves..."
                  className={textareaClass}
                />
              </div>
              <ExpandableDetails label="Add details" hint="Product area, stage, priority & release">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-ftr-area">Product area</FieldLabel>
                    <select
                      id="qa-ftr-area"
                      value={productArea}
                      onChange={(e) => setProductArea(e.target.value as ProductArea)}
                      className={inputClass}
                    >
                      {PRODUCT_AREAS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-ftr-stg">Stage</FieldLabel>
                    <select
                      id="qa-ftr-stg"
                      value={featureStage}
                      onChange={(e) => setFeatureStage(e.target.value as FeatureStage)}
                      className={inputClass}
                    >
                      {(['Backlog', 'Scoping', 'In development', 'Testing', 'Released'] as FeatureStage[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-ftr-pr">Priority</FieldLabel>
                    <select
                      id="qa-ftr-pr"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                      className={inputClass}
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-ftr-rel">Target release</FieldLabel>
                    <input
                      id="qa-ftr-rel"
                      value={targetRelease}
                      onChange={(e) => setTargetRelease(e.target.value)}
                      placeholder="e.g. v1.4"
                      className={inputClass}
                    />
                  </div>
                </div>
                <AttachmentField value={attachments} onChange={setAttachments} category="Product" />
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'bug' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-bug-title" required>
                  Bug summary
                </FieldLabel>
                <input
                  id="qa-bug-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Map pins lag on slow Safaricom data"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Area, severity, screenshots & notes">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-bug-area">Product area</FieldLabel>
                    <select
                      id="qa-bug-area"
                      value={productArea}
                      onChange={(e) => setProductArea(e.target.value as ProductArea)}
                      className={inputClass}
                    >
                      {PRODUCT_AREAS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-bug-sev">Severity</FieldLabel>
                    <select
                      id="qa-bug-sev"
                      value={bugSeverity}
                      onChange={(e) => setBugSeverity(e.target.value as BugSeverity)}
                      className={inputClass}
                    >
                      {(['Critical', 'High', 'Medium', 'Low'] as BugSeverity[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-bug-notes">Reproduction / Notes</FieldLabel>
                  <textarea
                    id="qa-bug-notes"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
                <AttachmentField value={attachments} onChange={setAttachments} category="Bugs" />
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'decision' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-dec-title" required>
                  Decision title
                </FieldLabel>
                <input
                  id="qa-dec-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What was decided?"
                  className={inputClass}
                  autoFocus
                  required
                />
              </div>
              <ExpandableDetails label="Add details" hint="Context, reasoning & impact">
                <div>
                  <FieldLabel htmlFor="qa-dec-made">Decision details (optional)</FieldLabel>
                  <textarea
                    id="qa-dec-made"
                    value={decisionMade}
                    onChange={(e) => setDecisionMade(e.target.value)}
                    placeholder="Specific action or choice made"
                    className={textareaClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-dec-ctx">Context (optional)</FieldLabel>
                  <textarea
                    id="qa-dec-ctx"
                    value={decisionContext}
                    onChange={(e) => setDecisionContext(e.target.value)}
                    placeholder="Why we decided this now"
                    className={textareaClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-dec-imp">Impact</FieldLabel>
                    <select
                      id="qa-dec-imp"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                      className={inputClass}
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-dec-dt">Date</FieldLabel>
                    <input
                      id="qa-dec-dt"
                      type="date"
                      value={dueDate || getTodayISO()}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'review' && (
            <>
              <div>
                <FieldLabel htmlFor="qa-rev-lbl" required>
                  Period label
                </FieldLabel>
                <input
                  id="qa-rev-lbl"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Week of 16 Dec 2026"
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="qa-rev-wins">Key highlights &amp; wins</FieldLabel>
                <textarea
                  id="qa-rev-wins"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What moved Radaa forward this period?"
                  className={textareaClass}
                />
              </div>
              <ExpandableDetails label="Add details" hint="Weekly/Monthly, blockers & next priorities">
                <div>
                  <FieldLabel htmlFor="qa-rev-type">Review cadence</FieldLabel>
                  <select
                    id="qa-rev-type"
                    value={reviewPeriodType}
                    onChange={(e) => setReviewPeriodType(e.target.value as 'Weekly' | 'Monthly')}
                    className={inputClass}
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-rev-blk">Blockers / Gaps</FieldLabel>
                  <textarea
                    id="qa-rev-blk"
                    value={reviewBlockers}
                    onChange={(e) => setReviewBlockers(e.target.value)}
                    className={textareaClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-rev-nxt">Next priorities</FieldLabel>
                  <textarea
                    id="qa-rev-nxt"
                    value={reviewNext}
                    onChange={(e) => setReviewNext(e.target.value)}
                    className={textareaClass}
                  />
                </div>
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'expense' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="qa-exp-lbl" required>
                    Expense item
                  </FieldLabel>
                  <input
                    id="qa-exp-lbl"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Creator shoot transport or domain renewal"
                    className={inputClass}
                    autoFocus
                    required
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-exp-amt" required>
                    Amount (KES)
                  </FieldLabel>
                  <input
                    id="qa-exp-amt"
                    type="number"
                    min="0"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="0"
                    className={inputClass}
                    required
                  />
                </div>
              </div>
              <ExpandableDetails label="Add details" hint="Date, category, campaign & receipt">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-exp-dt">Date</FieldLabel>
                    <input
                      id="qa-exp-dt"
                      type="date"
                      value={dueDate || getTodayISO()}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-exp-cat">Category</FieldLabel>
                    <select
                      id="qa-exp-cat"
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value)}
                      className={inputClass}
                    >
                      {['Content & Creators', 'Infrastructure & Hosting', 'Events & Activations', 'Marketing & Print', 'Transport & Ops', 'Other'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-exp-notes">Notes</FieldLabel>
                  <textarea
                    id="qa-exp-notes"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
                <AttachmentField value={attachments} onChange={setAttachments} category="Receipts" />
              </ExpandableDetails>
            </>
          )}

          {quickCreate === 'metric' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <FieldLabel htmlFor="qa-met-dt" required>
                    Date
                  </FieldLabel>
                  <input
                    id="qa-met-dt"
                    type="date"
                    value={dueDate || getTodayISO()}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-met-ig">Instagram</FieldLabel>
                  <input
                    id="qa-met-ig"
                    type="number"
                    min="0"
                    value={mIg}
                    onChange={(e) => setMIg(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-met-tt">TikTok</FieldLabel>
                  <input
                    id="qa-met-tt"
                    type="number"
                    min="0"
                    value={mTt}
                    onChange={(e) => setMTt(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-met-x">X</FieldLabel>
                  <input
                    id="qa-met-x"
                    type="number"
                    min="0"
                    value={mX}
                    onChange={(e) => setMX(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="qa-met-reg">App signups</FieldLabel>
                  <input
                    id="qa-met-reg"
                    type="number"
                    min="0"
                    value={mReg}
                    onChange={(e) => setMReg(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <ExpandableDetails label="Add details" hint="MAU, reach, engagement & notes">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <FieldLabel htmlFor="qa-met-mau">MAU</FieldLabel>
                    <input
                      id="qa-met-mau"
                      type="number"
                      min="0"
                      value={mMau}
                      onChange={(e) => setMMau(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-met-rch">Reach</FieldLabel>
                    <input
                      id="qa-met-rch"
                      type="number"
                      min="0"
                      value={mReach}
                      onChange={(e) => setMReach(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="qa-met-eng">Engagement</FieldLabel>
                    <input
                      id="qa-met-eng"
                      type="number"
                      min="0"
                      value={mEngagement}
                      onChange={(e) => setMEngagement(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="qa-met-notes">Notes</FieldLabel>
                  <textarea
                    id="qa-met-notes"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={textareaClass}
                  />
                </div>
              </ExpandableDetails>
            </>
          )}

          {errorMsg && <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>}
        </form>
      )}
    </Modal>
  );
}
