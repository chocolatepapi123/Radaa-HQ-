import { useGrowth } from '../../store/useGrowthStore';

export const OFFICIAL_RADAA_LOGO = '/assets/aistudio/1000087216_02c475ca.jpg';

export function BrandMark({
  compact = false,
  onClick,
}: {
  compact?: boolean;
  onClick?: () => void;
}) {
  const { state, navigate } = useGrowth();
  const { logoDataUrl, brandName } = state.brand;
  const src = logoDataUrl || OFFICIAL_RADAA_LOGO;

  const handleClick = () => {
    if (onClick) onClick();
    else navigate('dashboard');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer group focus-visible:rounded-md"
      aria-label={`${brandName} HQ`}
    >
      <span
        className={`${
          compact ? 'h-8 w-8' : 'h-9 w-9'
        } rounded-lg overflow-hidden bg-[#FF5B00] shrink-0 block ring-1 ring-black/10`}
      >
        <img
          src={src}
          alt={`${brandName} official logo`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-[1.06]"
        />
      </span>
      <span className="min-w-0">
        <span
          className={`block font-display font-bold tracking-tight text-[#0C0D0F] whitespace-nowrap leading-none ${
            compact ? 'text-[15px]' : 'text-[16px]'
          }`}
        >
          RADAA HQ
        </span>
        {!compact && (
          <span className="block text-[11px] font-medium text-[#626975] whitespace-nowrap mt-1 leading-none">
            {state.brand.tagline}
          </span>
        )}
      </span>
    </button>
  );
}
