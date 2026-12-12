import { useEffect, useMemo, useState } from "react";
import { fetchJson } from "./services/api.js";
import { loadPageData } from "./services/pageData.js";
import { formatDateTime } from "./utils/format.js";
import { Icon } from "./components/Icon.jsx";
import { ErrorNotice } from "./components/ui.jsx";
import Overview from "./pages/Overview.jsx";
import Marketplace from "./pages/Marketplace.jsx";
import Customers from "./pages/Customers.jsx";
import Products from "./pages/Products.jsx";
import Sellers from "./pages/Sellers.jsx";
import Reviews from "./pages/Reviews.jsx";
import Payments from "./pages/Payments.jsx";
import Investigations from "./pages/Investigations.jsx";

const navigation = [
  { id: "overview", label: "Overview", icon: "grid" },
  { id: "marketplace", label: "Marketplace", icon: "chart" },
  { id: "customers", label: "Customers", icon: "users" },
  { id: "products", label: "Products & categories", icon: "box" },
  { id: "sellers", label: "Sellers", icon: "store" },
  { id: "reviews", label: "Reviews", icon: "star" },
  { id: "payments", label: "Payments", icon: "credit" },
  { id: "investigations", label: "AI investigations", icon: "spark" },
];

const pageComponents = {
  overview: Overview,
  marketplace: Marketplace,
  customers: Customers,
  products: Products,
  sellers: Sellers,
  reviews: Reviews,
  payments: Payments,
  investigations: Investigations,
};

function getRoute() {
  const route = window.location.hash.replace(/^#\/?/, "").split("/")[0];
  return pageComponents[route] ? route : "overview";
}

function App() {
  const [page, setPage] = useState(getRoute);
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("insightops-theme") === "dark");
  const [dateRange, setDateRange] = useState({ start_date: "", end_date: "" });
  const [filterError, setFilterError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [rankingMetric, setRankingMetric] = useState("delivered_gmv");
  const [dataState, setDataState] = useState({ loading: true, data: {}, errors: [] });
  const [lastUpdated, setLastUpdated] = useState(null);
  const [health, setHealth] = useState("checking");

  const title = navigation.find((item) => item.id === page)?.label ?? "Overview";
  const activeRange = useMemo(
    () => (dateRange.start_date || dateRange.end_date ? dateRange : {}),
    [dateRange],
  );
  const requestKey = JSON.stringify([page, activeRange, rankingMetric, refreshKey]);
  const hasCurrentData = dataState.requestKey === requestKey;

  useEffect(() => {
    const handleRoute = () => setPage(getRoute());
    window.addEventListener("hashchange", handleRoute);
    if (!window.location.hash) window.location.hash = "#/overview";
    return () => window.removeEventListener("hashchange", handleRoute);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    localStorage.setItem("insightops-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    fetchJson("/health")
      .then(() => active && setHealth("online"))
      .catch(() => active && setHealth("unavailable"));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    loadPageData(page, { dateRange: activeRange, rankingMetric }, controller.signal)
      .then((result) => {
        if (!active) return;
        setDataState({ ...result, loading: false, requestKey });
        setLastUpdated(new Date());
      })
      .catch((error) => {
        if (!active) return;
        setDataState({
          loading: false,
          data: {},
          requestKey,
          errors: [error instanceof Error ? error.message : "Unable to load analytics."],
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [activeRange, page, rankingMetric, requestKey]);

  const updateDate = (key, value) => {
    const next = { ...dateRange, [key]: value };
    if (next.start_date && next.end_date && next.start_date > next.end_date) {
      setFilterError("Start date must be on or before end date.");
      return;
    }
    setFilterError("");
    setDateRange(next);
  };

  const Page = pageComponents[page];

  return (
    <div className={`app-shell${collapsed ? " sidebar-collapsed" : ""}`}>
      <aside className="sidebar">
        <a className="brand" href="#/overview" aria-label="InsightOps AI overview">
          <span className="brand-mark"><Icon name="spark" size={19} /></span>
          <span className="brand-copy"><strong>InsightOps</strong><small>DECISION INTELLIGENCE</small></span>
        </a>
        <div className="workspace-switcher">
          <span className="workspace-avatar">O</span>
          <span className="workspace-copy"><strong>Olist workspace</strong><small>Brazil · E-commerce</small></span>
          <Icon name="chevron" size={15} />
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <a
              key={item.id}
              href={`#/${item.id}`}
              className={`nav-link${page === item.id ? " active" : ""}`}
              aria-current={page === item.id ? "page" : undefined}
              title={collapsed ? item.label : undefined}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.id === "investigations" && <span className="nav-new">AI</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-status">
          <span className={`status-dot ${health}`} />
          <span>{health === "online" ? "API connected" : health === "checking" ? "Checking API" : "API unavailable"}</span>
        </div>
        <div className="sidebar-footer">
          <span className="profile-avatar">IO</span>
          <span className="profile-copy"><strong>Analytics workspace</strong><small>Workspace profile</small></span>
          <button className="icon-button subtle" onClick={() => setDarkMode((value) => !value)} aria-label={`Switch to ${darkMode ? "light" : "dark"} theme`} title="Toggle theme">
            <Icon name={darkMode ? "sun" : "moon"} size={17} />
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button sidebar-toggle" onClick={() => setCollapsed((value) => !value)} aria-label="Toggle sidebar">
              <Icon name="menu" size={18} />
            </button>
            <div className="breadcrumbs"><span>InsightOps</span><Icon name="chevron" size={13} /><strong>{title}</strong></div>
          </div>
          <div className="topbar-actions">
            {(page === "marketplace" || page === "reviews") && (
              <div className="date-filter">
                <label className="sr-only" htmlFor="start-date">Start date</label>
                <input id="start-date" type="date" value={dateRange.start_date} onChange={(event) => updateDate("start_date", event.target.value)} />
                <span>to</span>
                <label className="sr-only" htmlFor="end-date">End date</label>
                <input id="end-date" type="date" value={dateRange.end_date} onChange={(event) => updateDate("end_date", event.target.value)} />
                {(dateRange.start_date || dateRange.end_date) && <button className="text-button" onClick={() => { setDateRange({ start_date: "", end_date: "" }); setFilterError(""); }}>Reset</button>}
              </div>
            )}
            <span className="updated-at">{lastUpdated ? `Updated ${formatDateTime(lastUpdated)}` : "Waiting for data"}</span>
            <button className="icon-button theme-toggle" onClick={() => setDarkMode((value) => !value)} aria-label={`Switch to ${darkMode ? "light" : "dark"} theme`} title="Toggle theme">
              <Icon name={darkMode ? "sun" : "moon"} size={17} />
            </button>
            <button className="button button-secondary refresh-button" onClick={() => setRefreshKey((value) => value + 1)} disabled={!hasCurrentData}>
              <Icon name="refresh" size={15} /><span>Refresh</span>
            </button>
          </div>
        </header>
        {filterError && <div className="filter-error" role="alert">{filterError}</div>}
        <main className="page-content">
          {hasCurrentData && dataState.errors.length > 0 && (
            <ErrorNotice
              title="Some data could not be loaded"
              message={dataState.errors.join(" ")}
              onRetry={() => setRefreshKey((value) => value + 1)}
              compact
            />
          )}
          <Page
            data={hasCurrentData ? dataState.data : {}}
            loading={!hasCurrentData}
            onRetry={() => setRefreshKey((value) => value + 1)}
            rankingMetric={rankingMetric}
            onRankingMetricChange={setRankingMetric}
            onAnalyze={async (query) => fetchJson("/api/analyze", { method: "POST", body: JSON.stringify({ query }) })}
          />
        </main>
        <footer className="app-footer">
          <span>InsightOps AI <span className="footer-separator">·</span> Olist marketplace analytics</span>
          <span>Metrics reflect the grain and definitions of the connected API</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
