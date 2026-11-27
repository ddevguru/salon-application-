import fs from 'node:fs'
import path from 'node:path'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'
import { services as defaultServices, staff as defaultStaff } from '../components/salon-data'

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/glow_salon'

const isLocalDb =
  connectionString.includes('localhost') || connectionString.includes('127.0.0.1')

export const pool = new Pool({
  connectionString,
  ssl: isLocalDb ? false : { rejectUnauthorized: false },
})

let initialized = false

/**
 * Ensures PostgreSQL tables exist and seeds initial salon data idempotently.
 */
export async function initDatabase(): Promise<void> {
  if (initialized) return

  const schemaPath = path.join(process.cwd(), 'server', 'schema.sql')
  const schemaSql = fs.readFileSync(schemaPath, 'utf8')
  await pool.query(schemaSql)

  // Seed services if empty
  const serviceCount = await pool.query<{ count: string }>('SELECT COUNT(*) FROM services')
  if (Number(serviceCount.rows[0]?.count || 0) === 0) {
    for (const s of defaultServices) {
      await pool.query(
        `INSERT INTO services (id, name, category, duration, price, image, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
        [s.id, s.name, s.category, s.duration, s.price, s.image, s.description]
      )
    }
  }

  // Seed staff if empty
  const staffCount = await pool.query<{ count: string }>('SELECT COUNT(*) FROM staff')
  if (Number(staffCount.rows[0]?.count || 0) === 0) {
    for (const p of defaultStaff) {
      await pool.query(
        `INSERT INTO staff (id, name, role, rating, experience, bio, image, services)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO NOTHING`,
        [p.id, p.name, p.role, p.rating, p.experience, p.bio, p.image, p.services]
      )
    }
  }

  // Seed default admin & demo customer if users table is empty
  const userCount = await pool.query<{ count: string }>('SELECT COUNT(*) FROM users')
  if (Number(userCount.rows[0]?.count || 0) === 0) {
    const adminHash = await bcrypt.hash('admin123', 10)
    const guestHash = await bcrypt.hash('glow123', 10)

    await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'admin'), ($5, $6, $7, $8, 'customer')
       ON CONFLICT (email) DO NOTHING`,
      [
        'Studio Admin',
        'admin@glowbeauty.in',
        '+91 22 4890 0210',
        adminHash,
        'Ananya Shah',
        'ananya@example.com',
        '+91 98765 43210',
        guestHash,
      ]
    )

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 2)
    const nextDate = tomorrow.toISOString().slice(0, 10)

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 4)
    const pastDate = yesterday.toISOString().slice(0, 10)

    await pool.query(
      `INSERT INTO appointments (owner_email, recipient, phone, services, expert, date, time, total, status)
       VALUES
         ($1, $2, $3, $4, $5, $6, $7, $8, 'upcoming'),
         ($9, $10, $11, $12, $13, $14, $15, $16, 'completed')`,
      [
        'ananya@example.com',
        'Ananya Shah',
        '+91 98765 43210',
        ['facial', 'blowout'],
        'isha',
        nextDate,
        '11:30 am',
        4600,
        'ananya@example.com',
        'Ananya Shah',
        '+91 98765 43210',
        ['hair'],
        'aanya',
        pastDate,
        '2:30 pm',
        1800,
      ]
    )

    await pool.query(
      `INSERT INTO contact_messages (name, email, message, status)
       VALUES ($1, $2, $3, 'new')`,
      [
        'Rhea Sen',
        'rhea@example.com',
        'Hi team, would love to book a bridal mehndi & facial consultation for next month.',
      ]
    )
  }

  initialized = true
}

