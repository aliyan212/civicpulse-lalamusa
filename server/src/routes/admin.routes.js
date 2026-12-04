import { Router } from 'express';
import { db } from '../db/adapter.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { adminUserUpdateSchema, formatZodError } from '../utils/validation.js';

const router = Router();

// GET /api/admin/users (MUNICIPAL_ADMIN)
router.get('/users', authenticate, requireRole('MUNICIPAL_ADMIN'), async (_req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.crew_id, u.is_active, u.created_at,
              fc.crew_code, fc.name AS crew_name
       FROM users u
       LEFT JOIN field_crews fc ON fc.id = u.crew_id
       ORDER BY u.id ASC`
    );
    return res.json({
      users: rows.map((r) => ({
        id: Number(r.id),
        fullName: r.full_name,
        email: r.email,
        phone: r.phone || '',
        role: r.role,
        crewId: r.crew_id != null ? Number(r.crew_id) : null,
        crewCode: r.crew_code ?? null,
        crewName: r.crew_name ?? null,
        isActive: Boolean(r.is_active),
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/users/:id (MUNICIPAL_ADMIN)
router.patch('/users/:id', authenticate, requireRole('MUNICIPAL_ADMIN'), async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const existing = await db.get('SELECT * FROM users WHERE id = ?', [targetId]);
    if (!existing) return res.status(404).json({ error: 'User not found.' });

    const parsed = adminUserUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }

    const nextRole = parsed.data.role ?? existing.role;
    const nextCrewId =
      parsed.data.crewId !== undefined
        ? nextRole === 'FIELD_TECHNICIAN'
          ? parsed.data.crewId
          : null
        : nextRole === 'FIELD_TECHNICIAN'
          ? existing.crew_id
          : null;
    const nextActive = parsed.data.isActive !== undefined ? parsed.data.isActive : Boolean(existing.is_active);

    if (targetId === req.user.id && !nextActive) {
      return res.status(400).json({ error: 'You cannot deactivate your own active admin account.' });
    }

    await db.run(
      `UPDATE users SET role = ?, crew_id = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [nextRole, nextCrewId, nextActive, targetId]
    );

    const updated = await db.get(
      `SELECT u.*, fc.crew_code, fc.name AS crew_name
       FROM users u LEFT JOIN field_crews fc ON fc.id = u.crew_id WHERE u.id = ?`,
      [targetId]
    );

    return res.json({
      user: {
        id: Number(updated.id),
        fullName: updated.full_name,
        email: updated.email,
        phone: updated.phone || '',
        role: updated.role,
        crewId: updated.crew_id != null ? Number(updated.crew_id) : null,
        crewCode: updated.crew_code ?? null,
        crewName: updated.crew_name ?? null,
        isActive: Boolean(updated.is_active),
        createdAt: updated.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/analytics (DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.get(
  '/analytics',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  async (_req, res, next) => {
    try {
      const byStatus = await db.all(
        `SELECT status, COUNT(*) AS count FROM incident_reports GROUP BY status`
      );
      const byCategory = await db.all(
        `SELECT category, COUNT(*) AS count FROM incident_reports GROUP BY category ORDER BY count DESC`
      );
      const byZone = await db.all(
        `SELECT z.id, z.zone_code, z.name, z.sla_hours,
                COUNT(ir.id) AS total_incidents,
                SUM(CASE WHEN ir.status IN ('CLOSED', 'PENDING_CONFIRMATION') THEN 1 ELSE 0 END) AS resolved_incidents,
                SUM(CASE WHEN ir.status IN ('SUBMITTED', 'TRIAGED', 'DISPATCHED', 'IN_PROGRESS', 'REOPENED') THEN 1 ELSE 0 END) AS active_incidents
         FROM district_zones z
         LEFT JOIN incident_reports ir ON ir.zone_id = z.id
         GROUP BY z.id, z.zone_code, z.name, z.sla_hours
         ORDER BY total_incidents DESC`
      );
      const crewLoad = await db.all(
        `SELECT fc.id, fc.crew_code, fc.name, fc.specialty, fc.status, fc.max_active_orders,
                (SELECT COUNT(*) FROM dispatch_orders d
                 WHERE d.crew_id = fc.id AND d.status IN ('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS')) AS active_orders,
                (SELECT COUNT(*) FROM dispatch_orders d
                 WHERE d.crew_id = fc.id AND d.status = 'COMPLETED') AS completed_orders
         FROM field_crews fc
         ORDER BY fc.crew_code ASC`
      );

      const totals = await db.get(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) AS closed,
                SUM(CASE WHEN status = 'MERGED' THEN 1 ELSE 0 END) AS merged,
                SUM(CASE WHEN status = 'PENDING_CONFIRMATION' THEN 1 ELSE 0 END) AS pending_confirmation,
                SUM(CASE WHEN status IN ('SUBMITTED', 'TRIAGED', 'DISPATCHED', 'IN_PROGRESS', 'REOPENED') THEN 1 ELSE 0 END) AS open_active
         FROM incident_reports`
      );

      const proofCount = await db.get('SELECT COUNT(*) AS count FROM resolution_proofs');

      const totalNonMerged = Number(totals?.total ?? 0) - Number(totals?.merged ?? 0);
      const resolvedCount = Number(totals?.closed ?? 0) + Number(totals?.pending_confirmation ?? 0);
      const slaRate = totalNonMerged > 0 ? Math.round((resolvedCount / totalNonMerged) * 100) : 100;

      return res.json({
        summary: {
          totalIncidents: Number(totals?.total ?? 0),
          openActive: Number(totals?.open_active ?? 0),
          pendingConfirmation: Number(totals?.pending_confirmation ?? 0),
          closed: Number(totals?.closed ?? 0),
          mergedDuplicates: Number(totals?.merged ?? 0),
          totalProofsUploaded: Number(proofCount?.count ?? 0),
          resolutionRatePercent: slaRate,
        },
        byStatus: byStatus.map((r) => ({ status: r.status, count: Number(r.count) })),
        byCategory: byCategory.map((r) => ({ category: r.category, count: Number(r.count) })),
        byZone: byZone.map((r) => ({
          id: Number(r.id),
          zoneCode: r.zone_code,
          name: r.name,
          slaHours: Number(r.sla_hours),
          totalIncidents: Number(r.total_incidents ?? 0),
          resolvedIncidents: Number(r.resolved_incidents ?? 0),
          activeIncidents: Number(r.active_incidents ?? 0),
        })),
        crewLoad: crewLoad.map((c) => ({
          id: Number(c.id),
          crewCode: c.crew_code,
          name: c.name,
          specialty: c.specialty,
          status: c.status,
          maxActiveOrders: Number(c.max_active_orders),
          activeOrders: Number(c.active_orders ?? 0),
          completedOrders: Number(c.completed_orders ?? 0),
        })),
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
