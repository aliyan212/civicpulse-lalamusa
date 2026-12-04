import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/adapter.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { registerSchema, loginSchema, formatZodError } from '../utils/validation.js';

const router = Router();

function serializeUser(row) {
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    crewId: row.crew_id != null ? Number(row.crew_id) : null,
    crewName: row.crew_name ?? null,
    crewCode: row.crew_code ?? null,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

// POST /api/auth/register (Public — registers CITIZEN)
router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }
    const { fullName, password, phone } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const existing = await db.get('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = await db.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, 'CITIZEN', NULL, ?)`,
      [fullName, email, passwordHash, phone || '', true]
    );

    const created = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    const token = signToken(created);
    return res.status(201).json({ token, user: serializeUser(created) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login (Public)
router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }
    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;

    const user = await db.get(
      `SELECT u.*, fc.name AS crew_name, fc.crew_code
       FROM users u
       LEFT JOIN field_crews fc ON fc.id = u.crew_id
       WHERE LOWER(u.email) = ?`,
      [email]
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'This account is deactivated. Contact a Municipal Admin.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me (Authenticated)
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await db.get(
      `SELECT u.*, fc.name AS crew_name, fc.crew_code
       FROM users u
       LEFT JOIN field_crews fc ON fc.id = u.crew_id
       WHERE u.id = ?`,
      [req.user.id]
    );
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
