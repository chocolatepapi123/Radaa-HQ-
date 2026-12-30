import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Plus,
  Repeat2,
  Timer,
  Trash2,
  Type,
  Video,
  Vote,
  AlertCircle,
} from 'lucide-react';
import {
  buildFramesFromBlueprint,
  RECURRING_SERIES_LIST,
  STORY_FORMAT_LABELS,
  STORY_FORMATS,
  STORY_PLATFORM_TARGETS,
  STORY_STATUSES,
  WEEKLY_SOCIAL_OPERATING_SYSTEM,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  RecurringSeries,
  StoryFormat,
  StoryFrame,
  StoryPlatformTarget,
  StorySequence,
  StoryStatus,
} from '../../types/growth';
import { getTodayISO, makeId } from '../../utils/dates';
import { Modal } from '../ui/Modal';
import {
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  textareaClass,
} from '../ui/Primitives';

export function formatStoryIcon(format: StoryFormat) {
  switch (format) {
    case 'image':
      return ImageIcon;
    case 'video':
      return Video;
    case 'text':
      return Type;
    case 'poll':
      return Vote;
    case 'question':
      return MessageSquare;
    case 'countdown':
      return Timer;
    case 'repost':
      return Repeat2;
    case 'link':
      return Link2;
  }
}

export interface StoryModalPreset {
  scheduledDate?: string;
  dayIndex?: number;
}

interface StorySequenceModalProps {
  open: boolean;
  editing: StorySequence | null;
  preset?: StoryModalPreset | null;
  onClose: () => void;
}

export function StorySequenceModal({ open, editing, preset, onClose }: StorySequenceModalProps) {
  const { state, addStorySequence, updateStorySequence, deleteStorySequence } = useGrowth();

  const [title, setTitle] = useState('');
  const [dayTheme, setDayTheme] = useState('');
  const [pillar, setPillar] = useState<RecurringSeries>('Radaa Top 10');
  const [platform, setPlatform] = useState<StoryPlatformTarget>('Both');
  const [scheduledDate, setScheduledDate] = useState(getTodayISO());
  const [scheduledTime, setScheduledTime] = useState('09:30');
  const [status, setStatus] = useState<StoryStatus>('Idea');
  const [linkedContentId, setLinkedContentId] = useState('');
  const [notes, setNotes] = useState('');
  const [frames, setFrames] = useState<StoryFrame[]>([]);
  const [views, setViews] = useState('0');
  const [replies, setReplies] = useState('0');
  const [linkClicks, setLinkClicks] = useState('0');
  const [pollParticipation, setPollParticipation] = useState('0');
  const [completionRate, setCompletionRate] = useState('');
  const [forwardTaps, setForwardTaps] = useState('');
  const [backTaps, setBackTaps] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setTitle(editing.title);
      setDayTheme(editing.dayTheme);
      setPillar(editing.pillar);
      setPlatform(editing.platform);
      setScheduledDate(editing.scheduledDate || getTodayISO());
      setScheduledTime(editing.scheduledTime || '09:30');
      setStatus(editing.status);
      setLinkedContentId(editing.linkedContentId || '');
      setNotes(editing.notes || '');
      setFrames(editing.frames.map((f, idx) => ({ ...f, order: idx })));
      setViews(String(editing.performance.views ?? 0));
      setReplies(String(editing.performance.replies ?? 0));
      setLinkClicks(String(editing.performance.linkClicks ?? 0));
      setPollParticipation(String(editing.performance.pollParticipation ?? 0));
      setCompletionRate(editing.performance.completionRate !== undefined ? String(editing.performance.completionRate) : '');
      setForwardTaps(editing.performance.forwardTaps !== undefined ? String(editing.performance.forwardTaps) : '');
      setBackTaps(editing.performance.backTaps !== undefined ? String(editing.performance.backTaps) : '');
    } else {
      const bp = preset?.dayIndex !== undefined
        ? WEEKLY_SOCIAL_OPERATING_SYSTEM[preset.dayIndex]
        : undefined;
      if (bp) {
        setTitle(`${bp.dayName} — ${bp.theme}`);
        setDayTheme(bp.theme);
        setPillar(bp.pillar);
        setPlatform('Both');
        setScheduledTime(bp.storyPrompts[0]?.plannedTime ?? '09:30');
        setFrames(buildFramesFromBlueprint(bp, makeId('sf')));
      } else {
        setTitle('');
        setDayTheme('');
        setPillar('Radaa Top 10');
        setPlatform('Both');
        setScheduledTime('09:30');
        setFrames([
          {
            id: makeId('frm'),
            order: 0,
            text: '',
            platform: 'Both',
            format: 'text',
            assetRef: '',
            cta: '',
            plannedTime: '09:30',
            status: 'Idea',
            notes: '',
            assetsReady: false,
          },
        ]);
      }
      setScheduledDate(preset?.scheduledDate || getTodayISO());
      setStatus('Idea');
      setLinkedContentId('');
      setNotes('');
      setViews('0');
      setReplies('0');
      setLinkClicks('0');
      setPollParticipation('0');
      setCompletionRate('');
      setForwardTaps('');
      setBackTaps('');
    }
  }, [open, editing, preset]);

  const applyTemplate = (dayIndex: number) => {
    const bp = WEEKLY_SOCIAL_OPERATING_SYSTEM[dayIndex];
    if (!bp) return;
    if (!title.trim()) setTitle(`${bp.dayName} — ${bp.theme}`);
    setDayTheme(bp.theme);
    setPillar(bp.pillar);
    setFrames(buildFramesFromBlueprint(bp, makeId('sf')));
  };

  const addFrame = () => {
    setFrames((prev) => [
      ...prev,
      {
        id: makeId('frm'),
        order: prev.length,
        text: '',
        platform,
        format: 'image',
        assetRef: '',
        cta: '',
        plannedTime: scheduledTime || '12:00',
        status: 'Idea',
        notes: '',
        assetsReady: false,
      },
    ]);
  };

  const updateFrame = (frameId: string, patch: Partial<StoryFrame>) => {
    setFrames((prev) => prev.map((f) => (f.id === frameId ? { ...f, ...patch } : f)));
  };

  const removeFrame = (frameId: string) => {
    setFrames((prev) => prev.filter((f) => f.id !== frameId).map((f, idx) => ({ ...f, order: idx })));
  };

  const reorderFrame = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= frames.length) return;
    setFrames((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(nextIdx, 0, moved);
      return next.map((f, i) => ({ ...f, order: i }));
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give this Story sequence a title.');
      return;
    }
    const cleanFrames = frames
      .filter((f) => f.text.trim() || f.assetRef.trim() || f.cta.trim() || f.interactivePrompt?.trim())
      .map((f, idx) => ({ ...f, order: idx }));

    const parseOptNum = (val: string) => {
      if (val.trim() === '') return undefined;
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? n : undefined;
    };

    const payload = {
      title: title.trim(),
      dayTheme: dayTheme.trim() || title.trim(),
      pillar,
      platform,
      scheduledDate,
      scheduledTime,
      status,
      linkedContentId: linkedContentId || undefined,
      notes: notes.trim(),
      frames: cleanFrames,
      publishedDate: status === 'Published' || status === 'Reviewed' ? editing?.publishedDate || getTodayISO() : editing?.publishedDate,
      performance: {
        views: Math.max(0, Number(views) || 0),
        replies: Math.max(0, Number(replies) || 0),
        linkClicks: Math.max(0, Number(linkClicks) || 0),
        pollParticipation: Math.max(0, Number(pollParticipation) || 0),
        completionRate: parseOptNum(completionRate),
        forwardTaps: parseOptNum(forwardTaps),
        backTaps: parseOptNum(backTaps),
        dataSource: 'manual' as const,
      },
    };

    if (editing) {
      updateStorySequence(editing.id, payload);
    } else {
      addStorySequence(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Story sequence' : 'New Story sequence'}
      maxWidth="xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  deleteStorySequence(editing.id);
                  onClose();
                }}
                className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="story-seq-form">
              {editing ? 'Save sequence' : 'Create sequence'}
            </PrimaryButton>
          </div>
        </div>
      }
    >
      <form id="story-seq-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] px-3 py-2 text-[11px] text-[#3E434E] flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0 mt-0.5" />
          <span>
            <strong>Manual publishing only:</strong> Stories are planned and tracked here for Instagram (<strong>radaa.app</strong>) and TikTok (<strong>@radaa_app</strong>). No automated Story posting integration is connected.
          </span>
        </div>

        {!editing && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#6A707C] mr-1">Load template:</span>
            {WEEKLY_SOCIAL_OPERATING_SYSTEM.map((bp) => (
              <button
                key={bp.shortName}
                type="button"
                onClick={() => applyTemplate(bp.dayIndex)}
                className="px-2.5 py-1 rounded-md border border-[#E6E8EE] bg-white hover:bg-[#FFF3EC] hover:border-[#FDC9A8] text-[11px] font-semibold text-[#111318] cursor-pointer"
              >
                {bp.shortName}
              </button>
            ))}
          </div>
        )}

        {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="story-title" required>Sequence title</FieldLabel>
            <input
              id="story-title"
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Friday — Weekend Rada"
            />
          </div>

          <div>
            <FieldLabel htmlFor="story-pillar">Recurring series / pillar</FieldLabel>
            <select
              id="story-pillar"
              className={inputClass}
              value={pillar}
              onChange={(e) => setPillar(e.target.value as RecurringSeries)}
            >
              {RECURRING_SERIES_LIST.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="story-platform">Target platform</FieldLabel>
            <select
              id="story-platform"
              className={inputClass}
              value={platform}
              onChange={(e) => setPlatform(e.target.value as StoryPlatformTarget)}
            >
              {STORY_PLATFORM_TARGETS.map((p) => (
                <option key={p} value={p}>
                  {p === 'Instagram' ? 'Instagram (radaa.app)' : p === 'TikTok' ? 'TikTok (@radaa_app)' : 'Both (IG & TikTok)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="story-date">Scheduled date</FieldLabel>
            <input
              id="story-date"
              type="date"
              className={inputClass}
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel htmlFor="story-time">Start time</FieldLabel>
              <input
                id="story-time"
                type="time"
                className={inputClass}
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="story-status">Sequence status</FieldLabel>
              <select
                id="story-status"
                className={inputClass}
                value={status}
                onChange={(e) => setStatus(e.target.value as StoryStatus)}
              >
                {STORY_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Frames Builder */}
        <div className="space-y-2.5 pt-2 border-t border-[#E6E8EE]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#111318]">Story frames ({frames.length})</div>
              <p className="text-[11px] text-[#6A707C]">
                Instagram: polls, question boxes, countdowns &amp; link stickers. TikTok: casual video, discovery &amp; reposts.
              </p>
            </div>
            <SecondaryButton onClick={addFrame}>
              <Plus className="w-3.5 h-3.5" /> Add frame
            </SecondaryButton>
          </div>

          <div className="space-y-2.5">
            {frames.map((frame, idx) => {
              const Icon = formatStoryIcon(frame.format);
              return (
                <div key={frame.id} className="rounded-xl border border-[#E6E8EE] bg-[#FAFBFD] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-[#111318] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <Icon className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" />
                      <span className="text-xs font-bold text-[#111318] truncate">
                        {STORY_FORMAT_LABELS[frame.format]} · {frame.platform}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderFrame(idx, -1)}
                        aria-label="Move frame up"
                        className="w-7 h-7 rounded-md border border-[#E6E8EE] bg-white hover:bg-[#F1F4FA] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === frames.length - 1}
                        onClick={() => reorderFrame(idx, 1)}
                        aria-label="Move frame down"
                        className="w-7 h-7 rounded-md border border-[#E6E8EE] bg-white hover:bg-[#F1F4FA] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFrame(frame.id)}
                        aria-label="Remove frame"
                        className="w-7 h-7 rounded-md border border-[#E6E8EE] bg-white hover:bg-[#FEF2F2] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-6">
                      <input
                        className={inputClass}
                        value={frame.text}
                        onChange={(e) => updateFrame(frame.id, { text: e.target.value })}
                        placeholder="Story text / frame headline..."
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        className={inputClass}
                        value={frame.platform}
                        onChange={(e) => updateFrame(frame.id, { platform: e.target.value as StoryPlatformTarget })}
                      >
                        {STORY_PLATFORM_TARGETS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        className={inputClass}
                        value={frame.format}
                        onChange={(e) => updateFrame(frame.id, { format: e.target.value as StoryFormat })}
                      >
                        {STORY_FORMATS.map((fmt) => (
                          <option key={fmt} value={fmt}>{STORY_FORMAT_LABELS[fmt]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="time"
                        className={inputClass}
                        value={frame.plannedTime}
                        onChange={(e) => updateFrame(frame.id, { plannedTime: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      className={inputClass}
                      value={frame.cta}
                      onChange={(e) => updateFrame(frame.id, { cta: e.target.value })}
                      placeholder="CTA (e.g., Browse on radaa.app)"
                    />
                    <input
                      className={inputClass}
                      value={frame.assetRef}
                      onChange={(e) => updateFrame(frame.id, { assetRef: e.target.value })}
                      placeholder="Asset / media ref"
                    />
                    <input
                      className={inputClass}
                      value={frame.interactivePrompt || ''}
                      onChange={(e) => updateFrame(frame.id, { interactivePrompt: e.target.value })}
                      placeholder={
                        frame.format === 'poll'
                          ? 'Poll options (A / B)'
                          : frame.format === 'question'
                            ? 'Question prompt'
                            : frame.format === 'countdown'
                              ? 'Countdown label'
                              : 'Sticker / note (optional)'
                      }
                    />
                    <select
                      className={inputClass}
                      value={frame.status}
                      onChange={(e) => updateFrame(frame.id, { status: e.target.value as StoryStatus })}
                    >
                      {STORY_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      className={inputClass}
                      value={frame.notes}
                      onChange={(e) => updateFrame(frame.id, { notes: e.target.value })}
                      placeholder="Production or framing notes..."
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3E434E] shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(frame.assetsReady)}
                        onChange={(e) => updateFrame(frame.id, { assetsReady: e.target.checked })}
                        className="rounded border-[#CFD4DD]"
                      />
                      Asset ready
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <ExpandableDetails label="Linked feed post, sequence notes & manual Story results">
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="story-linked-feed">Linked feed post (optional)</FieldLabel>
                <select
                  id="story-linked-feed"
                  className={inputClass}
                  value={linkedContentId}
                  onChange={(e) => setLinkedContentId(e.target.value)}
                >
                  <option value="">None</option>
                  {state.content.filter((c) => !c.archived).slice(0, 60).map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="story-day-theme">Day theme</FieldLabel>
                <input
                  id="story-day-theme"
                  className={inputClass}
                  value={dayTheme}
                  onChange={(e) => setDayTheme(e.target.value)}
                  placeholder="e.g., Weekend Rada"
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="story-notes">Sequence notes</FieldLabel>
              <textarea
                id="story-notes"
                rows={2}
                className={textareaClass}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes for filming, tagging venues, or timing..."
              />
            </div>
            <div className="pt-2 border-t border-[#E6E8EE]">
              <div className="text-xs font-bold text-[#111318] mb-2">
                Manual Story Performance (not auto-synced)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <FieldLabel htmlFor="sp-views">Views</FieldLabel>
                  <input id="sp-views" type="number" min="0" className={inputClass} value={views} onChange={(e) => setViews(e.target.value)} />
                </div>
                <div>
                  <FieldLabel htmlFor="sp-replies">Replies</FieldLabel>
                  <input id="sp-replies" type="number" min="0" className={inputClass} value={replies} onChange={(e) => setReplies(e.target.value)} />
                </div>
                <div>
                  <FieldLabel htmlFor="sp-clicks">Link clicks</FieldLabel>
                  <input id="sp-clicks" type="number" min="0" className={inputClass} value={linkClicks} onChange={(e) => setLinkClicks(e.target.value)} />
                </div>
                <div>
                  <FieldLabel htmlFor="sp-polls">Poll votes</FieldLabel>
                  <input id="sp-polls" type="number" min="0" className={inputClass} value={pollParticipation} onChange={(e) => setPollParticipation(e.target.value)} />
                </div>
                <div>
                  <FieldLabel htmlFor="sp-comp">Completion %</FieldLabel>
                  <input id="sp-comp" type="number" min="0" max="100" className={inputClass} value={completionRate} onChange={(e) => setCompletionRate(e.target.value)} placeholder="Optional" />
                </div>
                <div>
                  <FieldLabel htmlFor="sp-fwd">Forward taps</FieldLabel>
                  <input id="sp-fwd" type="number" min="0" className={inputClass} value={forwardTaps} onChange={(e) => setForwardTaps(e.target.value)} placeholder="Optional" />
                </div>
                <div>
                  <FieldLabel htmlFor="sp-back">Back taps</FieldLabel>
                  <input id="sp-back" type="number" min="0" className={inputClass} value={backTaps} onChange={(e) => setBackTaps(e.target.value)} placeholder="Optional" />
                </div>
              </div>
            </div>
          </div>
        </ExpandableDetails>
      </form>
    </Modal>
  );
}
