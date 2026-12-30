import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Edit3,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EDITORIAL_SERIES_META,
  getItemPlatforms,
  RADAA_LISTING_STATUSES,
  resolveContentStage,
  VENUE_VERIFICATION_STATUSES,
} from '../../data/contentHqSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  ContentItem,
  EditorialSeries,
  RadaaListingStatus,
  VenueRecord,
  VenueVerificationStatus,
} from '../../types/growth';
import { formatShortDate } from '../../utils/dates';
import { ConfirmDialog } from '../ui/Modal';
import {
  EmptyState,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  StatusText,
} from '../ui/Primitives';

interface SpotsEditorialSectionProps {
  onNewFeature: (series?: EditorialSeries) => void;
  onEditItem: (item: ContentItem) => void;
  onNewVenue: () => void;
  onEditVenue: (venue: VenueRecord) => void;
}

function verificationTone(status?: VenueVerificationStatus): 'neutral' | 'accent' | 'positive' | 'warning' | 'danger' {
  if (status === 'Verified') return 'positive';
  if (status === 'Needs verification') return 'warning';
  if (status === 'Researching') return 'accent';
  if (status === 'Rejected') return 'danger';
  return 'neutral';
}

export function SpotsEditorialSection({
  onNewFeature,
  onEditItem,
  onNewVenue,
  onEditVenue,
}: SpotsEditorialSectionProps) {
  const { state, updateVenue, deleteVenue, updateContent } = useGrowth();

  const [subView, setSubView] = useState<'features' | 'venues'>('features');
  const [seriesFilter, setSeriesFilter] = useState<'All' | EditorialSeries>('All');
  const [search, setSearch] = useState('');
  const [verFilter, setVerFilter] = useState<'All' | VenueVerificationStatus>('All');
  const [listFilter, setListFilter] = useState<'All' | RadaaListingStatus>('All');
  const [deleteVenueTarget, setDeleteVenueTarget] = useState<VenueRecord | null>(null);

  const venues = state.venues ?? [];
  const venueById = useMemo(() => new Map(venues.map((v) => [v.id, v])), [venues]);

  const editorialItems = useMemo(() => {
    return state.content.filter((c) => !c.archived && Boolean(c.editorialSeries));
  }, [state.content]);

  const filteredFeatures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return editorialItems.filter((item) => {
      if (seriesFilter !== 'All' && item.editorialSeries !== seriesFilter) return false;
      if (verFilter !== 'All' && (item.verificationStatus || 'Not researched') !== verFilter) return false;
      if (q) {
        const linkedNames = (item.venueIds ?? []).map((id) => venueById.get(id)?.name ?? '').join(' ');
        const hay = `${item.title} ${item.editorialSeries ?? ''} ${item.editorialConcept ?? ''} ${item.neighbourhood ?? ''} ${linkedNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [editorialItems, seriesFilter, verFilter, search, venueById]);

  const filteredVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return venues.filter((v) => {
      if (verFilter !== 'All' && v.verificationStatus !== verFilter) return false;
      if (listFilter !== 'All' && v.radaaListingStatus !== listFilter) return false;
      if (q) {
        const hay = `${v.name} ${v.neighbourhood} ${v.category} ${v.whyRecommended} ${v.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [venues, verFilter, listFilter, search]);

  const venueStats = useMemo(() => ({
    total: venues.length,
    verified: venues.filter((v) => v.verificationStatus === 'Verified').length,
    listed: venues.filter((v) => v.radaaListingStatus === 'Listed on Radaa').length,
    notListed: venues.filter((v) => v.radaaListingStatus === 'Not yet listed').length,
    unresearched: venues.filter((v) => v.verificationStatus === 'Not researched').length,
  }), [venues]);

  return (
    <div className="space-y-5">
      {/* Sub-navigation: Editorial Series & Features | Venue Research & Verification */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => { setSubView('features'); setSearch(''); }}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subView === 'features' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Editorial features ({editorialItems.length})
          </button>
          <button
            type="button"
            onClick={() => { setSubView('venues'); setSearch(''); }}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subView === 'venues' ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
            }`}
          >
            Venue research ({venues.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <SecondaryButton onClick={onNewVenue}>
            <MapPin className="w-4 h-4" /> Add venue
          </SecondaryButton>
          <PrimaryButton onClick={() => onNewFeature(seriesFilter === 'All' ? undefined : seriesFilter)}>
            <Plus className="w-4 h-4" /> New feature
          </PrimaryButton>
        </div>
      </div>

      {subView === 'features' ? (
        <div className="space-y-5">
          {/* 4 Editorial Series Directory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {EDITORIAL_SERIES_META.map((series) => {
              const count = editorialItems.filter((c) => c.editorialSeries === series.name).length;
              const selected = seriesFilter === series.name;
              return (
                <button
                  key={series.name}
                  type="button"
                  onClick={() => setSeriesFilter(selected ? 'All' : series.name)}
                  className={`text-left rounded-xl border p-4 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                    selected
                      ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent)]'
                      : 'bg-white border-[#E3E6EB] hover:border-[#CDD2DA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${selected ? 'text-[var(--brand-accent)]' : 'text-[#626975]'}`}>
                      {series.shortDesc}
                    </span>
                    <span className="font-mono-num font-bold text-[#0C0D0F]">{count}</span>
                  </div>
                  <div className="text-sm font-bold text-[#0C0D0F]">{series.name}</div>
                  <p className="text-xs text-[#626975] line-clamp-2 leading-relaxed">{series.angle}</p>
                </button>
              );
            })}
          </div>

          {/* Series Sub-Topic Prompts when a series is focused */}
          {seriesFilter !== 'All' && (
            <div className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#0C0D0F]">
                  {seriesFilter} — editorial prompts
                </div>
                <div className="text-xs text-[#626975] leading-relaxed">
                  {EDITORIAL_SERIES_META.find((s) => s.name === seriesFilter)?.subTopics.join(' · ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSeriesFilter('All')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show all series
              </button>
            </div>
          )}

          {/* Search & Verification Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-8 relative">
              <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search features, neighbourhoods, attached venues..."
                aria-label="Search editorial features"
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="sm:col-span-4">
              <select
                value={verFilter}
                onChange={(e) => setVerFilter(e.target.value as 'All' | VenueVerificationStatus)}
                aria-label="Filter by verification status"
                className={inputClass}
              >
                <option value="All">All verification states</option>
                {VENUE_VERIFICATION_STATUSES.map((vs) => (
                  <option key={vs} value={vs}>{vs}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredFeatures.length === 0 ? (
            <EmptyState
              title="No matching editorial features"
              description="Clear a filter or create a new feature under this series."
              action={
                <SecondaryButton onClick={() => { setSearch(''); setSeriesFilter('All'); setVerFilter('All'); }}>
                  Reset filters
                </SecondaryButton>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFeatures.map((item) => {
                const attached = (item.venueIds ?? []).map((id) => venueById.get(id)).filter((v): v is VenueRecord => Boolean(v));
                const unlistedAttached = attached.filter((v) => v.radaaListingStatus === 'Not yet listed');
                const st = resolveContentStage(item);
                return (
                  <article key={item.id} className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs text-[#626975] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mb-1">
                          <span className="font-semibold text-[var(--brand-accent)]">{item.editorialSeries}</span>
                          <span aria-hidden="true">·</span>
                          <span>{st}</span>
                          {item.objective && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.objective}</span>
                            </>
                          )}
                          {item.neighbourhood && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.neighbourhood}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#0C0D0F] leading-snug">{item.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        aria-label={`Edit "${item.title}"`}
                        className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#F4F5F7] shrink-0 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>

                    {(item.editorialConcept || item.hook) && (
                      <p className="text-xs text-[#3F444D] leading-relaxed line-clamp-2">
                        {item.editorialConcept || item.hook}
                      </p>
                    )}

                    <div className="text-xs text-[#626975] space-y-1">
                      <div>
                        <strong className="text-[#3F444D]">Venues ({attached.length}):</strong>{' '}
                        {attached.length > 0 ? attached.map((v) => v.name).join(', ') : 'None attached yet'}
                      </div>
                      {unlistedAttached.length > 0 && (
                        <div className="text-[#B45309] inline-flex items-center gap-1 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Includes unlisted venue{unlistedAttached.length > 1 ? 's' : ''}: {unlistedAttached.map((v) => v.name).join(', ')}
                        </div>
                      )}
                      <div>
                        <strong className="text-[#3F444D]">Platforms:</strong> {getItemPlatforms(item).join(', ')}
                        {item.scheduledDate || item.plannedDate ? (
                          <span className="font-mono-num"> · Planned {formatShortDate(item.scheduledDate || item.plannedDate)}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-auto pt-3 border-t border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={item.verificationStatus || 'Not researched'}
                        onChange={(e) =>
                          updateContent(item.id, { verificationStatus: e.target.value as VenueVerificationStatus })
                        }
                        aria-label={`Verification status for "${item.title}"`}
                        className="min-h-[34px] px-2.5 rounded-lg border border-[#D4D8DF] bg-[#F8F9FA] text-xs font-semibold text-[#0C0D0F] cursor-pointer"
                      >
                        {VENUE_VERIFICATION_STATUSES.map((vs) => (
                          <option key={vs} value={vs}>{vs}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        Open brief <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Editorial Guardrail Reminder */}
          <div className="bg-white border border-[#E3E6EB] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#3F444D]">
              <strong className="text-[#0C0D0F] font-mono-num">{venueStats.total}</strong> candidate venues ·{' '}
              <strong className="text-[#15803D] font-mono-num">{venueStats.verified}</strong> verified ·{' '}
              <strong className="text-[#0C0D0F] font-mono-num">{venueStats.listed}</strong> listed on Radaa ·{' '}
              <strong className="text-[#B45309] font-mono-num">{venueStats.notListed}</strong> not yet listed ·{' '}
              <strong className="text-[#626975] font-mono-num">{venueStats.unresearched}</strong> awaiting research
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-[#626975] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search venues, neighbourhoods, notes..."
                aria-label="Search venues"
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={verFilter}
                onChange={(e) => setVerFilter(e.target.value as 'All' | VenueVerificationStatus)}
                aria-label="Filter venues by verification"
                className={inputClass}
              >
                <option value="All">Verification: All</option>
                {VENUE_VERIFICATION_STATUSES.map((vs) => <option key={vs} value={vs}>{vs}</option>)}
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value as 'All' | RadaaListingStatus)}
                aria-label="Filter venues by Radaa listing status"
                className={inputClass}
              >
                <option value="All">Radaa listing: All</option>
                {RADAA_LISTING_STATUSES.map((ls) => <option key={ls} value={ls}>{ls}</option>)}
              </select>
            </div>
          </div>

          {filteredVenues.length === 0 ? (
            <EmptyState
              title="No matching venues"
              description="Try clearing filters or add a new candidate Nairobi venue to research."
              action={<PrimaryButton onClick={onNewVenue}>Add venue</PrimaryButton>}
            />
          ) : (
            <div className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#626975]">
                      <th className="py-2.5 pl-4 pr-3 font-semibold">Venue</th>
                      <th className="py-2.5 px-3 font-semibold">Radaa listing</th>
                      <th className="py-2.5 px-3 font-semibold">Verification</th>
                      <th className="py-2.5 px-3 font-semibold">Price / Checks</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Features</th>
                      <th className="py-2.5 pl-2 pr-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF2]">
                    {filteredVenues.map((venue) => {
                      const linkedCount = state.content.filter((c) => c.venueIds?.includes(venue.id)).length;
                      return (
                        <tr key={venue.id} className="hover:bg-[#F8F9FA]">
                          <td className="py-3 pl-4 pr-3 align-top">
                            <div className="font-semibold text-[#0C0D0F] text-sm">{venue.name}</div>
                            <div className="text-[#626975] mt-0.5">
                              {venue.neighbourhood || 'Neighbourhood TBC'}
                              {venue.category ? ` · ${venue.category}` : ''}
                            </div>
                            {venue.officialUrl && (
                              <a
                                href={venue.officialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--brand-accent)] hover:underline mt-0.5"
                              >
                                Source link <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <select
                              value={venue.radaaListingStatus}
                              onChange={(e) =>
                                updateVenue(venue.id, { radaaListingStatus: e.target.value as RadaaListingStatus })
                              }
                              aria-label={`Radaa listing status for ${venue.name}`}
                              className="min-h-[32px] px-2 rounded-lg border border-[#D4D8DF] bg-white text-xs font-medium text-[#0C0D0F] cursor-pointer"
                            >
                              {RADAA_LISTING_STATUSES.map((ls) => <option key={ls} value={ls}>{ls}</option>)}
                            </select>
                            {venue.radaaListingStatus === 'Not yet listed' && (
                              <div className="text-[11px] font-medium text-[#B45309] mt-1">Flagged: unlisted</div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <select
                              value={venue.verificationStatus}
                              onChange={(e) =>
                                updateVenue(venue.id, { verificationStatus: e.target.value as VenueVerificationStatus })
                              }
                              aria-label={`Verification status for ${venue.name}`}
                              className="min-h-[32px] px-2 rounded-lg border border-[#D4D8DF] bg-white text-xs font-medium text-[#0C0D0F] cursor-pointer"
                            >
                              {VENUE_VERIFICATION_STATUSES.map((vs) => <option key={vs} value={vs}>{vs}</option>)}
                            </select>
                            <div className="mt-1">
                              <StatusText label={venue.verificationStatus} tone={verificationTone(venue.verificationStatus)} />
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-[#3F444D]">
                            <div>{venue.priceRange || 'Not verified'}</div>
                            <div className="text-[11px] text-[#626975] mt-0.5">
                              {venue.visitedByRadaa ? 'Visited recorded' : 'No visit recorded'}
                              {venue.workFriendlyChecked ? ' · Work check done' : ''}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono-num text-[#3F444D]">
                            {linkedCount}
                          </td>
                          <td className="py-3 pl-2 pr-4 align-top text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditVenue(venue)}
                                aria-label={`Edit ${venue.name}`}
                                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#626975] hover:text-[#0C0D0F] hover:bg-[#ECEEF2] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteVenueTarget(venue)}
                                aria-label={`Delete ${venue.name}`}
                                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#626975] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteVenueTarget)}
        onClose={() => setDeleteVenueTarget(null)}
        onConfirm={() => {
          if (deleteVenueTarget) deleteVenue(deleteVenueTarget.id);
          setDeleteVenueTarget(null);
        }}
        title="Remove venue record?"
        description={`"${deleteVenueTarget?.name ?? ''}" will be removed from Venue Research and detached from editorial features.`}
      />
    </div>
  );
}
