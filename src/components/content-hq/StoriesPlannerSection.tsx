import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  addDaysISO,
  getMondayOfWeekISO,
  STORY_FORMAT_LABELS,
  STORY_PLATFORM_TARGETS,
  STORY_STATUSES,
  WEEKLY_SOCIAL_OPERATING_SYSTEM,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { StoryPlatformTarget, StorySequence, StoryStatus } from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { PrimaryButton, SecondaryButton } from '../ui/Primitives';
import { formatStoryIcon, type StoryModalPreset } from './StorySequenceModal';

interface StoriesPlannerSectionProps {
  onNewSequence: (preset?: StoryModalPreset) => void;
  onEditSequence: (seq: StorySequence) => void;
}

function statusPillTone(status: StoryStatus): string {
  switch (status) {
    case 'Published':
      return 'bg-[#E9F9EF] text-[#15803D] border-[#BBF7D0]';
    case 'Reviewed':
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    case 'Ready':
      return 'bg-[#FFF3EC] text-[#C74300] border-[#FDC9A8]';
    case 'Awaiting Asset':
      return 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]';
    default:
      return 'bg-[#F3F4F6] text-[#3E434E] border-[#E6E8EE]';
  }
}

export function StoriesPlannerSection({ onNewSequence, onEditSequence }: StoriesPlannerSectionProps) {
  const { state, updateStorySequence, deleteStorySequence, moveStoryFrame } = useGrowth();
  const [platformFilter, setPlatformFilter] = useState<'All' | StoryPlatformTarget>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StoryStatus>('All');

  const today = getTodayISO();
  const weekStart = getMondayOfWeekISO(today);
  const weekEnd = addDaysISO(weekStart, 6);

  const sequences = state.storySequences ?? [];

  // Stories Operating Dashboard Metrics
  const stats = useMemo(() => {
    const isThisWeek = (d: string) => Boolean(d && d >= weekStart && d <= weekEnd);
    let plannedToday = 0;
    let remainingThisWeek = 0;
    let igPlanned = 0;
    let ttPlanned = 0;
    let awaitingAssets = 0;
    let readyToPublish = 0;
    let published = 0;

    sequences.forEach((seq) => {
      if (seq.scheduledDate === today) {
        plannedToday += seq.frames.length || 1;
      }
      if (isThisWeek(seq.scheduledDate) && seq.status !== 'Published' && seq.status !== 'Reviewed') {
        remainingThisWeek += seq.frames.length || 1;
      }
      if (seq.status === 'Published' || seq.status === 'Reviewed') {
        published += seq.frames.length || 1;
      }
      if (seq.status === 'Awaiting Asset') awaitingAssets += seq.frames.length || 1;
      if (seq.status === 'Ready') readyToPublish += seq.frames.length || 1;

      seq.frames.forEach((f) => {
        if (f.platform === 'Instagram' || f.platform === 'Both') igPlanned += 1;
        if (f.platform === 'TikTok' || f.platform === 'Both') ttPlanned += 1;
      });
    });

    return {
      plannedToday,
      remainingThisWeek,
      igPlanned,
      ttPlanned,
      awaitingAssets,
      readyToPublish,
      published,
    };
  }, [sequences, today, weekStart, weekEnd]);

  const filtered = useMemo(() => {
    return [...sequences]
      .filter((s) => {
        if (platformFilter !== 'All' && s.platform !== platformFilter && s.platform !== 'Both') return false;
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => (a.scheduledDate || '9999').localeCompare(b.scheduledDate || '9999'));
  }, [sequences, platformFilter, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Compact Stories Operating Dashboard */}
      <section className="surface-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#111318] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--brand-accent)]" />
              Stories Operating Dashboard
            </h2>
            <p className="text-xs text-[#6A707C] mt-0.5">
              Plan individual Story frames for Instagram (<strong>radaa.app</strong>) &amp; TikTok (<strong>@radaa_app</strong>). Manual publishing only.
            </p>
          </div>
          <PrimaryButton onClick={() => onNewSequence({ scheduledDate: today })}>
            <Plus className="w-4 h-4" /> Add Story sequence
          </PrimaryButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {[
            { label: 'Planned today', value: stats.plannedToday, tone: 'text-[#111318]' },
            { label: 'Left this week', value: stats.remainingThisWeek, tone: 'text-[#111318]' },
            { label: 'Instagram', value: stats.igPlanned, tone: 'text-[#BE185D]' },
            { label: 'TikTok', value: stats.ttPlanned, tone: 'text-[#111318]' },
            { label: 'Awaiting assets', value: stats.awaitingAssets, tone: 'text-[#B45309]' },
            { label: 'Ready to post', value: stats.readyToPublish, tone: 'text-[var(--brand-accent)]' },
            { label: 'Published', value: stats.published, tone: 'text-[#15803D]' },
          ].map((tile) => (
            <div key={tile.label} className="rounded-xl border border-[#E6E8EE] bg-[#FAFBFD] px-3 py-2.5">
              <div className="text-[11px] text-[#6A707C] truncate">{tile.label}</div>
              <div className={`text-xl font-extrabold font-mono-num mt-0.5 ${tile.tone}`}>
                {tile.value}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Template Launchers */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-[#6A707C] inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3 h-3 text-[var(--brand-accent)]" /> New from day blueprint:
          </span>
          {WEEKLY_SOCIAL_OPERATING_SYSTEM.map((bp, idx) => (
            <button
              key={bp.shortName}
              type="button"
              onClick={() => onNewSequence({ scheduledDate: addDaysISO(weekStart, idx), dayIndex: idx })}
              className="px-2.5 py-1 rounded-lg border border-[#E6E8EE] bg-white hover:bg-[#FFF3EC] hover:border-[#FDC9A8] text-[11px] font-semibold text-[#111318] cursor-pointer"
            >
              {bp.shortName}: {bp.theme.split(' ')[0]}
            </button>
          ))}
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter Stories by platform"
            className="min-h-[38px] px-3 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'All' | StoryPlatformTarget)}
          >
            <option value="All">All platforms</option>
            {STORY_PLATFORM_TARGETS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            aria-label="Filter Stories by status"
            className="min-h-[38px] px-3 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#111318]"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | StoryStatus)}
          >
            <option value="All">All statuses</option>
            {STORY_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
        <span className="text-xs text-[#6A707C]">{filtered.length} sequences</span>
      </div>

      {/* Sequence Cards with Visual Horizontal Frame Order Previews */}
      {filtered.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-2.5">
          <div className="text-sm font-bold text-[#111318]">No Story sequences match these filters</div>
          <p className="text-xs text-[#6A707C]">Add a new Story sequence or choose one of the Mon–Sun blueprints above.</p>
          <SecondaryButton onClick={() => onNewSequence({ scheduledDate: today })}>
            <Plus className="w-4 h-4" /> Create Story sequence
          </SecondaryButton>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((seq) => {
            const readyCount = seq.frames.filter((f) => f.assetsReady || f.status === 'Ready' || f.status === 'Published').length;
            const isToday = seq.scheduledDate === today;
            const hasPerf = seq.performance.views > 0 || seq.performance.replies > 0 || seq.performance.pollParticipation > 0;
            return (
              <article
                key={seq.id}
                className={`surface-card p-4 space-y-3 ${isToday ? 'ring-1 ring-[var(--brand-accent)] border-[#FDC9A8]' : ''}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isToday && (
                        <span className="px-2 py-0.5 rounded bg-[var(--brand-accent)] text-white text-[10px] font-bold uppercase tracking-wide">
                          Today
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-[var(--brand-accent)]">{seq.pillar}</span>
                      <span className="text-[11px] text-[#6A707C]">·</span>
                      <span className="text-[11px] font-semibold text-[#3E434E]">{seq.platform}</span>
                      <span className="text-[11px] text-[#6A707C]">·</span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#6A707C]">
                        <CalendarDays className="w-3 h-3" /> {seq.scheduledDate ? formatShortDate(seq.scheduledDate) : 'Unscheduled'}
                      </span>
                      {seq.scheduledTime && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#6A707C]">
                          <Clock className="w-3 h-3" /> {seq.scheduledTime}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditSequence(seq)}
                      className="text-left text-sm sm:text-[15px] font-bold text-[#111318] hover:text-[var(--brand-accent)] transition-colors cursor-pointer"
                    >
                      {seq.title}
                    </button>
                    <p className="text-xs text-[#6A707C]">
                      {seq.frames.length} frames · {readyCount}/{seq.frames.length} ready
                      {hasPerf ? ` · ${seq.performance.views.toLocaleString()} views · ${seq.performance.replies} replies · ${seq.performance.pollParticipation} poll votes` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${seq.title}`}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${statusPillTone(seq.status)}`}
                      value={seq.status}
                      onChange={(e) => updateStorySequence(seq.id, { status: e.target.value as StoryStatus })}
                    >
                      {STORY_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <SecondaryButton onClick={() => onEditSequence(seq)}>
                      Edit frames
                    </SecondaryButton>
                    <button
                      type="button"
                      onClick={() => deleteStorySequence(seq.id)}
                      aria-label={`Delete ${seq.title}`}
                      className="w-9 h-9 rounded-lg border border-[#E6E8EE] bg-white hover:bg-[#FEF2F2] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Visual Frame-Order Preview Strip */}
                {seq.frames.length > 0 && (
                  <div className="overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
                    <div className="flex items-stretch gap-2 min-w-max">
                      {seq.frames.map((frame, idx) => {
                        const Icon = formatStoryIcon(frame.format);
                        const isDone = frame.status === 'Published' || frame.status === 'Reviewed';
                        return (
                          <div
                            key={frame.id}
                            className={`w-[156px] sm:w-[172px] shrink-0 rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                              isDone
                                ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                                : frame.assetsReady || frame.status === 'Ready'
                                  ? 'bg-[#FFF7F3] border-[#FDC9A8]'
                                  : 'bg-[#FAFBFD] border-[#E6E8EE]'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-1">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#111318]">
                                  <span className="w-4 h-4 rounded bg-[#111318] text-white inline-flex items-center justify-center text-[9px]">
                                    {idx + 1}
                                  </span>
                                  <Icon className="w-3 h-3 text-[var(--brand-accent)]" />
                                  {STORY_FORMAT_LABELS[frame.format]}
                                </span>
                                <span className="text-[9px] font-semibold text-[#6A707C]">{frame.plannedTime}</span>
                              </div>
                              <div className="text-[11px] font-semibold text-[#111318] leading-snug line-clamp-3">
                                {frame.text || 'Untitled frame'}
                              </div>
                              {frame.interactivePrompt && (
                                <div className="text-[10px] text-[#3E434E] bg-white/80 border border-[#E6E8EE] rounded px-1.5 py-0.5 truncate">
                                  {frame.interactivePrompt}
                                </div>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-1 text-[9px] font-semibold text-[#6A707C]">
                                <span>{frame.platform}</span>
                                <span className="inline-flex items-center gap-0.5">
                                  {isDone && <CheckCircle2 className="w-3 h-3 text-[#15803D]" />}
                                  {frame.status}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#E6E8EE]/80">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveStoryFrame(seq.id, frame.id, 'up')}
                                  aria-label="Move frame left"
                                  className="w-6 h-6 rounded border border-[#E6E8EE] bg-white hover:bg-[#F1F4FA] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEditSequence(seq)}
                                  className="text-[10px] font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === seq.frames.length - 1}
                                  onClick={() => moveStoryFrame(seq.id, frame.id, 'down')}
                                  aria-label="Move frame right"
                                  className="w-6 h-6 rounded border border-[#E6E8EE] bg-white hover:bg-[#F1F4FA] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
