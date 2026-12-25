import type { Experience } from "@/services/experience";

export const markers = ["star", "circle", "diamond", "ring"] as const;
export type Marker = typeof markers[number];
export interface Point {
  id: string;
  label: string;
  date: string;
  month: string;
  marker: Marker;
  title: string;
  subtitle: string;
  logo: string;
}
type Fields = Omit<Point, "id">;
export interface TimelineSettings {
  custom: Point[];
  overrides: Record<string, Partial<Fields>>;
  initial: string;
}
export interface Milestone extends Point { entry?: Experience }

export const defaultTimeline: TimelineSettings = {
  custom: [
    { id: "birth", month: "2004-01", date: "2004", label: "Beginning", title: "Beginning", subtitle: "", marker: "star", logo: "" },
    { id: "school", month: "2010-01", date: "2010–2022", label: "School", title: "School", subtitle: "", marker: "circle", logo: "" },
    { id: "expected", month: "2027-12", date: "2027", label: "MCA expected", title: "Expected MCA completion", subtitle: "Presidency College, Bengaluru", marker: "ring", logo: "" },
  ],
  overrides: {},
  initial: "",
};

function monthKey(date: string) {
  const year = date.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "9999";
  const iso = date.match(/^\d{4}-(\d{2})/);
  const month = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"]
    .findIndex(name => date.toLowerCase().includes(name)) + 1;
  return year + "-" + (iso?.[1] ?? String(month || 1).padStart(2, "0"));
}

export function buildTimeline(entries: Experience[], settings: TimelineSettings): Milestone[] {
  const linked: Milestone[] = entries.filter(entry => entry.id && entry.published).map(entry => {
    const education = entry.track === "education";
    const bca = education && /\bbca\b|bachelor.*computer application/i.test(entry.role);
    const mca = education && /\bmca\b|master.*computer application/i.test(entry.role);
    const start = bca && /^(2022|2023)$/.test(entry.startDate) ? "2023" :
      mca && entry.startDate === "2025" ? "Oct 2025" : entry.startDate;
    const end = entry.currentlyWorking ? "Present" : entry.endDate;
    const first = end && /[a-z]/i.test(start) && start.slice(-4) === end.slice(-4)
      ? start.replace(/\s*\d{4}$/, "") : start;
    const id = "entry-" + entry.id;
    return {
      id, entry, month: monthKey(start), date: mca ? start : [first, end].filter(Boolean).join("–"),
      label: bca ? "BCA" : mca ? "MCA begins" : education ? entry.role : entry.organization,
      title: entry.organization, subtitle: entry.role, logo: entry.organizationLogoUrl || "",
      marker: education ? "circle" : "diamond", ...settings.overrides[id],
    };
  });
  return [...settings.custom, ...linked].sort((a,b) => a.month.localeCompare(b.month));
}

export function initialPoint(points: Milestone[], preferred: string) {
  return points.find(point => point.id === preferred) ?? points.find(point => point.label === "BCA") ?? points[0];
}
