export type OrgGrowthRange =
  | "today"
  | "week"
  | "month"
  | "year"
  | "custom";

export type OrgGrowthPoint = {
  label: string;
  /** `null` = future bucket (axis label only; not plotted). */
  orgs: number | null;
  isEdge?: boolean;
};

export const orgGrowthRangeOptions: {
  value: OrgGrowthRange;
  label: string;
}[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
];

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function startOfWeek(date: Date) {
  const next = startOfDay(date);
  const day = next.getDay();
  const offset = day === 0 ? -6 : 1 - day; // Monday start
  next.setDate(next.getDate() + offset);
  return next;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfYear(date: Date) {
  return new Date(date.getFullYear(), 0, 1);
}

function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 3_600_000);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function formatHourLabel(date: Date) {
  const hours = date.getHours();
  const suffix = hours >= 12 ? "pm" : "am";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}${suffix}`;
}

function formatDayLabel(date: Date) {
  return date.toLocaleDateString("en-GB", { weekday: "short" });
}

function formatMonthDayLabel(date: Date) {
  return String(date.getDate());
}

function formatMonthLabel(date: Date) {
  return date.toLocaleDateString("en-GB", { month: "short" });
}

function formatShortDateLabel(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function countOrgsAtOrBefore(createdTimes: number[], bucketEnd: number) {
  let count = 0;
  for (const time of createdTimes) {
    if (time <= bucketEnd) count += 1;
  }
  return count;
}

type Bucket = {
  label: string;
  start: Date;
  end: Date;
  granularity: "hour" | "day" | "month";
};

function buildBuckets(
  range: OrgGrowthRange,
  now: Date,
  customFrom?: string,
  customTo?: string,
): Bucket[] {
  if (range === "today") {
    const start = startOfDay(now);
    return Array.from({ length: 8 }, (_, index) => {
      const slotStart = addHours(start, index * 3);
      return {
        label: formatHourLabel(slotStart),
        start: slotStart,
        end: addHours(start, (index + 1) * 3),
        granularity: "hour" as const,
      };
    });
  }

  if (range === "week") {
    const start = startOfWeek(now);
    return Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      return {
        label: formatDayLabel(day),
        start: startOfDay(day),
        end: endOfDay(day),
        granularity: "day" as const,
      };
    });
  }

  if (range === "month") {
    const start = startOfMonth(now);
    const daysInMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();
    return Array.from({ length: daysInMonth }, (_, index) => {
      const day = addDays(start, index);
      return {
        label: formatMonthDayLabel(day),
        start: startOfDay(day),
        end: endOfDay(day),
        granularity: "day" as const,
      };
    });
  }

  if (range === "year") {
    const start = startOfYear(now);
    return Array.from({ length: 12 }, (_, index) => {
      const monthStart = addMonths(start, index);
      const monthEnd = endOfDay(
        new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0),
      );
      return {
        label: formatMonthLabel(monthStart),
        start: monthStart,
        end: monthEnd,
        granularity: "month" as const,
      };
    });
  }

  const from = customFrom ? startOfDay(new Date(customFrom)) : startOfMonth(now);
  const to = customTo ? endOfDay(new Date(customTo)) : endOfDay(now);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return buildBuckets("month", now);
  }

  const spanMs = to.getTime() - from.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  if (spanMs <= dayMs) {
    return Array.from({ length: 8 }, (_, index) => {
      const slotStart = addHours(from, index * 3);
      const end = addHours(from, (index + 1) * 3);
      return {
        label: formatHourLabel(slotStart),
        start: slotStart,
        end: end > to ? to : end,
        granularity: "hour" as const,
      };
    });
  }

  if (spanMs <= 45 * dayMs) {
    const days = Math.floor(spanMs / dayMs) + 1;
    return Array.from({ length: days }, (_, index) => {
      const day = addDays(from, index);
      return {
        label: formatShortDateLabel(day),
        start: startOfDay(day),
        end: endOfDay(day),
        granularity: "day" as const,
      };
    });
  }

  const buckets: Bucket[] = [];
  let cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  while (cursor <= to) {
    const monthEnd = endOfDay(
      new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0),
    );
    buckets.push({
      label: formatMonthLabel(cursor),
      start: new Date(cursor),
      end: monthEnd > to ? to : monthEnd,
      granularity: "month",
    });
    cursor = addMonths(cursor, 1);
  }
  return buckets;
}

function isFutureBucket(bucket: Bucket, now: Date) {
  return bucket.start.getTime() > now.getTime();
}

export function buildOrgGrowthSeries(
  createdAtValues: string[],
  range: OrgGrowthRange,
  options?: { customFrom?: string; customTo?: string; now?: Date },
): OrgGrowthPoint[] {
  const now = options?.now ?? new Date();
  const nowMs = now.getTime();
  const createdTimes = createdAtValues
    .map((value) => new Date(value).getTime())
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);

  const buckets = buildBuckets(
    range,
    now,
    options?.customFrom,
    options?.customTo,
  );

  const points: OrgGrowthPoint[] = buckets.map((bucket) => {
    if (isFutureBucket(bucket, now)) {
      return { label: bucket.label, orgs: null };
    }

    const effectiveEnd = Math.min(bucket.end.getTime(), nowMs);
    return {
      label: bucket.label,
      orgs: countOrgsAtOrBefore(createdTimes, effectiveEnd),
    };
  });

  for (let index = points.length - 1; index >= 0; index -= 1) {
    if (points[index].orgs !== null) {
      points[index] = { ...points[index], isEdge: true };
      break;
    }
  }

  return points;
}

export function orgGrowthRangeHint(
  range: OrgGrowthRange,
  customFrom?: string,
  customTo?: string,
) {
  if (range === "today") return "Organisation growth across today";
  if (range === "week") return "Organisation growth across this week";
  if (range === "month") return "Organisation growth across this month";
  if (range === "year") return "Organisation growth across this year";
  if (customFrom && customTo) {
    return `Organisation growth from ${customFrom} to ${customTo}`;
  }
  return "Choose a custom date range";
}
