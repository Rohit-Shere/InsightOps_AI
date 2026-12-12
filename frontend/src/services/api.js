const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

export async function fetchJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const error = await response.json();
      detail = typeof error.detail === "string" ? error.detail : detail;
    } catch {
      // The response body may not be JSON; preserve the HTTP status message.
    }
    throw new Error(detail);
  }
  return response.json();
}

export { API_BASE_URL };
