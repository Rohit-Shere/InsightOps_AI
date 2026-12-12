import { useState } from "react";
import { Icon } from "../components/Icon.jsx";
import { EmptyState, PageHeading, Panel } from "../components/ui.jsx";
import { labelize } from "../utils/format.js";

const suggestions = [
  "Why are customer review ratings lower for late deliveries?",
  "Which product categories contribute most to delivered GMV?",
  "What patterns are associated with marketplace cancellations?",
  "Which sellers have the highest late-delivery rates?",
  "How is payment behavior distributed across payment methods?",
  "What factors are associated with poor customer feedback?",
];

const sections = [
  ["key_findings", "Key findings"],
  ["statistical_evidence", "Statistical evidence"],
  ["business_implications", "Business implications"],
  ["recommendations", "Recommendations"],
  ["limitations", "Limitations"],
];

function readable(value) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(readable).filter(Boolean).join("\n");
  return Object.entries(value).map(([key, item]) => `${key.replaceAll("_", " ")}: ${readable(item)}`).filter((line) => !line.endsWith(": ")).join("\n");
}

function parseReport(report) {
  if (typeof report !== "string") return report;
  try {
    return JSON.parse(report);
  } catch {
    return report;
  }
}

function reportText(report, query) {
  if (typeof report === "string") return report;
  if (Array.isArray(report)) return readable(report);
  if (!report || typeof report !== "object") return "";
  return [
    report.report_title,
    `Business question: ${query}`,
    report.executive_summary,
    ...sections.flatMap(([key, title]) => {
      const value = report[key];
      return value ? [title, readable(value)] : [];
    }),
    report.conclusion ? `Conclusion\n${readable(report.conclusion)}` : "",
  ].filter(Boolean).join("\n\n");
}

function FieldList({ value }) {
  if (!Array.isArray(value) || !value.length) return null;
  return <div className="report-list">{value.map((item, index) => {
    if (item && typeof item === "object") {
      const title = item.title ?? item.analysis ?? item.priority ?? `Item ${index + 1}`;
      const details = Object.entries(item).filter(([key]) => !["title", "analysis", "priority", "evidence_references"].includes(key));
      return <article className="report-item" key={index}><strong>{title}</strong>{details.map(([key, detail]) => <p key={key}><b>{labelize(key)}:</b> {readable(detail)}</p>)}{item.evidence_references?.length > 0 && <small>Evidence references: {item.evidence_references.join(", ")}</small>}</article>;
    }
    return <p className="report-bullet" key={index}>{String(item)}</p>;
  })}</div>;
}

function InvestigationReport({ result, query }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const report = parseReport(result.report);
  const completed = Array.isArray(result.completed_agents) ? result.completed_agents : [];
  const reportString = reportText(report, query);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportString || readable(report));
      setCopied(true);
      setCopyError("");
    } catch {
      setCopyError("Clipboard access is unavailable in this browser context.");
    }
  };
  const structured = report && typeof report === "object" && !Array.isArray(report);
  return <div className="investigation-result">
    <div className="result-status-row">
      <div className="result-chip"><span className="status-dot online" />Execution <strong>{result.execution_status ?? "Unknown"}</strong></div>
      <div className="result-chip">Evidence validation <strong className={`validation-${String(result.validation_status ?? "unknown").toLowerCase()}`}>{result.validation_status ?? "Not returned"}</strong></div>
      <button className="button button-secondary" onClick={copy}><Icon name={copied ? "check" : "copy"} size={15} />{copied ? "Copied" : "Copy report"}</button>
      <button className="button button-secondary print-button" onClick={() => window.print()}><Icon name="download" size={15} />Print</button>
    </div>
    {copyError && <p className="inline-error" role="alert">{copyError}</p>}
    <div className="agent-strip"><span>COMPLETED AGENTS</span>{completed.length ? completed.map((agent, index) => {
      const name = typeof agent === "string" ? agent : agent?.name ?? agent?.agent ?? readable(agent);
      return <span className="agent-chip" key={`${name}-${index}`}><Icon name="check" size={13} />{name}</span>;
    }) : <span className="muted-copy">No completed agents were reported.</span>}</div>
    {structured ? <>
      <div className="report-header"><span className="eyebrow">INVESTIGATION REPORT</span><h2>{report.report_title ?? "Analysis results"}</h2><p className="report-question">{query}</p></div>
      {report.executive_summary && <section className="report-section executive-summary"><h3>Executive summary</h3><p>{readable(report.executive_summary)}</p></section>}
      {sections.map(([key, title]) => report[key] && <section className="report-section" key={key}><h3>{title}</h3><FieldList value={Array.isArray(report[key]) ? report[key] : [report[key]]} /></section>)}
      {report.conclusion && <section className="report-section"><h3>Conclusion</h3><p>{readable(report.conclusion)}</p></section>}
      {Object.keys(report).every((key) => !["report_title", "executive_summary", "key_findings", "statistical_evidence", "business_implications", "recommendations", "limitations", "conclusion"].includes(key)) && <pre className="report-fallback">{JSON.stringify(report, null, 2)}</pre>}
    </> : reportString ? <div className="report-plain"><span className="eyebrow">INVESTIGATION REPORT</span><h2>Analysis results</h2><p className="report-question">{query}</p><p>{reportString}</p></div> : <EmptyState message="The analysis completed, but the API did not return a readable report." />}
  </div>;
}

function Investigations({ onAnalyze }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 5 || trimmed.length > 1000) {
      setError("Enter a business question between 5 and 1,000 characters.");
      return;
    }
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const response = await onAnalyze(trimmed);
      setResult(response);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The investigation could not be completed.");
    } finally {
      setLoading(false);
    }
  };

  return <>
    <PageHeading eyebrow="INSIGHTOPS AI" title="AI investigations" description="Turn a business question into a structured, evidence-aware analysis." />
    <div className="investigation-layout">
      <section className="investigation-composer">
        <div className="composer-overline"><span className="composer-spark"><Icon name="spark" size={18} /></span>AI-powered business analysis</div>
        <h2>What would you like to understand?</h2>
        <p>Ask a question about marketplace performance, customers, products, sellers, reviews, or payments.</p>
        <form onSubmit={submit}>
          <label className="sr-only" htmlFor="investigation-query">Business question</label>
          <textarea id="investigation-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. What patterns are associated with marketplace cancellations?" maxLength={1000} rows={4} disabled={loading} />
          <div className="composer-footer"><span>{query.length} / 1,000 characters · Minimum 5</span><button className="button button-primary" disabled={loading || query.trim().length < 5}>{loading ? <><span className="button-spinner" />Investigating</> : <><Icon name="spark" size={16} />Run investigation</>}</button></div>
        </form>
        {error && <div className="inline-error" role="alert">{error}</div>}
        {loading && <div className="investigation-progress" role="status"><span className="button-spinner" /><div><strong>Investigation in progress</strong><span>The backend workflow is analyzing your question. Agent progress is shown when the completed response is returned.</span></div></div>}
      </section>
      <Panel title="Suggested questions" subtitle="Choose a prompt to get started">
        <div className="suggestion-list">{suggestions.map((suggestion) => <button key={suggestion} className="suggestion-item" onClick={() => { setQuery(suggestion); setError(""); }} disabled={loading}><span>{suggestion}</span><Icon name="arrow" size={15} /></button>)}</div>
      </Panel>
    </div>
    {result && <Panel title="Investigation result" subtitle="Returned by the InsightOps analysis workflow">
      <InvestigationReport result={result} query={result.query ?? query} />
    </Panel>}
    <div className="investigation-disclaimer">Analysis is based on available backend evidence. Statistical validity, data grain, and limitations are displayed as returned; observational associations do not establish causality.</div>
  </>;
}

export default Investigations;
