# InsightOps AI frontend

The frontend is a React 19 + Vite application styled with Tailwind CSS and a small shared CSS design system. It consumes the existing FastAPI analytics APIs; it does not contain dashboard mock data.

## Run locally

1. Start the FastAPI service from `backend/`:

   ```powershell
   uvicorn app.main:app --reload
   ```

2. From `frontend/`, install dependencies if needed and start Vite:

   ```powershell
   npm install
   npm run dev
   ```

3. Open the local URL printed by Vite. In development, Vite proxies `/api` and `/health` to `http://localhost:8000`, avoiding a browser cross-origin request.

To proxy a different local backend, create `frontend/.env.local`:

```env
VITE_API_PROXY_TARGET=http://localhost:8000
```

For a deployed frontend, set `VITE_API_BASE_URL` to the backend origin at build time or serve both through a same-origin reverse proxy. Cross-origin deployments must allow the frontend's origin via backend CORS configuration. No database credentials or private API keys belong in this frontend.

## Included workspaces

- Business overview with live marketplace KPIs, purchase-month trends, and descriptive highlights derived from returned category/payment data.
- Marketplace, customer/RFM, product/category, seller, review, and payment analytics.
- AI investigations connected to `POST /api/analyze`, including returned execution status, completed agents, validation status, and a structured report.
- Shared API client, request errors, partial-data notices, loading/empty states, responsive navigation, date filters where supported, table search/sort/pagination, and light/dark theme preference.

Endpoint paths and metric definitions follow [`../docs/api_documentation.md`](../docs/api_documentation.md). Marketplace date filters use purchase dates; review trend filters use review creation dates. Other analytics endpoints do not currently expose date filters.

## Data interpretation and limitations

- No sample business values or analytical findings are substituted when APIs fail.
- Delivered GMV is delivered product value, not profit.
- Seller and product metrics retain their API grain; seller associations and product-order combinations are not necessarily unique marketplace orders.
- Payment records are not orders, and recorded payment value is not delivered GMV.
- Review sentiment is rating-based. Delivery-rating relationships are observational.
- Investigation report fields are displayed from the backend response; the frontend does not generate evidence or claim live agent progress.

## Validation

```powershell
npm run lint
npm run build
```
