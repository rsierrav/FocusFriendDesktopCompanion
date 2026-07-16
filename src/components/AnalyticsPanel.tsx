import type { FocusSessionRecord } from "../types";
import { msToMinutes } from "../utils/time";

interface AnalyticsPanelProps {
  history: FocusSessionRecord[];
  selectedFilter: string;
  tags: string[];
  onFilterChange: (tag: string) => void;
}

function formatDate(value: number): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

export function AnalyticsPanel({ history, selectedFilter, tags, onFilterChange }: AnalyticsPanelProps) {
  const filtered = selectedFilter ? history.filter((session) => session.tag === selectedFilter) : history;
  const byTag = filtered.reduce<Record<string, number>>((totals, session) => {
    const tag = session.tag || "Untagged";
    totals[tag] = (totals[tag] ?? 0) + session.durationMs;
    return totals;
  }, {});
  const maxDuration = Math.max(1, ...Object.values(byTag));
  const totalMinutes = Math.round(msToMinutes(filtered.reduce((total, session) => total + session.durationMs, 0)));

  return (
    <section className="analytics panel">
      <div className="analytics-header">
        <div>
          <div className="section-heading">Analytics / Graphs</div>
          <p>{filtered.length} completed focus sessions · {totalMinutes} minutes</p>
        </div>
        <label>
          Filter by tag
          <select value={selectedFilter} onChange={(event) => onFilterChange(event.target.value)}>
            <option value="">All tags</option>
            {tags.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="bar-chart" aria-label="Focus minutes by tag">
        {Object.entries(byTag).length === 0 ? (
          <div className="empty-state">Complete a tagged focus session to see graphs here.</div>
        ) : (
          Object.entries(byTag).map(([tag, duration]) => (
            <div className="bar-row" key={tag}>
              <span>{tag}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(8, (duration / maxDuration) * 100)}%` }} /></div>
              <strong>{Math.round(msToMinutes(duration))}m</strong>
            </div>
          ))
        )}
      </div>

      <div className="history-list">
        {filtered.slice(0, 8).map((session) => (
          <div className="history-item" key={session.id}>
            <span>{formatDate(session.completedAt)}</span>
            <strong>{session.tag || "Untagged"}</strong>
            <span>{Math.round(msToMinutes(session.durationMs))} min</span>
          </div>
        ))}
      </div>
    </section>
  );
}
