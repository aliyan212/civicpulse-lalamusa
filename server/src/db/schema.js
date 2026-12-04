import { db } from './adapter.js';

export async function initializeSchema() {
  await db.init();
  const isPg = db.dialect === 'postgres';
  const PK = isPg ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const BOOL_TRUE = isPg ? 'BOOLEAN NOT NULL DEFAULT TRUE' : 'INTEGER NOT NULL DEFAULT 1';

  const ddl = `
    CREATE TABLE IF NOT EXISTS district_zones (
      id ${PK},
      zone_code VARCHAR(20) NOT NULL UNIQUE,
      name VARCHAR(100) NOT NULL,
      boundary_summary VARCHAR(255) NOT NULL,
      center_lat DOUBLE PRECISION NOT NULL,
      center_lng DOUBLE PRECISION NOT NULL,
      sla_hours INTEGER NOT NULL DEFAULT 48,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS field_crews (
      id ${PK},
      crew_code VARCHAR(20) NOT NULL UNIQUE,
      name VARCHAR(100) NOT NULL,
      specialty VARCHAR(40) NOT NULL,
      zone_id INTEGER NOT NULL REFERENCES district_zones(id) ON DELETE RESTRICT,
      status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
      max_active_orders INTEGER NOT NULL DEFAULT 3,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id ${PK},
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(180) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      phone VARCHAR(30),
      role VARCHAR(30) NOT NULL DEFAULT 'CITIZEN',
      crew_id INTEGER REFERENCES field_crews(id) ON DELETE SET NULL,
      is_active ${BOOL_TRUE},
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS incident_reports (
      id ${PK},
      tracking_code VARCHAR(24) NOT NULL UNIQUE,
      reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      zone_id INTEGER NOT NULL REFERENCES district_zones(id) ON DELETE RESTRICT,
      merged_into_id INTEGER REFERENCES incident_reports(id) ON DELETE SET NULL,
      title VARCHAR(160) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(30) NOT NULL,
      severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
      status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      address_label VARCHAR(255) NOT NULL,
      initial_photo_url TEXT,
      duplicate_count INTEGER NOT NULL DEFAULT 0,
      citizen_feedback TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS dispatch_orders (
      id ${PK},
      order_code VARCHAR(24) NOT NULL UNIQUE,
      incident_id INTEGER NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
      dispatcher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      crew_id INTEGER NOT NULL REFERENCES field_crews(id) ON DELETE RESTRICT,
      priority VARCHAR(20) NOT NULL DEFAULT 'ROUTINE',
      status VARCHAR(25) NOT NULL DEFAULT 'ASSIGNED',
      dispatch_notes TEXT,
      scheduled_for TIMESTAMP,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resolution_proofs (
      id ${PK},
      dispatch_order_id INTEGER NOT NULL REFERENCES dispatch_orders(id) ON DELETE CASCADE,
      uploaded_by_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      proof_type VARCHAR(15) NOT NULL,
      image_url TEXT NOT NULL,
      caption VARCHAR(255),
      captured_lat DOUBLE PRECISION,
      captured_lng DOUBLE PRECISION,
      captured_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS status_history (
      id ${PK},
      incident_id INTEGER NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
      changed_by_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      from_status VARCHAR(30),
      to_status VARCHAR(30) NOT NULL,
      remarks TEXT,
      changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_incidents_status_zone ON incident_reports(status, zone_id, category);
    CREATE INDEX IF NOT EXISTS idx_dispatches_crew_status ON dispatch_orders(crew_id, status);
    CREATE INDEX IF NOT EXISTS idx_history_incident ON status_history(incident_id, changed_at);
  `;

  await db.exec(ddl);
}
