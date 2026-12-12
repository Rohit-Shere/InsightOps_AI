import { BarChart, ComparisonBarChart, DonutChart, MetricGrid, PageHeading, Panel, Skeleton } from "../components/ui.jsx";
import { formatCurrency, formatDays, formatNumber, formatPercent } from "../utils/format.js";

function Marketplace({ data, loading }) {
  const kpis = data.kpis ?? {};
  const trends = Array.isArray(data.trends) ? data.trends : [];
  const statusData = [
    { status: "Delivered", count: kpis.delivered_orders },
    { status: "Canceled", count: kpis.canceled_orders },
    { status: "Other", count: Math.max(0, (Number(kpis.total_orders) || 0) - (Number(kpis.delivered_orders) || 0) - (Number(kpis.canceled_orders) || 0)) },
  ].filter((row) => Number(row.count) > 0);
  const metrics = [
    { label: "Marketplace orders", value: formatNumber(kpis.total_orders), note: "Orders by purchase date", icon: "box" },
    { label: "Delivered", value: formatNumber(kpis.delivered_orders), note: "Delivered marketplace orders", icon: "check", tone: "green" },
    { label: "Canceled", value: formatNumber(kpis.canceled_orders), note: `${formatPercent(kpis.cancellation_rate)} of total orders`, icon: "arrow", tone: "amber" },
    { label: "Unique customers", value: formatNumber(kpis.unique_customers), note: "Distinct customer identities", icon: "users" },
    { label: "Delivered GMV", value: formatCurrency(kpis.delivered_gmv), note: "Product value, not profit", icon: "chart" },
    { label: "Delivered AOV", value: formatCurrency(kpis.delivered_aov), note: "Delivered GMV / delivered orders", icon: "credit" },
    { label: "Late delivery rate", value: formatPercent(kpis.late_delivery_rate), note: `${formatNumber(kpis.late_orders)} of ${formatNumber(kpis.eligible_delivered_orders)} eligible`, icon: "arrow", tone: "amber" },
    { label: "Average delivery time", value: formatDays(kpis.avg_delivery_days), note: "Delivered orders only", icon: "refresh" },
  ];
  return <>
    <PageHeading title="Marketplace analytics" description="Order flow, delivered value, cancellations, and delivery performance. Date filters use purchase date." />
    <MetricGrid items={metrics} loading={loading} />
    <div className="content-grid">
      <Panel title="Order volume by month" subtitle="Total, delivered, and canceled orders" className="span-2">
        {loading ? <Skeleton rows={5} /> : <div className="chart-duo">
          <div className="chart-subsection"><div className="chart-subtitle">Monthly orders</div><BarChart data={trends.slice(-9)} labelKey="month" valueKey="total_orders" formatter={formatNumber} /></div>
          <div className="chart-subsection"><div className="chart-subtitle">Delivered vs canceled · recent months</div><ComparisonBarChart data={trends.slice(-7)} labelKey="month" formatter={formatNumber} series={[{ key: "delivered_orders", label: "Delivered", color: "blue" }, { key: "canceled_orders", label: "Canceled", color: "red" }]} /></div>
        </div>}
      </Panel>
      <Panel title="Order status mix" subtitle="Selected date range">
        {loading ? <Skeleton rows={4} /> : <DonutChart data={statusData} labelKey="status" valueKey="count" formatter={formatNumber} />}
      </Panel>
      <Panel title="Delivered GMV trend" subtitle="BRL · monthly purchase-date cohorts" className="span-2">
        {loading ? <Skeleton rows={4} /> : <BarChart data={trends} labelKey="month" valueKey="delivered_gmv" formatter={formatCurrency} />}
        <div className="definition-note">Delivered GMV is delivered product value; it is not profit or accounting revenue.</div>
      </Panel>
      <Panel title="Average order value" subtitle="Delivered GMV per delivered order">
        {loading ? <Skeleton rows={4} /> : <BarChart data={trends.slice(-8)} labelKey="month" valueKey="delivered_aov" formatter={formatCurrency} color="green" />}
      </Panel>
      <Panel title="Cancellation trend" subtitle="Cancelled orders and cancellation rate by purchase month">
        {loading ? <Skeleton rows={4} /> : <div className="chart-duo">
          <div className="chart-subsection"><div className="chart-subtitle">Cancellation rate</div><BarChart data={data.cancellations ?? []} labelKey="month" valueKey="cancellation_rate" formatter={formatPercent} color="amber" /></div>
          <div className="chart-subsection"><div className="chart-subtitle">Canceled orders</div><BarChart data={data.cancellations ?? []} labelKey="month" valueKey="canceled_orders" formatter={formatNumber} color="amber" /></div>
        </div>}
        <div className="definition-note">Late delivery metrics include only delivered orders with a known delivery flag.</div>
      </Panel>
      <Panel title="Delivery performance trend" subtitle="Average delivery duration by purchase month">
        {loading ? <Skeleton rows={4} /> : <BarChart data={trends} labelKey="month" valueKey="avg_delivery_days" formatter={formatDays} color="violet" />}
      </Panel>
    </div>
  </>;
}

export default Marketplace;
