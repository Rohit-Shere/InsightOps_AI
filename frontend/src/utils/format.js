export const numberValue = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const formatNumber = (value, digits = 0) => {
  const number = numberValue(value);
  return number === null ? "—" : new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(number);
};

export const formatCurrency = (value, digits = 0) => {
  const number = numberValue(value);
  return number === null ? "—" : new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", maximumFractionDigits: digits,
  }).format(number);
};

export const formatPercent = (value, digits = 1) => {
  const number = numberValue(value);
  return number === null ? "—" : `${formatNumber(number, digits)}%`;
};

export const formatDays = (value) => {
  const number = numberValue(value);
  return number === null ? "—" : `${formatNumber(number, 1)} days`;
};

export const formatDateTime = (date) => new Intl.DateTimeFormat(undefined, {
  hour: "numeric", minute: "2-digit",
}).format(date);

export const labelize = (value) => String(value ?? "Unknown")
  .replaceAll("_", " ")
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const monthLabel = (value) => {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : new Intl.DateTimeFormat("en", { month: "short", year: "2-digit", timeZone: "UTC" }).format(date);
};
