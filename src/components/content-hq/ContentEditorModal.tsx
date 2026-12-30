import React, { useEffect, useState } from 'react';
import { Check, MapPin, Plus } from 'lucide-react';
import {
  CONTENT_OBJECTIVES,
  CONTENT_PLATFORMS,
  EDITORIAL_SERIES_LIST,
  PRODUCTION_STAGES,
  resolveContentStage,
  stageToContentStatus,
  VENUE_VERIFICATION_STATUSES,
} from '../../data/contentHqSeeds';
import {
  inferRecurringSeries,
  RECURRING_SERIES_LIST,
  resolveWorkflowStage,
  WORKFLOW_STAGE_LABELS,
  WORKFLOW_STAGES,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  AttachmentRef,
  ContentApprovalStatus,
  ContentCategory,
  ContentItem,
  ContentObjective,
  ContentShow,
  EditorialSeries,
  Platform,
  PriorityLevel,
  ProductionStage,
  RecurringSeries,
  VenueVerificationStatus,
  WorkflowStage,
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

const SHOWS: ContentShow[] = [
  "What's the Move?",
  'The Group Chat',
  'Radaa Finds',
  'Outside with Radaa',
  'Make a Plan',
  'General',
];
const APPROVAL_STATUSES: ContentApprovalStatus[] = ['Pending', 'Approved', 'Changes needed'];
const PRIORITIES: PriorityLevel[] = ['High', 'Medium', 'Low'];
const CATEGORIES: ContentCategory[] = [
  'Discovery',
  'Social/community',
  'Product education',
  'Promotional',
  'Partnerships',
  'Founder-led',
];

export interface ContentEditorPreset {
  editorialSeries?: EditorialSeries;
  stage?: ProductionStage;
  objective?: ContentObjective;
  category?: ContentCategory;
  platform?: Platform;
  format?: string;
  neighbourhood?: string;
  isEditorial?: boolean;
  plannedDate?: string;
}

interface ContentEditorModalProps {
  open: boolean;
  editing: ContentItem | null;
  preset?: ContentEditorPreset | null;
  onClose: () => void;
  onOpenNewVenue?: () => void;
}

export function ContentEditorModal({
  open,
  editing,
  preset,
  onClose,
  onOpenNewVenue,
}: ContentEditorModalProps) {
  const { state, addContent, updateContent, convertContentToTask } = useGrowth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [platform, setPlatform] = useState<Platform>('Instagram');
  const [platforms, setPlatforms] = useState<Platform[]>(['Instagram']);
  const [format, setFormat] = useState('Carousel');
  const [category, setCategory] = useState<ContentCategory>('Discovery');
  const [show, setShow] = useState<ContentShow>('General');
  const [editorialSeries, setEditorialSeries] = useState<EditorialSeries | ''>('');
  const [editorialConcept, setEditorialConcept] = useState('');
  const [objective, setObjective] = useState<ContentObjective | ''>('Discovery');
  const [stage, setStage] = useState<ProductionStage>('Idea');
  const [approvalStatus, setApprovalStatus] = useState<ContentApprovalStatus>('Pending');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [tagsText, setTagsText] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [venueIds, setVenueIds] = useState<string[]>([]);
  const [researchNotes, setResearchNotes] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<VenueVerificationStatus>('Not researched');
  const [priceInfo, setPriceInfo] = useState('');
  const [priceSource, setPriceSource] = useState('');
  const [imageSource, setImageSource] = useState('');
  const [imagePermission, setImagePermission] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [productDestination, setProductDestination] = useState('');
  const [productionRequirements, setProductionRequirements] = useState('');
  const [hook, setHook] = useState('');
  const [script, setScript] = useState('');
  const [supportingLine, setSupportingLine] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [creativeDirection, setCreativeDirection] = useState('');
  const [visualNotes, setVisualNotes] = useState('');
  const [callToAction, setCallToAction] = useState('');
  const [assetRef, setAssetRef] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);
  const [plannedDate, setPlannedDate] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [publishedDate, setPublishedDate] = useState('');
  const [workflowStage, setWorkflowStage] = useState<WorkflowStage>('IDEA');
  const [socialPillar, setSocialPillar] = useState<RecurringSeries | ''>('');
  const [assetsReady, setAssetsReady] = useState(false);
  const [campaignId, setCampaignId] = useState('');
  const [notes, setNotes] = useState('');
  const [archived, setArchived] = useState(false);

  // Performance metrics (manual)
  const [views, setViews] = useState('0');
  const [reach, setReach] = useState('0');
  const [impressions, setImpressions] = useState('0');
  const [likes, setLikes] = useState('0');
  const [comments, setComments] = useState('0');
  const [shares, setShares] = useState('0');
  const [saves, setSaves] = useState('0');
  const [engagement, setEngagement] = useState('0');
  const [profileVisits, setProfileVisits] = useState('0');
  const [linkClicks, setLinkClicks] = useState('0');
  const [appConversions, setAppConversions] = useState('0');
  const [followerGrowth, setFollowerGrowth] = useState('0');

  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      const initialPlatforms = editing.platforms && editing.platforms.length > 0 ? editing.platforms : [editing.platform];
      setTitle(editing.title);
      setDescription(editing.description || '');
      setPlatform(editing.platform);
      setPlatforms(initialPlatforms);
      setFormat(editing.format);
      setCategory(editing.category);
      setShow(editing.show || 'General');
      setEditorialSeries(editing.editorialSeries || '');
      setEditorialConcept(editing.editorialConcept || '');
      setObjective(editing.objective || '');
      setStage(resolveContentStage(editing));
      setApprovalStatus(editing.approvalStatus || 'Pending');
      setPriority(editing.priority || 'Medium');
      setTagsText((editing.tags ?? []).join(', '));
      setNeighbourhood(editing.neighbourhood || '');
      setVenueIds(editing.venueIds ?? []);
      setResearchNotes(editing.researchNotes || '');
      setVerificationStatus(editing.verificationStatus || 'Not researched');
      setPriceInfo(editing.priceInfo || '');
      setPriceSource(editing.priceSource || '');
      setImageSource(editing.imageSource || '');
      setImagePermission(editing.imagePermission || '');
      setTargetAudience(editing.targetAudience || '');
      setProductDestination(editing.productDestination || '');
      setProductionRequirements(editing.productionRequirements || '');
      setHook(editing.hook);
      setScript(editing.script || '');
      setSupportingLine(editing.supportingLine || '');
      setCaption(editing.caption);
      setHashtags(editing.hashtags);
      setCreativeDirection(editing.creativeDirection);
      setVisualNotes(editing.visualNotes || '');
      setCallToAction(editing.callToAction);
      setAssetRef(editing.assetRef);
      setAttachments(editing.attachments ?? []);
      setPlannedDate(editing.plannedDate || '');
      setScheduledDate(editing.scheduledDate || '');
      setScheduledTime(editing.scheduledTime || '');
      setPublishedDate(editing.publishedDate || '');
      setWorkflowStage(resolveWorkflowStage(editing));
      setSocialPillar(inferRecurringSeries(editing) || '');
      setAssetsReady(Boolean(editing.assetsReady));
      setCampaignId(editing.campaignId || '');
      setNotes(editing.notes || '');
      setArchived(Boolean(editing.archived));
      setViews(String(editing.performance.views ?? 0));
      setReach(String(editing.performance.reach ?? 0));
      setImpressions(String(editing.performance.impressions ?? 0));
      setLikes(String(editing.performance.likes ?? 0));
      setComments(String(editing.performance.comments ?? 0));
      setShares(String(editing.performance.shares ?? 0));
      setSaves(String(editing.performance.saves ?? 0));
      setEngagement(String(editing.performance.engagement ?? 0));
      setProfileVisits(String(editing.performance.profileVisits ?? 0));
      setLinkClicks(String(editing.performance.linkClicks ?? 0));
      setAppConversions(String(editing.performance.appConversions ?? 0));
      setFollowerGrowth(String(editing.performance.followerGrowth ?? 0));
    } else {
      const pPlat = preset?.platform ?? 'Instagram';
      setTitle('');
      setDescription('');
      setPlatform(pPlat);
      setPlatforms([pPlat]);
      setFormat(preset?.format ?? 'Carousel');
      setCategory(preset?.category ?? 'Discovery');
      setShow(preset?.isEditorial ? 'Radaa Finds' : 'General');
      setEditorialSeries(preset?.editorialSeries ?? (preset?.isEditorial ? 'Places Worth Knowing' : ''));
      setEditorialConcept('');
      setObjective(preset?.objective ?? 'Discovery');
      setStage(preset?.stage ?? (preset?.isEditorial ? 'Research' : 'Idea'));
      setApprovalStatus('Pending');
      setPriority('Medium');
      setTagsText('');
      setNeighbourhood(preset?.neighbourhood ?? '');
      setVenueIds([]);
      setResearchNotes('');
      setVerificationStatus('Not researched');
      setPriceInfo('');
      setPriceSource('');
      setImageSource('');
      setImagePermission('');
      setTargetAudience('');
      setProductDestination(preset?.isEditorial ? 'Spots' : '');
      setProductionRequirements('');
      setHook('');
      setScript('');
      setSupportingLine('');
      setCaption('');
      setHashtags('');
      setCreativeDirection('');
      setVisualNotes('');
      setCallToAction('');
      setAssetRef('');
      setAttachments([]);
      setPlannedDate(preset?.plannedDate ?? '');
      setScheduledDate(preset?.plannedDate ?? '');
      setScheduledTime('');
      setPublishedDate('');
      setWorkflowStage(preset?.plannedDate ? 'PLANNED' : 'IDEA');
      setSocialPillar('');
      setAssetsReady(false);
      setCampaignId('');
      setNotes('');
      setArchived(false);
      setFollowerGrowth('0');
      setViews('0');
      setReach('0');
      setImpressions('0');
      setLikes('0');
      setComments('0');
      setShares('0');
      setSaves('0');
      setEngagement('0');
      setProfileVisits('0');
      setLinkClicks('0');
      setAppConversions('0');
    }
  }, [open, editing, preset]);

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) => {
      if (prev.includes(p)) {
        const next = prev.filter((item) => item !== p);
        if (next.length === 0) return prev;
        if (platform === p) setPlatform(next[0]);
        return next;
      }
      return [...prev, p];
    });
  };

  const toggleVenue = (id: string) => {
    setVenueIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title or content idea.');
      return;
    }

    const status = stageToContentStatus(stage);
    const today = getTodayISO();
    const resolvedPlanned =
      stage === 'Scheduled' ? plannedDate || scheduledDate || today : plannedDate;
    const resolvedScheduled =
      stage === 'Scheduled'
        ? scheduledDate || resolvedPlanned
        : stage === 'Published'
          ? scheduledDate || plannedDate || undefined
          : scheduledDate || undefined;
    const resolvedPublished = stage === 'Published' ? publishedDate || today : publishedDate;
    const cleanedPlatforms = platforms.includes(platform) ? platforms : [platform, ...platforms];
    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      platform,
      platforms: cleanedPlatforms,
      format: format.trim() || 'Post',
      category,
      show,
      editorialSeries: editorialSeries || undefined,
      editorialConcept: editorialConcept.trim() || undefined,
      description: description.trim() || undefined,
      objective: objective || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      neighbourhood: neighbourhood.trim() || undefined,
      venueIds: venueIds.length > 0 ? venueIds : undefined,
      researchNotes: researchNotes.trim() || undefined,
      verificationStatus,
      priceInfo: priceInfo.trim() || undefined,
      priceSource: priceSource.trim() || undefined,
      imageSource: imageSource.trim() || undefined,
      imagePermission: imagePermission.trim() || undefined,
      stage,
      workflowStage,
      socialPillar: socialPillar || undefined,
      assetsReady,
      scheduledTime: scheduledTime || undefined,
      status,
      approvalStatus,
      priority,
      targetAudience: targetAudience.trim(),
      productDestination: productDestination.trim(),
      productionRequirements: productionRequirements.trim(),
      hook: hook.trim(),
      script: script.trim(),
      supportingLine: supportingLine.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
      creativeDirection: creativeDirection.trim(),
      visualNotes: visualNotes.trim(),
      callToAction: callToAction.trim(),
      assetRef: assetRef.trim(),
      attachments: attachments.length > 0 ? attachments : undefined,
      plannedDate: resolvedPlanned,
      scheduledDate: resolvedScheduled,
      publishedDate: resolvedPublished,
      archived,
      campaignId,
      notes: notes.trim(),
      performance: {
        reach: Math.max(0, Number(reach) || 0),
        impressions: Math.max(0, Number(impressions) || 0),
        engagement: Math.max(0, Number(engagement) || 0),
        shares: Math.max(0, Number(shares) || 0),
        saves: Math.max(0, Number(saves) || 0),
        linkClicks: Math.max(0, Number(linkClicks) || 0),
        views: Math.max(0, Number(views) || 0),
        likes: Math.max(0, Number(likes) || 0),
        comments: Math.max(0, Number(comments) || 0),
        profileVisits: Math.max(0, Number(profileVisits) || 0),
        appConversions: Math.max(0, Number(appConversions) || 0),
        followerGrowth: Math.max(0, Number(followerGrowth) || 0),
        dataSource: editing?.performance.dataSource ?? 'manual',
      },
    };

    if (editing) {
      updateContent(editing.id, payload);
    } else {
      addContent(payload);
    }
    onClose();
  };

  const venues = state.venues ?? [];
  const isEditorialContext = Boolean(editing?.editorialSeries || preset?.isEditorial || editorialSeries);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editing
          ? 'Edit content item'
          : preset?.isEditorial
            ? 'New editorial feature'
            : 'New content idea'
      }
      maxWidth="xl"
      footer={
        <>
          {editing && (
            <button
              type="button"
              onClick={() => convertContentToTask(editing.id)}
              className="min-h-[42px] px-3 mr-auto text-xs font-semibold text-[var(--brand-accent)] hover:bg-[var(--brand-accent-soft)] rounded-lg cursor-pointer whitespace-nowrap"
            >
              Convert to task
            </button>
          )}
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" form="content-hq-editor-form">
            {editing ? 'Save changes' : preset?.isEditorial ? 'Create feature' : 'Save idea'}
          </PrimaryButton>
        </>
      }
    >
      <form id="content-hq-editor-form" onSubmit={handleSave} className="space-y-4">
        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div>
          <FieldLabel htmlFor="chq-title" required>
            Title / Working Headline
          </FieldLabel>
          <input
            id="chq-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Only the title is required to capture an idea..."
            className={inputClass}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel htmlFor="chq-stage">Production stage</FieldLabel>
            <select
              id="chq-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as ProductionStage)}
              className={inputClass}
            >
              {PRODUCTION_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="chq-series">Editorial series</FieldLabel>
            <select
              id="chq-series"
              value={editorialSeries}
              onChange={(e) => setEditorialSeries(e.target.value as EditorialSeries | '')}
              className={inputClass}
            >
              <option value="">None (general social)</option>
              {EDITORIAL_SERIES_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="chq-obj">Objective</FieldLabel>
            <select
              id="chq-obj"
              value={objective}
              onChange={(e) => setObjective(e.target.value as ContentObjective | '')}
              className={inputClass}
            >
              <option value="">Not set</option>
              {CONTENT_OBJECTIVES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ExpandableDetails
          label="Editorial, venues & research"
          hint="Concept, hook, venues, verification, pricing & image permissions"
          defaultOpen={Boolean(editing?.editorialSeries || preset?.isEditorial)}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="chq-ver">Verification status</FieldLabel>
              <select
                id="chq-ver"
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value as VenueVerificationStatus)}
                className={inputClass}
              >
                {VENUE_VERIFICATION_STATUSES.map((vs) => (
                  <option key={vs} value={vs}>
                    {vs}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-nbhd">Neighbourhood</FieldLabel>
              <input
                id="chq-nbhd"
                value={neighbourhood}
                onChange={(e) => setNeighbourhood(e.target.value)}
                placeholder="e.g. Kilimani, Westlands, Karen"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="chq-concept">Editorial concept / summary</FieldLabel>
            <textarea
              id="chq-concept"
              value={editorialConcept}
              onChange={(e) => setEditorialConcept(e.target.value)}
              placeholder="What angle makes this useful enough to save or share?"
              className={textareaClass}
            />
          </div>

          <div>
            <FieldLabel htmlFor="chq-desc">Idea description (optional)</FieldLabel>
            <textarea
              id="chq-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short context or background notes"
              className={textareaClass}
            />
          </div>

          {/* Attached Venues Selector */}
          <div className="space-y-2 pt-2 border-t border-[#ECEEF2]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3F444D] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#626975]" />
                Attached venues ({venueIds.length})
              </span>
              {onOpenNewVenue && (
                <button
                  type="button"
                  onClick={onOpenNewVenue}
                  className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add venue
                </button>
              )}
            </div>
            {venues.length === 0 ? (
              <p className="text-xs text-[#626975]">
                No venues added yet. Add venues under Spots Editorial → Venues.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-[#E3E6EB] rounded-lg divide-y divide-[#ECEEF2]">
                {venues.map((v) => {
                  const selected = venueIds.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => toggleVenue(v.id)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                        selected ? 'bg-[var(--brand-accent-soft)]' : 'bg-white hover:bg-[#F5F6FA]'
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        <strong className="text-[#0C0D0F]">{v.name}</strong>
                        <span className="text-[#626975]">
                          {v.neighbourhood ? ` · ${v.neighbourhood}` : ''} · {v.verificationStatus}
                          {v.radaaListingStatus === 'Not yet listed' ? ' · Not listed' : ''}
                        </span>
                      </span>
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[var(--brand-accent)] border-[var(--brand-accent)] text-white'
                            : 'border-[#CFD4DD] bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <FieldLabel htmlFor="chq-res">Research notes</FieldLabel>
            <textarea
              id="chq-res"
              value={researchNotes}
              onChange={(e) => setResearchNotes(e.target.value)}
              placeholder="Sources checked, opening hours, Wi-Fi/power checked before claiming work-friendly, visit status..."
              className={textareaClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="chq-price">Price information (verified only)</FieldLabel>
              <input
                id="chq-price"
                value={priceInfo}
                onChange={(e) => setPriceInfo(e.target.value)}
                placeholder="Leave blank if not yet verified"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-pricesrc">Price source</FieldLabel>
              <input
                id="chq-pricesrc"
                value={priceSource}
                onChange={(e) => setPriceSource(e.target.value)}
                placeholder="Menu URL, receipt, date checked"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="chq-imgsrc">Image source</FieldLabel>
              <input
                id="chq-imgsrc"
                value={imageSource}
                onChange={(e) => setImageSource(e.target.value)}
                placeholder="Official venue IG, founder photo, press kit"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-imgperm">Image permission status</FieldLabel>
              <input
                id="chq-imgperm"
                value={imagePermission}
                onChange={(e) => setImagePermission(e.target.value)}
                placeholder="e.g. Written DM approval · pending"
                className={inputClass}
              />
            </div>
          </div>
        </ExpandableDetails>

        <ExpandableDetails
          label="Channels, copy & scheduling"
          hint="Platforms, format, hook, caption, CTA, dates, campaign & tags"
          defaultOpen={Boolean(editing && !isEditorialContext)}
        >
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#3F444D]">Target platforms</div>
            <div className="flex flex-wrap gap-1.5">
              {CONTENT_PLATFORMS.map((p) => {
                const active = platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`min-h-[32px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                        : 'border-[#E3E6EB] bg-white text-[#3F444D] hover:bg-[#F5F6FA]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <FieldLabel htmlFor="chq-plat">Primary platform</FieldLabel>
              <select
                id="chq-plat"
                value={platform}
                onChange={(e) => {
                  const next = e.target.value as Platform;
                  setPlatform(next);
                  if (!platforms.includes(next)) setPlatforms((prev) => [...prev, next]);
                }}
                className={inputClass}
              >
                {CONTENT_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-fmt">Format</FieldLabel>
              <input
                id="chq-fmt"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                placeholder="Carousel, Reel, Thread"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-cat">Category</FieldLabel>
              <select
                id="chq-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ContentCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-show">Legacy show tag</FieldLabel>
              <select
                id="chq-show"
                value={show}
                onChange={(e) => setShow(e.target.value as ContentShow)}
                className={inputClass}
              >
                {SHOWS.map((sh) => (
                  <option key={sh} value={sh}>
                    {sh}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <FieldLabel htmlFor="chq-prio">Priority</FieldLabel>
              <select
                id="chq-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className={inputClass}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-appr">Approval</FieldLabel>
              <select
                id="chq-appr"
                value={approvalStatus}
                onChange={(e) => setApprovalStatus(e.target.value as ContentApprovalStatus)}
                className={inputClass}
              >
                {APPROVAL_STATUSES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-camp">Related campaign</FieldLabel>
              <select
                id="chq-camp"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className={inputClass}
              >
                <option value="">None</option>
                {state.campaigns.map((camp) => (
                  <option key={camp.id} value={camp.id}>
                    {camp.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-tags">Tags (comma-separated)</FieldLabel>
              <input
                id="chq-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="coffee, kilimani, date"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="chq-wf">Weekly workflow stage</FieldLabel>
              <select
                id="chq-wf"
                value={workflowStage}
                onChange={(e) => setWorkflowStage(e.target.value as WorkflowStage)}
                className={inputClass}
              >
                {WORKFLOW_STAGES.map((st) => (
                  <option key={st} value={st}>{WORKFLOW_STAGE_LABELS[st]}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="chq-pillar">Recurring weekly series</FieldLabel>
              <select
                id="chq-pillar"
                value={socialPillar}
                onChange={(e) => setSocialPillar(e.target.value as RecurringSeries | '')}
                className={inputClass}
              >
                <option value="">None / General</option>
                {RECURRING_SERIES_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111318] cursor-pointer">
                <input
                  type="checkbox"
                  checked={assetsReady}
                  onChange={(e) => setAssetsReady(e.target.checked)}
                  className="rounded border-[#CFD4DD]"
                />
                Assets ready for posting
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <FieldLabel htmlFor="chq-planned">Planned date</FieldLabel>
              <input
                id="chq-planned"
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-sched">Scheduled date</FieldLabel>
              <input
                id="chq-sched"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-time">Scheduled time</FieldLabel>
              <input
                id="chq-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-pub">Published date</FieldLabel>
              <input
                id="chq-pub"
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="chq-aud">Target audience</FieldLabel>
              <input
                id="chq-aud"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g. Nairobi young adults"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-dest">Product destination</FieldLabel>
              <input
                id="chq-dest"
                value={productDestination}
                onChange={(e) => setProductDestination(e.target.value)}
                placeholder="e.g. Spots / Events"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-req">Production requirements</FieldLabel>
              <input
                id="chq-req"
                value={productionRequirements}
                onChange={(e) => setProductionRequirements(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="chq-hook">Hook / Headline</FieldLabel>
            <textarea
              id="chq-hook"
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              className={textareaClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="chq-sup">Supporting text</FieldLabel>
            <input
              id="chq-sup"
              value={supportingLine}
              onChange={(e) => setSupportingLine(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="chq-script">Script / slide outline</FieldLabel>
            <textarea
              id="chq-script"
              value={script}
              onChange={(e) => setScript(e.target.value)}
              className={textareaClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="chq-cap">Caption</FieldLabel>
            <textarea
              id="chq-cap"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className={textareaClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="chq-hash">Hashtags</FieldLabel>
              <input
                id="chq-hash"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-cta">CTA</FieldLabel>
              <input
                id="chq-cta"
                value={callToAction}
                onChange={(e) => setCallToAction(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="chq-dir">Creative direction</FieldLabel>
              <textarea
                id="chq-dir"
                value={creativeDirection}
                onChange={(e) => setCreativeDirection(e.target.value)}
                className={textareaClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-vis">Visual notes</FieldLabel>
              <textarea
                id="chq-vis"
                value={visualNotes}
                onChange={(e) => setVisualNotes(e.target.value)}
                className={textareaClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="chq-asset">Asset reference</FieldLabel>
              <input
                id="chq-asset"
                value={assetRef}
                onChange={(e) => setAssetRef(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="chq-notes">Internal notes</FieldLabel>
              <input
                id="chq-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-xs font-medium text-[#3F444D] cursor-pointer">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => setArchived(e.target.checked)}
                className="w-4 h-4 accent-[var(--brand-accent)]"
              />
              Archive this item (keeps record in Content Library → Archived)
            </label>
          )}
        </ExpandableDetails>

        <ExpandableDetails
          label="Attachments & performance metrics"
          hint="Media Vault files + manual post results"
        >
          <AttachmentField
            label="Creative assets, cover images & scripts"
            value={attachments}
            onChange={setAttachments}
            category="Content HQ"
          />

          <div className="pt-3 border-t border-[#ECEEF2] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0C0D0F]">
                Post performance (manually entered)
              </span>
              <span className="text-[11px] text-[#626975]">
                Kept separate from connected live analytics
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><FieldLabel htmlFor="chq-views">Views</FieldLabel><input id="chq-views" type="number" min="0" value={views} onChange={(e) => setViews(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-reach">Reach</FieldLabel><input id="chq-reach" type="number" min="0" value={reach} onChange={(e) => setReach(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-likes">Likes</FieldLabel><input id="chq-likes" type="number" min="0" value={likes} onChange={(e) => setLikes(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-comments">Comments</FieldLabel><input id="chq-comments" type="number" min="0" value={comments} onChange={(e) => setComments(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-shares">Shares</FieldLabel><input id="chq-shares" type="number" min="0" value={shares} onChange={(e) => setShares(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-saves">Saves</FieldLabel><input id="chq-saves" type="number" min="0" value={saves} onChange={(e) => setSaves(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-eng">Engagement</FieldLabel><input id="chq-eng" type="number" min="0" value={engagement} onChange={(e) => setEngagement(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-prof">Profile visits</FieldLabel><input id="chq-prof" type="number" min="0" value={profileVisits} onChange={(e) => setProfileVisits(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-clicks">Link clicks</FieldLabel><input id="chq-clicks" type="number" min="0" value={linkClicks} onChange={(e) => setLinkClicks(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-conv">App / conversions</FieldLabel><input id="chq-conv" type="number" min="0" value={appConversions} onChange={(e) => setAppConversions(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-fg">Follower growth</FieldLabel><input id="chq-fg" type="number" min="0" value={followerGrowth} onChange={(e) => setFollowerGrowth(e.target.value)} className={inputClass} /></div>
              <div><FieldLabel htmlFor="chq-imp">Impressions</FieldLabel><input id="chq-imp" type="number" min="0" value={impressions} onChange={(e) => setImpressions(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        </ExpandableDetails>
      </form>
    </Modal>
  );
}
