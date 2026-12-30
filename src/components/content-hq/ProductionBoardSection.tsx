import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  EDITORIAL_SERIES_LIST,
  getItemPlatforms,
  PRODUCTION_STAGES,
  resolveContentStage,
} from '../../data/contentHqSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentItem, EditorialSeries, ProductionStage } from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { Modal } from '../ui/Modal';
import { FieldLabel, inputClass, PrimaryButton, SecondaryButton } from '../ui/Primitives';

interface ProductionBoardSectionProps {
  onEditItem: (item: ContentItem) => void;
}

export function ProductionBoardSection({ onEditItem }: ProductionBoardSectionProps) {
  const { state, moveContentStage, navigate } = useGrowth();

  const [search, setSearch] = useState('');
  const [seriesFilter, setSeriesFilter] = useState<'All' | 'Editorial' | 'General' | EditorialSeries>('All');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProductionStage | null>(null);

  // Quick date prompt when moving an undated item to Scheduled
  const [schedulePromptItem, setSchedulePromptItem] = useState<ContentItem | null>(null);
  const [scheduleDate, setScheduleDate] = useState(getTodayISO());

  const activeItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.content.filter((item) => {
      if (item.archived) return false;
      if (seriesFilter === 'Editorial' && !item.editorialSeries) return false;
      if (seriesFilter === 'General' && item.editorialSeries) return false;
      if (
        seriesFilter !== 'All' &&
        seriesFilter !== 'Editorial' &&
        seriesFilter !== 'General' &&
        item.editorialSeries !== seriesFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.editorialSeries ?? ''} ${item.platform} ${item.neighbourhood ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.content, search, seriesFilter]);

  const byStage = useMemo(() => {
    const map = new Map<ProductionStage, ContentItem[]>();
    PRODUCTION_STAGES.forEach((st) => map.set(st, []));
    activeItems.forEach((item) => {
      const stage = resolveContentStage(item);
      map.get(stage)!.push(item);
    });
    return map;
  }, [activeItems]);

  const requestStageMove = (item: ContentItem, targetStage: ProductionStage) => {
    if (resolveContentStage(item) === targetStage) return;
    if (targetStage === 'Scheduled' && !item.plannedDate && !item.scheduledDate) {
      setScheduleDate(getTodayISO());
      setSchedulePromptItem(item);
      return;
    }
    moveContentStage(item.id, targetStage);
  };

  const confirmScheduleMove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulePromptItem) return;
    moveContentStage(schedulePromptItem.id, 'Scheduled', scheduleDate || getTodayISO());
    setSchedulePromptItem(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 max-w-xl">
          <div className="relative">
            <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter board..."
              aria-label="Filter production board"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={seriesFilter}
            onChange={(e) => setSeriesFilter(e.target.value as typeof seriesFilter)}
            aria-label="Filter board by series"
            className={inputClass}
          >
            <option value="All">All content</option>
            <option value="Editorial">Spots Editorial only</option>
            <option value="General">General social only</option>
            {EDITORIAL_SERIES_LIST.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <SecondaryButton onClick={() => navigate('planner')}>
          <CalendarDays className="w-4 h-4" /> Open Calendar
        </SecondaryButton>
      </div>

      <p className="text-xs text-[#626975]">
        Drag cards between stages on desktop, or use the stage selector on any card. Moving an item to <strong className="text-[#0C0D0F]">Scheduled</strong> adds it to Content Calendar; moving to <strong className="text-[#0C0D0F]">Published</strong> preserves the scheduled date and records today&apos;s publish date.
      </p>

      {/* 7-Stage Horizontal Kanban Board */}
      <div className="overflow-x-auto pb-3 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
        <div className="grid grid-flow-col auto-cols-[260px] gap-3 min-w-max">
          {PRODUCTION_STAGES.map((stage, stageIdx) => {
            const items = byStage.get(stage) ?? [];
            const isOver = dragOverStage === stage;
            return (
              <section
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => {
                  if (dragOverStage === stage) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const id = e.dataTransfer.getData('text/plain') || draggingId;
                  setDraggingId(null);
                  if (!id) return;
                  const target = state.content.find((c) => c.id === id);
                  if (target) requestStageMove(target, stage);
                }}
                className={`rounded-xl border p-3 flex flex-col gap-2.5 min-h-[320px] transition-colors ${
                  isOver
                    ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent)]'
                    : 'bg-[#ECEEF2]/65 border-[#E3E6EB]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="text-xs font-bold text-[#0C0D0F] whitespace-nowrap">{stage}</h3>
                  <span className="text-xs font-mono-num font-semibold text-[#626975]">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#D4D8DF] py-6 px-3 text-center text-[11px] text-[#626975]">
                    Drop item here
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((item) => {
                      const prevStage = stageIdx > 0 ? PRODUCTION_STAGES[stageIdx - 1] : null;
                      const nextStage = stageIdx < PRODUCTION_STAGES.length - 1 ? PRODUCTION_STAGES[stageIdx + 1] : null;
                      const displayDate =
                        stage === 'Published'
                          ? item.publishedDate
                          : item.scheduledDate || item.plannedDate;

                      return (
                        <article
                          key={item.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggingId(item.id);
                            e.dataTransfer.setData('text/plain', item.id);
                          }}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverStage(null);
                          }}
                          className="bg-white border border-[#E3E6EB] rounded-lg p-3 space-y-2 cursor-grab active:cursor-grabbing hover:border-[#CDD2DA] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            className="w-full text-left cursor-pointer space-y-1"
                          >
                            <div className="text-[11px] text-[#626975] truncate">
                              {item.editorialSeries ? (
                                <span className="font-semibold text-[var(--brand-accent)]">
                                  {item.editorialSeries} ·{' '}
                                </span>
                              ) : null}
                              {getItemPlatforms(item).slice(0, 2).join(', ')}
                            </div>
                            <div className="text-xs font-bold text-[#0C0D0F] leading-snug line-clamp-2">
                              {item.title}
                            </div>
                          </button>

                          {displayDate && (
                            <div className="text-[11px] font-mono-num text-[#626975] flex items-center gap-1">
                              <CalendarDays className="w-3 h-3 shrink-0" />
                              {stage === 'Published' ? 'Pub ' : ''}
                              {formatShortDate(displayDate)}
                              {stage === 'Published' && (item.scheduledDate || item.plannedDate) ? (
                                <span className="text-[#868E9B]">
                                  (sched. {formatShortDate(item.scheduledDate || item.plannedDate)})
                                </span>
                              ) : null}
                            </div>
                          )}

                          <div className="pt-2 border-t border-[#ECEEF2] flex items-center justify-between gap-1">
                            <button
                              type="button"
                              disabled={!prevStage}
                              onClick={() => prevStage && requestStageMove(item, prevStage)}
                              aria-label={`Move "${item.title}" back to ${prevStage ?? 'start'}`}
                              className="w-7 h-7 rounded-md border border-[#E3E6EB] flex items-center justify-center text-[#3F444D] hover:bg-[#F5F6FA] disabled:opacity-30 cursor-pointer shrink-0"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <select
                              value={stage}
                              onChange={(e) => requestStageMove(item, e.target.value as ProductionStage)}
                              aria-label={`Stage for "${item.title}"`}
                              className="h-7 px-1.5 rounded-md border border-[#E3E6EB] bg-[#F8F9FA] text-[11px] font-medium text-[#0C0D0F] min-w-0 flex-1 cursor-pointer"
                            >
                              {PRODUCTION_STAGES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!nextStage}
                              onClick={() => nextStage && requestStageMove(item, nextStage)}
                              aria-label={`Move "${item.title}" forward to ${nextStage ?? 'end'}`}
                              className="w-7 h-7 rounded-md border border-[#E3E6EB] flex items-center justify-center text-[#3F444D] hover:bg-[#F5F6FA] disabled:opacity-30 cursor-pointer shrink-0"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {/* Date prompt when moving undated content to Scheduled */}
      <Modal
        open={Boolean(schedulePromptItem)}
        onClose={() => setSchedulePromptItem(null)}
        title="Pick publishing date"
        maxWidth="md"
        footer={
          <>
            <SecondaryButton onClick={() => setSchedulePromptItem(null)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="board-sched-form">
              Schedule
            </PrimaryButton>
          </>
        }
      >
        <form id="board-sched-form" onSubmit={confirmScheduleMove} className="space-y-3">
          <p className="text-xs text-[#626975]">
            Choose a date for <strong className="text-[#0C0D0F]">{schedulePromptItem?.title}</strong> so it appears immediately on the Content Calendar.
          </p>
          <div>
            <FieldLabel htmlFor="board-sched-date" required>Scheduled date</FieldLabel>
            <input
              id="board-sched-date"
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className={inputClass}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
