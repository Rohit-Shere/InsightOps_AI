import { DataTable, MetricGrid, PageHeading, Panel, Skeleton, BarChart } from "../components/ui.jsx";
import { formatCurrency, formatNumber, formatPercent } from "../utils/format.js";

const sellerMetrics = [
  ["delivered_gmv", "Delivered GMV"],
  ["delivered_orders", "Delivered order associations"],
  ["delivered_items", "Delivered items"],
  ["total_items_sold", "Items sold"],
  ["total_orders", "Order associations"],
  ["unique_customers", "Customer relationships"],
  ["avg_selling_price", "Avg. selling price"],
];

function Sellers({ data, loading, rankingMetric, onRankingMetricChange }) {
  const overview = data.overview ?? {};
  const summary = data.summary ?? {};
  const metrics = [
    { label: "Sellers", value: formatNumber(overview.total_sellers), note: "Seller records in performance view", icon: "store" },
    { label: "Delivered GMV", value: formatCurrency(overview.delivered_gmv), note: "Seller-associated product value", icon: "chart" },
    { label: "Delivered item count", value: formatNumber(overview.delivered_items), note: "Seller-associated items", icon: "box" },
    { label: "Order associations", value: formatNumber(overview.seller_order_associations), note: "Can exceed distinct marketplace orders", icon: "credit", tone: "amber" },
    { label: "Late delivery rate", value: formatPercent(summary.late_delivery_rate), note: "Eligible seller-order associations", icon: "arrow" },
    { label: "Top 10 GMV share", value: formatPercent(summary.top_10_sellers_gmv_percentage), note: "Share of seller-associated delivered GMV", icon: "chart", tone: "violet" },
  ];
  const topColumns = [
    { key: "seller_id", label: "Seller ID", render: (value) => <span className="mono">{value ?? "—"}</span> },
    { key: "delivered_gmv", label: "Delivered GMV", align: "right", format: formatCurrency },
    { key: "delivered_orders", label: "Delivered orders", align: "right", format: formatNumber },
    { key: "delivered_items", label: "Delivered items", align: "right", format: formatNumber },
    { key: "total_orders", label: "Order associations", align: "right", format: formatNumber },
    { key: "total_items_sold", label: "Items sold", align: "right", format: formatNumber },
    { key: "unique_customers", label: "Customer relationships", align: "right", format: formatNumber },
    { key: "avg_selling_price", label: "Avg. selling price", align: "right", format: formatCurrency },
    { key: "late_orders", label: "Late associations", align: "right", format: formatNumber },
  ];
  const contributionColumns = [
    { key: "seller_id", label: "Seller ID", render: (value) => <span className="mono">{value ?? "—"}</span> },
    { key: "delivered_gmv", label: "Delivered GMV", align: "right", format: formatCurrency },
    { key: "gmv_percentage", label: "GMV share", align: "right", format: formatPercent },
    { key: "cumulative_gmv_percentage", label: "Cumulative share", align: "right", format: formatPercent },
  ];
  const deliveryColumns = [
    { key: "seller_id", label: "Seller ID", render: (value) => <span className="mono">{value ?? "—"}</span> },
    { key: "delivered_orders", label: "Delivered associations", align: "right", format: formatNumber },
    { key: "eligible_delivered_orders", label: "Eligible associations", align: "right", format: formatNumber },
    { key: "late_orders", label: "Late associations", align: "right", format: formatNumber },
    { key: "late_delivery_rate", label: "Late rate", align: "right", format: formatPercent },
    { key: "on_time_delivery_rate", label: "On-time rate", align: "right", format: formatPercent },
  ];
  return <>
    <PageHeading title="Seller performance" description="Explore seller-associated delivered value, contribution concentration, and delivery outcomes." />
    <MetricGrid items={metrics} loading={loading} />
    <div className="content-grid">
      <Panel title="Top sellers" subtitle="Ranked by the selected backend metric" className="span-2" action={<label className="inline-select">Rank by<select value={rankingMetric} onChange={(event) => onRankingMetricChange(event.target.value)}>{sellerMetrics.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>}>
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.top ?? []} columns={topColumns} rowKey="seller_id" />}
      </Panel>
      <Panel title="Seller GMV contribution" subtitle="Cumulative delivered GMV share for ranked sellers">
        {loading ? <Skeleton rows={5} /> : <BarChart data={data.contribution ?? []} labelKey="seller_id" valueKey="cumulative_gmv_percentage" formatter={formatPercent} color="violet" />}
      </Panel>
      <Panel title="Seller contribution detail" subtitle="Delivered value and contribution share" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.contribution ?? []} columns={contributionColumns} rowKey="seller_id" />}
      </Panel>
      <Panel title="Delivery performance" subtitle="Sellers ranked by late delivery rate" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.delivery ?? []} columns={deliveryColumns} rowKey="seller_id" />}
        <div className="definition-note">Orders with multiple sellers may be associated with multiple sellers. These delivery associations do not establish seller responsibility for delays.</div>
      </Panel>
      <Panel title="Marketplace delivery associations" subtitle="Aggregate seller-associated performance">
        {loading ? <Skeleton rows={4} /> : <div className="activity-stats">
          <div><span>Eligible associations</span><strong>{formatNumber(overview.eligible_seller_order_associations)}</strong></div>
          <div><span>Late associations</span><strong>{formatNumber(overview.late_seller_order_associations)}</strong></div>
          <div><span>Weighted delivered item price</span><strong>{formatCurrency(overview.weighted_avg_delivered_item_price)}</strong></div>
          <div><span>Avg. seller freight value</span><strong>{formatCurrency(overview.avg_seller_freight_value)}</strong></div>
        </div>}
      </Panel>
      <Panel title="Leading seller" subtitle="Highest delivered GMV from the summary">
        {loading ? <Skeleton rows={3} /> : <div className="summary-feature"><span className="summary-kicker">TOP SELLER</span><strong className="mono">{summary.top_seller_id ?? "—"}</strong><span>{formatCurrency(summary.top_seller_gmv)}</span><p>Seller-associated GMV can include orders attributed to multiple sellers.</p></div>}
      </Panel>
    </div>
  </>;
}

export default Sellers;
