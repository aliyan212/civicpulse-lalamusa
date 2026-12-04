import { Router } from 'express';
import { db } from '../db/adapter.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { uploadProofPhoto, fileToDataUrl } from '../middleware/upload.js';
import { generateCode } from '../utils/geo.js';
import {
  dispatchCreateSchema,
  dispatchStatusSchema,
  proofCreateSchema,
  formatZodError,
} from '../utils/validation.js';

const router = Router();

function serializeOrder(o) {
  return {
    id: Number(o.id),
    orderCode: o.order_code,
    incidentId: Number(o.incident_id),
    trackingCode: o.tracking_code ?? null,
    incidentTitle: o.incident_title ?? null,
    incidentCategory: o.incident_category ?? null,
    incidentSeverity: o.incident_severity ?? null,
    incidentStatus: o.incident_status ?? null,
    latitude: o.latitude != null ? Number(o.latitude) : null,
    longitude: o.longitude != null ? Number(o.longitude) : null,
    addressLabel: o.address_label ?? null,
    zoneName: o.zone_name ?? null,
    dispatcherId: Number(o.dispatcher_id),
    dispatcherName: o.dispatcher_name ?? null,
    crewId: Number(o.crew_id),
    crewCode: o.crew_code ?? null,
    crewName: o.crew_name ?? null,
    crewSpecialty: o.crew_specialty ?? null,
    priority: o.priority,
    status: o.status,
    dispatchNotes: o.dispatch_notes || '',
    beforeProofCount: Number(o.before_proof_count ?? 0),
    afterProofCount: Number(o.after_proof_count ?? 0),
    scheduledFor: o.scheduled_for,
    startedAt: o.started_at,
    completedAt: o.completed_at,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
  };
}

const BASE_ORDER_SELECT = `
  SELECT d.*,
         ir.tracking_code,
         ir.title AS incident_title,
         ir.category AS incident_category,
         ir.severity AS incident_severity,
         ir.status AS incident_status,
         ir.latitude,
         ir.longitude,
         ir.address_label,
         z.name AS zone_name,
         u.full_name AS dispatcher_name,
         fc.crew_code,
         fc.name AS crew_name,
         fc.specialty AS crew_specialty,
         (SELECT COUNT(*) FROM resolution_proofs rp WHERE rp.dispatch_order_id = d.id AND rp.proof_type = 'BEFORE') AS before_proof_count,
         (SELECT COUNT(*) FROM resolution_proofs rp WHERE rp.dispatch_order_id = d.id AND rp.proof_type = 'AFTER') AS after_proof_count
  FROM dispatch_orders d
  JOIN incident_reports ir ON ir.id = d.incident_id
  JOIN district_zones z ON z.id = ir.zone_id
  JOIN users u ON u.id = d.dispatcher_id
  JOIN field_crews fc ON fc.id = d.crew_id
`;

// GET /api/dispatches (DISPATCH_OFFICER, FIELD_TECHNICIAN, MUNICIPAL_ADMIN)
router.get(
  '/',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'FIELD_TECHNICIAN', 'MUNICIPAL_ADMIN'),
  async (req, res, next) => {
    try {
      const where = [];
      const params = [];

      if (req.user.role === 'FIELD_TECHNICIAN') {
        if (!req.user.crewId) {
          return res.json({ dispatches: [] });
        }
        where.push('d.crew_id = ?');
        params.push(req.user.crewId);
      } else if (req.query.crewId) {
        where.push('d.crew_id = ?');
        params.push(Number(req.query.crewId));
      }

      if (req.query.status && req.query.status !== 'ALL') {
        where.push('d.status = ?');
        params.push(String(req.query.status));
      }

      const sql = `${BASE_ORDER_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY d.created_at DESC, d.id DESC`;
      const rows = await db.all(sql, params);
      return res.json({ dispatches: rows.map(serializeOrder) });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/dispatches (DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.post(
  '/',
  authenticate,
  requireRole('DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  async (req, res, next) => {
    try {
      const parsed = dispatchCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const { incidentId, crewId, priority, dispatchNotes, scheduledFor } = parsed.data;

      const incident = await db.get('SELECT * FROM incident_reports WHERE id = ?', [incidentId]);
      if (!incident) return res.status(404).json({ error: 'Incident report not found.' });

      if (!['SUBMITTED', 'TRIAGED', 'REOPENED'].includes(incident.status)) {
        return res.status(409).json({
          error: `Incident in ${incident.status} status cannot be dispatched. Only SUBMITTED, TRIAGED, or REOPENED reports may be assigned.`,
        });
      }

      const activeExisting = await db.get(
        `SELECT id, order_code FROM dispatch_orders
         WHERE incident_id = ? AND status IN ('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS')`,
        [incidentId]
      );
      if (activeExisting) {
        return res.status(409).json({
          error: `Incident already has an active dispatch order (${activeExisting.order_code}).`,
        });
      }

      const crew = await db.get('SELECT * FROM field_crews WHERE id = ?', [crewId]);
      if (!crew) return res.status(404).json({ error: 'Selected field crew not found.' });
      if (crew.status === 'OFF_DUTY') {
        return res.status(409).json({ error: `Field crew ${crew.crew_code} is currently OFF_DUTY.` });
      }

      const load = await db.get(
        `SELECT COUNT(*) AS count FROM dispatch_orders
         WHERE crew_id = ? AND status IN ('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS')`,
        [crewId]
      );
      const activeCount = Number(load?.count ?? 0);
      if (activeCount >= Number(crew.max_active_orders)) {
        return res.status(409).json({
          error: `Field crew ${crew.crew_code} is at maximum capacity (${activeCount}/${crew.max_active_orders} active orders).`,
        });
      }

      const orderId = await db.transaction(async (tx) => {
        const maxRow = await tx.get('SELECT COALESCE(MAX(id), 0) AS max_id FROM dispatch_orders');
        const orderCode = generateCode('DO', Number(maxRow?.max_id ?? 0) + 1);

        const newId = await tx.insert(
          `INSERT INTO dispatch_orders
            (order_code, incident_id, dispatcher_id, crew_id, priority, status, dispatch_notes, scheduled_for)
           VALUES (?, ?, ?, ?, ?, 'ASSIGNED', ?, ?)`,
          [orderCode, incidentId, req.user.id, crewId, priority, dispatchNotes || '', scheduledFor || null]
        );

        await tx.run(
          `UPDATE incident_reports SET status = 'DISPATCHED', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [incidentId]
        );

        if (activeCount + 1 >= Number(crew.max_active_orders)) {
          await tx.run(`UPDATE field_crews SET status = 'DEPLOYED' WHERE id = ?`, [crewId]);
        }

        await tx.insert(
          `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
           VALUES (?, ?, ?, 'DISPATCHED', ?)`,
          [
            incidentId,
            req.user.id,
            incident.status,
            `Dispatched ${crew.name} (${crew.crew_code}) with ${priority} priority under ${orderCode}.${dispatchNotes ? ' Notes: ' + dispatchNotes : ''}`,
          ]
        );

        return newId;
      });

      const created = await db.get(`${BASE_ORDER_SELECT} WHERE d.id = ?`, [orderId]);
      return res.status(201).json({ dispatchOrder: serializeOrder(created) });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/dispatches/:id/status (Assigned FIELD_TECHNICIAN, DISPATCH_OFFICER, MUNICIPAL_ADMIN)
router.patch(
  '/:id/status',
  authenticate,
  requireRole('FIELD_TECHNICIAN', 'DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'),
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const parsed = dispatchStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const { status: nextStatus, remarks } = parsed.data;

      const order = await db.get('SELECT * FROM dispatch_orders WHERE id = ?', [orderId]);
      if (!order) return res.status(404).json({ error: 'Dispatch order not found.' });

      if (req.user.role === 'FIELD_TECHNICIAN') {
        if (Number(order.crew_id) !== req.user.crewId) {
          return res.status(403).json({
            error: 'Forbidden: you can only update dispatch orders assigned to your own crew.',
          });
        }
        if (nextStatus === 'CANCELLED') {
          return res.status(403).json({ error: 'Only a Dispatch Officer or Admin can cancel an order.' });
        }
      }

      const validTransitions = {
        ASSIGNED: ['ACCEPTED', 'IN_PROGRESS', 'CANCELLED'],
        ACCEPTED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
        IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
        COMPLETED: [],
        CANCELLED: [],
      };
      if (!validTransitions[order.status]?.includes(nextStatus)) {
        return res.status(409).json({
          error: `Invalid transition from ${order.status} to ${nextStatus}.`,
        });
      }

      // Enforce AFTER proof requirement before marking order COMPLETED (UC-05 / FR-14)
      if (nextStatus === 'COMPLETED') {
        const afterProofs = await db.get(
          `SELECT COUNT(*) AS count FROM resolution_proofs
           WHERE dispatch_order_id = ? AND proof_type = 'AFTER'`,
          [orderId]
        );
        if (Number(afterProofs?.count ?? 0) < 1) {
          return res.status(400).json({
            error: 'At least one AFTER repair proof photo is required before marking this dispatch order COMPLETED.',
          });
        }
      }

      const incident = await db.get('SELECT * FROM incident_reports WHERE id = ?', [order.incident_id]);

      await db.transaction(async (tx) => {
        if (nextStatus === 'IN_PROGRESS') {
          await tx.run(
            `UPDATE dispatch_orders
             SET status = 'IN_PROGRESS', started_at = COALESCE(started_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [orderId]
          );
          await tx.run(
            `UPDATE incident_reports SET status = 'IN_PROGRESS', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [order.incident_id]
          );
          await tx.insert(
            `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
             VALUES (?, ?, ?, 'IN_PROGRESS', ?)`,
            [order.incident_id, req.user.id, incident.status, remarks || `Field crew started on-site repair (${order.order_code}).`]
          );
        } else if (nextStatus === 'ACCEPTED') {
          await tx.run(
            `UPDATE dispatch_orders SET status = 'ACCEPTED', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [orderId]
          );
          await tx.insert(
            `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
             VALUES (?, ?, ?, ?, ?)`,
            [order.incident_id, req.user.id, incident.status, incident.status, remarks || `Field crew acknowledged order ${order.order_code}.`]
          );
        } else if (nextStatus === 'COMPLETED') {
          await tx.run(
            `UPDATE dispatch_orders
             SET status = 'COMPLETED', started_at = COALESCE(started_at, CURRENT_TIMESTAMP),
                 completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [orderId]
          );
          await tx.run(
            `UPDATE incident_reports SET status = 'PENDING_CONFIRMATION', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [order.incident_id]
          );
          await tx.insert(
            `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
             VALUES (?, ?, ?, 'PENDING_CONFIRMATION', ?)`,
            [
              order.incident_id,
              req.user.id,
              incident.status,
              remarks || `Repair completed under ${order.order_code} with verified AFTER proof. Awaiting citizen confirmation.`,
            ]
          );
        } else if (nextStatus === 'CANCELLED') {
          await tx.run(
            `UPDATE dispatch_orders SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [orderId]
          );
          await tx.run(
            `UPDATE incident_reports SET status = 'TRIAGED', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [order.incident_id]
          );
          await tx.insert(
            `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
             VALUES (?, ?, ?, 'TRIAGED', ?)`,
            [
              order.incident_id,
              req.user.id,
              incident.status,
              remarks || `Dispatch order ${order.order_code} cancelled; returned to TRIAGED queue.`,
            ]
          );
        }

        // Recompute crew availability if order finished/cancelled
        if (nextStatus === 'COMPLETED' || nextStatus === 'CANCELLED') {
          const remaining = await tx.get(
            `SELECT COUNT(*) AS count FROM dispatch_orders
             WHERE crew_id = ? AND status IN ('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS')`,
            [order.crew_id]
          );
          const crew = await tx.get('SELECT max_active_orders, status FROM field_crews WHERE id = ?', [order.crew_id]);
          if (crew && crew.status === 'DEPLOYED' && Number(remaining?.count ?? 0) < Number(crew.max_active_orders)) {
            await tx.run(`UPDATE field_crews SET status = 'AVAILABLE' WHERE id = ?`, [order.crew_id]);
          }
        }
      });

      const updated = await db.get(`${BASE_ORDER_SELECT} WHERE d.id = ?`, [orderId]);
      return res.json({ dispatchOrder: serializeOrder(updated) });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/dispatches/:id/proofs (Authenticated)
router.get('/:id/proofs', authenticate, async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const rows = await db.all(
      `SELECT rp.*, u.full_name AS uploaded_by_name
       FROM resolution_proofs rp
       JOIN users u ON u.id = rp.uploaded_by_id
       WHERE rp.dispatch_order_id = ?
       ORDER BY rp.captured_at ASC`,
      [orderId]
    );
    return res.json({
      proofs: rows.map((p) => ({
        id: Number(p.id),
        dispatchOrderId: Number(p.dispatch_order_id),
        uploadedById: Number(p.uploaded_by_id),
        uploadedByName: p.uploaded_by_name,
        proofType: p.proof_type,
        imageUrl: p.image_url,
        caption: p.caption || '',
        capturedLat: p.captured_lat != null ? Number(p.captured_lat) : null,
        capturedLng: p.captured_lng != null ? Number(p.captured_lng) : null,
        capturedAt: p.captured_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/dispatches/:id/proofs (Assigned FIELD_TECHNICIAN, MUNICIPAL_ADMIN)
router.post(
  '/:id/proofs',
  authenticate,
  requireRole('FIELD_TECHNICIAN', 'MUNICIPAL_ADMIN'),
  uploadProofPhoto.single('photo'),
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      const order = await db.get('SELECT * FROM dispatch_orders WHERE id = ?', [orderId]);
      if (!order) return res.status(404).json({ error: 'Dispatch order not found.' });

      if (req.user.role === 'FIELD_TECHNICIAN' && Number(order.crew_id) !== req.user.crewId) {
        return res.status(403).json({
          error: 'Forbidden: you can only upload proof for your own crew dispatch orders.',
        });
      }
      if (['COMPLETED', 'CANCELLED'].includes(order.status)) {
        return res.status(409).json({ error: `Cannot add proofs to a ${order.status} order.` });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'A proof image file (JPEG, PNG, or WebP) is required.' });
      }

      const parsed = proofCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Validation failed', details: formatZodError(parsed.error) });
      }
      const { proofType, caption, capturedLat, capturedLng } = parsed.data;
      const imageUrl = fileToDataUrl(req.file);

      const proofId = await db.insert(
        `INSERT INTO resolution_proofs
          (dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, req.user.id, proofType, imageUrl, caption || '', capturedLat ?? null, capturedLng ?? null]
      );

      const created = await db.get(
        `SELECT rp.*, u.full_name AS uploaded_by_name
         FROM resolution_proofs rp JOIN users u ON u.id = rp.uploaded_by_id WHERE rp.id = ?`,
        [proofId]
      );

      return res.status(201).json({
        proof: {
          id: Number(created.id),
          dispatchOrderId: Number(created.dispatch_order_id),
          uploadedById: Number(created.uploaded_by_id),
          uploadedByName: created.uploaded_by_name,
          proofType: created.proof_type,
          imageUrl: created.image_url,
          caption: created.caption || '',
          capturedLat: created.captured_lat != null ? Number(created.captured_lat) : null,
          capturedLng: created.captured_lng != null ? Number(created.captured_lng) : null,
          capturedAt: created.captured_at,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
