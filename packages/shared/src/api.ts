export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}
export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: Record<string, string[]> };
}
export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** All API paths, relative to the /api/v1 prefix. */
export const API_PATHS = {
  leads: "/leads",
  lead: (id: string) => `/leads/${id}`,
  leadStatus: (id: string) => `/leads/${id}/status`,
  leadNotes: (id: string) => `/leads/${id}/notes`,
  analyticsOverview: "/analytics/overview",
  analyticsLeads: "/analytics/leads",
  login: "/auth/login",
  logout: "/auth/logout",
  me: "/auth/me",
  contact: "/contact",
  contactMessage: (id: string) => `/contact/${id}`,
  contactStatus: (id: string) => `/contact/${id}/status`,
  leadsExport: "/leads/export",
  changePassword: "/auth/change-password",
  uploads: "/uploads",
} as const;
