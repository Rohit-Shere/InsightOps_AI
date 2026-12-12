import { BarChart, DataTable, DonutChart, MetricGrid, PageHeading, Panel, Skeleton } from "../components/ui.jsx";
import { formatCurrency, formatDays, formatNumber, formatPercent } from "../utils/format.js";

function Customers({ data, loading }) {
  const overview = data.overview ?? {};
  const metrics = [
    { label: "Unique customers", value: formatNumber(overview.total_customers), note: "Customer grain: customer_unique_id", icon: "users" },
    { label: "With delivered orders", value: formatNumber(overview.customers_with_delivered_orders), note: "Customers with at least one delivery", icon: "check", tone: "green" },
    { label: "Repeat customers", value: formatNumber(overview.repeat_customers), note: "At least two delivered orders", icon: "refresh" },
    { label: "Repeat customer rate", value: formatPercent(overview.repeat_customer_rate), note: "Among customers with delivered orders", icon: "chart" },
    { label: "Delivered GMV", value: formatCurrency(overview.delivered_gmv), note: "Delivered product value · not profit", icon: "credit" },
    { label: "Avg. spend / active customer", value: formatCurrency(overview.avg_delivered_spend_per_customer), note: "Average delivered product value", icon: "chart" },
    { label: "Avg. orders / active customer", value: formatNumber(overview.avg_delivered_orders_per_active_customer, 2), note: "Delivered orders per active customer", icon: "box" },
  ];
  const segmentColumns = [
    { key: "customer_segment", label: "RFM segment", render: (value) => <span className="table-primary">{value}</span> },
    { key: "total_customers", label: "Customers", align: "right", format: formatNumber },
    { key: "customer_percentage", label: "Customer share", align: "right", format: formatPercent },
    { key: "delivered_gmv", label: "Delivered GMV", align: "right", format: formatCurrency },
    { key: "gmv_percentage", label: "GMV share", align: "right", format: formatPercent },
    { key: "avg_recency_days", label: "Avg. recency", align: "right", format: formatDays },
    { key: "avg_frequency", label: "Avg. frequency", align: "right", format: (value) => formatNumber(value, 2) },
    { key: "avg_monetary", label: "Avg. monetary", align: "right", format: formatCurrency },
  ];
  const frequencyColumns = [
    { key: "frequency_segment", label: "Frequency segment", render: (value) => <span className="table-primary">{value}</span> },
    { key: "total_customers", label: "Customers", align: "right", format: formatNumber },
    { key: "customer_percentage", label: "Customer share", align: "right", format: formatPercent },
    { key: "avg_total_orders", label: "Avg. total orders", align: "right", format: (value) => formatNumber(value, 2) },
    { key: "avg_delivered_spend", label: "Avg. delivered spend", align: "right", format: formatCurrency },
  ];
  const rfmColumns = [
    { key: "rfm_segment", label: "RFM score group", render: (value) => <span className="table-primary">{value}</span> },
    { key: "total_customers", label: "Customers", align: "right", format: formatNumber },
    { key: "customer_percentage", label: "Customer share", align: "right", format: formatPercent },
    { key: "avg_recency_days", label: "Avg. recency", align: "right", format: formatDays },
    { key: "avg_frequency", label: "Avg. frequency", align: "right", format: (value) => formatNumber(value, 2) },
    { key: "avg_monetary", label: "Avg. monetary", align: "right", format: formatCurrency },
    { key: "avg_rfm_score", label: "Avg. RFM score", align: "right", format: (value) => formatNumber(value, 2) },
  ];
  return <>
    <PageHeading title="Customer intelligence" description="Understand purchase frequency and RFM segments without overstating customer value." />
    <MetricGrid items={metrics} loading={loading} />
    <div className="content-grid">
      <Panel title="Purchase frequency" subtitle="Customer counts by observed frequency segment">
        {loading ? <Skeleton rows={4} /> : <DonutChart data={data.frequency ?? []} labelKey="frequency_segment" valueKey="total_customers" formatter={formatNumber} />}
      </Panel>
      <Panel title="Customer frequency segments" subtitle="Order frequency and average delivered spend">
        {loading ? <Skeleton rows={4} /> : <BarChart data={data.frequency ?? []} labelKey="frequency_segment" valueKey="avg_delivered_spend" formatter={formatCurrency} />}
      </Panel>
      <Panel title="Purchase frequency detail" subtitle="Customer share and average order count" className="span-2">
        {loading ? <Skeleton rows={4} /> : <DataTable rows={data.frequency ?? []} columns={frequencyColumns} rowKey="frequency_segment" />}
      </Panel>
      <Panel title="RFM business segments" subtitle="Customer count by business-oriented RFM segment" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.segments ?? []} columns={segmentColumns} rowKey="customer_segment" />}
      </Panel>
      <Panel title="RFM score distribution" subtitle="Customer counts by score group" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.rfm ?? []} columns={rfmColumns} rowKey="rfm_segment" />}
      </Panel>
      <Panel title="RFM at a glance" subtitle="How to interpret this segmentation">
        <div className="definition-list">
          <div><strong>Recency</strong><span>Days since a customer's most recent delivered order. Lower is more recent.</span></div>
          <div><strong>Frequency</strong><span>Delivered order count for the customer identity.</span></div>
          <div><strong>Monetary</strong><span>Delivered product value associated with the customer; not profit.</span></div>
        </div>
      </Panel>
      <Panel title="Customer activity" subtitle="Aggregate purchase behavior">
        {loading ? <Skeleton rows={4} /> : <div className="activity-stats">
          <div><span>Total orders</span><strong>{formatNumber(overview.total_orders)}</strong></div>
          <div><span>Delivered orders</span><strong>{formatNumber(overview.total_delivered_orders)}</strong></div>
          <div><span>Canceled orders</span><strong>{formatNumber(overview.total_canceled_orders)}</strong></div>
          <div><span>Average customer AOV</span><strong>{formatCurrency(overview.avg_customer_aov)}</strong></div>
        </div>}
      </Panel>
    </div>
  </>;
}

export default Customers;
