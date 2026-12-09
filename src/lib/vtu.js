// Shared helpers for the Bills & Airtime (VTU) pages.

/* ── Money ── */
export const fmtNaira = (n) => {
  const v = Number(n ?? 0);
  return `₦${v.toLocaleString("en-NG", {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

/* ── Phone numbers (same rule as the backend) ── */
export const PHONE_RE = /^0[789][01]\d{8}$/;

export function cleanPhone(value) {
  let digits = String(value ?? "").replace(/\D/g, "");
  // +234 803... or 234803... pasted in: turn into 0803...
  if (digits.startsWith("234") && digits.length > 10) {
    digits = "0" + digits.slice(3);
  }
  return digits.slice(0, 11);
}

/* ── Dates ── */
export const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-NG", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

/* ── Order status (values come from the BillOrder model) ── */
export const ORDER_STATUS = {
  successful: {
    label: "Successful",
    cls: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  },
  pending: {
    label: "Pending",
    cls: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  },
  processing: {
    label: "Processing",
    cls: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  review: {
    label: "Under review",
    cls: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  },
  failed: {
    label: "Failed",
    cls: "bg-red-500/10 text-red-500 border-red-500/20",
  },
};

export const statusMeta = (status) =>
  ORDER_STATUS[String(status || "").toLowerCase()] ?? {
    label: status || "Unknown",
    cls: "bg-muted text-muted-foreground border-border",
  };

// Only these are still moving, so only these are worth polling.
export const POLLABLE = new Set(["pending", "processing"]);
export const isPollable = (status) =>
  POLLABLE.has(String(status || "").toLowerCase());

/* ── Network brand colours + logo file names ──
   Put logo files in  public/vtu/  named:
   mtn.png  mtn-awuf.png  airtel.png  glo.png  9mobile.png
   A coloured badge is shown automatically when a file is missing. */
const BRANDS = [
  { match: /awuf/i, slug: "mtn-awuf", color: "#FFCC00", text: "#111111" },
  { match: /mtn/i, slug: "mtn", color: "#FFCC00", text: "#111111" },
  { match: /airtel/i, slug: "airtel", color: "#E4002B", text: "#FFFFFF" },
  { match: /\bglo\b/i, slug: "glo", color: "#00A651", text: "#FFFFFF" },
  { match: /9\s*mobile|etisalat/i, slug: "9mobile", color: "#006B3F", text: "#FFFFFF" },
];

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const brandFor = (name) =>
  BRANDS.find((b) => b.match.test(name || "")) ?? {
    slug: slugify(name) || "network",
    color: "#7c3aed",
    text: "#FFFFFF",
  };

/* ── Data plans ──
   The API sends  { name, code, price }.  The size and validity are only inside
   the name, so we read them out of it. If a name does not match, the plan
   still works: it is shown under "Other" with its full name. */
export const DURATION_LABELS = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  other: "Other",
};

export function parsePlan(name) {
  const lower = String(name || "").toLowerCase();

  // size
  let sizeMB = null;
  let sizeLabel = null;
  const size = lower.match(/(\d+(?:\.\d+)?)\s*(tb|gb|mb)\b/);
  if (size) {
    const v = parseFloat(size[1]);
    sizeMB =
      size[2] === "tb" ? v * 1024 * 1024 : size[2] === "gb" ? v * 1024 : v;
    sizeLabel = `${size[1]}${size[2].toUpperCase()}`;
  }

  // validity
  let duration = "other";
  let validity = null;

  const hours = lower.match(/\b(\d+)\s*-?\s*(?:hour|hours|hr|hrs)\b/);
  const days = lower.match(/\b(\d+)\s*-?\s*(?:day|days)\b/);
  const weeks = lower.match(/\b(\d+)\s*-?\s*(?:week|weeks)\b/);
  const months = lower.match(/\b(\d+)\s*-?\s*(?:month|months)\b/);

  if (hours) {
    duration = "daily";
    validity = `${hours[1]} hours`;
  } else if (days) {
    const n = Number(days[1]);
    duration = n <= 3 ? "daily" : n <= 14 ? "weekly" : "monthly";
    validity = `${n} ${n === 1 ? "day" : "days"}`;
  } else if (weeks) {
    const n = Number(weeks[1]);
    duration = n <= 2 ? "weekly" : "monthly";
    validity = `${n} ${n === 1 ? "week" : "weeks"}`;
  } else if (months) {
    const n = Number(months[1]);
    duration = "monthly";
    validity = `${n} ${n === 1 ? "month" : "months"}`;
  } else if (/\bdaily\b/.test(lower)) {
    duration = "daily";
    validity = "Daily";
  } else if (/\bweekly\b/.test(lower)) {
    duration = "weekly";
    validity = "Weekly";
  } else if (/\bmonthly\b/.test(lower)) {
    duration = "monthly";
    validity = "Monthly";
  }

  return { sizeMB, sizeLabel, duration, validity };
}

// Turn a raw API plan into what the UI needs.
export const decoratePlan = (p) => ({ ...p, ...parsePlan(p.name) });