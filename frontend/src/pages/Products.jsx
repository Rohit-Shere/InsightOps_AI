import { BarChart, DataTable, MetricGrid, PageHeading, Panel, Skeleton } from "../components/ui.jsx";
import { formatCurrency, formatNumber, formatPercent } from "../utils/format.js";

const productMetrics = [
  ["delivered_gmv", "Delivered GMV"],
  ["delivered_items", "Delivered items"],
  ["total_items_sold", "Items sold"],
  ["total_orders", "Order combinations"],
  ["avg_selling_price", "Avg. selling price"],
  ["unique_customers", "Unique customers"],
];

function Products({ data, loading, rankingMetric, onRankingMetricChange }) {
  const overview = data.overview ?? {};
  const metrics = [
    { label: "Products", value: formatNumber(overview.total_products), note: "Catalog product records", icon: "box" },
    { label: "Products with deliveries", value: formatNumber(overview.products_with_deliveries), note: "At least one delivered item", icon: "check", tone: "green" },
    { label: "Delivered items", value: formatNumber(overview.delivered_items), note: "Item-level measure", icon: "chart" },
    { label: "Delivered GMV", value: formatCurrency(overview.delivered_gmv), note: "Delivered product value · not profit", icon: "credit" },
    { label: "Avg. delivered item price", value: formatCurrency(overview.avg_delivered_item_price), note: "Weighted by delivered items", icon: "chart" },
    { label: "Product-order combinations", value: formatNumber(overview.product_order_combinations), note: "Not distinct marketplace orders", icon: "box", tone: "amber" },
  ];
  const categories = data.categories ?? [];
  const productColumns = [
    { key: "product_id", label: "Product ID", render: (value) => <span className="mono">{value ?? "—"}</span> },
    { key: "product_category", label: "Category" },
    { key: "delivered_gmv", label: "Delivered GMV", align: "right", format: formatCurrency },
    { key: "delivered_items", label: "Delivered items", align: "right", format: formatNumber },
    { key: "total_items_sold", label: "Items sold", align: "right", format: formatNumber },
    { key: "total_orders", label: "Order combinations", align: "right", format: formatNumber },
    { key: "unique_customers", label: "Customers", align: "right", format: formatNumber },
    { key: "avg_selling_price", label: "Avg. price", align: "right", format: formatCurrency },
  ];
  const categoryColumns = [
    { key: "product_category", label: "Category", render: (value) => <span className="table-primary">{value}</span> },
    { key: "total_products", label: "Products", align: "right", format: formatNumber },
    { key: "delivered_items", label: "Delivered items", align: "right", format: formatNumber },
    { key: "delivered_gmv", label: "Delivered GMV", align: "right", format: formatCurrency },
    { key: "delivered_item_share_of_sold", label: "Delivered / sold", align: "right", format: formatPercent },
    { key: "avg_delivered_item_price", label: "Avg. item price", align: "right", format: formatCurrency },
  ];
  return <>
    <PageHeading title="Product intelligence" description="Compare products and categories by delivered marketplace value, item volume, and price." />
    <MetricGrid items={metrics} loading={loading} />
    <div className="content-grid">
      <Panel title="Category contribution" subtitle="Delivered GMV by product category">
        {loading ? <Skeleton rows={5} /> : <BarChart data={data.contribution ?? []} labelKey="product_category" valueKey="delivered_gmv" formatter={formatCurrency} />}
      </Panel>
      <Panel title="Category delivered item share" subtitle="Number of delivered items by category">
        {loading ? <Skeleton rows={5} /> : <BarChart data={categories.slice(0, 8)} labelKey="product_category" valueKey="delivered_items" formatter={formatNumber} color="green" />}
      </Panel>
      <Panel title="Top products" subtitle="Ranked using the selected API metric" className="span-2" action={<label className="inline-select">Rank by<select value={rankingMetric} onChange={(event) => onRankingMetricChange(event.target.value)}>{productMetrics.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>}>
        {loading ? <Skeleton rows={5} /> : <DataTable rows={data.top ?? []} columns={productColumns} rowKey="product_id" />}
        <div className="definition-note">Product-order combinations are not necessarily unique marketplace orders. Product counts and item counts are additive; customer counts are not.</div>
      </Panel>
      <Panel title="Product price distribution" subtitle="Products grouped by their average selling price">
        {loading ? <Skeleton rows={5} /> : <BarChart data={data.prices ?? []} labelKey="price_band" valueKey="total_products" formatter={formatNumber} color="violet" />}
        <div className="definition-note">Bands describe product-level average prices, not transaction prices.</div>
      </Panel>
      <Panel title="Category performance" subtitle="Product and item-level measures" className="span-2">
        {loading ? <Skeleton rows={5} /> : <DataTable rows={categories} columns={categoryColumns} rowKey="product_category" />}
      </Panel>
      <Panel title="Top category" subtitle="From the product performance summary">
        {loading ? <Skeleton rows={3} /> : <div className="summary-feature"><span className="summary-kicker">HIGHEST DELIVERED GMV</span><strong>{data.summary?.top_category ?? "—"}</strong><span>{formatCurrency(data.summary?.top_category_gmv)}</span><p>Category-level delivered product value. This does not represent profit.</p></div>}
      </Panel>
      <Panel title="Top product" subtitle="From the product performance summary">
        {loading ? <Skeleton rows={3} /> : <div className="summary-feature"><span className="summary-kicker">HIGHEST DELIVERED GMV</span><strong className="mono">{data.summary?.top_product_id ?? "—"}</strong><span>{formatCurrency(data.summary?.top_product_gmv)}</span><p>Category: {data.summary?.top_product_category ?? "Not returned"}. Delivered product value is not profit.</p></div>}
      </Panel>
    </div>
  </>;
}

export default Products;
