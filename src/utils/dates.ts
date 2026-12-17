export function getTodayISO(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function getNairobiWeekdayIndex(iso: string): number {
  const parts = iso.split('-');
  if (parts.length !== 3) return 0;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return (dt.getDay() + 6) % 7; // 0 = Mon ... 6 = Sun
}

export function formatShortDate(iso: string): string {
  if (typeof iso !== 'string' || !iso) return 'No date';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatFullDate(iso: string): string {
  if (!iso) return 'Unscheduled';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTimestamp(isoTimestamp: string): string {
  if (!isoTimestamp) return '';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function isOverdue(isoDate: string): boolean {
  if (!isoDate) return false;
  return isoDate < getTodayISO();
}

export function isDueWithinDays(isoDate: string, days: number): boolean {
  if (!isoDate) return false;
  const today = getTodayISO();
  if (isoDate < today) return false;
  const [ty, tm, td] = today.split('-').map(Number);
  const limit = new Date(ty, tm - 1, td + days);
  const limitIso = `${limit.getFullYear()}-${String(limit.getMonth() + 1).padStart(2, '0')}-${String(limit.getDate()).padStart(2, '0')}`;
  return isoDate <= limitIso;
}

export function getCalendarCells(year: number, monthIndex: number): Array<{ iso: string; day: number; inMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1);
  // Start week on Monday (0 = Mon ... 6 = Sun)
  const startWeekday = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    const iso = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`;
    cells.push({ iso, day: d, inMonth: false });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, day: d, inMonth: true });
  }

  const remaining = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
  for (let d = 1; d <= remaining; d++) {
    const nextDate = new Date(year, monthIndex + 1, d);
    const iso = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
    cells.push({ iso, day: d, inMonth: false });
  }

  return cells;
}

export function computeSprintProgress(startDate: string, endDate: string): {
  dayNumber: number;
  totalDays: number;
  percent: number;
  state: 'upcoming' | 'active' | 'ended';
} {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const [ty, tm, td] = getTodayISO().split('-').map(Number);
  const start = new Date(sy, sm - 1, sd).getTime();
  const end = new Date(ey, em - 1, ed).getTime();
  const today = new Date(ty, tm - 1, td).getTime();
  const msPerDay = 86400000;
  const totalDays = Math.max(1, Math.round((end - start) / msPerDay) + 1);

  if (today < start) {
    return { dayNumber: 0, totalDays, percent: 0, state: 'upcoming' };
  }
  if (today > end) {
    return { dayNumber: totalDays, totalDays, percent: 100, state: 'ended' };
  }
  const dayNumber = Math.min(totalDays, Math.round((today - start) / msPerDay) + 1);
  return {
    dayNumber,
    totalDays,
    percent: Math.round((dayNumber / totalDays) * 100),
    state: 'active',
  };
}

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function formatCurrencyKES(amount: number): string {
  return `KES ${(Number(amount) || 0).toLocaleString('en-KE')}`;
}

export function getNairobiDateRange(days: 7 | 30 | 90): { dateFrom: string; dateTo: string } {
  const dateTo = getTodayISO();
  const [y, m, d] = dateTo.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d - (days - 1)));
  const dateFrom = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}-${String(start.getUTCDate()).padStart(2, '0')}`;
  return { dateFrom, dateTo };
}

export function formatNairobiDateTime(iso: string): string {
  if (typeof iso !== 'string' || !iso) return 'Not synced yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return `${new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Nairobi',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date)} EAT`;
  } catch {
    return date.toLocaleString();
  }
}


