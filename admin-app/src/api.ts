export type ApiUser = {
  id: string
  name: string
  email: string
  phone?: string
  role: 'customer' | 'admin'
}

export type ServiceItem = {
  id: string
  name: string
  category: string
  duration: number
  price: number
  image: string
  description: string
  active?: boolean
}

export type StaffItem = {
  id: string
  name: string
  role: string
  rating: string
  experience: string
  bio: string
  image: string
  services: string[]
  active?: boolean
}

export type AppointmentItem = {
  id: string
  ownerEmail: string
  recipient: string
  phone: string
  services: string[]
  expert: string
  date: string
  time: string
  total: number
  status: 'upcoming' | 'completed' | 'cancelled'
  notes?: string
  createdAt: string
}

export type ContactMessageItem = {
  id: string
  name: string
  email: string
  message: string
  status: 'new' | 'read' | 'replied'
  createdAt: string
}

export type AdminOverview = {
  revenue: number
  upcoming: number
  completed: number
  cancelled: number
  totalAppointments: number
  customers: number
  unreadMessages: number
  recentAppointments: AppointmentItem[]
}

export type AdminUserItem = ApiUser & {
  createdAt: string
  appointmentCount: number
  totalSpent: number
}

const TOKEN_KEY = 'glow_admin_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

const API_BASE = ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL || '').replace(/\/$/, '')

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data as T
}

export const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)

export const adminApi = {
  login: (email: string, password: string) =>
    request<{ user: ApiUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ user: ApiUser }>('/api/auth/me'),
  overview: () => request<AdminOverview>('/api/admin/overview'),
  appointments: () => request<AppointmentItem[]>('/api/admin/appointments'),
  updateAppointment: (id: string, payload: Partial<AppointmentItem>) =>
    request<AppointmentItem>(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAppointment: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/appointments/${id}`, { method: 'DELETE' }),
  services: () => request<ServiceItem[]>('/api/admin/services'),
  createService: (payload: Partial<ServiceItem>) =>
    request<ServiceItem>('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateService: (id: string, payload: Partial<ServiceItem>) =>
    request<ServiceItem>(`/api/admin/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteService: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/services/${id}`, { method: 'DELETE' }),
  staff: () => request<StaffItem[]>('/api/admin/staff'),
  createStaff: (payload: Partial<StaffItem>) =>
    request<StaffItem>('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateStaff: (id: string, payload: Partial<StaffItem>) =>
    request<StaffItem>(`/api/admin/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteStaff: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/staff/${id}`, { method: 'DELETE' }),
  users: () => request<AdminUserItem[]>('/api/admin/users'),
  messages: () => request<ContactMessageItem[]>('/api/admin/messages'),
  updateMessageStatus: (id: string, status: ContactMessageItem['status']) =>
    request<ContactMessageItem>(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
}

