export type ApiUser = {
  id: string
  name: string
  email: string
  phone?: string
  role?: 'customer' | 'admin'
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

const TOKEN_KEY = 'glow_token'

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(path, { ...init, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data as T
}

export const api = {
  services: () => request<ServiceItem[]>('/api/services'),
  staff: () => request<StaffItem[]>('/api/staff'),
  availability: (date: string, expert: string) =>
    request<{ busySlots: string[] }>(
      `/api/appointments/availability?date=${encodeURIComponent(date)}&expert=${encodeURIComponent(expert)}`
    ),
  signup: (payload: { name: string; email: string; phone?: string; password: string }) =>
    request<{ user: ApiUser; token: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: ApiUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<{ user: ApiUser }>('/api/auth/me'),
  updateProfile: (payload: { name: string; phone: string }) =>
    request<{ user: ApiUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  appointments: () => request<AppointmentItem[]>('/api/appointments'),
  createAppointment: (payload: {
    recipient: string
    phone: string
    services: string[]
    expert: string
    date: string
    time: string
  }) =>
    request<AppointmentItem>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAppointment: (id: string, payload: { status?: string; date?: string; time?: string }) =>
    request<AppointmentItem>(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  sendContact: (payload: { name: string; email: string; message: string }) =>
    request<ContactMessageItem>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
