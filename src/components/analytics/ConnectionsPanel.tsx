import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Lock,
  PauseCircle,
  RefreshCw,
} from 'lucide-react';
import type { GateState } from '../../hooks/useAnalyticsIntegrations';
import type {
  IntegrationSlotInfo,
  LiveConnectorId,
  LiveSourceReport,
  WebsiteAnalyticsReport,
} from '../../types/analyticsIntegrations';
import { extractOptionalAnalyticsError, safeText } from '../../utils/analyticsErrors';
import { formatNairobiDateTime } from '../../utils/dates';
import { SecondaryButton, StatusText } from '../ui/Primitives';

function slotStatusTone(
  status: IntegrationSlotInfo['status'],
  liveReport?: LiveSourceReport,
  gateState?: GateState,
  statusLabel?: string
): { label: string; tone: 'positive' | 'accent' | 'warning' | 'danger' | 'neutral' } {
  if (liveReport) {
    if (liveReport.status === 'connected') return { label: 'Live · Connected', tone: 'positive' };
    if (liveReport.status === 'empty') return { label: 'Connected · No rows in window', tone: 'warning' };
    return { label: 'API Error', tone: 'danger' };
  }

  if (status === 'ready') {
    return gateState === 'unlocked'
      ? { label: 'Ready · Refresh to sync', tone: 'accent' }
      : { label: 'Configured · Session locked', tone: 'neutral' };
  }
  if (status === 'parked') return { label: statusLabel || 'Pending · Parked', tone: 'neutral' };
  if (status === 'not_implemented') return { label: statusLabel || 'Not yet implemented', tone: 'neutral' };
  if (gateState === 'key_missing' && (liveReport || status === 'pending')) {
    return { label: 'Needs WINDSOR_API_KEY', tone: 'warning' };
  }
  return { label: statusLabel || 'Pending', tone: 'neutral' };
}

export function ConnectionsPanel({
  slots,
  liveSources,
  ga4Report,
  gateState,
  loading,
  hasToken,
  onRefresh,
  onOpenSourceDetail,
  onOpenWebsite,
}: {
  slots: IntegrationSlotInfo[];
  liveSources?: Partial<Record<LiveConnectorId, LiveSourceReport>>;
  ga4Report?: WebsiteAnalyticsReport | null;
  gateState: GateState;
  loading: boolean;
  hasToken: boolean;
  onRefresh: () => void;
  onOpenSourceDetail: (target: 'instagram' | 'tiktok_organic' | 'radaa_product') => void;
  onOpenWebsite?: () => void;
}) {
  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ECEEF2]">
          <div>
            <h2 className="text-base font-bold text-[#0C0D0F]">Analytics Connections &amp; Integration Slots</h2>
            <p className="text-xs text-[#626975] mt-0.5">
              Read-only server connectors via Windsor.ai plus planned web, search, and product telemetry slots.
            </p>
          </div>
          {hasToken ? (
            <SecondaryButton onClick={onRefresh} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh connected sources
            </SecondaryButton>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#626975]">
              <Lock className="w-3.5 h-3.5" />
              Session locked
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(Array.isArray(slots) ? slots : []).map((slot) => {
            const isGa4Slot = slot.id === 'google_analytics_4';
            const liveReport =
              slot.id === 'instagram'
                ? liveSources?.instagram
                : slot.id === 'tiktok_organic'
                  ? liveSources?.tiktok_organic
                  : undefined;

            const badge = isGa4Slot && ga4Report
              ? ga4Report.status === 'connected'
                ? { label: 'Live · Connected', tone: 'positive' as const }
                : ga4Report.status === 'empty'
                  ? { label: 'Connected · No rows in window', tone: 'warning' as const }
                  : { label: 'API Error', tone: 'danger' as const }
              : slotStatusTone(slot.status, liveReport, gateState, safeText(slot.statusLabel));
            const isWindsorLiveSlot = slot.id === 'instagram' || slot.id === 'tiktok_organic' || isGa4Slot;
            const isProductSlot = slot.id === 'radaa_product_analytics';
            const liveErrorText = extractOptionalAnalyticsError(isGa4Slot ? ga4Report?.errorMessage : liveReport?.errorMessage);
            const providerText = safeText(slot.provider);
            const connectorIdText = safeText(slot.connectorId);
            const accountNameText = safeText(slot.accountName);
            const accountIdText = safeText(slot.accountId);
            const plannedEvents = Array.isArray(slot.plannedEvents) ? slot.plannedEvents : [];

            return (
              <article
                key={safeText(slot.id, 'slot')}
                className="rounded-xl border border-[#E3E6EB] bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#626975]">
                        {providerText}
                        {connectorIdText ? ` · ${connectorIdText}` : ''}
                      </div>
                      <h3 className="text-sm font-bold text-[#0C0D0F] mt-0.5">{safeText(slot.name)}</h3>
                    </div>
                    <StatusText label={badge.label} tone={badge.tone} />
                  </div>

                  {accountNameText && accountIdText && (
                    <div className="text-xs text-[#3F444D] font-mono-num">
                      Account @{accountNameText} · ID {accountIdText}
                    </div>
                  )}

                  <p className="text-xs text-[#626975] leading-relaxed">{safeText(slot.description)}</p>

                  {((liveReport?.status === 'error') || (isGa4Slot && ga4Report?.status === 'error')) && liveErrorText && (
                    <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#B91C1C] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{liveErrorText}</span>
                    </div>
                  )}

                  {isGa4Slot && ga4Report && ga4Report.status !== 'error' && (
                    <div className="text-[11px] text-[#626975] font-mono-num flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Synced {formatNairobiDateTime(safeText(ga4Report.fetchedAt))}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {ga4Report.availableDateRange.daysCount} daily row(s)
                      </span>
                    </div>
                  )}

                  {liveReport && liveReport.status !== 'error' && (
                    <div className="text-[11px] text-[#626975] font-mono-num flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Synced {formatNairobiDateTime(safeText(liveReport.fetchedAt))}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {typeof liveReport.rowsCount === 'number' && Number.isFinite(liveReport.rowsCount)
                          ? liveReport.rowsCount
                          : 0}{' '}
                        daily row(s)
                      </span>
                    </div>
                  )}

                  {plannedEvents.length > 0 && (
                    <div className="pt-1">
                      <div className="text-[11px] font-semibold text-[#3F444D] mb-1.5">
                        Planned consumer app events ({plannedEvents.length}):
                      </div>
                      <div className="text-[11px] font-mono-num text-[#626975] leading-relaxed">
                        {plannedEvents.map((e) => safeText(e.name)).filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#ECEEF2] flex items-start justify-between gap-2 text-xs">
                  <span className="text-[#626975] inline-flex items-start gap-1.5 min-w-0 leading-relaxed">
                    {slot.status === 'parked' ? (
                      <PauseCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : !isWindsorLiveSlot ? (
                      <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : null}
                    <span>{safeText(slot.setupGuidance)}</span>
                  </span>

                  {(isWindsorLiveSlot || isProductSlot) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isGa4Slot && onOpenWebsite) {
                          onOpenWebsite();
                          return;
                        }
                        onOpenSourceDetail(
                          slot.id === 'instagram'
                            ? 'instagram'
                            : slot.id === 'tiktok_organic'
                              ? 'tiktok_organic'
                              : 'radaa_product'
                        );
                      }}
                      className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      Inspect
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
