import { BarChart, DataTable, DonutChart, MetricGrid, PageHeading, Panel, Skeleton } from "../components/ui.jsx";
import { formatCurrency, formatNumber, formatPercent } from "../utils/format.js";

function Payments({ data, loading }) {
  const overview = data.overview ?? {};
  const anomalies = data.anomalies ?? {};
  const summary = data.summary ?? {};
  const metrics = [
    { label: "Payment records", value: formatNumber(overview.total_payment_records), note: "One row per payment record", icon: "credit" },
    { label: "Unique orders", value: formatNumber(overview.unique_orders), note: "Distinct order IDs with records", icon: "box" },
    { label: "Recorded payment value", value: formatCurrency(overview.total_recorded_payment_value), note: "Not equivalent to delivered GMV", icon: "chart" },
    { label: "Avg. payment record value", value: formatCurrency(overview.avg_payment_record_value), note: "Average per payment record", icon: "credit" },
    { label: "Delivered payment records", value: formatNumber(overview.delivered_payment_records), note: "Record-level delivered indicator", icon: "check", tone: "green" },
    { label: "Avg. recorded value / order", value: formatCurrency(overview.avg_recorded_payment_per_order), note: "Recorded payment value per distinct order", icon: "chart" },
  ];
  const methodColumns = [
    { key: "payment_type", label: "Payment method", render: (value) => <span className="table-primary">{value ?? "Unknown"}</span> },
    { key: "payment_records", label: "Payment records", align: "right", format: formatNumber },
    { key: "unique_orders", label: "Unique orders", align: "right", format: formatNumber },
    { key: "total_payment_value", label: "Recorded value", align: "right", format: formatCurrency },
    { key: "record_percentage", label: "Record share", align: "right", format: formatPercent },
    { key: "payment_value_percentage", label: "Value share", align: "right", format: formatPercent },
  ];
  const installmentColumns = [
    { key: "payment_installments", label: "Installments", format: (value) => value === null ? "Not specified" : formatNumber(value) },
    { key: "payment_records", label: "Payment records", align: "right", format: formatNumber },
    { key: "unique_orders", label: "Unique orders", align: "right", format: formatNumber },
    { key: "total_payment_value", label: "Recorded value", align: "right", format: formatCurrency },
    { key: "record_percentage", label: "Record share", align: "right", format: formatPercent },
  ];
  const anomalyItems = [
    ["Zero-value records", anomalies.zero_value_records],
    ["Unspecified payment type", anomalies.unspecified_payment_type_records],
    ["Negative payment records", anomalies.negative_payment_records],
    ["Credit card with zero installments", anomalies.credit_card_zero_installment_records],
    ["Orders without payment records", anomalies.orders_without_payment_records],
    ["Missing payment type", anomalies.missing_payment_type_records],
  ];
  return <>
    <PageHeading title="Payment intelligence" description="Analyze payment-record volume, method mix, installment behavior, and data quality." />
    <MetricGrid items={metrics} loading={loading} />
    <div className="content-grid">
      <Panel title="Payment methods" subtitle="Recorded payment value by payment type">
        {loading ? <Skeleton rows={4} /> : <DonutChart data={data.methods ?? []} labelKey="payment_type" valueKey="total_payment_value" formatter={formatCurrency} />}
      </Panel>
      <Panel title="Payment record volume" subtitle="Payment records by payment method">
        {loading ? <Skeleton rows={4} /> : <BarChart data={data.methods ?? []} labelKey="payment_type" valueKey="payment_records" formatter={formatNumber} />}
      </Panel>
      <Panel title="Method contribution" subtitle="Counts, distinct orders, and value share" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.methods ?? []} columns={methodColumns} rowKey="payment_type" />}
        <div className="definition-note">A single order may contain multiple payment records. Record count is not order count; payment value is not delivered GMV.</div>
      </Panel>
      <Panel title="Installment analysis" subtitle="Payment-record distribution by installment count" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.installments ?? []} columns={installmentColumns} rowKey="payment_installments" />}
      </Panel>
      <Panel title="Payment record value bands" subtitle="Individual payment records grouped by value">
        {loading ? <Skeleton rows={5} /> : <BarChart data={data.values ?? []} labelKey="payment_value_band" valueKey="payment_records" formatter={formatNumber} color="violet" />}
        <div className="definition-note">Bands apply to individual payment records, not order-level totals.</div>
      </Panel>
      <Panel title="Largest method by recorded value" subtitle="From the payment summary">
        {loading ? <Skeleton rows={3} /> : <div className="summary-feature"><span className="summary-kicker">TOP PAYMENT METHOD</span><strong>{summary.top_payment_method ?? "—"}</strong><span>{formatCurrency(summary.top_payment_method_value)}</span><p>Based on recorded payment value; not delivered GMV or profit.</p></div>}
      </Panel>
      <Panel title="Payment data quality checks" subtitle="Actual counts returned by the anomaly endpoint" className="span-2">
        {loading ? <Skeleton rows={5} /> : <div className="anomaly-grid">{anomalyItems.map(([label, value]) => <div className={`anomaly-item${Number(value) > 0 ? " has-value" : ""}`} key={label}><span>{label}</span><strong>{formatNumber(value)}</strong></div>)}</div>}
      </Panel>
      <Panel title="Installment highlight" subtitle="Most common record-level installment count">
        {loading ? <Skeleton rows={3} /> : <div className="summary-feature"><span className="summary-kicker">MOST COMMON</span><strong>{summary.most_common_installment_count === null || summary.most_common_installment_count === undefined ? "—" : `${formatNumber(summary.most_common_installment_count)} installments`}</strong><span>{formatNumber(summary.most_common_installment_records)} payment records</span><p>Multiple records can be associated with the same order.</p></div>}
      </Panel>
    </div>
  </>;
}

export default Payments;
