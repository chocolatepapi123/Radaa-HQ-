import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function ExpandableDetails({
  label = 'Add details',
  openLabel = 'Hide details',
  hint,
  defaultOpen = false,
  children,
}: {
  label?: string;
  openLabel?: string;
  hint?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="pt-1 border-t border-[#ECEEF2]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[42px] px-3 rounded-lg bg-[#F5F6FA] hover:bg-[#ECEEF2] text-[#111318] flex items-center justify-between gap-2 text-xs font-semibold transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span>{open ? openLabel : label}</span>
          {hint && !open && (
            <span className="font-normal text-[#6A707C] truncate">{hint}</span>
          )}
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#6A707C] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#6A707C] shrink-0" />
        )}
      </button>
      {open && <div className="pt-3.5 space-y-3.5">{children}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E3E6EB]">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0C0D0F] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-[#626975] mt-1 leading-snug max-w-2xl">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0 flex-wrap">{action}</div>}
    </div>
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-[42px] px-4 rounded-lg bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-[42px] px-3.5 rounded-lg border border-[#D4D8DF] bg-white hover:bg-[#F4F5F7] text-[#0C0D0F] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  required,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold text-[#3F444D] mb-1.5"
    >
      {children}
      {required && <span className="text-red-600 ml-0.5">*</span>}
    </label>
  );
}

export const inputClass =
  'w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D4D8DF] bg-white text-sm text-[#0C0D0F] placeholder:text-[#868E9B] focus:outline-none focus:border-[var(--brand-accent)] transition-colors';

export const textareaClass =
  'w-full min-h-[88px] px-3 py-2.5 rounded-lg border border-[#D4D8DF] bg-white text-sm text-[#0C0D0F] placeholder:text-[#868E9B] focus:outline-none focus:border-[var(--brand-accent)] transition-colors resize-y leading-relaxed';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#E3E6EB] rounded-xl px-6 py-12 text-center">
      <h3 className="text-base font-bold text-[#0C0D0F]">{title}</h3>
      <p className="text-sm text-[#626975] mt-1.5 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  color = 'var(--brand-accent)',
}: {
  value: number;
  max: number;
  color?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className="w-full h-1.5 bg-[#ECEEF2] rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function KpiTile({
  label,
  value,
  subtext,
  icon,
  tone = 'neutral',
  onClick,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';
  onClick?: () => void;
}) {
  const wellClass =
    tone === 'accent'
      ? 'bg-[#FFF4EC] text-[#E85000]'
      : tone === 'positive'
        ? 'bg-[#ECFDF3] text-[#15803D]'
        : tone === 'warning'
          ? 'bg-[#FFFBEB] text-[#B45309]'
          : tone === 'danger'
            ? 'bg-[#FEF2F2] text-[#B91C1C]'
            : 'bg-[#F2F4F7] text-[#3F444D]';

  const content = (
    <div className="flex items-start justify-between gap-2.5 w-full">
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#626975] leading-snug">{label}</div>
        <div className="text-xl sm:text-2xl font-bold font-mono-num text-[#0C0D0F] mt-1 leading-none">
          {value}
        </div>
        {subtext && <div className="text-[11px] text-[#626975] mt-1.5 truncate">{subtext}</div>}
      </div>
      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${wellClass}`}>
        {icon}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left bg-white border border-[#E3E6EB] hover:border-[#CDD2DA] rounded-xl p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(12,13,15,0.03)] transition-colors cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="bg-white border border-[#E3E6EB] rounded-xl p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(12,13,15,0.03)]">
      {content}
    </div>
  );
}

export function StatusText({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';
}) {
  const toneClass =
    tone === 'positive'
      ? 'text-[#15803D]'
      : tone === 'warning'
        ? 'text-[#B45309]'
        : tone === 'danger'
          ? 'text-[#B91C1C]'
          : tone === 'accent'
            ? 'text-[var(--brand-accent)]'
            : 'text-[#3F444D]';
  return <span className={`text-xs font-semibold ${toneClass}`}>{label}</span>;
}

export function contentStatusTone(status: string): 'neutral' | 'accent' | 'positive' | 'warning' {
  if (status === 'Published') return 'positive';
  if (status === 'Scheduled') return 'accent';
  if (status === 'Ready') return 'warning';
  return 'neutral';
}

export function priorityTone(priority: string): 'neutral' | 'warning' | 'danger' {
  if (priority === 'High') return 'danger';
  if (priority === 'Medium') return 'warning';
  return 'neutral';
}

export function partnerStageTone(stage: string): 'neutral' | 'accent' | 'positive' | 'warning' | 'danger' {
  if (stage === 'Confirmed') return 'positive';
  if (stage === 'Negotiating' || stage === 'Conversation started') return 'accent';
  if (stage === 'Contacted' || stage === 'Researching') return 'warning';
  if (stage === 'Declined') return 'danger';
  return 'neutral';
}
