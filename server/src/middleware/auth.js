import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db } from '../db/adapter.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, crewId: user.crew_id ?? null },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    }

    const payload = jwt.verify(token, config.jwtSecret);
    const user = await db.get(
      `SELECT id, full_name, email, phone, role, crew_id, is_active, created_at
       FROM users WHERE id = ?`,
      [payload.sub]
    );

    if (!user) {
      return res.status(401).json({ error: 'Session invalid: user account not found.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account has been deactivated by an administrator.' });
    }

    req.user = {
      id: Number(user.id),
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      crewId: user.crew_id != null ? Number(user.crew_id) : null,
      isActive: Boolean(user.is_active),
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: requires role ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}
