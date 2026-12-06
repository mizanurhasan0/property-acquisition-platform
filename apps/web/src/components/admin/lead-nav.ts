/** Remembers the last leads list (ids + query) so the detail page can offer prev/next within that context. */
export interface LeadNavContext {
  qs: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  ids: string[];
}
const KEY = "hb_leads_nav";

export function saveLeadNav(c: LeadNavContext) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}
export function loadLeadNav(): LeadNavContext | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as LeadNavContext;
    return Array.isArray(c.ids) ? c : null;
  } catch {
    return null;
  }
}
export function clearLeadNav() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
