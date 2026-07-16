import { useMemo, useState } from "react";
import type { FocusSessionRecord } from "../types";
import { msToMinutes } from "../utils/time";

interface AnalyticsPanelProps {
  history: FocusSessionRecord[];
  selectedFilter: string;
  tags: string[];
  onFilterChange: (tag: string) => void;
  onUpdateSessionTag: (sessionId: string, tag: string) => void;
}

type AnalyticsRange = "day" | "week" | "month" | "year";

interface ChartEntry {
  key: string;
  label: string;
  durationMs: number;
  startPercent?: number;
  widthPercent?: number;
}

const rangeLabels: Record<AnalyticsRange, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year"
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function addYears(date: Date, years: number): Date {
  return new Date(date.getFullYear() + years, 0, 1);
}

function getWeekStart(date: Date): Date {
  const day = startOfDay(date);
  day.setDate(day.getDate() - day.getDay());
  return day;
}

function getRangeBounds(range: AnalyticsRange, anchor: Date): { start: Date; end: Date } {
  if (range === "day") {
    const start = startOfDay(anchor);
    return { start, end: addDays(start, 1) };
  }

  if (range === "week") {
    const start = getWeekStart(anchor);
    return { start, end: addDays(start, 7) };
  }

  if (range === "month") {
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    return { start, end: addMonths(start, 1) };
  }

  const start = new Date(anchor.getFullYear(), 0, 1);
  return { start, end: addYears(start, 1) };
}

function formatDate(value: number): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

function formatTime(value: number): string {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function formatRangeTitle(range: AnalyticsRange, start: Date, end: Date): string {
  if (range === "day") {
    return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(start);
  }

  if (range === "week") {
    return `${formatDate(start.getTime())} – ${formatDate(addDays(end, -1).getTime())}`;
  }

  if (range === "month") {
    return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(start);
  }

  return new Intl.DateTimeFormat(undefined, { year: "numeric" }).format(start);
}

function buildChartEntries(range: AnalyticsRange, sessions: FocusSessionRecord[], start: Date): ChartEntry[] {
  if (range === "day") {
    return sessions
      .slice()
      .sort((a, b) => a.startedAt - b.startedAt)
      .map((session) => {
        const startOffset = Math.max(0, session.startedAt - start.getTime());
        const startPercent = Math.min(100, (startOffset / 86_400_000) * 100);
        const widthPercent = Math.max(1, Math.min(100 - startPercent, (session.durationMs / 86_400_000) * 100));
        return {
          key: session.id,
          label: `${formatTime(session.startedAt)} · ${session.tag || "Untagged"}`,
          durationMs: session.durationMs,
          startPercent,
          widthPercent
        };
      });
  }

  if (range === "week") {
    return Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      const nextDay = addDays(day, 1);
      return {
        key: day.toISOString(),
        label: new Intl.DateTimeFormat(undefined, { weekday: "short", month: "numeric", day: "numeric" }).format(day),
        durationMs: sessions
          .filter((session) => session.completedAt >= day.getTime() && session.completedAt < nextDay.getTime())
          .reduce((total, session) => total + session.durationMs, 0)
      };
    });
  }

  if (range === "month") {
    const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, index) => {
      const day = addDays(start, index);
      const nextDay = addDays(day, 1);
      return {
        key: day.toISOString(),
        label: new Intl.DateTimeFormat(undefined, { month: "numeric", day: "numeric" }).format(day),
        durationMs: sessions
          .filter((session) => session.completedAt >= day.getTime() && session.completedAt < nextDay.getTime())
          .reduce((total, session) => total + session.durationMs, 0)
      };
    });
  }

  return Array.from({ length: 12 }, (_, month) => {
    const monthStart = new Date(start.getFullYear(), month, 1);
    const nextMonth = addMonths(monthStart, 1);
    return {
      key: monthStart.toISOString(),
      label: new Intl.DateTimeFormat(undefined, { month: "short" }).format(monthStart),
      durationMs: sessions
        .filter((session) => session.completedAt >= monthStart.getTime() && session.completedAt < nextMonth.getTime())
        .reduce((total, session) => total + session.durationMs, 0)
    };
  });
}

export function AnalyticsPanel({
  history,
  selectedFilter,
  tags,
  onFilterChange,
  onUpdateSessionTag
}: AnalyticsPanelProps) {
  const [range, setRange] = useState<AnalyticsRange>("week");
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const { start, end } = useMemo(() => getRangeBounds(range, anchorDate), [anchorDate, range]);
  const filterTags = Array.from(new Set([...tags, ...history.map((session) => session.tag).filter(Boolean)])).sort();
  const filtered = selectedFilter ? history.filter((session) => session.tag === selectedFilter) : history;
  const periodSessions = filtered.filter((session) => session.completedAt >= start.getTime() && session.completedAt < end.getTime());
  const chartEntries = buildChartEntries(range, periodSessions, start);
  const maxDuration = Math.max(1, ...chartEntries.map((entry) => entry.durationMs));
  const byTag = periodSessions.reduce<Record<string, number>>((totals, session) => {
    const tag = session.tag || "Untagged";
    totals[tag] = (totals[tag] ?? 0) + session.durationMs;
    return totals;
  }, {});
  const maxTagDuration = Math.max(1, ...Object.values(byTag));
  const totalMinutes = Math.round(msToMinutes(periodSessions.reduce((total, session) => total + session.durationMs, 0)));
  const hasFocus = periodSessions.length > 0;
  const periodTitle = formatRangeTitle(range, start, end);

  const movePeriod = (direction: -1 | 1) => {
    setAnchorDate((current) => {
      if (range === "day") return addDays(current, direction);
      if (range === "week") return addDays(current, direction * 7);
      if (range === "month") return addMonths(current, direction);
      return addYears(current, direction);
    });
  };

  return (
    <section className="analytics panel">
      <div className="analytics-header">
        <div>
          <div className="section-heading">Analytics / History</div>
          <p>{periodSessions.length} completed focus sessions · {totalMinutes} minutes · {periodTitle}</p>
        </div>
        <label>
          Filter by tag
          <select value={selectedFilter} onChange={(event) => onFilterChange(event.target.value)}>
            <option value="">All tags</option>
            {filterTags.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="range-toolbar" aria-label="Analytics time range controls">
        <div className="range-segments">
          {(Object.keys(rangeLabels) as AnalyticsRange[]).map((option) => (
            <button
              className={range === option ? "segment active" : "segment"}
              key={option}
              onClick={() => setRange(option)}
              type="button"
            >
              {rangeLabels[option]}
            </button>
          ))}
        </div>
        <div className="period-controls">
          <button className="secondary-button" onClick={() => movePeriod(-1)} type="button">Previous</button>
          <strong>{periodTitle}</strong>
          <button className="secondary-button" onClick={() => movePeriod(1)} type="button">Next</button>
          <button className="secondary-button" onClick={() => setAnchorDate(new Date())} type="button">Current</button>
        </div>
      </div>

      <section className="analytics-section">
        <div>
          <div className="section-heading">Main time-based graph</div>
          <p className="graph-help">{range === "day" ? "Each block starts at the session time and spans its duration." : `Total focus minutes for each ${range === "year" ? "month" : "day"}.`}</p>
        </div>
        <div className="time-graph" aria-label={`${rangeLabels[range]} focus activity graph`}>
          {!hasFocus ? (
            <div className="empty-state">No completed focus sessions in this {range}. Try another period or switch to All tags.</div>
          ) : range === "day" ? (
            <svg className="analytics-svg" viewBox="0 0 760 280" role="img">
              <title>{`Focus sessions during ${periodTitle}`}</title>
              {[0, 6, 12, 18, 24].map((hour) => {
                const x = 60 + (hour / 24) * 660;
                return (
                  <g key={hour}>
                    <line className="graph-grid" x1={x} x2={x} y1="30" y2="220" />
                    <text className="graph-label" x={x} y="246" textAnchor="middle">{hour === 0 ? "12 AM" : hour === 12 ? "12 PM" : hour === 24 ? "12 AM" : hour < 12 ? `${hour} AM` : `${hour - 12} PM`}</text>
                  </g>
                );
              })}
              <line className="graph-axis" x1="60" x2="720" y1="220" y2="220" />
              <line className="graph-axis" x1="60" x2="60" y1="30" y2="220" />
              <text className="graph-axis-title" x="390" y="272" textAnchor="middle">Time of day</text>
              <text className="graph-axis-title" x="18" y="125" textAnchor="middle" transform="rotate(-90 18 125)">Session duration</text>
              {chartEntries.map((entry, index) => {
                const x = 60 + ((entry.startPercent ?? 0) / 100) * 660;
                const width = Math.max(8, ((entry.widthPercent ?? 1) / 100) * 660);
                const height = Math.max(16, (entry.durationMs / maxDuration) * 160);
                const y = 220 - height;
                return (
                  <g key={entry.key}>
                    <rect className="graph-bar" x={x} y={y} width={width} height={height} rx="6">
                      <title>{`${entry.label}: ${Math.round(msToMinutes(entry.durationMs))} minutes`}</title>
                    </rect>
                    <text className="graph-label" x={x + width / 2} y={Math.max(24, y - 6)} textAnchor="middle">#{index + 1}</text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <svg className="analytics-svg" viewBox="0 0 760 300" role="img">
              <title>{`${rangeLabels[range]} focus totals for ${periodTitle}`}</title>
              {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                const y = 220 - tick * 180;
                return (
                  <g key={tick}>
                    <line className="graph-grid" x1="60" x2="720" y1={y} y2={y} />
                    <text className="graph-label" x="52" y={y + 4} textAnchor="end">{Math.round(msToMinutes(maxDuration * tick))}m</text>
                  </g>
                );
              })}
              <line className="graph-axis" x1="60" x2="720" y1="220" y2="220" />
              <line className="graph-axis" x1="60" x2="60" y1="40" y2="220" />
              <text className="graph-axis-title" x="390" y="292" textAnchor="middle">{range === "year" ? "Month" : "Day"}</text>
              <text className="graph-axis-title" x="18" y="130" textAnchor="middle" transform="rotate(-90 18 130)">Focus minutes</text>
              {chartEntries.map((entry, index) => {
                const slotWidth = 660 / chartEntries.length;
                const barWidth = Math.max(8, slotWidth * 0.7);
                const x = 60 + index * slotWidth + (slotWidth - barWidth) / 2;
                const height = entry.durationMs ? Math.max(3, (entry.durationMs / maxDuration) * 180) : 0;
                const y = 220 - height;
                const showLabel = range !== "month" || index % 2 === 0 || chartEntries.length <= 16;
                return (
                  <g key={entry.key}>
                    <rect className="graph-bar" x={x} y={y} width={barWidth} height={height} rx="5">
                      <title>{`${entry.label}: ${Math.round(msToMinutes(entry.durationMs))} minutes`}</title>
                    </rect>
                    {showLabel ? <text className="graph-label" x={x + barWidth / 2} y="246" textAnchor="middle">{entry.label}</text> : null}
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </section>

      <section className="analytics-section">
        <div className="section-heading">Focus time by tag</div>
        <div className="tag-summary" aria-label="Focus time by tag">
          {Object.entries(byTag).length === 0 ? (
            <div className="empty-state">No tag totals to show for this period.</div>
          ) : (
            Object.entries(byTag).map(([tag, duration]) => (
              <div className="bar-row" key={tag}>
                <span>{tag}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.max(5, (duration / maxTagDuration) * 100)}%` }} />
                </div>
                <strong>{Math.round(msToMinutes(duration))}m</strong>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="history-list" aria-label="Completed focus session history">
        {periodSessions.map((session) => (
          <div className="history-item" key={session.id}>
            <span>{formatDate(session.completedAt)}</span>
            <span>{formatTime(session.startedAt)}</span>
            <span>{Math.round(msToMinutes(session.durationMs))} min</span>
            <label>
              Session tag
              <select value={session.tag} onChange={(event) => onUpdateSessionTag(session.id, event.target.value)}>
                <option value="">Untagged</option>
                {Array.from(new Set([...tags, session.tag].filter(Boolean))).map((tag) => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
      </div>
    </section>
  );
}
