import { Router } from 'express';
import { db } from '../db/adapter.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { uploadIncidentPhoto, fileToDataUrl } from '../middleware/upload.js';
import { haversineMeters, findNearestZone, generateCode } from '../utils/geo.js';
import {
  incidentCreateSchema,
  incidentUpdateSchema,
  mergeSchema,
  rejectSchema,
  confirmSchema,
  formatZodError,
} from '../utils/validation.js';

const router = Router();

function serializeIncident(row) {
  return {
    id: Number(row.id),
    trackingCode: row.tracking_code,
    reporterId: Number(row.reporter_id),
    reporterName: row.reporter_name ?? null,
    reporterEmail: row.reporter_email ?? null,
    zoneId: Number(row.zone_id),
    zoneCode: row.zone_code ?? null,
    zoneName: row.zone_name ?? null,
    slaHours: row.sla_hours != null ? Number(row.sla_hours) : null,
    mergedIntoId: row.merged_into_id != null ? Number(row.merged_into_id) : null,
    mergedIntoCode: row.merged_into_code ?? null,
    title: row.title,
    description: row.description,
    category: row.category,
    severity: row.severity,
    status: row.status,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    addressLabel: row.address_label,
    initialPhotoUrl: row.initial_photo_url ?? null,
    duplicateCount: Number(row.duplicate_count ?? 0),
    citizenFeedback: row.citizen_feedback ?? null,
    activeOrderCode: row.active_order_code ?? null,
    activeCrewName: row.active_crew_name ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const BASE_INCIDENT_SELECT = `
  SELECT ir.*,
         u.full_name AS reporter_name,
         u.email AS reporter_email,
         z.zone_code,
         z.name AS zone_name,
         z.sla_hours,
         m.tracking_code AS merged_into_code,
         (SELECT d.order_code FROM dispatch_orders d
          WHERE d.incident_id = ir.id AND d.status != 'CANCELLED'
          ORDER BY d.id DESC LIMIT 1) AS active_order_code,
         (SELECT fc.name FROM dispatch_orders d
          JOIN field_crews fc ON fc.id = d.crew_id
          WHERE d.incident_id = ir.id AND d.status != 'CANCELLED'
          ORDER BY d.id DESC LIMIT 1) AS active_crew_name
  FROM incident_reports ir
  JOIN users u ON u.id = ir.reporter_id
  JOIN district_zones z ON z.id = ir.zone_id
  LEFT JOIN incident_reports m ON m.id = ir.merged_into_id
`;

async function findNearbyDuplicates(incident, radiusMeters = 250) {
  const candidates = await db.all(
    `SELECT ir.id, ir.tracking_code, ir.title, ir.category, ir.severity, ir.status,
            ir.latitude, ir.longitude, ir.address_label, ir.duplicate_count, ir.created_at,
            u.full_name AS reporter_name
     FROM incident_reports ir
     JOIN users u ON u.id = ir.reporter_id
     WHERE ir.id != ?
       AND ir.category = ?
       AND ir.status NOT IN ('MERGED', 'CLOSED', 'REJECTED')`,
    [incident.id ?? -1, incident.category]
  );

  return candidates
    .map((c) => {
      const distanceMeters = Math.round(
        haversineMeters(
          Number(incident.latitude),
          Number(incident.longitude),
          Number(c.latitude),
          Number(c.longitude)
        )
      );
      return {
        id: Number(c.id),
        trackingCode: c.tracking_code,
        title: c.title,
        category: c.category,
        severity: c.severity,
        status: c.status,
        latitude: Number(c.latitude),
        longitude: Number(c.longitude),
        addressLabel: c.address_label,
        duplicateCount: Number(c.duplicate_count ?? 0),
        reporterName: c.reporter_name,
        distanceMeters,
        createdAt: c.created_at,
      };
    })
    .filter((c) => c.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

// GET /api/incidents/public-summary (Public — anonymized active map pins & KPIs)
router.get('/public-summary', async (_req, res, next) => {
  try {
    const pins = await db.all(
      `SELECT ir.id, ir.tracking_code, ir.title, ir.category, ir.severity, ir.status,
              ir.latitude, ir.longitude, ir.address_label, ir.created_at,
              z.name AS zone_name, z.zone_code
       FROM incident_reports ir
       JOIN district_zones z ON z.id = ir.zone_id
       WHERE ir.status NOT IN ('MERGED', 'REJECTED')
       ORDER BY ir.created_at DESC
       LIMIT 100`
    );

    const stats = await db.get(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status IN ('SUBMITTED', 'TRIAGED', 'DISPATCHED', 'IN_PROGRESS', 'REOPENED') THEN 1 ELSE 0 END) AS active,
              SUM(CASE WHEN status IN ('CLOSED', 'PENDING_CONFIRMATION') THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN status = 'MERGED' THEN 1 ELSE 0 END) AS merged
       FROM incident_reports`
    );

    const crews = await db.get(`SELECT COUNT(*) AS count FROM field_crews WHERE status != 'OFF_DUTY'`);
    const proofs = await db.get(`SELECT COUNT(*) AS count FROM resolution_proofs`);

    return res.json({
      stats: {
        totalReports: Number(stats?.total ?? 0),
        activeHazards: Number(stats?.active ?? 0),
        resolvedReports: Number(stats?.resolved ?? 0),
        mergedDuplicates: Number(stats?.merged ?? 0),
        activeCrews: Number(crews?.count ?? 0),
        verifiedProofs: Number(proofs?.count ?? 0),
      },
      pins: pins.map((p) => ({
        id: Number(p.id),
        trackingCode: p.tracking_code,
        title: p.title,
        category: p.category,
        severity: p.severity,
        status: p.status,
        latitude: Number(p.latitude),
        longitude: Number(p.longitude),
        addressLabel: p.address_label,
        zoneName: p.zone_name,
        zoneCode: p.zone_code,
        createdAt: p.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/incidents (Authenticated — filtered by query)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, category, zoneId, severity, mine, q } = req.query;
    const where = [];
    const params = [];

    if (mine === 'true' || req.user.role === 'CITIZEN') {
      if (mine === 'true') {
        where.push('ir.reporter_id = ?');
        params.push(req.user.id);
      }
    }
    if (status && status !== 'ALL') {
      where.push('ir.status = ?');
      params.push(String(status));
    }
    if (category && category !== 'ALL') {
      where.push('ir.category = ?');
      params.push(String(category));
    }
    if (severity && severity !== 'ALL') {
      where.push('ir.severity = ?');
      params.push(String(severity));
    }
    if (zoneId && zoneId !== 'ALL') {
      where.push('ir.zone_id = ?');
      params.push(Number(zoneId));
    }
    if (q && String(q).trim()) {
      const pattern = `%${String(q).trim().toLowerCase()}%`;
      where.push('(LOWER(ir.title) LIKE ? OR LOWER(ir.tracking_code) LIKE ? OR LOWER(ir.address_label) LIKE ?)');
      params.push(pattern, pattern, pattern);
    }

    const sql = `${BASE_INCIDENT_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ir.created_at DESC, ir.id DESC`;
    const rows = await db.all(sql, params);
    return res.json({ incidents: rows.map(serializeIncident) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/incidents/:id (Authenticated — full workbench bundle)
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const row = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [id]);
    if (!row) return res.status(404).json({ error: 'Incident report not found.' });

    const orders = await db.all(
      `SELECT d.*, fc.crew_code, fc.name AS crew_name, fc.specialty, u.full_name AS dispatcher_name
       FROM dispatch_orders d
       JOIN field_crews fc ON fc.id = d.crew_id
       JOIN users u ON u.id = d.dispatcher_id
       WHERE d.incident_id = ?
       ORDER BY d.id DESC`,
      [id]
    );

    const proofs = await db.all(
      `SELECT rp.*, u.full_name AS uploaded_by_name, d.order_code
       FROM resolution_proofs rp
       JOIN dispatch_orders d ON d.id = rp.dispatch_order_id
       JOIN users u ON u.id = rp.uploaded_by_id
       WHERE d.incident_id = ?
       ORDER BY rp.captured_at ASC`,
      [id]
    );

    const history = await db.all(
      `SELECT sh.*, u.full_name AS changed_by_name, u.role AS changed_by_role
       FROM status_history sh
       JOIN users u ON u.id = sh.changed_by_id
       WHERE sh.incident_id = ?
       ORDER BY sh.changed_at ASC, sh.id ASC`,
      [id]
    );

    const mergedChildren = await db.all(
      `SELECT ir.id, ir.tracking_code, ir.title, ir.created_at, u.full_name AS reporter_name
       FROM incident_reports ir
       JOIN users u ON u.id = ir.reporter_id
       WHERE ir.merged_into_id = ?`,
      [id]
    );

    let potentialDuplicates = [];
    if (
      ['DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'].includes(req.user.role) &&
      ['SUBMITTED', 'TRIAGED', 'REOPENED'].includes(row.status)
    ) {
      potentialDuplicates = await findNearbyDuplicates(row);
    }

    return res.json({
      incident: serializeIncident(row),
      dispatchOrders: orders.map((o) => ({
        id: Number(o.id),
        orderCode: o.order_code,
        incidentId: Number(o.incident_id),
        dispatcherId: Number(o.dispatcher_id),
        dispatcherName: o.dispatcher_name,
        crewId: Number(o.crew_id),
        crewCode: o.crew_code,
        crewName: o.crew_name,
        specialty: o.specialty,
        priority: o.priority,
        status: o.status,
        dispatchNotes: o.dispatch_notes || '',
        scheduledFor: o.scheduled_for,
        startedAt: o.started_at,
        completedAt: o.completed_at,
        createdAt: o.created_at,
      })),
      proofs: proofs.map((p) => ({
        id: Number(p.id),
        dispatchOrderId: Number(p.dispatch_order_id),
        orderCode: p.order_code,
        uploadedById: Number(p.uploaded_by_id),
        uploadedByName: p.uploaded_by_name,
        proofType: p.proof_type,
        imageUrl: p.image_url,
        caption: p.caption || '',
        capturedLat: p.captured_lat != null ? Number(p.captured_lat) : null,
        capturedLng: p.captured_lng != null ? Number(p.captured_lng) : null,
        capturedAt: p.captured_at,
      })),
      history: history.map((h) => ({
        id: Number(h.id),
        incidentId: Number(h.incident_id),
        changedById: Number(h.changed_by_id),
        changedByName: h.changed_by_name,
        changedByRole: h.changed_by_role,
        fromStatus: h.from_status,
        toStatus: h.to_status,
        remarks: h.remarks || '',
        changedAt: h.changed_at,
      })),
      mergedChildren: mergedChildren.map((m) => ({
        id: Number(m.id),
        trackingCode: m.tracking_code,
        title: m.title,
        reporterName: m.reporter_name,
        createdAt: m.created_at,
      })),
      potentialDuplicates,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/incidents (CITIZEN, DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.post(
  '/',
  authenticate,
  requireRole('CITIZEN', 'DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  uploadIncidentPhoto.single('photo'),
  async (req, res, next) => {
    try {
      const parsed = incidentCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const d = parsed.data;
      const zones = await db.all('SELECT * FROM district_zones');
      if (!zones.length) {
        return res.status(500).json({ error: 'No district zones configured.' });
      }

      let resolvedZone = d.zoneId ? zones.find((z) => Number(z.id) === d.zoneId) : null;
      if (!resolvedZone) {
        resolvedZone = findNearestZone(zones, d.latitude, d.longitude);
      }

      const photoUrl = req.file ? fileToDataUrl(req.file) : null;

      // Check nearby potential duplicates before persisting
      const potentialDuplicates = await findNearbyDuplicates({
        id: -1,
        category: d.category,
        latitude: d.latitude,
        longitude: d.longitude,
      });

      const createdId = await db.transaction(async (tx) => {
        const countRow = await tx.get('SELECT COALESCE(MAX(id), 0) AS max_id FROM incident_reports');
        const trackingCode = generateCode('CP', Number(countRow?.max_id ?? 0) + 1);

        const newId = await tx.insert(
          `INSERT INTO incident_reports
            (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, initial_photo_url, duplicate_count)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?, ?, ?, 0)`,
          [
            trackingCode,
            req.user.id,
            Number(resolvedZone.id),
            d.title,
            d.description,
            d.category,
            d.severity,
            d.latitude,
            d.longitude,
            d.addressLabel,
            photoUrl,
          ]
        );

        await tx.insert(
          `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
           VALUES (?, ?, NULL, 'SUBMITTED', ?)`,
          [
            newId,
            req.user.id,
            potentialDuplicates.length > 0
              ? `Submitted with ${potentialDuplicates.length} nearby potential duplicate(s) flagged for Dispatch review.`
              : 'Initial geo-tagged hazard report submitted.',
          ]
        );

        return newId;
      });

      const created = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [createdId]);
      return res.status(201).json({
        incident: serializeIncident(created),
        potentialDuplicates,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/incidents/:id (Owner while SUBMITTED, or DISPATCH_OFFICER / MUNICIPAL_ADMIN)
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM incident_reports WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Incident report not found.' });

    const isStaff = ['DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'].includes(req.user.role);
    const isOwner = Number(existing.reporter_id) === req.user.id;

    if (!isStaff) {
      if (!isOwner) {
        return res.status(403).json({ error: 'Forbidden: you can only modify your own reports.' });
      }
      if (existing.status !== 'SUBMITTED') {
        return res.status(409).json({
          error: 'Reports can only be edited by the citizen while in SUBMITTED status.',
        });
      }
    }

    const parsed = incidentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }
    const d = parsed.data;
    const nextStatus = isStaff && d.status ? d.status : existing.status;

    await db.transaction(async (tx) => {
      await tx.run(
        `UPDATE incident_reports
         SET title = ?, description = ?, category = ?, severity = ?,
             latitude = ?, longitude = ?, address_label = ?, zone_id = ?,
             status = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          d.title ?? existing.title,
          d.description ?? existing.description,
          d.category ?? existing.category,
          d.severity ?? existing.severity,
          d.latitude ?? existing.latitude,
          d.longitude ?? existing.longitude,
          d.addressLabel ?? existing.address_label,
          d.zoneId ?? existing.zone_id,
          nextStatus,
          id,
        ]
      );

      if (nextStatus !== existing.status || d.remarks) {
        await tx.insert(
          `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
           VALUES (?, ?, ?, ?, ?)`,
          [
            id,
            req.user.id,
            existing.status,
            nextStatus,
            d.remarks || `Incident details updated (${nextStatus}).`,
          ]
        );
      }
    });

    const updated = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [id]);
    return res.json({ incident: serializeIncident(updated) });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/incidents/:id (Owner while SUBMITTED, or MUNICIPAL_ADMIN)
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM incident_reports WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Incident report not found.' });

    const isAdmin = req.user.role === 'MUNICIPAL_ADMIN';
    const isOwner = Number(existing.reporter_id) === req.user.id;

    if (!isAdmin) {
      if (!isOwner) {
        return res.status(403).json({ error: 'Forbidden: you can only delete your own reports.' });
      }
      if (existing.status !== 'SUBMITTED') {
        return res.status(409).json({
          error: 'Only un-dispatched reports in SUBMITTED status can be deleted by a citizen.',
        });
      }
    }

    await db.run('DELETE FROM incident_reports WHERE id = ?', [id]);
    return res.json({ deleted: true, id });
  } catch (err) {
    return next(err);
  }
});

// GET /api/incidents/:id/duplicates (DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.get(
  '/:id/duplicates',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const incident = await db.get('SELECT * FROM incident_reports WHERE id = ?', [id]);
      if (!incident) return res.status(404).json({ error: 'Incident report not found.' });

      const radius = Number(req.query.radius) || 250;
      const duplicates = await findNearbyDuplicates(incident, radius);
      return res.json({ duplicates });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/incidents/:id/merge (DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.post(
  '/:id/merge',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  async (req, res, next) => {
    try {
      const duplicateId = Number(req.params.id);
      const parsed = mergeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const { masterIncidentId, remarks } = parsed.data;

      if (duplicateId === masterIncidentId) {
        return res.status(409).json({ error: 'An incident cannot be merged into itself.' });
      }

      const duplicate = await db.get('SELECT * FROM incident_reports WHERE id = ?', [duplicateId]);
      const master = await db.get('SELECT * FROM incident_reports WHERE id = ?', [masterIncidentId]);

      if (!duplicate || !master) {
        return res.status(404).json({ error: 'Duplicate or master incident not found.' });
      }
      if (['MERGED', 'CLOSED', 'REJECTED'].includes(duplicate.status)) {
        return res.status(409).json({ error: `Cannot merge incident in ${duplicate.status} status.` });
      }
      if (['MERGED', 'CLOSED', 'REJECTED'].includes(master.status)) {
        return res.status(409).json({ error: `Master incident cannot be in ${master.status} status.` });
      }

      const dist = Math.round(
        haversineMeters(
          Number(duplicate.latitude),
          Number(duplicate.longitude),
          Number(master.latitude),
          Number(master.longitude)
        )
      );

      await db.transaction(async (tx) => {
        await tx.run(
          `UPDATE incident_reports
           SET status = 'MERGED', merged_into_id = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [masterIncidentId, duplicateId]
        );
        await tx.run(
          `UPDATE incident_reports
           SET duplicate_count = duplicate_count + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [masterIncidentId]
        );
        await tx.insert(
          `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
           VALUES (?, ?, ?, 'MERGED', ?)`,
          [
            duplicateId,
            req.user.id,
            duplicate.status,
            remarks || `Merged duplicate into master incident ${master.tracking_code} (${dist}m away).`,
          ]
        );
        await tx.insert(
          `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
           VALUES (?, ?, ?, ?, ?)`,
          [
            masterIncidentId,
            req.user.id,
            master.status,
            master.status,
            `Consolidated duplicate report ${duplicate.tracking_code} into this master incident.`,
          ]
        );
      });

      const updatedDuplicate = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [duplicateId]);
      const updatedMaster = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [masterIncidentId]);
      return res.json({
        duplicate: serializeIncident(updatedDuplicate),
        master: serializeIncident(updatedMaster),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/incidents/:id/reject (DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.patch(
  '/:id/reject',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const parsed = rejectSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const existing = await db.get('SELECT * FROM incident_reports WHERE id = ?', [id]);
      if (!existing) return res.status(404).json({ error: 'Incident report not found.' });
      if (['CLOSED', 'MERGED', 'REJECTED'].includes(existing.status)) {
        return res.status(409).json({ error: `Incident in ${existing.status} state cannot be rejected.` });
      }

      await db.transaction(async (tx) => {
        await tx.run(
          `UPDATE incident_reports SET status = 'REJECTED', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [id]
        );
        await tx.insert(
          `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
           VALUES (?, ?, ?, 'REJECTED', ?)`,
          [id, req.user.id, existing.status, parsed.data.reason]
        );
      });

      const updated = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [id]);
      return res.json({ incident: serializeIncident(updated) });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/incidents/:id/confirm (Citizen owner when PENDING_CONFIRMATION)
router.post('/:id/confirm', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = confirmSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
    }

    const existing = await db.get('SELECT * FROM incident_reports WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Incident report not found.' });

    const isOwner = Number(existing.reporter_id) === req.user.id;
    const isAdmin = req.user.role === 'MUNICIPAL_ADMIN';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        error: 'Forbidden: only the citizen who submitted this report may confirm or reopen it.',
      });
    }
    if (existing.status !== 'PENDING_CONFIRMATION') {
      return res.status(409).json({
        error: 'Incident must be in PENDING_CONFIRMATION state before confirming or reopening.',
      });
    }

    const { action, feedback } = parsed.data;
    if (action === 'REOPEN' && feedback.trim().length < 5) {
      return res.status(400).json({
        error: 'Please explain why the repair is incomplete (at least 5 characters) before reopening.',
      });
    }

    const nextStatus = action === 'CLOSE' ? 'CLOSED' : 'REOPENED';

    await db.transaction(async (tx) => {
      await tx.run(
        `UPDATE incident_reports
         SET status = ?, citizen_feedback = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [nextStatus, feedback || existing.citizen_feedback, id]
      );
      await tx.insert(
        `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
         VALUES (?, ?, 'PENDING_CONFIRMATION', ?, ?)`,
        [
          id,
          req.user.id,
          nextStatus,
          action === 'CLOSE'
            ? feedback || 'Citizen confirmed repair completion.'
            : `Citizen reopened issue: ${feedback}`,
        ]
      );
    });

    const updated = await db.get(`${BASE_INCIDENT_SELECT} WHERE ir.id = ?`, [id]);
    return res.json({ incident: serializeIncident(updated) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/incidents/:id/history (Authenticated)
router.get('/:id/history', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT id FROM incident_reports WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Incident report not found.' });

    const rows = await db.all(
      `SELECT sh.*, u.full_name AS changed_by_name, u.role AS changed_by_role
       FROM status_history sh
       JOIN users u ON u.id = sh.changed_by_id
       WHERE sh.incident_id = ?
       ORDER BY sh.changed_at ASC, sh.id ASC`,
      [id]
    );
    return res.json({
      history: rows.map((h) => ({
        id: Number(h.id),
        incidentId: Number(h.incident_id),
        changedById: Number(h.changed_by_id),
        changedByName: h.changed_by_name,
        changedByRole: h.changed_by_role,
        fromStatus: h.from_status,
        toStatus: h.to_status,
        remarks: h.remarks || '',
        changedAt: h.changed_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
