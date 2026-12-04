import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { db } from './db/adapter.js';
import { authenticate, requireRole } from './middleware/auth.js';
import authRoutes from './routes/auth.routes.js';
import zonesRoutes from './routes/zones.routes.js';
import incidentsRoutes from './routes/incidents.routes.js';
import crewsRoutes from './routes/crews.routes.js';
import dispatchesRoutes from './routes/dispatches.routes.js';
import adminRoutes from './routes/admin.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: config.nodeEnv === 'production' ? true : config.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Ensure uploads folder exists & serve uploaded proof/report photos
  fs.mkdirSync(config.uploadDir, { recursive: true });
  app.use('/uploads', express.static(config.uploadDir));

  // Health Check
  app.get('/api/health', async (_req, res) => {
    try {
      await db.get('SELECT 1 AS ok');
      res.json({ status: 'ok', service: 'CivicPulse API', dialect: db.dialect });
    } catch (err) {
      res.status(503).json({ status: 'error', error: err.message });
    }
  });

  // Core API Routes (matching Chapter 7 Table 7.2 1-to-1)
  app.use('/api/auth', authRoutes);
  app.use('/api/zones', zonesRoutes);
  app.use('/api/incidents', incidentsRoutes);
  app.use('/api/crews', crewsRoutes);
  app.use('/api/dispatches', dispatchesRoutes);
  app.use('/api/admin', adminRoutes);

  // DELETE /api/proofs/:id (Uploader while order open, or MUNICIPAL_ADMIN)
  app.delete(
    '/api/proofs/:id',
    authenticate,
    requireRole('FIELD_TECHNICIAN', 'MUNICIPAL_ADMIN'),
    async (req, res, next) => {
      try {
        const proofId = Number(req.params.id);
        const proof = await db.get(
          `SELECT rp.*, d.status AS order_status
           FROM resolution_proofs rp
           JOIN dispatch_orders d ON d.id = rp.dispatch_order_id
           WHERE rp.id = ?`,
          [proofId]
        );
        if (!proof) return res.status(404).json({ error: 'Resolution proof not found.' });

        const isAdmin = req.user.role === 'MUNICIPAL_ADMIN';
        if (!isAdmin) {
          if (Number(proof.uploaded_by_id) !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden: you can only remove proofs you uploaded.' });
          }
          if (proof.order_status === 'COMPLETED') {
            return res.status(409).json({ error: 'Cannot delete proof from a completed dispatch order.' });
          }
        }

        await db.run('DELETE FROM resolution_proofs WHERE id = ?', [proofId]);
        return res.json({ deleted: true, id: proofId });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Serve built React SPA in production / single-service deployment
  const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      return res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  // Centralized error handler (including Multer MIME/size errors)
  app.use((err, _req, res, _next) => {
    if (err?.name === 'MulterError') {
      return res.status(400).json({ error: `File upload error: ${err.message}` });
    }
    if (err?.message?.includes('Only JPEG')) {
      return res.status(400).json({ error: err.message });
    }
    console.error('[CivicPulse API Error]', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
