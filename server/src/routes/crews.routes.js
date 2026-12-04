import { Router } from 'express';
import { db } from '../db/adapter.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { crewCreateSchema, crewUpdateSchema, formatZodError } from '../utils/validation.js';

const router = Router();

function serializeCrew(row) {
  return {
    id: Number(row.id),
    crewCode: row.crew_code,
    name: row.name,
    specialty: row.specialty,
    zoneId: Number(row.zone_id),
    zoneName: row.zone_name ?? null,
    zoneCode: row.zone_code ?? null,
    status: row.status,
    maxActiveOrders: Number(row.max_active_orders),
    activeOrders: Number(row.active_orders ?? 0),
    memberCount: Number(row.member_count ?? 0),
    createdAt: row.created_at,
  };
}

// GET /api/crews
router.get(
  '/',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'FIELD_TECHNICIAN', 'MUNICIPAL_ADMIN'),
  async (_req, res, next) => {
    try {
      const rows = await db.all(
        `SELECT fc.*, z.name AS zone_name, z.zone_code,
                (SELECT COUNT(*) FROM dispatch_orders d
                 WHERE d.crew_id = fc.id AND d.status IN ('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS')) AS active_orders,
                (SELECT COUNT(*) FROM users u WHERE u.crew_id = fc.id AND u.role = 'FIELD_TECHNICIAN') AS member_count
         FROM field_crews fc
         JOIN district_zones z ON z.id = fc.zone_id
         ORDER BY fc.crew_code ASC`
      );
      return res.json({ crews: rows.map(serializeCrew) });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/crews (MUNICIPAL_ADMIN)
router.post('/', authenticate, requireRole('MUNICIPAL_ADMIN'), async (req, res, next) => {
  try {
    const parsed = crewCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }
    const { crewCode, name, specialty, zoneId, status, maxActiveOrders } = parsed.data;
    const zone = await db.get('SELECT id FROM district_zones WHERE id = ?', [zoneId]);
    if (!zone) return res.status(400).json({ error: 'Selected district zone does not exist.' });

    const dup = await db.get('SELECT id FROM field_crews WHERE UPPER(crew_code) = ?', [crewCode]);
    if (dup) return res.status(409).json({ error: `Crew code ${crewCode} already exists.` });

    const id = await db.insert(
      `INSERT INTO field_crews (crew_code, name, specialty, zone_id, status, max_active_orders)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [crewCode, name, specialty, zoneId, status, maxActiveOrders]
    );
    const created = await db.get(
      `SELECT fc.*, z.name AS zone_name, z.zone_code
       FROM field_crews fc JOIN district_zones z ON z.id = fc.zone_id WHERE fc.id = ?`,
      [id]
    );
    return res.status(201).json({ crew: serializeCrew(created) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/crews/:id (MUNICIPAL_ADMIN, DISPATCH_OFFICER)
router.patch(
  '/:id',
  authenticate,
  requireRole('MUNICIPAL_ADMIN', 'DISPATCH_OFFICER'),
  async (req, res, next) => {
    try {
      const crewId = Number(req.params.id);
      const existing = await db.get('SELECT * FROM field_crews WHERE id = ?', [crewId]);
      if (!existing) return res.status(404).json({ error: 'Field crew not found.' });

      const parsed = crewUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const d = parsed.data;
      await db.run(
        `UPDATE field_crews
         SET crew_code = ?, name = ?, specialty = ?, zone_id = ?, status = ?, max_active_orders = ?
         WHERE id = ?`,
        [
          d.crewCode ?? existing.crew_code,
          d.name ?? existing.name,
          d.specialty ?? existing.specialty,
          d.zoneId ?? existing.zone_id,
          d.status ?? existing.status,
          d.maxActiveOrders ?? existing.max_active_orders,
          crewId,
        ]
      );
      const updated = await db.get(
        `SELECT fc.*, z.name AS zone_name, z.zone_code,
                (SELECT COUNT(*) FROM dispatch_orders d
                 WHERE d.crew_id = fc.id AND d.status IN ('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS')) AS active_orders
         FROM field_crews fc JOIN district_zones z ON z.id = fc.zone_id WHERE fc.id = ?`,
        [crewId]
      );
      return res.json({ crew: serializeCrew(updated) });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/crews/:id (MUNICIPAL_ADMIN)
router.delete('/:id', authenticate, requireRole('MUNICIPAL_ADMIN'), async (req, res, next) => {
  try {
    const crewId = Number(req.params.id);
    const existing = await db.get('SELECT id FROM field_crews WHERE id = ?', [crewId]);
    if (!existing) return res.status(404).json({ error: 'Field crew not found.' });

    const orders = await db.get('SELECT COUNT(*) AS c FROM dispatch_orders WHERE crew_id = ?', [crewId]);
    if (Number(orders?.c ?? 0) > 0) {
      return res.status(409).json({ error: 'Cannot delete a crew that has existing dispatch orders.' });
    }

    await db.run('UPDATE users SET crew_id = NULL WHERE crew_id = ?', [crewId]);
    await db.run('DELETE FROM field_crews WHERE id = ?', [crewId]);
    return res.json({ deleted: true, id: crewId });
  } catch (err) {
    return next(err);
  }
});

export default router;
