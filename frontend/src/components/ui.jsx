import { useMemo, useState } from "react";
import { Icon } from "./Icon.jsx";
import { formatNumber, labelize, numberValue } from "../utils/format.js";

export function PageHeading({ eyebrow = "INSIGHTOPS ANALYTICS", title, description, actions }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-heading">
          <div>{title && <h2>{title}</h2>}{subtitle && <p>{subtitle}</p>}</div>
          {action && <div className="panel-action">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricGrid({ items = [], loading = false }) {
  if (loading) return <div className="metric-grid">{Array.from({ length: 4 }, (_, index) => <div className="metric-skeleton" key={index} />)}</div>;
  if (!items.length) return null;
  return (
    <div className="metric-grid">
      {items.map((item) => (
        <article className="metric-card" key={item.label}>
          <div className="metric-topline">
            <span className="metric-label">{item.label}</span>
            <span className={`metric-icon ${item.tone ?? ""}`}><Icon name={item.icon ?? "chart"} size={17} /></span>
          </div>
          <div className="metric-value">{item.value ?? "—"}</div>
          <div className="metric-foot">{item.note}</div>
        </article>
      ))}
    </div>
  );
}

export function BarChart({ data = [], labelKey, valueKey, formatter = formatNumber, color = "blue", emptyText = "No records are available for this view." }) {
  const rows = data.filter((row) => numberValue(row[valueKey]) !== null);
  const max = Math.max(...rows.map((row) => numberValue(row[valueKey]) ?? 0), 0);
  if (!rows.length) return <EmptyState message={emptyText} compact />;
  return (
    <div className="bar-chart" role="img" aria-label={`${labelize(valueKey)} by ${labelize(labelKey)}`}>
      {rows.map((row, index) => {
        const value = numberValue(row[valueKey]) ?? 0;
        const width = max > 0 ? Math.max((value / max) * 100, 1) : 0;
        return (
          <div className="bar-row" key={`${row[labelKey]}-${index}`}>
            <span className="bar-label" title={String(row[labelKey] ?? "")}>{labelize(row[labelKey])}</span>
            <div className="bar-track"><div className={`bar-fill ${color}`} style={{ width: `${width}%` }} /></div>
            <span className="bar-value">{formatter(value)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ComparisonBarChart({ data = [], labelKey, series = [], formatter = formatNumber, emptyText = "No comparison data is available." }) {
  const rows = data.filter((row) => series.some((item) => numberValue(row[item.key]) !== null));
  const max = Math.max(...rows.flatMap((row) => series.map((item) => numberValue(row[item.key]) ?? 0)), 0);
  if (!rows.length) return <EmptyState message={emptyText} compact />;
  return (
    <div className="comparison-chart" role="img" aria-label={`${series.map((item) => item.label).join(" and ")} by ${labelize(labelKey)}`}>
      {rows.map((row, index) => (
        <div className="comparison-row" key={`${row[labelKey]}-${index}`}>
          <span className="comparison-label" title={String(row[labelKey] ?? "")}>{labelize(row[labelKey])}</span>
          <div className="comparison-series">
            {series.map((item) => {
              const value = numberValue(row[item.key]);
              return <div className="comparison-item" key={item.key}>
                <span>{item.label}</span>
                <div className="bar-track"><div className={`bar-fill ${item.color ?? "blue"}`} style={{ width: `${max > 0 && value !== null ? Math.max(value / max * 100, 1) : 0}%` }} /></div>
                <strong>{formatter(value)}</strong>
              </div>;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function LineChart({ data = [], labelKey, valueKey, formatter = formatNumber, emptyText = "No trend data is available." }) {
  const points = data.map((row) => ({ label: row[labelKey], value: numberValue(row[valueKey]) })).filter((point) => point.value !== null);
  if (!points.length) return <EmptyState message={emptyText} compact />;
  const width = 720;
  const height = 220;
  const padX = 28;
  const padY = 24;
  const min = Math.min(...points.map((point) => point.value), 0);
  const max = Math.max(...points.map((point) => point.value), 0);
  const span = max - min || 1;
  const coords = points.map((point, index) => ({
    ...point,
    x: points.length === 1 ? width / 2 : padX + index * (width - padX * 2) / (points.length - 1),
    y: height - padY - ((point.value - min) / span) * (height - padY * 2),
  }));
  const path = coords.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const areaPath = `${path} L ${coords.at(-1).x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;
  const labelIndices = [...new Set([0, Math.floor((coords.length - 1) / 2), coords.length - 1])];
  return (
    <div className="line-chart">
      <div className="line-summary"><span>{formatter(points.at(-1).value)} <small>latest</small></span><span>{points.length} periods</span></div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${labelize(valueKey)} over time`}>
        <defs><linearGradient id="line-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--chart-blue)" stopOpacity=".17" /><stop offset="100%" stopColor="var(--chart-blue)" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3].map((line) => <line key={line} x1={padX} x2={width - padX} y1={padY + line * (height - padY * 2) / 3} y2={padY + line * (height - padY * 2) / 3} className="chart-gridline" />)}
        <path d={areaPath} fill="url(#line-area)" />
        <path d={path} fill="none" stroke="var(--chart-blue)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={coords.length < 24 ? 3.5 : 2} fill="var(--chart-blue)" className="chart-point"><title>{`${point.label}: ${formatter(point.value)}`}</title></circle>)}
      </svg>
      <div className="line-axis">
        {labelIndices.map((index) => <span key={index}>{String(coords[index].label ?? "").slice(0, 10)}</span>)}
      </div>
    </div>
  );
}

export function DonutChart({ data = [], labelKey, valueKey, formatter = formatNumber, colors, emptyText = "No distribution data is available." }) {
  const rows = data.filter((row) => (numberValue(row[valueKey]) ?? 0) > 0);
  const total = rows.reduce((sum, row) => sum + (numberValue(row[valueKey]) ?? 0), 0);
  if (!rows.length || !total) return <EmptyState message={emptyText} compact />;
  const palette = colors ?? ["#4678f5", "#21a67a", "#f0a43b", "#9d73ed", "#da6670", "#34a6b0"];
  const gradient = rows.map((row, index) => {
    const start = rows.slice(0, index).reduce((sum, item) => sum + ((numberValue(item[valueKey]) ?? 0) / total) * 100, 0);
    const end = start + ((numberValue(row[valueKey]) ?? 0) / total) * 100;
    return `${palette[index % palette.length]} ${start}% ${end}%`;
  }).join(", ");
  return (
    <div className="donut-layout">
      <div className="donut-chart" style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={`${labelize(valueKey)} distribution`}>
        <div className="donut-hole"><strong>{formatter(total)}</strong><small>Total</small></div>
      </div>
      <div className="donut-legend">
        {rows.map((row, index) => (
          <div className="legend-row" key={`${row[labelKey]}-${index}`}>
            <span className="legend-name"><i style={{ background: palette[index % palette.length] }} />{labelize(row[labelKey])}</span>
            <span className="legend-value">{formatter(row[valueKey])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DataTable({ rows = [], columns = [], rowKey, searchable = true, pageSize = 8, emptyText = "No records match this view." }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [descending, setDescending] = useState(false);
  const [page, setPage] = useState(0);
  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = rows.filter((row) => !normalized || columns.some((column) => String(row[column.key] ?? "").toLowerCase().includes(normalized)));
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];
      const leftNumber = numberValue(left);
      const rightNumber = numberValue(right);
      const result = leftNumber !== null && rightNumber !== null
        ? leftNumber - rightNumber
        : String(left ?? "").localeCompare(String(right ?? ""));
      return descending ? -result : result;
    });
  }, [columns, descending, query, rows, sortKey]);
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const sortBy = (key) => {
    if (sortKey === key) setDescending((value) => !value);
    else { setSortKey(key); setDescending(true); }
    setPage(0);
  };

  return (
    <div className="table-wrap">
      {searchable && <div className="table-toolbar"><label className="table-search"><Icon name="search" size={15} /><input placeholder="Search records..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} /></label><span>{formatNumber(visible.length)} records</span></div>}
      {pageRows.length ? (
        <div className="table-scroll"><table><thead><tr>{columns.map((column) => <th key={column.key} className={column.align === "right" ? "align-right" : ""}><button onClick={() => sortBy(column.key)}>{column.label}<span className="sort-indicator">{sortKey === column.key ? (descending ? "↓" : "↑") : ""}</span></button></th>)}</tr></thead>
          <tbody>{pageRows.map((row, index) => <tr key={row[rowKey] ?? index}>{columns.map((column) => <td key={column.key} className={column.align === "right" ? "align-right" : ""}>{column.render ? column.render(row[column.key], row) : column.format ? column.format(row[column.key]) : (row[column.key] === null || row[column.key] === undefined ? "—" : typeof row[column.key] === "number" ? formatNumber(row[column.key], 2) : String(row[column.key]))}</td>)}</tr>)}</tbody>
        </table></div>
      ) : <EmptyState message={emptyText} compact />}
      {visible.length > pageSize && <div className="table-pagination"><span>Page {currentPage + 1} of {pageCount}</span><div><button className="button button-quiet" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={currentPage === 0}>Previous</button><button className="button button-quiet" onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} disabled={currentPage >= pageCount - 1}>Next</button></div></div>}
    </div>
  );
}

export function Skeleton({ rows = 4 }) {
  return <div className="skeleton-stack" aria-label="Loading data">{Array.from({ length: rows }, (_, index) => <div className="skeleton-line" key={index} />)}</div>;
}

export function EmptyState({ message = "No data is available.", compact = false }) {
  return <div className={`empty-state${compact ? " compact" : ""}`}><span className="empty-icon"><Icon name="chart" size={18} /></span><p>{message}</p></div>;
}

export function ErrorNotice({ title = "Unable to load data", message, onRetry, compact = false }) {
  return <div className={`error-notice${compact ? " compact" : ""}`} role="alert"><div><strong>{title}</strong><p>{message}</p></div>{onRetry && <button className="button button-secondary" onClick={onRetry}>Try again</button>}</div>;
}

export function Insight({ label = "OBSERVED", children, tone = "blue" }) {
  return <div className={`insight-card ${tone}`}><span className="insight-label">{label}</span><p>{children}</p></div>;
}
