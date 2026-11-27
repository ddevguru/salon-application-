import 'dotenv/config'
import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { initDatabase, pool } from './db'

const app = express()
const PORT = Number(process.env.PORT || process.env.EXPRESS_PORT || 4000)
const JWT_SECRET = process.env.JWT_SECRET || 'glow-salon-dev-secret-change-in-production'

app.use(cors())
app.use(express.json())

type JwtPayload = {
  id: string
  email: string
  role: 'customer' | 'admin'
}

interface AuthRequest extends Request {
  user?: JwtPayload
}

function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET) as JwtPayload
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired session.' })
  }
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Admin access required.' })
      return
    }
    next()
  })
}

// Ensure DB schema is initialized before handling API requests
app.use(async (_req, _res, next) => {
  try {
    await initDatabase()
    next()
  } catch (err) {
    next(err)
  }
})

// Health check
app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true, database: 'postgresql' })
  } catch (err) {
    next(err)
  }
})

// Public catalog
app.get('/api/services', async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, category, duration, price, image, description, active FROM services WHERE active = TRUE ORDER BY created_at ASC'
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.get('/api/staff', async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, role, rating, experience, bio, image, services, active FROM staff WHERE active = TRUE ORDER BY created_at ASC'
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

// Availability check (public for booking calendar)
app.get('/api/appointments/availability', async (req, res, next) => {
  try {
    const date = String(req.query.date || '')
    const expert = String(req.query.expert || 'any')
    if (!date) {
      res.json({ busySlots: [] })
      return
    }
    const result = await pool.query<{ time: string }>(
      `SELECT DISTINCT time FROM appointments
       WHERE date = $1 AND status = 'upcoming' AND ($2 = 'any' OR expert = 'any' OR expert = $2)`,
      [date, expert]
    )
    res.json({ busySlots: result.rows.map((r) => r.time) })
  } catch (err) {
    next(err)
  }
})

// Auth routes
app.post('/api/auth/signup', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const phone = String(req.body?.phone || '').trim()
    const password = String(req.body?.password || '')

    if (!name) {
      res.status(400).json({ error: 'Please add your name so we know what to call you.' })
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' })
      return
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Please use at least 6 characters for your password.' })
      return
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email])
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists. Try signing in.' })
      return
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const inserted = await pool.query<{
      id: string
      name: string
      email: string
      phone: string
      role: 'customer' | 'admin'
    }>(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'customer')
       RETURNING id, name, email, phone, role`,
      [name, email, phone, passwordHash]
    )

    const user = inserted.rows[0]
    const token = signToken({ id: user.id, email: user.email, role: user.role })
    res.status(201).json({ user, token })
  } catch (err) {
    next(err)
  }
})

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')

    const result = await pool.query<{
      id: string
      name: string
      email: string
      phone: string
      password_hash: string
      role: 'customer' | 'admin'
    }>('SELECT id, name, email, phone, password_hash, role FROM users WHERE email = $1', [email])

    const account = result.rows[0]
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      res.status(401).json({ error: 'We couldn’t find a match. Check your details or create an account.' })
      return
    }

    const user = {
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role,
    }
    const token = signToken({ id: user.id, email: user.email, role: user.role })
    res.json({ user, token })
  } catch (err) {
    next(err)
  }
})

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, phone, role FROM users WHERE id = $1',
      [req.user!.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ error: 'User not found.' })
      return
    }
    res.json({ user: result.rows[0] })
  } catch (err) {
    next(err)
  }
})

app.patch('/api/auth/profile', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const name = String(req.body?.name || '').trim()
    const phone = String(req.body?.phone || '').trim()
    if (!name) {
      res.status(400).json({ error: 'Name is required.' })
      return
    }
    const result = await pool.query(
      `UPDATE users SET name = $1, phone = $2 WHERE id = $3
       RETURNING id, name, email, phone, role`,
      [name, phone, req.user!.id]
    )
    res.json({ user: result.rows[0] })
  } catch (err) {
    next(err)
  }
})

// Customer appointments
app.get('/api/appointments', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, owner_email AS "ownerEmail", recipient, phone, services, expert, date, time, total, status, notes, created_at AS "createdAt"
       FROM appointments
       WHERE owner_email = $1
       ORDER BY created_at DESC`,
      [req.user!.email]
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.post('/api/appointments', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const recipient = String(req.body?.recipient || '').trim()
    const phone = String(req.body?.phone || '').trim()
    const selectedServices = Array.isArray(req.body?.services) ? req.body.services.map(String) : []
    const expert = String(req.body?.expert || 'any')
    const date = String(req.body?.date || '')
    const time = String(req.body?.time || '')

    if (!recipient || !selectedServices.length || !date || !time) {
      res.status(400).json({ error: 'Missing required appointment fields.' })
      return
    }

    // Check slot conflict
    const conflict = await pool.query(
      `SELECT id FROM appointments
       WHERE date = $1 AND time = $2 AND status = 'upcoming' AND ($3 = 'any' OR expert = 'any' OR expert = $3)`,
      [date, time, expert]
    )
    if (conflict.rows.length > 0) {
      res.status(409).json({ error: 'That time slot is no longer available. Please choose another.' })
      return
    }

    // Compute authoritative total from PostgreSQL services table
    const priceRes = await pool.query<{ sum: string }>(
      'SELECT COALESCE(SUM(price), 0) AS sum FROM services WHERE id = ANY($1::text[])',
      [selectedServices]
    )
    const total = Number(priceRes.rows[0]?.sum || 0)

    const inserted = await pool.query(
      `INSERT INTO appointments (user_id, owner_email, recipient, phone, services, expert, date, time, total, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'upcoming')
       RETURNING id, owner_email AS "ownerEmail", recipient, phone, services, expert, date, time, total, status, notes, created_at AS "createdAt"`,
      [req.user!.id, req.user!.email, recipient, phone, selectedServices, expert, date, time, total]
    )
    res.status(201).json(inserted.rows[0])
  } catch (err) {
    next(err)
  }
})

app.patch('/api/appointments/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params
    const existing = await pool.query(
      'SELECT id, owner_email, expert, status FROM appointments WHERE id = $1',
      [id]
    )
    const appt = existing.rows[0]
    if (!appt) {
      res.status(404).json({ error: 'Appointment not found.' })
      return
    }
    if (appt.owner_email !== req.user!.email && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized.' })
      return
    }

    const nextStatus = req.body?.status as string | undefined
    const nextDate = req.body?.date as string | undefined
    const nextTime = req.body?.time as string | undefined

    if (nextDate && nextTime) {
      const conflict = await pool.query(
        `SELECT id FROM appointments
         WHERE id <> $1 AND date = $2 AND time = $3 AND status = 'upcoming' AND ($4 = 'any' OR expert = 'any' OR expert = $4)`,
        [id, nextDate, nextTime, appt.expert]
      )
      if (conflict.rows.length > 0) {
        res.status(409).json({ error: 'That time is no longer available. Please choose another.' })
        return
      }
    }

    const updated = await pool.query(
      `UPDATE appointments
       SET status = COALESCE($1, status),
           date = COALESCE($2, date),
           time = COALESCE($3, time)
       WHERE id = $4
       RETURNING id, owner_email AS "ownerEmail", recipient, phone, services, expert, date, time, total, status, notes, created_at AS "createdAt"`,
      [nextStatus || null, nextDate || null, nextTime || null, id]
    )
    res.json(updated.rows[0])
  } catch (err) {
    next(err)
  }
})

// Contact form
app.post('/api/contact', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const message = String(req.body?.message || '').trim()

    if (!name || !email || !message) {
      res.status(400).json({ error: 'Please fill in your name, email, and message.' })
      return
    }

    const inserted = await pool.query(
      `INSERT INTO contact_messages (name, email, message, status)
       VALUES ($1, $2, $3, 'new')
       RETURNING id, name, email, message, status, created_at AS "createdAt"`,
      [name, email, message]
    )
    res.status(201).json(inserted.rows[0])
  } catch (err) {
    next(err)
  }
})

// ================= ADMIN PANEL APIs =================

app.get('/api/admin/overview', requireAdmin, async (_req, res, next) => {
  try {
    const [apptStats, userStats, msgStats, recentAppts] = await Promise.all([
      pool.query<{
        total_revenue: string
        upcoming_count: string
        completed_count: string
        cancelled_count: string
        total_count: string
      }>(
        `SELECT
           COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total ELSE 0 END), 0) AS total_revenue,
           COUNT(*) FILTER (WHERE status = 'upcoming') AS upcoming_count,
           COUNT(*) FILTER (WHERE status = 'completed') AS completed_count,
           COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled_count,
           COUNT(*) AS total_count
         FROM appointments`
      ),
      pool.query<{ count: string }>("SELECT COUNT(*) FROM users WHERE role = 'customer'"),
      pool.query<{ count: string }>("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'"),
      pool.query(
        `SELECT id, owner_email AS "ownerEmail", recipient, phone, services, expert, date, time, total, status, notes, created_at AS "createdAt"
         FROM appointments ORDER BY created_at DESC LIMIT 6`
      ),
    ])

    const stats = apptStats.rows[0]
    res.json({
      revenue: Number(stats?.total_revenue || 0),
      upcoming: Number(stats?.upcoming_count || 0),
      completed: Number(stats?.completed_count || 0),
      cancelled: Number(stats?.cancelled_count || 0),
      totalAppointments: Number(stats?.total_count || 0),
      customers: Number(userStats.rows[0]?.count || 0),
      unreadMessages: Number(msgStats.rows[0]?.count || 0),
      recentAppointments: recentAppts.rows,
    })
  } catch (err) {
    next(err)
  }
})

app.get('/api/admin/appointments', requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, owner_email AS "ownerEmail", recipient, phone, services, expert, date, time, total, status, notes, created_at AS "createdAt"
       FROM appointments ORDER BY date DESC, created_at DESC`
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.patch('/api/admin/appointments/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params
    const { status, date, time, notes, expert } = req.body || {}
    const result = await pool.query(
      `UPDATE appointments
       SET status = COALESCE($1, status),
           date = COALESCE($2, date),
           time = COALESCE($3, time),
           notes = COALESCE($4, notes),
           expert = COALESCE($5, expert)
       WHERE id = $6
       RETURNING id, owner_email AS "ownerEmail", recipient, phone, services, expert, date, time, total, status, notes, created_at AS "createdAt"`,
      [status || null, date || null, time || null, notes ?? null, expert || null, id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ error: 'Appointment not found.' })
      return
    }
    res.json(result.rows[0])
  } catch (err) {
    next(err)
  }
})

app.delete('/api/admin/appointments/:id', requireAdmin, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM appointments WHERE id = $1', [req.params.id])
    res.json({ deleted: true })
  } catch (err) {
    next(err)
  }
})

// Admin Services CRUD
app.get('/api/admin/services', requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, category, duration, price, image, description, active FROM services ORDER BY created_at ASC'
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.post('/api/admin/services', requireAdmin, async (req, res, next) => {
  try {
    const { id, name, category, duration, price, image, description } = req.body || {}
    const slug = (id || name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    if (!slug || !name || !category || !duration || !price) {
      res.status(400).json({ error: 'Service name, category, duration, and price are required.' })
      return
    }
    const inserted = await pool.query(
      `INSERT INTO services (id, name, category, duration, price, image, description, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING id, name, category, duration, price, image, description, active`,
      [
        slug,
        name,
        category,
        Number(duration),
        Number(price),
        image || 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=1000&q=85',
        description || '',
      ]
    )
    res.status(201).json(inserted.rows[0])
  } catch (err) {
    next(err)
  }
})

app.patch('/api/admin/services/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name, category, duration, price, image, description, active } = req.body || {}
    const updated = await pool.query(
      `UPDATE services
       SET name = COALESCE($1, name),
           category = COALESCE($2, category),
           duration = COALESCE($3, duration),
           price = COALESCE($4, price),
           image = COALESCE($5, image),
           description = COALESCE($6, description),
           active = COALESCE($7, active)
       WHERE id = $8
       RETURNING id, name, category, duration, price, image, description, active`,
      [
        name ?? null,
        category ?? null,
        duration !== undefined ? Number(duration) : null,
        price !== undefined ? Number(price) : null,
        image ?? null,
        description ?? null,
        typeof active === 'boolean' ? active : null,
        req.params.id,
      ]
    )
    res.json(updated.rows[0])
  } catch (err) {
    next(err)
  }
})

app.delete('/api/admin/services/:id', requireAdmin, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM services WHERE id = $1', [req.params.id])
    res.json({ deleted: true })
  } catch (err) {
    next(err)
  }
})

// Admin Staff CRUD
app.get('/api/admin/staff', requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, role, rating, experience, bio, image, services, active FROM staff ORDER BY created_at ASC'
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.post('/api/admin/staff', requireAdmin, async (req, res, next) => {
  try {
    const { id, name, role, rating, experience, bio, image, services } = req.body || {}
    const slug = (id || name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    if (!slug || !name || !role) {
      res.status(400).json({ error: 'Artist name and role are required.' })
      return
    }
    const inserted = await pool.query(
      `INSERT INTO staff (id, name, role, rating, experience, bio, image, services, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id, name, role, rating, experience, bio, image, services, active`,
      [
        slug,
        name,
        role,
        rating || '4.95',
        experience || '5 years',
        bio || '',
        image || 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=85',
        Array.isArray(services) ? services : [],
      ]
    )
    res.status(201).json(inserted.rows[0])
  } catch (err) {
    next(err)
  }
})

app.patch('/api/admin/staff/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name, role, rating, experience, bio, image, services, active } = req.body || {}
    const updated = await pool.query(
      `UPDATE staff
       SET name = COALESCE($1, name),
           role = COALESCE($2, role),
           rating = COALESCE($3, rating),
           experience = COALESCE($4, experience),
           bio = COALESCE($5, bio),
           image = COALESCE($6, image),
           services = COALESCE($7, services),
           active = COALESCE($8, active)
       WHERE id = $9
       RETURNING id, name, role, rating, experience, bio, image, services, active`,
      [
        name ?? null,
        role ?? null,
        rating ?? null,
        experience ?? null,
        bio ?? null,
        image ?? null,
        Array.isArray(services) ? services : null,
        typeof active === 'boolean' ? active : null,
        req.params.id,
      ]
    )
    res.json(updated.rows[0])
  } catch (err) {
    next(err)
  }
})

app.delete('/api/admin/staff/:id', requireAdmin, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM staff WHERE id = $1', [req.params.id])
    res.json({ deleted: true })
  } catch (err) {
    next(err)
  }
})

// Admin Users & Messages
app.get('/api/admin/users', requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at AS "createdAt",
              COUNT(a.id)::int AS "appointmentCount",
              COALESCE(SUM(CASE WHEN a.status <> 'cancelled' THEN a.total ELSE 0 END), 0)::int AS "totalSpent"
       FROM users u
       LEFT JOIN appointments a ON a.owner_email = u.email
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.get('/api/admin/messages', requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, message, status, created_at AS "createdAt"
       FROM contact_messages ORDER BY created_at DESC`
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

app.patch('/api/admin/messages/:id', requireAdmin, async (req, res, next) => {
  try {
    const status = String(req.body?.status || 'read')
    const result = await pool.query(
      `UPDATE contact_messages SET status = $1 WHERE id = $2
       RETURNING id, name, email, message, status, created_at AS "createdAt"`,
      [status, req.params.id]
    )
    res.json(result.rows[0])
  } catch (err) {
    next(err)
  }
})

// Express global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Express API Error]', err)
  res.status(500).json({ error: err.message || 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`Glow Express API listening on http://localhost:${PORT}`)
})

