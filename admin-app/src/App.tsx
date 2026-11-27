import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  LayoutDashboard,
  Mail,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  adminApi,
  getToken,
  money,
  setToken,
  type AdminOverview,
  type AdminUserItem,
  type ApiUser,
  type AppointmentItem,
  type ContactMessageItem,
  type ServiceItem,
  type StaffItem,
} from './api'

type Tab = 'overview' | 'appointments' | 'services' | 'staff' | 'customers' | 'messages'

export default function App() {
  const [user, setUser] = useState<ApiUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [email, setEmail] = useState('admin@glowbeauty.in')
  const [password, setPassword] = useState('admin123')
  const [authError, setAuthError] = useState('')

  const [tab, setTab] = useState<Tab>('overview')
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [appointments, setAppointments] = useState<AppointmentItem[]>([])
  const [services, setServices] = useState<ServiceItem[]>([])
  const [staffList, setStaffList] = useState<StaffItem[]>([])
  const [customers, setCustomers] = useState<AdminUserItem[]>([])
  const [messages, setMessages] = useState<ContactMessageItem[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [toast, setToast] = useState('')

  const [newSvc, setNewSvc] = useState({
    name: '',
    category: 'Hair ritual',
    duration: '60',
    price: '2200',
    description: '',
  })

  const [newStaff, setNewStaff] = useState({
    name: '',
    role: '',
    experience: '6 years',
    rating: '4.95',
    bio: '',
  })

  const notify = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3000)
  }

  const loadAll = useCallback(async () => {
    try {
      const [ov, appts, svcs, stf, usrs, msgs] = await Promise.all([
        adminApi.overview(),
        adminApi.appointments(),
        adminApi.services(),
        adminApi.staff(),
        adminApi.users(),
        adminApi.messages(),
      ])
      setOverview(ov)
      setAppointments(appts)
      setServices(svcs)
      setStaffList(stf)
      setCustomers(usrs)
      setMessages(msgs)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin data.')
    }
  }, [])

  useEffect(() => {
    if (!getToken()) {
      setCheckingAuth(false)
      return
    }
    adminApi
      .me()
      .then(({ user: u }) => {
        if (u.role === 'admin') {
          setUser(u)
          loadAll()
        } else {
          setToken(null)
        }
      })
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false))
  }, [loadAll])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    try {
      const res = await adminApi.login(email, password)
      if (res.user.role !== 'admin') {
        setAuthError('This portal is restricted to studio administrators.')
        return
      }
      setToken(res.token)
      setUser(res.user)
      loadAll()
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.')
    }
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  if (checkingAuth) {
    return (
      <div className="admin-login-screen">
        <div className="admin-login-card">
          <Sparkles size={24} />
          <h2>Loading Glow Admin...</h2>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="admin-login-screen">
        <form className="admin-login-card" onSubmit={handleLogin}>
          <div className="brand">
            <span className="brand-mark">
              glow<span>.</span>
            </span>
            <span className="brand-caption">STUDIO ADMIN PANEL</span>
          </div>
          <div className="admin-shield">
            <ShieldCheck size={20} /> Administrator Sign-in
          </div>
          <label>
            Admin Email
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {authError && <div className="form-error">{authError}</div>}
          <button className="button button-dark" type="submit">
            Enter Studio Admin <ArrowRight size={15} />
          </button>
        </form>
      </div>
    )
  }

  const updateApptStatus = async (id: string, status: AppointmentItem['status']) => {
    const updated = await adminApi.updateAppointment(id, { status })
    setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)))
    setOverview(await adminApi.overview())
    notify(`Appointment marked as ${status}.`)
  }

  const deleteAppt = async (id: string) => {
    await adminApi.deleteAppointment(id)
    setAppointments((prev) => prev.filter((a) => a.id !== id))
    setOverview(await adminApi.overview())
    notify('Appointment removed.')
  }

  const createService = async (e: React.FormEvent) => {
    e.preventDefault()
    const created = await adminApi.createService({
      ...newSvc,
      duration: Number(newSvc.duration),
      price: Number(newSvc.price),
    })
    setServices((prev) => [...prev, created])
    setNewSvc({ name: '', category: 'Hair ritual', duration: '60', price: '2200', description: '' })
    notify('Ritual added to PostgreSQL.')
  }

  const toggleService = async (svc: ServiceItem) => {
    const updated = await adminApi.updateService(svc.id, { active: !svc.active })
    setServices((prev) => prev.map((s) => (s.id === svc.id ? updated : s)))
    notify(`${updated.name} is now ${updated.active ? 'active' : 'hidden'}.`)
  }

  const removeService = async (id: string) => {
    await adminApi.deleteService(id)
    setServices((prev) => prev.filter((s) => s.id !== id))
    notify('Ritual deleted.')
  }

  const createArtist = async (e: React.FormEvent) => {
    e.preventDefault()
    const created = await adminApi.createStaff({
      ...newStaff,
      services: services.slice(0, 2).map((s) => s.id),
    })
    setStaffList((prev) => [...prev, created])
    setNewStaff({ name: '', role: '', experience: '6 years', rating: '4.95', bio: '' })
    notify('Artist added to PostgreSQL.')
  }

  const toggleArtist = async (person: StaffItem) => {
    const updated = await adminApi.updateStaff(person.id, { active: !person.active })
    setStaffList((prev) => prev.map((p) => (p.id === person.id ? updated : p)))
    notify(`${updated.name} is now ${updated.active ? 'active' : 'inactive'}.`)
  }

  const removeArtist = async (id: string) => {
    await adminApi.deleteStaff(id)
    setStaffList((prev) => prev.filter((p) => p.id !== id))
    notify('Artist removed.')
  }

  const updateMsgStatus = async (id: string, status: ContactMessageItem['status']) => {
    const updated = await adminApi.updateMessageStatus(id, status)
    setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)))
    setOverview(await adminApi.overview())
    notify(`Inquiry marked as ${status}.`)
  }

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'all' || a.status === statusFilter) &&
      `${a.recipient} ${a.ownerEmail} ${a.date} ${a.time} ${a.services.join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase())
  )

  return (
    <div className="dashboard">
      <aside className="dash-sidebar">
        <div className="brand">
          <span className="brand-mark">
            glow<span>.</span>
          </span>
          <span className="brand-caption">STANDALONE ADMIN APP</span>
        </div>
        <div className="dash-user">
          <span className="dash-avatar">A</span>
          <span>
            <b>{user.name}</b>
            <small>PostgreSQL Admin</small>
          </span>
        </div>
        <nav>
          {[
            ['Overview', 'overview', LayoutDashboard],
            ['Appointments', 'appointments', CalendarDays],
            ['Rituals', 'services', Scissors],
            ['Artists', 'staff', UserCheck],
            ['Customers', 'customers', Users],
            ['Inquiries', 'messages', Mail],
          ].map(([label, key, Icon]) => {
            const NavIcon = Icon as typeof LayoutDashboard
            return (
              <button
                key={key as string}
                className={tab === key ? 'active' : ''}
                onClick={() => setTab(key as Tab)}
              >
                <NavIcon size={15} />
                <span>{label as string}</span>
                {key === 'messages' && (overview?.unreadMessages || 0) > 0 && (
                  <em className="admin-badge">{overview?.unreadMessages}</em>
                )}
              </button>
            )
          })}
        </nav>
        <button className="dash-logout" onClick={logout}>
          Sign out <ArrowRight size={14} />
        </button>
      </aside>

      <main className="dash-main">
        <header className="dash-top">
          <div>
            <span className="eyebrow">EXPRESS.JS + POSTGRESQL · PORT 4000</span>
            <h1>
              {tab === 'overview'
                ? 'Studio Overview'
                : tab === 'appointments'
                  ? 'All Appointments'
                  : tab === 'services'
                    ? 'Rituals & Pricing'
                    : tab === 'staff'
                      ? 'Studio Artists'
                      : tab === 'customers'
                        ? 'Registered Guests'
                        : 'Guest Inquiries'}
            </h1>
          </div>
          <button className="button button-outline" onClick={loadAll}>
            <Sparkles size={14} /> Refresh DB
          </button>
        </header>

        {tab === 'overview' && (
          <>
            <div className="admin-kpi-grid">
              <article className="admin-kpi-card">
                <span className="eyebrow">REVENUE</span>
                <b>{money(overview?.revenue || 0)}</b>
                <small>Active & completed bookings</small>
              </article>
              <article className="admin-kpi-card">
                <span className="eyebrow">UPCOMING</span>
                <b>{overview?.upcoming || 0}</b>
                <small>{overview?.completed || 0} completed visits</small>
              </article>
              <article className="admin-kpi-card">
                <span className="eyebrow">GUESTS</span>
                <b>{overview?.customers || 0}</b>
                <small>Registered in PostgreSQL</small>
              </article>
              <article className="admin-kpi-card">
                <span className="eyebrow">NEW INQUIRIES</span>
                <b>{overview?.unreadMessages || 0}</b>
                <small>From contact page</small>
              </article>
            </div>
            <h2 className="section-sub">Latest Bookings</h2>
            <div className="appointment-list">
              {(overview?.recentAppointments || []).map((a) => (
                <article key={a.id} className="appointment-card">
                  <div className="appointment-date">
                    <span>{a.date}</span>
                    <b>{a.time}</b>
                  </div>
                  <div className="appointment-info">
                    <span className={`status-pill ${a.status}`}>{a.status}</span>
                    <h3>
                      {a.recipient} ·{' '}
                      {a.services.map((id) => services.find((s) => s.id === id)?.name || id).join(', ')}
                    </h3>
                    <p>
                      {a.ownerEmail} · Artist: {a.expert}
                    </p>
                  </div>
                  <b>{money(a.total)}</b>
                  <div className="admin-row-actions">
                    {a.status === 'upcoming' && (
                      <button
                        className="admin-chip-btn"
                        onClick={() => updateApptStatus(a.id, 'completed')}
                      >
                        <Check size={13} /> Complete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {tab === 'appointments' && (
          <>
            <div className="appointment-filters">
              <input
                placeholder="Search guest, email, ritual, or date..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All statuses</option>
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="appointment-list">
              {filteredAppointments.map((a) => (
                <article key={a.id} className="appointment-card">
                  <div className="appointment-date">
                    <span>{a.date}</span>
                    <b>{a.time}</b>
                  </div>
                  <div className="appointment-info">
                    <span className={`status-pill ${a.status}`}>{a.status}</span>
                    <h3>
                      {a.recipient} ·{' '}
                      {a.services.map((id) => services.find((s) => s.id === id)?.name || id).join(' + ')}
                    </h3>
                    <p>
                      {a.ownerEmail} · Artist: {a.expert}
                    </p>
                  </div>
                  <b>{money(a.total)}</b>
                  <div className="admin-row-actions">
                    <select
                      value={a.status}
                      onChange={(e) =>
                        updateApptStatus(a.id, e.target.value as AppointmentItem['status'])
                      }
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button className="admin-icon-btn" onClick={() => deleteAppt(a.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {tab === 'services' && (
          <div className="admin-split-grid">
            <form className="admin-form-card" onSubmit={createService}>
              <span className="eyebrow">ADD NEW RITUAL</span>
              <h3>Create Service</h3>
              <label>
                Name
                <input
                  required
                  value={newSvc.name}
                  onChange={(e) => setNewSvc({ ...newSvc, name: e.target.value })}
                />
              </label>
              <label>
                Category
                <select
                  value={newSvc.category}
                  onChange={(e) => setNewSvc({ ...newSvc, category: e.target.value })}
                >
                  <option>Hair ritual</option>
                  <option>Skin ritual</option>
                  <option>Artistry</option>
                </select>
              </label>
              <div className="admin-two-col">
                <label>
                  Duration (min)
                  <input
                    type="number"
                    required
                    value={newSvc.duration}
                    onChange={(e) => setNewSvc({ ...newSvc, duration: e.target.value })}
                  />
                </label>
                <label>
                  Price (INR)
                  <input
                    type="number"
                    required
                    value={newSvc.price}
                    onChange={(e) => setNewSvc({ ...newSvc, price: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Description
                <input
                  required
                  value={newSvc.description}
                  onChange={(e) => setNewSvc({ ...newSvc, description: e.target.value })}
                />
              </label>
              <button className="button button-dark" type="submit">
                <Plus size={14} /> Add ritual
              </button>
            </form>
            <div className="admin-list-col">
              {services.map((s) => (
                <article key={s.id} className="admin-item-card">
                  <img src={s.image} alt={s.name} />
                  <div className="admin-item-body">
                    <span className="eyebrow">
                      {s.category} · {s.duration} MIN
                    </span>
                    <h4>{s.name}</h4>
                    <p>{s.description}</p>
                    <b>{money(s.price)}</b>
                  </div>
                  <div className="admin-row-actions">
                    <button className="admin-chip-btn" onClick={() => toggleService(s)}>
                      {s.active ? 'Active' : 'Hidden'}
                    </button>
                    <button className="admin-icon-btn" onClick={() => removeService(s.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === 'staff' && (
          <div className="admin-split-grid">
            <form className="admin-form-card" onSubmit={createArtist}>
              <span className="eyebrow">ADD STUDIO ARTIST</span>
              <h3>Add Team Member</h3>
              <label>
                Name
                <input
                  required
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                />
              </label>
              <label>
                Role
                <input
                  required
                  value={newStaff.role}
                  onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                />
              </label>
              <div className="admin-two-col">
                <label>
                  Experience
                  <input
                    value={newStaff.experience}
                    onChange={(e) => setNewStaff({ ...newStaff, experience: e.target.value })}
                  />
                </label>
                <label>
                  Rating
                  <input
                    value={newStaff.rating}
                    onChange={(e) => setNewStaff({ ...newStaff, rating: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Bio
                <input
                  value={newStaff.bio}
                  onChange={(e) => setNewStaff({ ...newStaff, bio: e.target.value })}
                />
              </label>
              <button className="button button-dark" type="submit">
                <Plus size={14} /> Add artist
              </button>
            </form>
            <div className="admin-list-col">
              {staffList.map((p) => (
                <article key={p.id} className="admin-item-card">
                  <img src={p.image} alt={p.name} />
                  <div className="admin-item-body">
                    <span className="eyebrow">
                      {p.experience} · ★ {p.rating}
                    </span>
                    <h4>{p.name}</h4>
                    <p>{p.role}</p>
                  </div>
                  <div className="admin-row-actions">
                    <button className="admin-chip-btn" onClick={() => toggleArtist(p)}>
                      {p.active ? 'Active' : 'Inactive'}
                    </button>
                    <button className="admin-icon-btn" onClick={() => removeArtist(p.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="appointment-list">
            {customers.map((u) => (
              <article key={u.id} className="appointment-card">
                <div className="appointment-date">
                  <b>{u.name[0]}</b>
                  <small>{u.role}</small>
                </div>
                <div className="appointment-info">
                  <span className={`status-pill ${u.role === 'admin' ? 'completed' : ''}`}>
                    {u.role}
                  </span>
                  <h3>{u.name}</h3>
                  <p>
                    {u.email} {u.phone ? `· ${u.phone}` : ''}
                  </p>
                </div>
                <div>
                  <b>{money(u.totalSpent)}</b>
                  <small style={{ display: 'block', color: '#766b7c' }}>
                    {u.appointmentCount} bookings
                  </small>
                </div>
                <div />
              </article>
            ))}
          </div>
        )}

        {tab === 'messages' && (
          <div className="appointment-list">
            {messages.map((m) => (
              <article key={m.id} className="appointment-card">
                <div className="appointment-date">
                  <Mail size={16} />
                  <small>{m.status}</small>
                </div>
                <div className="appointment-info">
                  <span className={`status-pill ${m.status === 'new' ? '' : 'completed'}`}>
                    {m.status}
                  </span>
                  <h3>
                    {m.name} · <small>{m.email}</small>
                  </h3>
                  <p>{m.message}</p>
                </div>
                <div />
                <div className="admin-row-actions">
                  {m.status !== 'read' && (
                    <button className="admin-chip-btn" onClick={() => updateMsgStatus(m.id, 'read')}>
                      Mark read
                    </button>
                  )}
                  {m.status !== 'replied' && (
                    <button
                      className="admin-chip-btn"
                      onClick={() => updateMsgStatus(m.id, 'replied')}
                    >
                      <Check size={13} /> Replied
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {toast && (
        <div className="toast-note">
          <Check size={15} /> {toast}
        </div>
      )}
    </div>
  )
}

