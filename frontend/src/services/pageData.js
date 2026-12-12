import { fetchJson } from "./api.js";

const withQuery = (path, params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  return `${path}${query.size ? `?${query}` : ""}`;
};

const definitions = {
  overview: () => ({
    kpis: "/api/analytics/marketplace/kpis",
    trends: "/api/analytics/marketplace/trends",
    cancellations: "/api/analytics/marketplace/cancellations",
    customers: "/api/analytics/customers/overview",
    categories: "/api/analytics/products/categories/contribution",
    payments: "/api/analytics/payments/methods",
  }),
  marketplace: () => ({
    kpis: "/api/analytics/marketplace/kpis",
    trends: "/api/analytics/marketplace/trends",
    cancellations: "/api/analytics/marketplace/cancellations",
  }),
  customers: () => ({
    overview: "/api/analytics/customers/overview",
    frequency: "/api/analytics/customers/frequency",
    segments: "/api/analytics/customers/segments",
    rfm: "/api/analytics/customers/rfm",
  }),
  products: (params) => ({
    overview: "/api/analytics/products/overview",
    top: withQuery("/api/analytics/products/top", { metric: params.rankingMetric, limit: 10 }),
    categories: "/api/analytics/products/categories/performance",
    contribution: "/api/analytics/products/categories/contribution",
    prices: "/api/analytics/products/price-distribution",
    summary: "/api/analytics/products/performance-summary",
  }),
  sellers: (params) => ({
    overview: "/api/analytics/sellers/overview",
    top: withQuery("/api/analytics/sellers/top", { metric: params.rankingMetric, limit: 10 }),
    delivery: withQuery("/api/analytics/sellers/delivery-performance", { limit: 20 }),
    contribution: withQuery("/api/analytics/sellers/contribution", { limit: 20 }),
    summary: "/api/analytics/sellers/performance-summary",
  }),
  reviews: (params) => ({
    overview: "/api/analytics/reviews/overview",
    distribution: "/api/analytics/reviews/distribution",
    sentiment: "/api/analytics/reviews/sentiment",
    delivery: "/api/analytics/reviews/delivery-relationship",
    trends: withQuery("/api/analytics/reviews/trends", params.dateRange),
    summary: "/api/analytics/reviews/summary",
  }),
  payments: () => ({
    overview: "/api/analytics/payments/overview",
    methods: "/api/analytics/payments/methods",
    installments: "/api/analytics/payments/installments",
    values: "/api/analytics/payments/value-distribution",
    anomalies: "/api/analytics/payments/anomalies",
    summary: "/api/analytics/payments/summary",
  }),
};

export async function loadPageData(page, params = {}, signal) {
  const definition = definitions[page];
  if (!definition) return { data: {}, errors: [] };
  const paths = definition(params);
  const entries = Object.entries(paths);
  const results = await Promise.all(entries.map(async ([key, path]) => {
    try {
      const supportsDateRange = page === "marketplace"
        || (page === "overview" && ["kpis", "trends", "cancellations"].includes(key));
      const resolved = supportsDateRange
        ? withQuery(path, params.dateRange)
        : path;
      return [key, await fetchJson(resolved, { signal }), null];
    } catch (error) {
      return [key, undefined, `${key}: ${error instanceof Error ? error.message : "Request failed."}`];
    }
  }));
  return {
    data: Object.fromEntries(results.filter(([, value]) => value !== undefined).map(([key, value]) => [key, value])),
    errors: results.map(([, , error]) => error).filter(Boolean),
  };
}
