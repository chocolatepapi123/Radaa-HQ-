import React, { useMemo, useState } from 'react';
import { CalendarDays, Download, Instagram, Layers, Plus, Video } from 'lucide-react';
import { getItemPlatforms, resolveContentStage } from '../../data/contentHqSeeds';
import {
  getDayIndexFromISO,
  PRIMARY_SOCIAL_ACCOUNTS,
  resolveWorkflowStage,
  WEEKLY_SOCIAL_OPERATING_SYSTEM,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentHqTab, ContentItem, EditorialSeries, StorySequence, VenueRecord } from '../../types/growth';
import { getTodayISO } from '../../utils/dates';
import { downloadCsv } from '../../utils/exportCsv';
import { ContentEditorModal, type ContentEditorPreset } from '../content-hq/ContentEditorModal';
import { ContentLibrarySection } from '../content-hq/ContentLibrarySection';
import { EditorialGuidelinesSection } from '../content-hq/EditorialGuidelinesSection';
import { FeedWorkflowSection } from '../content-hq/FeedWorkflowSection';
import { SpotsEditorialSection } from '../content-hq/SpotsEditorialSection';
import { StoriesPlannerSection } from '../content-hq/StoriesPlannerSection';
import { StorySequenceModal, type StoryModalPreset } from '../content-hq/StorySequenceModal';
import { VenueEditorModal } from '../content-hq/VenueEditorModal';
import { WeeklyCalendarSection } from '../content-hq/WeeklyCalendarSection';
import { WeeklyPerformanceSection } from '../content-hq/WeeklyPerformanceSection';
import { PageHeader, PrimaryButton, SecondaryButton } from '../ui/Primitives';

const TABS: Array<{ id: ContentHqTab; label: string }> = [
  { id: 'weekly', label: 'Weekly Calendar' },
  { id: 'feed', label: 'Feed Content' },
  { id: 'stories', label: 'Stories Planner' },
  { id: 'performance', label: 'Performance' },
  { id: 'library', label: 'Content Library' },
  { id: 'spots', label: 'Spots Editorial' },
  { id: 'guidelines', label: 'Guidelines' },
];

export function ContentStudioPage() {
  const { state, contentHqTab, setContentHqTab, navigate, showToast } = useGrowth();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [editorPreset, setEditorPreset] = useState<ContentEditorPreset | null>(null);

  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<StorySequence | null>(null);
  const [storyPreset, setStoryPreset] = useState<StoryModalPreset | null>(null);

  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState<VenueRecord | null>(null);

  const today = getTodayISO();
  const todayBlueprint = WEEKLY_SOCIAL_OPERATING_SYSTEM[getDayIndexFromISO(today)] ?? WEEKLY_SOCIAL_OPERATING_SYSTEM[0];

  const todaySummary = useMemo(() => {
    const active = state.content.filter((c) => !c.archived);
    const todayFeed = active.filter((c) => (c.scheduledDate || c.plannedDate) === today);
    const todayStories = (state.storySequences ?? []).filter((s) => s.scheduledDate === today);
    const todayFrames = todayStories.reduce((sum, s) => sum + s.frames.length, 0);
    const readyFeed = active.filter((c) => resolveWorkflowStage(c) === 'READY').length;
    return { todayFeed: todayFeed.length, todayStories: todayStories.length, todayFrames, readyFeed };
  }, [state.content, state.storySequences, today]);

  const openNewFeed = (preset?: ContentEditorPreset) => {
    setEditingItem(null);
    setEditorPreset(preset ?? { isEditorial: false, stage: 'Idea' });
    setEditorOpen(true);
  };

  const openNewEditorial = (series?: EditorialSeries) => {
    setEditingItem(null);
    setEditorPreset({
      isEditorial: true,
      editorialSeries: series ?? 'Places Worth Knowing',
      stage: 'Research',
      category: 'Discovery',
      objective: 'Discovery',
    });
    setEditorOpen(true);
  };

  const openEditItem = (item: ContentItem) => {
    setEditingItem(item);
    setEditorPreset(null);
    setEditorOpen(true);
  };

  const openNewStory = (preset?: StoryModalPreset) => {
    setEditingStory(null);
    setStoryPreset(preset ?? { scheduledDate: today });
    setStoryModalOpen(true);
  };

  const openEditStory = (seq: StorySequence) => {
    setEditingStory(seq);
    setStoryPreset(null);
    setStoryModalOpen(true);
  };

  const openNewVenue = () => {
    setEditingVenue(null);
    setVenueModalOpen(true);
  };

  const openEditVenue = (venue: VenueRecord) => {
    setEditingVenue(venue);
    setVenueModalOpen(true);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'radaa-content-hq.csv',
      [
        'Title',
        'Workflow Stage',
        'Editorial Stage',
        'Status',
        'Editorial Series',
        'Objective',
        'Platforms',
        'Format',
        'Category',
        'Assets Ready',
        'Scheduled Date',
        'Scheduled Time',
        'Published Date',
        'Views',
        'Reach',
        'Engagement',
        'Shares',
        'Saves',
        'Link Clicks',
        'Follower Growth',
      ],
      state.content.map((c) => [
        c.title,
        resolveWorkflowStage(c),
        resolveContentStage(c),
        c.status,
        c.editorialSeries || '',
        c.objective || '',
        getItemPlatforms(c).join(' | '),
        c.format,
        c.category,
        c.assetsReady ? 'Yes' : 'No',
        c.scheduledDate || c.plannedDate || '',
        c.scheduledTime || '',
        c.publishedDate || '',
        c.performance.views ?? 0,
        c.performance.reach,
        c.performance.engagement,
        c.performance.shares,
        c.performance.saves,
        c.performance.linkClicks,
        c.performance.followerGrowth ?? 0,
      ])
    );
    showToast('Content Studio exported as CSV.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Content Studio"
        subtitle="Weekly social media operating system for Radaa's Instagram & TikTok feed, Reels, Stories, workflow & performance."
        action={
          <>
            <SecondaryButton onClick={() => navigate('planner')}>
              <CalendarDays className="w-4 h-4" /> Full calendar
            </SecondaryButton>
            <SecondaryButton onClick={handleExportCsv}>
              <Download className="w-4 h-4" /> CSV
            </SecondaryButton>
            <SecondaryButton onClick={() => openNewStory()}>
              <Layers className="w-4 h-4" /> Story
            </SecondaryButton>
            <PrimaryButton onClick={() => openNewFeed()}>
              <Plus className="w-4 h-4" /> Post
            </PrimaryButton>
          </>
        }
      />

      {/* Primary Social Accounts & Today's Operating Bar (dark crisp header accent) */}
      <section className="rounded-2xl bg-[#111318] text-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#FF7A33]">
            Today · {todayBlueprint.dayName} — {todayBlueprint.theme}
          </div>
          <div className="text-sm sm:text-base font-bold text-white leading-snug">
            {todayBlueprint.feedSummary}
          </div>
          <div className="text-xs text-[#A3ABB8]">
            Today: <strong className="text-white">{todaySummary.todayFeed}</strong> feed/video ·{' '}
            <strong className="text-white">{todaySummary.todayStories}</strong> Story sequence{todaySummary.todayStories === 1 ? '' : 's'} ({todaySummary.todayFrames} frames) ·{' '}
            <strong className="text-white">{todaySummary.readyFeed}</strong> ready to publish
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
          {PRIMARY_SOCIAL_ACCOUNTS.map((acct) => {
            const isIg = acct.platform === 'Instagram';
            return (
              <div
                key={acct.platform}
                className="rounded-xl bg-white/8 border border-white/12 px-3.5 py-2.5 flex items-center gap-2.5 min-w-[205px]"
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isIg ? 'bg-[#E1306C]/20 text-[#FF85B3]' : 'bg-white/15 text-white'
                  }`}
                >
                  {isIg ? <Instagram className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#A3ABB8]">
                    {acct.platform}
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">{acct.handle}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Internal Tabs */}
      <div className="overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
        <nav
          aria-label="Content Studio sections"
          className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl min-w-max"
        >
          {TABS.map((tab) => {
            const active = contentHqTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setContentHqTab(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0C0D0F] shadow-sm'
                    : 'text-[#3F444D] hover:text-[#0C0D0F]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {contentHqTab === 'weekly' && (
        <WeeklyCalendarSection
          onNewFeed={openNewFeed}
          onEditFeed={openEditItem}
          onNewStory={openNewStory}
          onEditStory={openEditStory}
        />
      )}

      {contentHqTab === 'feed' && (
        <FeedWorkflowSection onNewFeed={openNewFeed} onEditFeed={openEditItem} />
      )}

      {contentHqTab === 'stories' && (
        <StoriesPlannerSection onNewSequence={openNewStory} onEditSequence={openEditStory} />
      )}

      {contentHqTab === 'performance' && (
        <WeeklyPerformanceSection onEditFeed={openEditItem} onEditStory={openEditStory} />
      )}

      {contentHqTab === 'library' && (
        <ContentLibrarySection onEditItem={openEditItem} />
      )}

      {contentHqTab === 'spots' && (
        <SpotsEditorialSection
          onNewFeature={openNewEditorial}
          onEditItem={openEditItem}
          onNewVenue={openNewVenue}
          onEditVenue={openEditVenue}
        />
      )}

      {contentHqTab === 'guidelines' && <EditorialGuidelinesSection />}

      <ContentEditorModal
        open={editorOpen}
        editing={editingItem}
        preset={editorPreset}
        onClose={() => setEditorOpen(false)}
        onOpenNewVenue={openNewVenue}
      />

      <StorySequenceModal
        open={storyModalOpen}
        editing={editingStory}
        preset={storyPreset}
        onClose={() => setStoryModalOpen(false)}
      />

      <VenueEditorModal
        open={venueModalOpen}
        editing={editingVenue}
        onClose={() => setVenueModalOpen(false)}
      />
    </div>
  );
}
