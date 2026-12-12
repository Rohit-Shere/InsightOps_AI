import { BarChart, DataTable, DonutChart, LineChart, MetricGrid, PageHeading, Panel, Skeleton } from "../components/ui.jsx";
import { formatNumber, formatPercent, monthLabel } from "../utils/format.js";

function Reviews({ data, loading }) {
  const overview = data.overview ?? {};
  const metrics = [
    { label: "Review records", value: formatNumber(overview.total_review_records), note: "One row per review record", icon: "star" },
    { label: "Unique review IDs", value: formatNumber(overview.unique_reviews), note: "Distinct review_id values", icon: "check", tone: "green" },
    { label: "Reviewed orders", value: formatNumber(overview.reviewed_orders), note: "Distinct orders with a review", icon: "box" },
    { label: "Average score", value: formatNumber(overview.average_review_score, 2), note: "Numerical rating score", icon: "chart" },
    { label: "Negative review share", value: formatPercent(overview.negative_review_percentage), note: "Scores 1–2 among valid scores", icon: "arrow", tone: "amber" },
    { label: "Review records with comments", value: formatNumber(overview.reviews_with_comments), note: "Text availability, not sentiment input", icon: "users" },
  ];
  const distributionColumns = [
    { key: "review_score", label: "Score" },
    { key: "review_records", label: "Review records", align: "right", format: formatNumber },
    { key: "unique_orders", label: "Reviewed orders", align: "right", format: formatNumber },
    { key: "review_percentage", label: "Share", align: "right", format: formatPercent },
  ];
  const deliveryColumns = [
    { key: "delivery_group", label: "Delivery group", render: (value) => <span className="table-primary">{value}</span> },
    { key: "review_records", label: "Review records", align: "right", format: formatNumber },
    { key: "unique_orders", label: "Orders", align: "right", format: formatNumber },
    { key: "average_review_score", label: "Avg. score", align: "right", format: (value) => formatNumber(value, 2) },
    { key: "negative_review_percentage", label: "Negative share", align: "right", format: formatPercent },
  ];
  const trendRows = (data.trends ?? []).map((row) => ({ ...row, month_label: monthLabel(row.review_month) }));
  return <>
    <PageHeading title="Customer feedback" description="Review scores, sentiment classification, and observed delivery-rating patterns." />
    <MetricGrid items={metrics} loading={loading} />
    <div className="content-grid">
      <Panel title="Review score distribution" subtitle="Review records by numerical score">
        {loading ? <Skeleton rows={5} /> : <BarChart data={data.distribution ?? []} labelKey="review_score" valueKey="review_records" formatter={formatNumber} />}
      </Panel>
      <Panel title="Rating-based sentiment" subtitle="Negative 1–2 · Neutral 3 · Positive 4–5">
        {loading ? <Skeleton rows={4} /> : <DonutChart data={(data.sentiment ?? []).filter((row) => row.sentiment !== "Unclassified")} labelKey="sentiment" valueKey="review_records" formatter={formatNumber} colors={["#da6670", "#f0a43b", "#21a67a"]} />}
      </Panel>
      <Panel title="Monthly review trend" subtitle="Average score by review creation month" className="span-2">
        {loading ? <Skeleton rows={4} /> : <LineChart data={trendRows} labelKey="month_label" valueKey="average_review_score" formatter={(value) => formatNumber(value, 2)} />}
      </Panel>
      <Panel title="Negative review share by month" subtitle="Scores 1–2 among valid review scores">
        {loading ? <Skeleton rows={4} /> : <BarChart data={trendRows} labelKey="month_label" valueKey="negative_review_percentage" formatter={formatPercent} color="amber" />}
      </Panel>
      <Panel title="Delivery and ratings" subtitle="Observed review score and negative-share comparison" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.delivery ?? []} columns={deliveryColumns} rowKey="delivery_group" />}
        <div className="analytical-note"><strong>Interpretation note</strong><p>Sentiment classification is based on numerical review scores, not NLP analysis of review comments. Delivery-rating relationships are observational and do not establish causality.</p></div>
      </Panel>
      <Panel title="Review score detail" subtitle="Review-record and order counts by score">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.distribution ?? []} columns={distributionColumns} rowKey="review_score" />}
      </Panel>
      <Panel title="Review summary" subtitle="Most common valid score in the full dataset">
        {loading ? <Skeleton rows={3} /> : <div className="summary-feature"><span className="summary-kicker">MOST COMMON SCORE</span><strong>{formatNumber(data.summary?.most_common_review_score)}</strong><span>{formatNumber(data.summary?.most_common_score_records)} review records</span><p>Summary counts use review records. Distinct review IDs and reviewed orders are shown separately above.</p></div>}
      </Panel>
      <Panel title="Data quality context" subtitle="Review records and identifiers">
        {loading ? <Skeleton rows={4} /> : <div className="activity-stats">
          <div><span>Duplicate review-ID records</span><strong>{formatNumber(overview.duplicate_review_id_records)}</strong></div>
          <div><span>Missing review scores</span><strong>{formatNumber(overview.missing_review_scores)}</strong></div>
          <div><span>Invalid review scores</span><strong>{formatNumber(overview.invalid_review_scores)}</strong></div>
          <div><span>Reviews with titles</span><strong>{formatNumber(overview.reviews_with_titles)}</strong></div>
        </div>}
      </Panel>
    </div>
  </>;
}

export default Reviews;
