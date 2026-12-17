import React from 'react';
import { ArrowRight } from 'lucide-react';
import sprintBannerImg from '../../assets/images/radaa_sprint_banner_1797448803965.jpg';
import undergroundBannerImg from '../../assets/images/radaa_underground_banner_1797448803392.jpg';
import { useMediaUrl } from '../../store/mediaVault';
import type { DashboardBanner } from '../../types/growth';

export function resolveBuiltInBannerImage(key?: 'sprint' | 'underground' | null): string | null {
  if (key === 'sprint') return sprintBannerImg;
  if (key === 'underground') return undergroundBannerImg;
  return null;
}

export function BannerArtworkCard({
  banner,
  resolvedMeta,
  resolvedTitle,
  resolvedSubtitle,
  onClick,
  className = '',
  compact = false,
}: {
  banner: Pick<
    DashboardBanner,
    'title' | 'subtitle' | 'meta' | 'ctaLabel' | 'builtInImageKey' | 'imageAttachmentId'
  >;
  resolvedMeta?: string;
  resolvedTitle?: string;
  resolvedSubtitle?: string;
  onClick?: () => void;
  className?: string;
  compact?: boolean;
}) {
  const uploadedUrl = useMediaUrl(banner.imageAttachmentId);
  const builtInUrl = resolveBuiltInBannerImage(banner.builtInImageKey);
  const imgSrc = uploadedUrl || (!banner.imageAttachmentId ? builtInUrl : null);

  const meta = resolvedMeta ?? banner.meta;
  const title = resolvedTitle ?? banner.title;
  const subtitle = resolvedSubtitle ?? banner.subtitle;
  const ctaLabel = banner.ctaLabel || 'Open';

  return (
    <div
      className={`relative rounded-[18px] overflow-hidden ${
        compact ? 'min-h-[146px] p-4' : 'min-h-[164px] sm:min-h-[180px] p-5'
      } flex flex-col justify-between bg-[#111318] shadow-[0_6px_18px_rgba(17,19,24,0.1)] ${className}`}
    >
      {imgSrc ? (
        <img
          src={imgSrc}
          alt={title || 'Featured card'}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, #111318 0%, #26160F 55%, #E85000 135%)',
          }}
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(12,13,15,0.92) 0%, rgba(12,13,15,0.72) 56%, rgba(12,13,15,0.28) 100%)',
        }}
      />

      <div className="relative z-10 max-w-[85%]">
        {meta && (
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#FFA370] truncate">
            {meta}
          </div>
        )}
        <h2
          className={`${
            compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
          } font-bold text-white leading-tight mt-1`}
        >
          {title || 'Untitled featured card'}
        </h2>
        {subtitle && (
          <p className="text-xs text-white/80 mt-1.5 leading-snug line-clamp-2">
            {subtitle}
          </p>
        )}
      </div>

      <div className="relative z-10 mt-4">
        <button
          type="button"
          onClick={onClick}
          disabled={!onClick}
          className="h-8 px-4 rounded-full bg-white text-[#111318] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F5F6FA] transition-colors cursor-pointer disabled:cursor-default"
        >
          {ctaLabel}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
