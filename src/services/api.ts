import axios, { type InternalAxiosRequestConfig, type AxiosResponse } from 'axios';

export const clearSessionContext = (reason?: string) => {
  localStorage.removeItem('portal_token');
  localStorage.removeItem('portal_user');
  sessionStorage.clear();
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    const search = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    window.location.href = `/login${search}`;
  }
};

export interface RuntimeConfig {
  apiBaseUrl?: string;
  wsBaseUrl?: string;
}

let runtimeConfigCache: RuntimeConfig | null = null;
let runtimeConfigPromise: Promise<RuntimeConfig> | null = null;

export const fetchRuntimeConfig = async (): Promise<RuntimeConfig> => {
  if (runtimeConfigCache) return runtimeConfigCache;
  if (!runtimeConfigPromise) {
    runtimeConfigPromise = (async () => {
      try {
        if (typeof window !== 'undefined') {
          const res = await fetch('/config.json', { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            runtimeConfigCache = data;
            return data;
          }
        }
      } catch {
        // Fallback gracefully if config.json cannot be fetched
      }
      runtimeConfigCache = {};
      return {};
    })();
  }
  return runtimeConfigPromise;
};

// Eager non-blocking fetch on bundle evaluation
if (typeof window !== 'undefined') {
  fetchRuntimeConfig();
}

/**
 * Resolves the active API base URL based on priority:
 * 1. localStorage.getItem('ccp_custom_api_url') (Operator live override from UI settings)
 * 2. (window as any).__RUNTIME_CONFIG__?.apiBaseUrl
 * 3. Runtime fetched /config.json apiBaseUrl
 * 4. import.meta.env.VITE_API_URL
 * 5. window.location.origin (co-located default)
 */
export const getApiBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // Priority 1: Operator live override from UI settings
    const customApi = localStorage.getItem('ccp_custom_api_url');
    if (customApi && customApi.trim()) {
      return customApi.trim().replace(/\/+$/, '');
    }

    // Priority 2: (window as any).__RUNTIME_CONFIG__?.apiBaseUrl
    const win = window as any;
    if (win?.__RUNTIME_CONFIG__?.apiBaseUrl && typeof win.__RUNTIME_CONFIG__.apiBaseUrl === 'string' && win.__RUNTIME_CONFIG__.apiBaseUrl.trim()) {
      return win.__RUNTIME_CONFIG__.apiBaseUrl.trim().replace(/\/+$/, '');
    }

    // Priority 3: Runtime fetched /config.json apiBaseUrl
    if (runtimeConfigCache?.apiBaseUrl && typeof runtimeConfigCache.apiBaseUrl === 'string' && runtimeConfigCache.apiBaseUrl.trim()) {
      return runtimeConfigCache.apiBaseUrl.trim().replace(/\/+$/, '');
    }
  }

  // Priority 4: import.meta.env.VITE_API_URL
  const viteUrl = import.meta.env.VITE_API_URL;
  if (viteUrl && typeof viteUrl === 'string' && viteUrl.trim()) {
    return viteUrl.trim().replace(/\/+$/, '');
  }

  // Priority 5: window.location.origin (co-located default)
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  return '';
};

/**
 * Resolves the active WebSocket base URL based on priority:
 * 1. localStorage.getItem('ccp_custom_ws_url')
 * 2. (window as any).__RUNTIME_CONFIG__?.wsBaseUrl
 * 3. Runtime fetched /config.json wsBaseUrl
 * 4. import.meta.env.VITE_WS_URL
 * 5. Automatically derive ws:// / wss:// from resolved HTTP/HTTPS base URL
 */
export const getWsBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // Priority 1: Operator live override
    const customWs = localStorage.getItem('ccp_custom_ws_url');
    if (customWs && customWs.trim()) {
      return customWs.trim().replace(/\/+$/, '');
    }

    // Priority 2: (window as any).__RUNTIME_CONFIG__?.wsBaseUrl
    const win = window as any;
    if (win?.__RUNTIME_CONFIG__?.wsBaseUrl && typeof win.__RUNTIME_CONFIG__.wsBaseUrl === 'string' && win.__RUNTIME_CONFIG__.wsBaseUrl.trim()) {
      return win.__RUNTIME_CONFIG__.wsBaseUrl.trim().replace(/\/+$/, '');
    }

    // Priority 3: Runtime fetched /config.json wsBaseUrl
    if (runtimeConfigCache?.wsBaseUrl && typeof runtimeConfigCache.wsBaseUrl === 'string' && runtimeConfigCache.wsBaseUrl.trim()) {
      return runtimeConfigCache.wsBaseUrl.trim().replace(/\/+$/, '');
    }
  }

  // Priority 4: import.meta.env.VITE_WS_URL
  const viteWsUrl = (import.meta.env as any).VITE_WS_URL;
  if (viteWsUrl && typeof viteWsUrl === 'string' && viteWsUrl.trim()) {
    return viteWsUrl.trim().replace(/\/+$/, '');
  }

  // Priority 5: Automatically derive ws:// or wss:// from the resolved HTTP/HTTPS base URL
  const httpBase = getApiBaseUrl();
  if (httpBase) {
    if (httpBase.startsWith('https://')) {
      return httpBase.replace(/^https:\/\//i, 'wss://');
    }
    if (httpBase.startsWith('http://')) {
      return httpBase.replace(/^http:\/\//i, 'ws://');
    }
    if (httpBase.startsWith('//')) {
      const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${protocol}${httpBase}`;
    }
  }

  if (typeof window !== 'undefined' && window.location?.host) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}`;
  }

  const backendUrl = (import.meta.env as any).VITE_BACKEND_URL;
  if (backendUrl) {
    return backendUrl.replace(/^http/i, 'ws');
  }

  return 'ws://localhost:8000';
};

const api = axios.create({
  baseURL: getApiBaseUrl() || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const dynamicBase = getApiBaseUrl();
  if (dynamicBase) {
    config.baseURL = dynamicBase;
  }
  if (config.headers) {
    config.headers['ngrok-skip-browser-warning'] = 'true';
  }
  const token = localStorage.getItem('portal_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => {
    // FDA 21 CFR Part 11: Validate server boot instance ID to purge client context across server restarts
    const serverBootId = response.headers['x-server-boot-id'];
    if (serverBootId) {
      const storedBootId = localStorage.getItem('server_boot_id');
      const isAuthUrl = response.config?.url && (
        response.config.url.includes('/portal/auth/login') ||
        response.config.url.includes('/portal/auth/google') ||
        response.config.url.includes('/portal/auth/invitation/activate')
      );
      if (storedBootId && storedBootId !== serverBootId) {
        if (isAuthUrl) {
          // Establishing a fresh session on restarted server; record new boot ID and proceed
          localStorage.setItem('server_boot_id', serverBootId);
        } else {
          console.warn(`[Portal Security] Server boot ID mismatch (${storedBootId} !== ${serverBootId}). Clearing session context.`);
          localStorage.setItem('server_boot_id', serverBootId);
          clearSessionContext('server_restarted');
          return Promise.reject(new Error('SERVER_REBOOT_SESSION_PURGED'));
        }
      } else {
        localStorage.setItem('server_boot_id', serverBootId);
      }
    }
    return response;
  },
  (error: any) => {
    if (error.response) {
      const isAuthUrl = error.config?.url && (
        error.config.url.includes('/portal/auth/login') ||
        error.config.url.includes('/portal/auth/google') ||
        error.config.url.includes('/portal/auth/invitation/activate')
      );
      if (error.response.status === 401 && !isAuthUrl) {
        console.warn('[Portal Security] Received 401 Unauthorized on authenticated route. Purging session context.');
        clearSessionContext('session_expired');
      }
    } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('portal:network-error', { 
          detail: { message: 'Server connection interrupted. Reconnecting...' } 
        }));
      }
    }
    return Promise.reject(error);
  }
);

export const login = async (username: string, password: string) => {
  const response = await api.post('/portal/auth/login', { username, password });
  if (response.data.token) {
    localStorage.setItem('portal_token', response.data.token);
    localStorage.setItem('portal_user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('portal_token');
  localStorage.removeItem('portal_user');
};

export const refreshPortalToken = async () => {
  const response = await api.post('/portal/auth/refresh');
  if (response.data && response.data.token) {
    localStorage.setItem('portal_token', response.data.token);
    if (response.data.user) {
      localStorage.setItem('portal_user', JSON.stringify(response.data.user));
    }
  }
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/portal/auth/me');
  return response.data;
};

export interface PeripheralsState {
  camera: boolean;
  light: boolean;
  pump: boolean;
  insufflator: boolean;
}

export interface Tower {
  tower_id: string;
  customer_id: string | null;
  distributor_id?: string;
  customer_name?: string;
  distributor_name?: string;
  customer_contact_person?: string;
  customer_phone?: string;
  customer_email?: string;
  serial_number: string | null;
  hub_id?: string | null;
  model: string | null;
  metadata?: { previous_tower_id?: string; pc_swap_detected_at?: string } | null;
  status: string;
  is_online: boolean;
  live_balance_sec: number | null;
  live_grace_sec: number | null;
  is_surgery_active: boolean;
  last_heartbeat_at: string | null;
  last_seen?: string | null;
  registered_at?: string | null;
  agreement_type: string | null;
  die_temp_c?: number | null;
  suspension_active?: boolean;
  suspension_reason?: string | null;
  suspension_effective_at?: string | null;
  peripherals?: PeripheralsState;
  store_seq?: number;
  hub_connected?: boolean;
  hub_state?: 'CONNECTED' | 'DISCONNECTED' | 'SCANNING' | 'DEGRADED';
  pending_recharge_count?: number;
  pending_recharge_total_sec?: number;
  running_hours?: number;
  total_surgeries?: number;
  customer_usage_seconds?: number | null;
  lifetime_surgery_seconds?: number | null;
  total_usage_seconds?: number | null;
  session_start_time?: string | null;
  session_elapsed_sec?: number | null;
  elapsed_sec?: number | null;
}

export interface Subscription {
  subscription_id: string;
  tower_id: string;
  customer_id: string;
  sub_type: string;
  status: string;
  balance_min: number | null;
  grace_min?: number | null;
  used_min: number;
  start_date?: string | null;
  end_date?: string | null;
  lease_duration_days?: number | null;
}

export interface Session {
  session_id: string;
  tower_id: string;
  customer_id: string | null;
  subscription_id: string;
  start_time: string;
  end_time: string | null;
  duration_min: number;
  duration_sec?: number | null;
  hub_duration_seconds?: number | null;
  status: string;
  session_elapsed_sec?: number | null;
  elapsed_sec?: number | null;
  is_tower_online?: boolean | null;
  hub_state?: string | null;
}

export interface SessionTimeline {
  session_id: string;
  tower_id: string;
  start_time: string;
  end_time: string | null;
  status: string;
  events: Array<{
    timestamp: string;
    event_type: string;
    data?: any;
    summary?: string;
    [key: string]: any;
  }>;
  telemetry_snapshots: Array<{
    timestamp: string;
    die_temp_c?: number;
    store_seq?: number;
    remaining_balance_sec?: number;
    peripherals?: any;
    [key: string]: any;
  }>;
}

export interface Customer {
  customer_id: string;
  name: string;
  organization_type: string;
  distributor_id?: string;
  agreement_type: string;
  agreement_start_date: string | null;
  agreement_end_date: string | null;
  billing_cycle: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address?: string | null;
  notes?: string | null;
  ppm_enabled?: boolean;
  tower_count: number;
}

export interface BalanceRequest {
  request_id: string;
  tower_id: string;
  requested_minutes: number;
  requested_by: string;
  requested_at: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  po_number?: string;
  notes?: string;
  receipt_data_url?: string;
  rejection_reason?: string;
  // Backward compatibility
  requested_min?: number;
  created_at?: string;
  approved_at?: string | null;
}

export interface PlanChangeRequest {
  request_id: string;
  tower_id: string;
  customer_id: string;
  requested_by: string;
  current_plan: string;
  requested_plan: string;
  requested_duration_days?: number;
  requested_balance_hours?: number;
  notes?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  requested_at: string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string;
}

export interface PortalNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string;
  created_at: string;
  read: boolean;
}

export interface Recharge {
  recharge_id: string;
  amount_sec: number;
  reason: string;
  created_at: string;
  created_by: string;
  ack_received_at: string | null;
  status: 'PENDING' | 'ACKNOWLEDGED';
  stage_status?: 'PENDING_OFFLINE' | 'DELIVERED_SERVICE' | 'CONFIRMED' | 'FAILED';
}

export const getTowers = async (): Promise<Tower[]> => {
  const response = await api.get('/portal/towers');
  const d = response.data;
  return Array.isArray(d) ? d : (d?.towers || []);
};

export const registerTower = async (
  tower_id: string, 
  customer_id?: string, 
  plan_type?: string,
  model?: string,
  serial_number?: string
): Promise<Tower> => {
  let url = `/portal/towers?tower_id=${encodeURIComponent(tower_id)}`;
  if (customer_id) {
    url += `&customer_id=${encodeURIComponent(customer_id)}`;
  }
  if (plan_type && plan_type !== 'NONE') {
    url += `&plan_type=${encodeURIComponent(plan_type)}`;
  }
  if (model) {
    url += `&model=${encodeURIComponent(model)}`;
  }
  if (serial_number) {
    url += `&serial_number=${encodeURIComponent(serial_number)}`;
  }
  const response = await api.post(url);
  return response.data;
};

export interface AssignPlanPayload {
  customer_id?: string | null;
  distributor_id?: string | null;
  plan_type: 'PREPAID' | 'POSTPAID' | 'LEASE';
  balance_minutes?: number;
  grace_minutes?: number;
  lease_duration_days?: number;
  billing_cycle?: string;
}

export interface AssignAndActivatePayload {
  distributor_id?: string | null;
  customer_id?: string | null;
  subscription_type: 'PREPAID' | 'LEASE' | 'POSTPAID' | 'LIFETIME';
  balance_hours?: number;
  monthly_rate?: number;
}

export const assignAndActivateTower = async (
  towerId: string,
  payload: AssignAndActivatePayload
): Promise<{ ack: boolean; tower: Tower; subscription?: any }> => {
  try {
    const response = await api.post(`/portal/towers/${towerId}/assign-and-activate`, payload);
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      const fallbackResponse = await api.post(`/api/portal/towers/${towerId}/assign-and-activate`, payload);
      return fallbackResponse.data;
    }
    throw error;
  }
};

export const assignPlan = async (tower_id: string, payload: AssignPlanPayload): Promise<Tower> => {
  const response = await api.post(`/portal/towers/${tower_id}/assign-plan`, payload);
  return response.data;
};

export const unassignTower = async (tower_id: string): Promise<Tower> => {
  const response = await api.post(`/portal/towers/${tower_id}/unassign`);
  return response.data;
};

export const updateTower = async (towerId: string, data: { customer_id?: string | null; distributor_id?: string | null; status?: string }) => {
  const response = await api.put(`/portal/towers/${towerId}`, data);
  return response.data;
};

export const updateTowerCustomer = async (towerId: string, data: { customer_id?: string | null; distributor_id?: string | null }): Promise<any> => {
  const response = await api.put(`/portal/towers/${towerId}/customer`, data);
  return response.data;
};

export const reassignTowerCustomer = async (towerId: string, customerId: string, distributorId?: string | null): Promise<Tower> => {
  const payload: { customer_id: string; distributor_id?: string | null } = { customer_id: customerId };
  if (distributorId !== undefined) {
    payload.distributor_id = distributorId;
  }
  const response = await api.put(`/portal/towers/${towerId}`, payload);
  return response.data;
};

export const suspendTower = async (towerId: string, reason: string) => {
  const response = await api.post(`/portal/towers/${towerId}/suspend`, { reason });
  return response.data;
};

export const reactivateTower = async (towerId: string) => {
  const response = await api.post(`/portal/towers/${towerId}/reactivate`);
  return response.data;
};

export const getSubscriptions = async (): Promise<Subscription[]> => {
  const response = await api.get('/portal/subscriptions');
  const d = response.data;
  const rawList: any[] = Array.isArray(d) ? d : (d?.subscriptions || []);
  return rawList.map((item: any) => ({
    ...item,
    subscription_id: item.subscription_id || item.subscriptionId || String(item._id || '') || 'SUB-0000',
    tower_id: item.tower_id || item.towerId || '',
    customer_id: item.customer_id || item.hospitalId ? String(item.customer_id || item.hospitalId) : null,
    sub_type: item.sub_type || item.subType || 'POSTPAID',
    status: item.status || 'ACTIVE',
    balance_min: item.balance_min ?? item.balanceMin ?? null,
    grace_min: item.grace_min ?? item.graceMin ?? 960,
    used_min: item.used_min ?? item.usedMin ?? 0,
    start_date: item.start_date || item.startDate || item.createdAt || '',
    end_date: item.end_date || item.endDate || null,
  }));
};

export const approveSubscription = async (sub_id: string): Promise<Subscription> => {
  const response = await api.post(`/portal/subscriptions/${sub_id}/approve`);
  return response.data;
};

export const suspendSubscription = async (sub_id: string): Promise<Subscription> => {
  const response = await api.post(`/portal/subscriptions/${sub_id}/suspend`);
  return response.data;
};

export const getSessions = async (): Promise<Session[]> => {
  const response = await api.get('/portal/sessions');
  const d = response.data;
  return Array.isArray(d) ? d : (d?.sessions || []);
};

export const getSessionTimeline = async (session_id: string): Promise<SessionTimeline> => {
  const response = await api.get(`/portal/sessions/${session_id}/timeline`);
  return response.data;
};

export const adminResolveSession = async (
  session_id: string,
  payload: { reason: string; resolved_seconds?: number }
): Promise<{ ack: boolean; session: Session }> => {
  const response = await api.post(`/portal/sessions/${session_id}/admin-resolve`, payload);
  return response.data;
};

export const getCustomers = async (): Promise<Customer[]> => {
  const response = await api.get('/portal/customers');
  const d = response.data;
  return Array.isArray(d) ? d : (d?.customers || []);
};

export const createCustomer = async (data: Partial<Customer>): Promise<{ message?: string; customer_id?: string; distributor_id?: string }> => {
  const response = await api.post('/portal/customers', data);
  return response.data;
};

export const updateCustomer = async (customer_id: string, data: Partial<Customer>): Promise<void> => {
  await api.put(`/portal/customers/${customer_id}`, data);
};

export const onboardCustomer = async (payload: any): Promise<any> => {
  const response = await api.post('/portal/customers/onboard', payload);
  return response.data;
};

export const deleteCustomer = async (customerId: string): Promise<any> => {
  const response = await api.delete(`/portal/customers/${encodeURIComponent(customerId)}`);
  return response.data;
};

export const setHospitalPpm = async (customerId: string, enabled: boolean): Promise<any> => {
  const response = await api.put(`/portal/hospitals/${encodeURIComponent(customerId)}/ppm`, { enabled });
  return response.data;
};

export const getRecharges = async (tower_id: string): Promise<Recharge[]> => {
  const response = await api.get(`/portal/recharges/${tower_id}`);
  return response.data;
};

export const createRecharge = async (
  tower_id: string, 
  amount_sec: number, 
  reason: string,
  po_number?: string,
  notes?: string
): Promise<void> => {
  await api.post('/portal/recharges', { 
    tower_id, 
    amount_sec, 
    reason,
    po_number,
    notes,
    po_reference: po_number
  });
};

export const listBalanceRequests = async (params?: { status?: string }): Promise<BalanceRequest[]> => {
  const query = params?.status && params.status !== 'ALL' ? `?status=${encodeURIComponent(params.status)}` : '';
  const response = await api.get(`/portal/balance/requests${query}`);
  return response.data;
};

export const getBalanceRequests = async (): Promise<BalanceRequest[]> => {
  return listBalanceRequests();
};

export const requestBalance = async (
  payload: {
    tower_id: string;
    requested_minutes: number;
    po_number?: string;
    notes?: string;
    receipt_data_url?: string;
  } | string,
  requested_min?: number
): Promise<any> => {
  if (typeof payload === 'string') {
    const response = await api.post('/portal/balance/request', {
      tower_id: payload,
      requested_minutes: requested_min,
      requested_min: requested_min,
    });
    return response.data;
  }
  const body = {
    ...payload,
    requested_min: payload.requested_minutes,
  };
  const response = await api.post('/portal/balance/request', body);
  return response.data;
};

export const addBalance = async (tower_id: string, minutes: number): Promise<any> => {
  const response = await api.post('/portal/balance/add', { tower_id, minutes });
  return response.data;
};

export const approveBalanceRequest = async (requestId: string): Promise<any> => {
  const response = await api.post(`/portal/balance/requests/${requestId}/approve`);
  return response.data;
};

export const rejectBalanceRequest = async (requestId: string, reason?: string): Promise<any> => {
  const response = await api.post(`/portal/balance/requests/${requestId}/reject`, { reason });
  return response.data;
};

export const requestPlanChange = async (payload: {
  tower_id: string;
  requested_plan: string;
  requested_duration_days?: number;
  requested_balance_hours?: number;
  notes?: string;
}): Promise<any> => {
  const response = await api.post('/portal/plan-change-requests', payload);
  return response.data;
};

export const listPlanChangeRequests = async (): Promise<PlanChangeRequest[]> => {
  const response = await api.get('/portal/plan-change-requests');
  return response.data;
};

export const approvePlanChangeRequest = async (requestId: string): Promise<any> => {
  const response = await api.post(`/portal/plan-change-requests/${requestId}/approve`);
  return response.data;
};

export const rejectPlanChangeRequest = async (requestId: string, reason?: string): Promise<any> => {
  const response = await api.post(`/portal/plan-change-requests/${requestId}/reject`, { reason });
  return response.data;
};

export const getPortalNotifications = async (): Promise<PortalNotification[]> => {
  const response = await api.get('/portal/notifications');
  const d = response.data;
  return Array.isArray(d) ? d : (d?.notifications || []);
};

export const assignLease = async (tower_id: string, years: number, months: number, days: number): Promise<any> => {
  const response = await api.post('/portal/subscription/assign-lease', { tower_id, years, months, days });
  return response.data;
};

export const extendLease = async (tower_id: string, additional_years: number, additional_months: number, additional_days: number): Promise<any> => {
  const response = await api.post('/portal/subscription/extend-lease', { 
    tower_id, 
    additional_years, 
    additional_months, 
    additional_days 
  });
  return response.data;
};

// --- FIELD SUPPORT SERVICE ---
export interface FieldSupportCode {
  code: string;
  tower_id: string | null;
  created_at: string;
  created_by: string;
  is_revoked: boolean;
}

export const getFieldSupportCodes = async (): Promise<FieldSupportCode[]> => {
  const response = await api.get('/portal/field-support-codes');
  return response.data;
};

export const generateFieldSupportCode = async (tower_id?: string): Promise<FieldSupportCode> => {
  let url = '/portal/field-support-codes';
  if (tower_id) {
    url += `?tower_id=${tower_id}`;
  }
  const response = await api.post(url);
  return response.data;
};

export const revokeFieldSupportCode = async (code: string): Promise<any> => {
  const response = await api.delete(`/portal/field-support-codes/${code}`);
  return response.data;
};

export interface SupportTokenResponse {
  status: string;
  token: string;
  tower_id: string;
  role: string;
  expires_at: string;
  expires_in_seconds: number;
  support_url: string;
  qr_data: string;
}

export const generateSupportToken = async (
  tower_id: string,
  mediator_host?: string,
  validity_hours?: number
): Promise<SupportTokenResponse> => {
  const response = await api.post(`/portal/towers/${encodeURIComponent(tower_id)}/generate-support-token`, {
    mediator_host,
    validity_hours
  });
  return response.data;
};

export interface EmergencyHubOtpResponse {
  ack: boolean;
  tower_id: string;
  hub_serial: string;
  nonce: string;
  hours: number;
  otp: string;
  expires_in_sec: number;
}

export const generateEmergencyHubOtp = async (
  tower_id: string,
  payload: { nonce: string; hours: number; reason?: string; hub_serial?: string }
): Promise<EmergencyHubOtpResponse> => {
  const response = await api.post(`/portal/towers/${encodeURIComponent(tower_id)}/emergency-otp`, payload);
  return response.data;
};

export interface AuditEvent {
  id: string;
  audit_id?: string;
  timestamp: string;
  actor: string;
  user_id?: string;
  event_type: string;
  target_resource: string;
  tower_id?: string;
  details?: any;
  payload?: any;
  hmac_signature?: string;
}

export const getAuditEvents = async (): Promise<AuditEvent[]> => {
  try {
    const response = await api.get('/portal/audit');
    return response.data.map((item: any) => ({
      id: item.id || item.audit_id,
      audit_id: item.audit_id || item.id,
      timestamp: item.timestamp,
      actor: item.actor || item.user_id || 'system',
      user_id: item.user_id || item.actor,
      event_type: item.event_type,
      target_resource: item.target_resource || item.tower_id || 'system',
      tower_id: item.tower_id,
      details: item.details,
      payload: item.details,
      hmac_signature: item.hmac_signature
    }));
  } catch (error) {
    console.error("Failed to fetch audit events from server", error);
    return [];
  }
};

export interface SystemLogEntry {
  log_id: string;
  tower_id: string;
  timestamp: string;
  level: string;
  message: string;
  entry_type?: string;
  is_delta?: boolean;
  payload?: any;
}

export const getSystemLogs = async (limit: number = 100, towerId?: string): Promise<SystemLogEntry[]> => {
  let url = `/portal/logs?limit=${limit}`;
  if (towerId) {
    url += `&tower_id=${encodeURIComponent(towerId)}`;
  }
  const response = await api.get(url);
  return response.data;
};

export interface RbacMatrixResponse {
  matrix: Record<string, {
    role_key: string;
    label: string;
    description: string;
    scope: string;
    permissions: Record<string, boolean>;
  }>;
  current_user_claims: {
    sub: string;
    username: string;
    role: string;
    customer_id: string;
    scope: string;
    permissions: Record<string, boolean>;
  };
}

export const getRbacMatrix = async (): Promise<RbacMatrixResponse> => {
  const response = await api.get('/portal/auth/rbac/matrix');
  return response.data;
};

export interface PortalUserRecord {
  id: number;
  username: string;
  role: string;
  customer_id?: string | null;
  created_at: string;
  last_login?: string | null;
}

export const getPortalUsers = async (): Promise<PortalUserRecord[]> => {
  const response = await api.get('/portal/auth/users');
  return response.data;
};

export interface UserRecord {
  id: number;
  username: string;
  email?: string | null;
  role: string;
  customer_id?: string | null;
  auth_provider?: string;
  is_active?: boolean;
  created_at?: string | null;
  last_login?: string | null;
}

export interface CreateUserPayload {
  username: string;
  email?: string;
  role: string;
  customer_id?: string;
}

export interface CreateUserResponse {
  user?: UserRecord;
  activation_token?: string;
  invitation_token?: string;
  activation_link?: string;
  expires_at?: string;
  id?: number;
  username?: string;
  email?: string;
  role?: string;
  customer_id?: string | null;
  is_active?: boolean;
  auth_provider?: string;
}

export interface ValidateInvitationResponse {
  ack: boolean;
  user: {
    username: string;
    email: string | null;
    role: string;
    customer_id: string | null;
  };
  reason_code?: string;
  message?: string;
}

export interface ActivatePayload {
  token: string;
  password?: string;
  google_credential?: string;
  username?: string;
}
export type ActivateInvitationPayload = ActivatePayload;

export const getUsers = async (): Promise<UserRecord[]> => {
  const response = await api.get('/portal/users');
  return response.data;
};

export const createUser = async (payload: {
  username: string;
  email?: string;
  role: string;
  customer_id?: string;
}): Promise<CreateUserResponse> => {
  const response = await api.post('/portal/users', payload);
  return response.data;
};

export interface ResendInvitationResponse {
  ack: boolean;
  message?: string;
  activation_token?: string;
  activation_link?: string;
  email?: string;
  expires_at?: string;
  reason_code?: string;
}

export const resendInvitation = async (userId: number): Promise<ResendInvitationResponse> => {
  const response = await api.post(`/portal/users/${userId}/resend-invitation`);
  return response.data;
};

export const resendUserInvitation = async (userId: number): Promise<{ ack: boolean; activation_token?: string; activation_link?: string; email?: string; message?: string }> => {
  const response = await api.post(`/portal/users/${userId}/resend-invitation`);
  return response.data;
};

export const validateInvitation = async (token: string): Promise<ValidateInvitationResponse> => {
  const response = await api.get(`/portal/auth/invitation/validate?token=${encodeURIComponent(token)}`);
  return response.data;
};

export const activateInvitation = async (payload: ActivatePayload) => {
  const response = await api.post('/portal/auth/invitation/activate', payload);
  if (response.data?.token) {
    localStorage.setItem('portal_token', response.data.token);
    localStorage.setItem('portal_user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const loginWithGoogle = async (credential: string) => {
  const response = await api.post('/portal/auth/google', { credential });
  if (response.data?.token) {
    localStorage.setItem('portal_token', response.data.token);
    localStorage.setItem('portal_user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const changePassword = async (
  current_password: string, 
  new_password: string
): Promise<{ ack: boolean; message?: string }> => {
  const response = await api.post('/portal/auth/change-password', { current_password, new_password });
  return response.data;
};

export const resetUserPassword = async (
  userId: number
): Promise<{ ack: boolean; reset_token?: string | null; reset_link?: string | null; email?: string; message?: string }> => {
  const response = await api.post(`/portal/users/${userId}/reset-password`);
  return response.data;
};

export const confirmPasswordReset = async (
  token: string, 
  new_password: string
): Promise<{ ack: boolean; message?: string }> => {
  const response = await api.post('/portal/auth/reset-password', { token, new_password });
  return response.data;
};

export const updateUserStatus = async (
  userId: number, 
  is_active: boolean
): Promise<{ ack: boolean }> => {
  const response = await api.put(`/portal/users/${userId}/status`, { is_active });
  return response.data;
};

export const deletePortalUser = async (
  userId: number
): Promise<{ ack: boolean }> => {
  const response = await api.delete(`/portal/users/${userId}`);
  return response.data;
};

// ==========================================
// Customer Complaint Handling (21 CFR Part 820.198 / 803 / 11)
// ==========================================

export interface ComplaintEvent {
  id: number;
  action: string;
  from_status?: string;
  to_status: string;
  user_id: string;
  user_role?: string;
  notes?: string;
  ip_address?: string;
  timestamp: string;
}

export interface ComplaintAttachment {
  id: number;
  file_name: string;
  file_type: string;
  file_size_bytes: number;
  sha256_hash: string;
  uploaded_by?: string;
  uploaded_at: string;
}

export interface ComplaintSignature {
  id: number;
  signer_id: string;
  signer_username: string;
  signer_role: string;
  legal_meaning: string;
  signature_hash: string;
  signed_at: string;
}

export interface Complaint {
  id: string;
  customer_id: string;
  tower_id?: string;
  category: string;
  severity: string;
  status: string;
  title: string;
  description: string;
  assigner_id: string;
  assigner_role?: string;
  assignee_id?: string;
  assignee_role?: string;
  is_mdr_reportable: boolean;
  mdr_report_number?: string;
  mdr_decision_date?: string;
  mdr_rationale?: string;
  capa_reference_id?: string;
  root_cause?: string;
  resolution_summary?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  closed_at?: string;
  events?: ComplaintEvent[];
  attachments?: ComplaintAttachment[];
  signature?: ComplaintSignature;
}

export const listComplaints = async (params?: {
  status?: string;
  category?: string;
  severity?: string;
  tower_id?: string;
  customer_id?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ total: number; items: Complaint[] }> => {
  const response = await api.get('/portal/complaints', { params });
  return response.data;
};

export const getComplaint = async (id: string): Promise<Complaint> => {
  const response = await api.get(`/portal/complaints/${id}`);
  return response.data;
};

export const createComplaint = async (data: {
  customer_id: string;
  tower_id?: string;
  category: string;
  severity: string;
  title: string;
  description: string;
}): Promise<Complaint> => {
  const response = await api.post('/portal/complaints', data);
  return response.data;
};

export const triageComplaint = async (
  id: string,
  data: {
    is_mdr_reportable: boolean;
    mdr_report_number?: string;
    mdr_rationale?: string;
    severity?: string;
    assignee_id?: string;
    assignee_role?: string;
    notes?: string;
  }
): Promise<Complaint> => {
  const response = await api.post(`/portal/complaints/${id}/triage`, data);
  return response.data;
};

export const assignComplaint = async (
  id: string,
  data: {
    assignee_id: string;
    assignee_role?: string;
    notes?: string;
  }
): Promise<Complaint> => {
  const response = await api.post(`/portal/complaints/${id}/assign`, data);
  return response.data;
};

export const investigateComplaint = async (
  id: string,
  data: {
    root_cause: string;
    investigation_notes: string;
    capa_reference_id?: string;
  }
): Promise<Complaint> => {
  const response = await api.post(`/portal/complaints/${id}/investigate`, data);
  return response.data;
};

export const resolveComplaint = async (
  id: string,
  data: {
    resolution_summary: string;
    notes?: string;
  }
): Promise<Complaint> => {
  const response = await api.post(`/portal/complaints/${id}/resolve`, data);
  return response.data;
};

export const closeComplaint = async (
  id: string,
  data: {
    password: string;
    legal_meaning: string;
    closure_notes?: string;
  }
): Promise<Complaint> => {
  const response = await api.post(`/portal/complaints/${id}/close`, data);
  return response.data;
};

export const addComplaintComment = async (
  id: string,
  data: { notes: string }
): Promise<Complaint> => {
  const response = await api.post(`/portal/complaints/${id}/comment`, data);
  return response.data;
};

export const downloadEmdrXml = async (complaintId: string): Promise<Blob> => {
  const response = await api.get(`/quality/complaints/${complaintId}/emdr-xml`, {
    responseType: 'blob'
  });
  return response.data;
};

export const getTowerUdi = async (towerId: string): Promise<any> => {
  const response = await api.get(`/quality/udi/${towerId}`);
  return response.data;
};

export const downloadAuditManifest = async (complaintId: string): Promise<any> => {
  const response = await api.get(`/quality/complaints/${complaintId}/audit-manifest`);
  return response.data;
};

export interface DirectRechargePayload {
  tower_id: string;
  recharge_type: 'VOUCHER' | 'PURCHASE_ORDER' | 'EMERGENCY_OVERDRAFT';
  voucher_code?: string;
  po_reference?: string;
  hours?: number;
  notes?: string;
}

export const processDirectRecharge = async (payload: DirectRechargePayload): Promise<any> => {
  const response = await api.post('/v1/direct-recharge', payload);
  return response.data;
};

export const generateOfflineVoucher = async (towerId: string, hours: number, sequence: number = 1): Promise<any> => {
  const response = await api.post('/v1/voucher/generate', {
    tower_id: towerId,
    hours,
    sequence
  });
  return response.data;
};

// ==========================================
// Distributors & Live Analytics API
// ==========================================

export interface Distributor {
  distributor_id: string;
  name: string;
  organization_type?: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  tower_count?: number;
}

export const getDistributors = async (): Promise<Distributor[]> => {
  try {
    const response = await api.get('/portal/distributors');
    return response.data;
  } catch {
    // Fallback: derive from getCustomers()
    const customers = await getCustomers();
    const dists = customers
      .filter((c) => c.organization_type === 'DISTRIBUTOR' || c.customer_id.startsWith('DIST-'))
      .map((c) => ({
        distributor_id: c.customer_id,
        name: c.name,
        organization_type: c.organization_type,
        contact_person: c.contact_person,
        phone: c.phone,
        email: c.email,
        tower_count: c.tower_count
      }));
    return dists;
  }
};

export interface FleetHealthAnalytics {
  total_towers: number;
  online_count: number;
  offline_count: number;
  in_grace_count: number;
  critical_count: number;
  avg_die_temp: number;
  avg_latency_ms: number;
  link_quality_pct: number;
}

export interface ConsumptionSummaryAnalytics {
  active_subscriptions: number;
  total_sessions: number;
  total_minutes_consumed: number;
  total_balance_hours: number;
  avg_daily_burn_hours: number;
  runway_days: number;
}

export interface DailyTrendAnalytics {
  date: string;
  sessions: number;
  minutes: number;
  hours?: number;
}

export interface AnalyticsSummaryResponse {
  fleet_health: FleetHealthAnalytics;
  consumption_summary: ConsumptionSummaryAnalytics;
  trends: DailyTrendAnalytics[];
  telemetry_history: {
    thermal_history: number[];
    latency_history: number[];
    link_quality_history: number[];
  };
}

export interface TowerBurnRate {
  tower_id: string;
  customer_id?: string | null;
  customer_name: string;
  agreement_type: string;
  balance_hours: number;
  daily_burn_hours: number;
  days_remaining: number;
  is_online: boolean;
}

export interface AnalyticsBurnRateResponse {
  daily_burn_hours: number[];
  avg_daily_burn_hours: number;
  total_balance_hours: number;
  runway_days: number;
  tower_breakdown: TowerBurnRate[];
}

export const getAnalyticsSummary = async (): Promise<AnalyticsSummaryResponse> => {
  const response = await api.get('/portal/analytics/summary');
  return response.data;
};

export const getAnalyticsBurnRate = async (): Promise<AnalyticsBurnRateResponse> => {
  const response = await api.get('/portal/analytics/burn-rate');
  return response.data;
};

/**
 * Deterministic challenge-response maintenance code calculator
 * Computes a standardized 6-digit numeric OTP with 60-minute window.
 */
export const computeMaintenanceChallengeOtp = (towerId: string, nonce: string, timestampMs: number = Date.now()): {
  otp: string;
  expiresAt: Date;
  secondsRemaining: number;
} => {
  const normalizedTower = (towerId || 'TOWER-GLOBAL').toUpperCase().trim();
  const normalizedNonce = (nonce || '00000000').toUpperCase().trim();
  
  // 60-minute epoch bucket
  const bucketMs = 60 * 60 * 1000;
  const currentBucket = Math.floor(timestampMs / bucketMs);
  const nextBucketMs = (currentBucket + 1) * bucketMs;
  const secondsRemaining = Math.max(0, Math.floor((nextBucketMs - timestampMs) / 1000));
  
  const seedString = `${normalizedTower}:${normalizedNonce}:${currentBucket}`;
  
  // Hash calculation (standard deterministic FNV-1a / polynomial hash)
  let hash = 2166136261;
  for (let i = 0; i < seedString.length; i++) {
    hash ^= seedString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  
  const positiveHash = Math.abs(hash >>> 0);
  const otpNumber = positiveHash % 1000000;
  const otp = otpNumber.toString().padStart(6, '0');
  
  return {
    otp,
    expiresAt: new Date(nextBucketMs),
    secondsRemaining
  };
};

// ==========================================
// Commercial Pricing & ROI Studio
// ==========================================

export interface VariableYearRate {
  year: number;
  baseRatePerMin: number;
  incrementalRatePerMin: number;
}

export interface ModelPricingConfig {
  model: 'LUMINA' | 'SPECTRA' | 'SURGISTART' | string;
  displayName: string;
  advancePayment: number;
  baseMinutesThreshold: number;
  rates: VariableYearRate[];
  importedBenchmarkCost: number;
  buyNowBaseCost: number;
  annualServiceCost: number;
  compoundingRate: number;
  description?: string;
  listPrice?: number;
  monthlyMinCommitment?: number;
  monthlyMaxCap?: number;
  cmcRatePerMin?: number;
  cmcMonthlyCap?: number;
  tenureMonths?: number;
}

export interface CustomHospitalPlan {
  id: string;
  customerId: string;
  customerName: string;
  model: string;
  customAdvancePayment: number;
  customBaseThreshold: number;
  rates: VariableYearRate[];
  discountPct?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  status: 'ACTIVE' | 'ARCHIVED' | 'PENDING';
}

export const DEFAULT_PRICING_CONFIGS: Record<string, ModelPricingConfig> = {
  LUMINA: {
    model: 'LUMINA',
    displayName: 'Lumina Tower (FHD Laparoscopy)',
    listPrice: 2793000,
    advancePayment: 299000,
    monthlyMinCommitment: 39000,
    monthlyMaxCap: 79000,
    cmcRatePerMin: 2.0,
    cmcMonthlyCap: 10000,
    tenureMonths: 60,
    baseMinutesThreshold: 1800,
    importedBenchmarkCost: 10480000,
    buyNowBaseCost: 2793000,
    annualServiceCost: 120000,
    compoundingRate: 0.06,
    description: 'FHD Laparoscopy Tower with 60-Month Freedom Plan Postpaid',
    rates: [
      { year: 1, baseRatePerMin: 16.0, incrementalRatePerMin: 16.0 },
      { year: 2, baseRatePerMin: 15.0, incrementalRatePerMin: 15.0 },
      { year: 3, baseRatePerMin: 14.0, incrementalRatePerMin: 14.0 },
      { year: 4, baseRatePerMin: 14.0, incrementalRatePerMin: 14.0 },
      { year: 5, baseRatePerMin: 14.0, incrementalRatePerMin: 14.0 },
    ]
  },
  SPECTRA: {
    model: 'SPECTRA',
    displayName: 'Spectra Tower (4K UHD Laparoscopy)',
    listPrice: 4270000,
    advancePayment: 349000,
    monthlyMinCommitment: 49000,
    monthlyMaxCap: 99000,
    cmcRatePerMin: 2.0,
    cmcMonthlyCap: 10000,
    tenureMonths: 60,
    baseMinutesThreshold: 1800,
    importedBenchmarkCost: 10480000,
    buyNowBaseCost: 4270000,
    annualServiceCost: 120000,
    compoundingRate: 0.06,
    description: '4K UHD ICG Fluorescence Laparoscopy Tower with 60-Month Freedom Plan Postpaid',
    rates: [
      { year: 1, baseRatePerMin: 20.0, incrementalRatePerMin: 20.0 },
      { year: 2, baseRatePerMin: 19.0, incrementalRatePerMin: 19.0 },
      { year: 3, baseRatePerMin: 18.0, incrementalRatePerMin: 18.0 },
      { year: 4, baseRatePerMin: 17.0, incrementalRatePerMin: 17.0 },
      { year: 5, baseRatePerMin: 17.0, incrementalRatePerMin: 17.0 },
    ]
  }
};

export const getModelPricingConfigs = async (): Promise<Record<string, ModelPricingConfig>> => {
  const response = await api.get('/portal/commercial/pricing');
  return response.data;
};

export const updateModelPricingConfig = async (config: ModelPricingConfig): Promise<ModelPricingConfig> => {
  const response = await api.put(`/portal/commercial/pricing/${config.model}`, config);
  return response.data;
};

export const resetModelPricingConfigs = async (): Promise<Record<string, ModelPricingConfig>> => {
  const response = await api.post('/portal/commercial/pricing/reset');
  return response.data?.configs ?? response.data ?? DEFAULT_PRICING_CONFIGS;
};

export const getCustomHospitalPlans = async (): Promise<CustomHospitalPlan[]> => {
  const response = await api.get('/portal/commercial/custom-plans');
  return Array.isArray(response.data) ? response.data : [];
};

export const saveCustomHospitalPlan = async (plan: CustomHospitalPlan): Promise<CustomHospitalPlan> => {
  const response = await api.post('/portal/commercial/custom-plans', plan);
  return response.data;
};

export const deleteCustomHospitalPlan = async (id: string): Promise<boolean> => {
  await api.delete(`/portal/commercial/custom-plans/${id}`);
  return true;
};

// ==========================================
// Billing & Invoicing Management
// ==========================================

export type InvoiceStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'ISSUED' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export interface InvoiceLineItem {
  id: string;
  description: string;
  hsnSac: string; // HSN/SAC 997312
  quantity: number;
  unit: string;
  unitRate: number;
  taxableAmount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerGstin: string;
  customerAddress: string;
  customerContactPerson?: string;
  customerPhone?: string;
  customerEmail?: string;
  towerId: string;
  towerModel: string;
  towerSerial?: string;
  billingMonth: string; // YYYY-MM
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  
  surgeriesCount: number;
  totalDurationSec?: number;
  totalMinutesUsed: number;
  baseMinutesUsed: number;
  incrementalMinutesUsed: number;
  planYear?: number;
  cmcAmount?: number;
  kind?: 'ADVANCE' | 'USAGE';
  payments?: any[];
  
  lineItems: InvoiceLineItem[];
  subtotal: number;
  cgstRatePct: number; // 9%
  cgstAmount: number;
  sgstRatePct: number; // 9%
  sgstAmount: number;
  igstRatePct: number; // 18% (if interstate)
  igstAmount: number;
  totalTax: number;
  totalPayable: number;
  amountPaid: number;
  balanceDue: number;
  
  hsnSacCode: string; // "997312"
  sha256Seal: string;
  noPaymentRequired?: boolean;
  qrPayload: string;
  notes?: string;
  terms?: string;
  paymentDetails?: {
    paidAt: string;
    method: 'NEFT_RTGS' | 'UPI' | 'CHEQUE' | 'CARD' | 'WIRE';
    utrReference: string;
    recordedBy: string;
    notes?: string;
  };
  invoice_number?: string;
  customer_id?: string;
  customer_name?: string;
  customer_gstin?: string;
  customer_address?: string;
  tower_id?: string;
  model?: string;
  billing_period_start?: string;
  billing_period_end?: string;
  total_minutes?: number;
  base_minutes_used?: number;
  incremental_minutes_used?: number;
  tax_gst_amount?: number;
  total_amount?: number;
  net_payable?: number;
  balance_due?: number;
  surgeries_count?: number;
  amount_paid?: number;
}

export interface CreateInvoiceRequest {
  customerId: string;
  customerName: string;
  customerGstin?: string;
  customerAddress?: string;
  towerId: string;
  towerModel: string;
  towerSerial?: string;
  billingMonth: string;
  start_date?: string;
  end_date?: string;
  startDate?: string;
  endDate?: string;
  status?: InvoiceStatus | string;
  surgeriesCount: number;
  totalMinutesUsed: number;
  ratePerBaseMin: number;
  ratePerIncMin: number;
  baseMinutesThreshold?: number;
  discountPct?: number;
  notes?: string;
}

export interface RecordPaymentRequest {
  invoiceId: string;
  amount: number;
  method: 'NEFT_RTGS' | 'UPI' | 'CHEQUE' | 'CARD' | 'WIRE';
  utrReference: string;
  paidAt?: string;
  notes?: string;
}

export const generateSha256Checksum = async (content: string): Promise<string> => {
  const bytes = new TextEncoder().encode(content);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

export const normalizeLineItem = (item: any): InvoiceLineItem => {
  if (!item) {
    return {
      id: `item-${Math.random().toString(36).slice(2, 9)}`,
      description: '',
      hsnSac: '997312',
      quantity: 0,
      unit: 'Min',
      unitRate: 0,
      taxableAmount: 0
    };
  }
  return {
    id: item.lineItemId || item.id || `item-${Math.random().toString(36).slice(2, 9)}`,
    description: item.description || '',
    hsnSac: item.hsnSac || item.hsnSacCode || item.hsn_sac || '997312',
    quantity: Number(item.quantity ?? item.quantity_min ?? 0),
    unit: item.unit || 'Min',
    unitRate: Number(item.unitRate ?? item.rate_per_min ?? 0),
    taxableAmount: Number(item.taxableAmount ?? item.amount ?? 0)
  };
};

export const normalizeInvoice = (raw: any): Invoice => {
  if (!raw) return raw;
  const meta = raw.metadata || {};
  const subtotal = Number(raw.subtotal ?? raw.base_amount ?? raw.subtotalAmount ?? 0);
  const totalTax = Number(raw.totalTax ?? raw.taxGst18 ?? raw.tax_amount ?? raw.total_tax ?? raw.tax_gst_amount ?? Math.round(subtotal * 0.18 * 100) / 100);
  const totalPayable = Number(raw.totalPayable ?? raw.totalAmount ?? raw.total_amount ?? raw.amount_due ?? raw.net_payable ?? Math.round((subtotal + totalTax) * 100) / 100);
  const isZeroAmount = totalPayable <= 0;
  const amountPaid = Number(raw.amountPaid ?? raw.amount_paid ?? 0);
  const rawDue = raw.balanceDue ?? raw.balance_due ?? Math.round((totalPayable - amountPaid) * 100) / 100;
  const balanceDue = isZeroAmount ? 0 : Math.max(0, Number(rawDue));
  const billingMonth = raw.billingMonth ?? raw.billing_month ?? meta.billingMonth ?? (raw.billing_period_start ? String(raw.billing_period_start).slice(0, 7) : new Date().toISOString().slice(0, 7));
  const dueDate = raw.dueDate ?? raw.due_date ?? (raw.billing_period_end ? String(raw.billing_period_end).slice(0, 10) : '');
  const issueDate = raw.issueDate ?? (raw.created_at ? String(raw.created_at).slice(0, 10) : (raw.createdAt ? String(raw.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10)));
  const items = (raw.lineItems || raw.line_items || raw.items || []).map(normalizeLineItem);
  const firstPos = (...vals: any[]): number => {
    for (const v of vals) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return n;
    }
    return 0;
  };
  const totalDurationSec = firstPos(raw.totalDurationSec, raw.total_duration_sec, meta.totalDurationSec);
  const minsFromItems = items.reduce(
    (sum: number, li: InvoiceLineItem) => (/usage|minute|freedom|base|inc/i.test(li.description) ? sum + li.quantity : sum),
    0,
  );
  const totalMinutesUsed = firstPos(
    raw.totalMinutesUsed,
    raw.totalMinutes,
    raw.total_minutes,
    raw.total_consumed_min,
    meta.totalMinutes,
    totalDurationSec > 0 ? Math.round((totalDurationSec / 60) * 100) / 100 : 0,
    minsFromItems,
  );
  const surgeriesCount = firstPos(raw.surgeriesCount, raw.surgeries_count, meta.surgeries);
  const invNumber = raw.invoiceNumber || raw.invoice_number || raw.id || '';
  const kind: 'ADVANCE' | 'USAGE' =
    raw.kind === 'ADVANCE' || invNumber.startsWith('ADV-') || Boolean(meta.isAdvanceInvoice) ? 'ADVANCE' : 'USAGE';

  return {
    ...raw,
    id: raw.id || raw.invoice_id || raw.invoiceId || raw.invoiceNumber || String(raw._id || ''),
    invoiceNumber: invNumber,
    kind,
    customerId: raw.customerId || raw.customer_id || (raw.hospitalId ? String(raw.hospitalId) : ''),
    customerName: raw.customerName || raw.customer_name || raw.customer_id || 'Unknown hospital',
    customerGstin: raw.customerGstin || raw.customer_gstin || '',
    customerAddress: raw.customerAddress || raw.customer_address || '',
    towerId: raw.towerId || raw.tower_id || '',
    towerModel: raw.towerModel || raw.tower_model || raw.model || meta.model || meta.planModel || '',
    billingMonth,
    issueDate,
    dueDate,
    status: (raw.status || 'PENDING_APPROVAL') as InvoiceStatus,
    surgeriesCount,
    totalDurationSec,
    totalMinutesUsed,
    baseMinutesUsed: Number(raw.baseMinutesUsed ?? raw.base_minutes_used ?? 0),
    incrementalMinutesUsed: Number(raw.incrementalMinutesUsed ?? raw.incremental_minutes_used ?? 0),
    planYear: Number(raw.planYear ?? raw.plan_year ?? meta.planYear ?? 1),
    cmcAmount: Number(raw.cmcAmount ?? raw.cmc_amount ?? meta.cmcAmount ?? 0),
    lineItems: items,
    payments: Array.isArray(raw.payments) ? raw.payments : [],
    subtotal,
    cgstRatePct: raw.cgstRatePct ?? 9,
    cgstAmount: raw.cgstAmount ?? (totalTax / 2),
    sgstRatePct: raw.sgstRatePct ?? 9,
    sgstAmount: raw.sgstAmount ?? (totalTax / 2),
    igstRatePct: raw.igstRatePct ?? 0,
    igstAmount: raw.igstAmount ?? 0,
    totalTax,
    totalPayable,
    amountPaid,
    balanceDue,
    hsnSacCode: raw.hsnSacCode || '997312',
    sha256Seal: raw.sha256Seal || raw.sha256_seal || '',
    qrPayload: raw.qrPayload || raw.qr_payload || '',
    noPaymentRequired: isZeroAmount || Boolean(raw.noPaymentRequired ?? raw.no_payment_required)
  };
};

export const getInvoices = async (params?: { customerId?: string; status?: string; billingMonth?: string }): Promise<Invoice[]> => {
  const response = await api.get('/portal/billing/invoices', { params });
  if (Array.isArray(response.data)) {
    return response.data.map(normalizeInvoice);
  }
  return Array.isArray(response.data?.invoices) ? response.data.invoices.map(normalizeInvoice) : [];
};

export const createInvoice = async (req: CreateInvoiceRequest): Promise<Invoice> => {
  const [year, month] = (req.billingMonth || new Date().toISOString().slice(0, 7)).split('-').map(Number);
  const defaultStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0)).toISOString();
  const lastDay = new Date(Date.UTC(year, month, 0, 23, 59, 59)).getUTCDate();
  const defaultEnd = new Date(Date.UTC(year, month - 1, lastDay, 23, 59, 59, 999)).toISOString();

  const payload = {
    customer_id: req.customerId || (req as any).customer_id,
    tower_id: req.towerId || (req as any).tower_id,
    billing_month: req.billingMonth,
    billingMonth: req.billingMonth,
    billing_period_start: req.start_date || req.startDate || defaultStart,
    billing_period_end: req.end_date || req.endDate || defaultEnd,
    surgical_usage_seconds: Math.round((Number(req.totalMinutesUsed) || 0) * 60),
    surgeries_count: req.surgeriesCount ?? 0,
    allow_current_month: true,
  };
  const response = await api.post('/portal/billing/invoices', payload);
  return normalizeInvoice(response.data?.invoice ?? response.data);
};

export const autoGenerateMonthlyInvoices = async (
  billingMonth?: string,
): Promise<{ generatedCount: number; invoices: Invoice[] }> => {
  const targetMonth =
    billingMonth ||
    (() => {
      const now = new Date();
      let y = now.getUTCFullYear();
      let m = now.getUTCMonth();
      if (m === 0) {
        y -= 1;
        m = 12;
      }
      return `${y}-${String(m).padStart(2, '0')}`;
    })();
  const response = await api.post('/portal/billing/invoices/auto-generate', { billing_month: targetMonth });
  const data = response.data;
  if (Array.isArray(data)) {
    return { generatedCount: data.length, invoices: data.map(normalizeInvoice) };
  }
  const list = Array.isArray(data?.invoices) ? data.invoices.map(normalizeInvoice) : [];
  return {
    generatedCount: Number(data?.generated_count ?? list.length ?? 0),
    invoices: list,
  };
};

export const recordInvoicePayment = async (req: RecordPaymentRequest): Promise<Invoice> => {
  const payload = {
    amount: req.amount,
    method: req.method,
    payment_method: req.method,
    utrReference: req.utrReference,
    reference: req.utrReference,
    transaction_ref: req.utrReference,
    paidAt: req.paidAt,
    notes: req.notes,
  };
  const response = await api.post(`/portal/billing/invoices/${req.invoiceId}/payments`, payload);
  return normalizeInvoice(response.data?.invoice ?? response.data);
};

export const updateInvoiceStatus = async (id: string, status: InvoiceStatus): Promise<Invoice> => {
  const response = await api.patch(`/portal/billing/invoices/${id}/status`, { status });
  return normalizeInvoice(response.data?.invoice ?? response.data);
};

// ==========================================
export interface ApproveInvoiceRequest {
  reason: string;
  adjustment_amount?: number;
  adjusted_net_payable?: number;
  notes?: string;
}

export const approveInvoice = async (invoiceId: string, req: ApproveInvoiceRequest): Promise<Invoice> => {
  const response = await api.post(`/portal/billing/invoices/${invoiceId}/approve`, req);
  return normalizeInvoice(response.data?.invoice ?? response.data);
};

// Clinical Leads & General Inquiries Services
// ==========================================

export interface ClinicalLeadSubmission {
  hospital_name: string;
  city_state?: string;
  requester_name: string;
  requester_role?: string;
  email: string;
  phone?: string;
  system?: string;
  monthly_surgeries?: string;
  speciality?: string;
  urgency?: string;
  notes?: string;
}

export interface GeneralInquirySubmission {
  category: string;
  name: string;
  email: string;
  phone?: string;
  institution?: string;
  message: string;
}

export const submitClinicalLead = async (data: ClinicalLeadSubmission) => {
  const response = await api.post('/portal/public/leads', data);
  return response.data;
};

export const submitGeneralInquiry = async (data: GeneralInquirySubmission) => {
  const response = await api.post('/portal/public/inquiries', data);
  return response.data;
};

export const getClinicalLeads = async (status?: string) => {
  const params = status && status !== 'ALL' ? { status } : {};
  const response = await api.get('/portal/admin/leads', { params });
  return response.data;
};

export const updateClinicalLead = async (id: string, update: { status?: string; notes?: string; assigned_distributor?: string }) => {
  const response = await api.patch(`/portal/admin/leads/${id}`, update);
  return response.data;
};

export const getGeneralInquiries = async (category?: string, status?: string) => {
  const params: any = {};
  if (category && category !== 'ALL') params.category = category;
  if (status && status !== 'ALL') params.status = status;
  const response = await api.get('/portal/admin/inquiries', { params });
  return response.data;
};

export const updateGeneralInquiry = async (id: string, update: { status?: string; notes?: string; assigned_to?: string }) => {
  const response = await api.patch(`/portal/admin/inquiries/${id}`, update);
  return response.data;
};

export const requestForgotPassword = async (email: string) => {
  const response = await api.post('/portal/auth/forgot-password', { email });
  return response.data;
};

export const submitResetPassword = async (token: string, new_password: string) => {
  const response = await api.post('/portal/auth/reset-password', { token, new_password });
  return response.data;
};

export const submitChangePassword = async (current_password: string, new_password: string) => {
  const response = await api.post('/portal/auth/change-password', { current_password, new_password });
  return response.data;
};

export const replaceTowerPc = async (oldTowerId: string, newTowerId: string) => {
  try {
    const response = await api.post(`/portal/towers/${encodeURIComponent(oldTowerId)}/replace-pc`, {
      new_tower_id: newTowerId,
    });
    return response.data;
  } catch (err: any) {
    if (err?.response?.status === 404) {
      const response = await api.post(`/admin/towers/${encodeURIComponent(oldTowerId)}/replace-pc`, {
        new_tower_id: newTowerId,
      });
      return response.data;
    }
    throw err;
  }
};

export default api;



