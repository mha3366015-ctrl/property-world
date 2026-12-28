import type { InquiryStatus, PublicSiteResponse } from '../shared/types.ts';

const API_BASE = ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

function apiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

export class ApiNonJsonError extends Error {
  constructor(message = 'Backend API is not connected on this host.') {
    super(message);
    this.name = 'ApiNonJsonError';
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(apiUrl(path), { cache: 'no-store', ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) {
      throw new ApiNonJsonError(`Backend API unavailable (${res.status}).`);
    }
    throw new ApiNonJsonError('Backend API is not connected on this static host.');
  }
  const data = await res.json().catch(() => {
    throw new Error('Server returned invalid JSON.');
  });
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getPublishedSite: () => request<PublicSiteResponse>('/api/site/published'),
  submitInquiry: (payload: {
    name: string;
    phone: string;
    email: string;
    subject: string;
    message: string;
  }) => request<{ id: string; status: InquiryStatus }>('/api/inquiries', { method: 'POST', body: JSON.stringify(payload) }),
  trackEvent: (
    eventType: 'page_view' | 'property_view' | 'service_click' | 'map_click' | 'whatsapp_click' | 'call_click',
    targetId?: string | null,
    targetLabel?: string | null
  ) => {
    void fetch(apiUrl('/api/analytics/track'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType, targetId: targetId ?? null, targetLabel: targetLabel ?? null }),
    }).catch(() => {});
  },
};
