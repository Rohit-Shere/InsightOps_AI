import { BarChart, DonutChart, Insight, LineChart, MetricGrid, PageHeading, Panel, Skeleton } from "../components/ui.jsx";
import { formatCurrency, formatDays, formatNumber, formatPercent, numberValue } from "../utils/format.js";

function Overview({ data, loading }) {
  const kpis = data.kpis ?? {};
  const trends = Array.isArray(data.trends) ? data.trends : [];
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const payments = Array.isArray(data.payments) ? data.payments : [];
  const paymentTotal = payments.reduce((sum, item) => sum + (numberValue(item.total_payment_value) ?? 0), 0);
  const categoryLeader = categories[0];
  const paymentLeader = payments[0];
  const statusData = [
    { status: "Delivered", count: kpis.delivered_orders },
    { status: "Canceled", count: kpis.canceled_orders },
    { status: "Other", count: Math.max(0, (numberValue(kpis.total_orders) ?? 0) - (numberValue(kpis.delivered_orders) ?? 0) - (numberValue(kpis.canceled_orders) ?? 0)) },
  ].filter((item) => numberValue(item.count) > 0);
  const metricItems = [
    { label: "Total orders", value: formatNumber(kpis.total_orders), note: "Orders in the selected purchase-date range", icon: "box" },
    { label: "Delivered orders", value: formatNumber(kpis.delivered_orders), note: "Orders with delivered status", icon: "check", tone: "green" },
    { label: "Canceled orders", value: formatNumber(kpis.canceled_orders), note: `${formatPercent(kpis.cancellation_rate)} of all orders`, icon: "arrow", tone: "amber" },
    { label: "Unique customers", value: formatNumber(kpis.unique_customers), note: "Distinct customer identities", icon: "users" },
    { label: "Delivered GMV", value: formatCurrency(kpis.delivered_gmv), note: "Delivered product value · not profit", icon: "chart", tone: "blue" },
    { label: "Delivered AOV", value: formatCurrency(kpis.delivered_aov), note: "Delivered GMV per delivered order", icon: "credit" },
    { label: "Late delivery rate", value: formatPercent(kpis.late_delivery_rate), note: `${formatNumber(kpis.late_orders)} late of ${formatNumber(kpis.eligible_delivered_orders)} eligible`, icon: "arrow", tone: "amber" },
    { label: "Average delivery", value: formatDays(kpis.avg_delivery_days), note: "Average for delivered orders", icon: "refresh" },
  ];

  return (
    <>
      <PageHeading title="Business overview" description="A clear read on marketplace health, customer activity, and operational performance." />
      <MetricGrid items={metricItems} loading={loading} />
      <div className="content-grid overview-primary">
        <Panel title="Marketplace performance" subtitle="Monthly order volume and delivered GMV by purchase month" className="span-2">
          {loading ? <Skeleton rows={5} /> : <div className="chart-duo">
            <div className="chart-subsection"><div className="chart-subtitle">Delivered GMV <span>BRL</span></div><LineChart data={trends} labelKey="month" valueKey="delivered_gmv" formatter={formatCurrency} /></div>
            <div className="chart-subsection"><div className="chart-subtitle">Order volume <span>Orders</span></div><BarChart data={trends.slice(-7)} labelKey="month" valueKey="total_orders" formatter={formatNumber} /></div>
          </div>}
        </Panel>
        <Panel title="Order status" subtitle="Share of orders in the selected period">
          {loading ? <Skeleton rows={4} /> : <DonutChart data={statusData} labelKey="status" valueKey="count" formatter={formatNumber} />}
          <div className="definition-note">Status counts reflect marketplace orders, not item or payment records.</div>
        </Panel>
      </div>
      <div className="content-grid overview-secondary">
        <Panel title="Business highlights" subtitle="Descriptive observations from the latest API response" className="span-2">
          {loading ? <Skeleton rows={3} /> : <div className="insight-grid">
            <Insight label="DELIVERY" tone="blue">
              {numberValue(kpis.late_delivery_rate) === null
                ? "Delivery rate is not available in the current response."
                : `${formatPercent(kpis.late_delivery_rate)} of eligible delivered orders were marked late; the average delivery duration was ${formatDays(kpis.avg_delivery_days)}.`}
            </Insight>
            <Insight label="CANCELLATIONS" tone="amber">
              {numberValue(kpis.cancellation_rate) === null
                ? "Cancellation rate is not available in the current response."
                : `The observed cancellation rate is ${formatPercent(kpis.cancellation_rate)} (${formatNumber(kpis.canceled_orders)} of ${formatNumber(kpis.total_orders)} marketplace orders).`}
            </Insight>
            <Insight label="CATEGORY LEADER" tone="green">
              {categoryLeader
                ? `${categoryLeader.product_category} leads categories by delivered GMV at ${formatCurrency(categoryLeader.delivered_gmv)} (${formatPercent(categoryLeader.gmv_percentage)} of category contribution).`
                : "Category contribution data is not available."}
            </Insight>
            <Insight label="PAYMENT METHOD" tone="violet">
              {paymentLeader
                ? `${paymentLeader.payment_type} has the largest recorded payment value share (${formatPercent(paymentLeader.payment_value_percentage)}). Payment records are not orders.`
                : "Payment method data is not available."}
            </Insight>
            <Insight label="CUSTOMER ACTIVITY" tone="violet">
              {data.customers
                ? `${formatNumber(data.customers.repeat_customers)} customers made at least two delivered purchases; repeat customer rate is ${formatPercent(data.customers.repeat_customer_rate)} among customers with delivered orders.`
                : "Customer repeat-purchase metrics are not available."}
            </Insight>
          </div>}
          <div className="definition-note">These are descriptive observations; they are not statistically tested findings. {paymentTotal ? `Recorded payment value in this distribution: ${formatCurrency(paymentTotal)}.` : ""}</div>
        </Panel>
        <Panel title="Cancellation trend" subtitle="Monthly canceled order share">
          {loading ? <Skeleton rows={4} /> : <LineChart data={data.cancellations ?? []} labelKey="month" valueKey="cancellation_rate" formatter={formatPercent} />}
          <div className="definition-note">Monthly groups follow purchase-month granularity; recent final months may be incomplete.</div>
        </Panel>
      </div>
      <div className="content-grid">
        <Panel title="Top categories" subtitle="Ranked by delivered GMV">
          {loading ? <Skeleton rows={4} /> : <BarChart data={categories.slice(0, 6)} labelKey="product_category" valueKey="delivered_gmv" formatter={formatCurrency} />}
        </Panel>
        <Panel title="Payment method mix" subtitle="Recorded payment value by method">
          {loading ? <Skeleton rows={4} /> : <DonutChart data={payments} labelKey="payment_type" valueKey="total_payment_value" formatter={formatCurrency} />}
        </Panel>
      </div>
    </>
  );
}

export default Overview;
