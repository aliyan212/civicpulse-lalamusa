import { Router } from 'express';
import { db } from '../db/adapter.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { zoneCreateSchema, zoneUpdateSchema, formatZodError } from '../utils/validation.js';

const router = Router();

function serializeZone(row) {
  return {
    id: Number(row.id),
    zoneCode: row.zone_code,
    name: row.name,
    boundarySummary: row.boundary_summary,
    centerLat: Number(row.center_lat),
    centerLng: Number(row.center_lng),
    slaHours: Number(row.sla_hours),
    incidentCount: Number(row.incident_count ?? 0),
    crewCount: Number(row.crew_count ?? 0),
    createdAt: row.created_at,
  };
}

// GET /api/zones (Public / Auth)
router.get('/', async (_req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT z.*,
              (SELECT COUNT(*) FROM incident_reports ir WHERE ir.zone_id = z.id) AS incident_count,
              (SELECT COUNT(*) FROM field_crews fc WHERE fc.zone_id = z.id) AS crew_count
       FROM district_zones z
       ORDER BY z.zone_code ASC`
    );
    return res.json({ zones: rows.map(serializeZone) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/zones (MUNICIPAL_ADMIN)
router.post('/', authenticate, requireRole('MUNICIPAL_ADMIN'), async (req, res, next) => {
  try {
    const parsed = zoneCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }
    const { zoneCode, name, boundarySummary, centerLat, centerLng, slaHours } = parsed.data;
    const dup = await db.get('SELECT id FROM district_zones WHERE UPPER(zone_code) = ?', [zoneCode]);
    if (dup) {
      return res.status(409).json({ error: `Zone code ${zoneCode} already exists.` });
    }

    const id = await db.insert(
      `INSERT INTO district_zones (zone_code, name, boundary_summary, center_lat, center_lng, sla_hours)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [zoneCode, name, boundarySummary, centerLat, centerLng, slaHours]
    );
    const created = await db.get('SELECT * FROM district_zones WHERE id = ?', [id]);
    return res.status(201).json({ zone: serializeZone(created) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/zones/:id (MUNICIPAL_ADMIN)
router.patch('/:id', authenticate, requireRole('MUNICIPAL_ADMIN'), async (req, res, next) => {
  try {
    const zoneId = Number(req.params.id);
    const existing = await db.get('SELECT * FROM district_zones WHERE id = ?', [zoneId]);
    if (!existing) return res.status(404).json({ error: 'District zone not found.' });

    const parsed = zoneUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }
    const d = parsed.data;
    await db.run(
      `UPDATE district_zones
       SET zone_code = ?, name = ?, boundary_summary = ?, center_lat = ?, center_lng = ?, sla_hours = ?
       WHERE id = ?`,
      [
        d.zoneCode ?? existing.zone_code,
        d.name ?? existing.name,
        d.boundarySummary ?? existing.boundary_summary,
        d.centerLat ?? existing.center_lat,
        d.centerLng ?? existing.center_lng,
        d.slaHours ?? existing.sla_hours,
        zoneId,
      ]
    );
    const updated = await db.get('SELECT * FROM district_zones WHERE id = ?', [zoneId]);
    return res.json({ zone: serializeZone(updated) });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/zones/:id (MUNICIPAL_ADMIN)
router.delete('/:id', authenticate, requireRole('MUNICIPAL_ADMIN'), async (req, res, next) => {
  try {
    const zoneId = Number(req.params.id);
    const existing = await db.get('SELECT id FROM district_zones WHERE id = ?', [zoneId]);
    if (!existing) return res.status(404).json({ error: 'District zone not found.' });

    const incCount = await db.get('SELECT COUNT(*) AS c FROM incident_reports WHERE zone_id = ?', [zoneId]);
    const crewCount = await db.get('SELECT COUNT(*) AS c FROM field_crews WHERE zone_id = ?', [zoneId]);
    if (Number(incCount?.c ?? 0) > 0 || Number(crewCount?.c ?? 0) > 0) {
      return res.status(409).json({
        error: 'Cannot delete a district zone that still has linked incidents or field crews.',
      });
    }

    await db.run('DELETE FROM district_zones WHERE id = ?', [zoneId]);
    return res.json({ deleted: true, id: zoneId });
  } catch (err) {
    return next(err);
  }
});

export default router;
