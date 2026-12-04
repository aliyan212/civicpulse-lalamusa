import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { db } from './adapter.js';
import { initializeSchema } from './schema.js';

function createSampleProofSvg(filename, badge, title, subtitle, bg1, bg2, accent) {
  const samplesDir = path.join(config.uploadDir, 'samples');
  fs.mkdirSync(samplesDir, { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#g)"/>
  <g opacity="0.14" stroke="#fff" stroke-width="1">
    <path d="M0 80H640M0 160H640M0 240H640M0 320H640M128 0V400M256 0V400M384 0V400M512 0V400"/>
  </g>
  <rect x="34" y="34" width="146" height="34" rx="17" fill="${accent}"/>
  <text x="107" y="56" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#fff">${badge}</text>
  <text x="34" y="210" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="#fff">${title}</text>
  <text x="34" y="246" font-family="Arial,sans-serif" font-size="16" fill="#E2E8F0">${subtitle}</text>
  <rect x="34" y="314" width="572" height="52" rx="8" fill="rgba(15,23,42,0.55)"/>
  <text x="52" y="345" font-family="monospace" font-size="13" fill="#BAE6FD">CIVICPULSE LALAMUSA · VERIFIED FIELD EVIDENCE · GEO-STAMPED</text>
</svg>`;
  fs.writeFileSync(path.join(samplesDir, filename), svg, 'utf8');
  return `/uploads/samples/${filename}`;
}

export function ensureSampleProofFiles() {
  return {
    imgPothole: createSampleProofSvg(
      'pothole-report.svg',
      'REPORT PHOTO',
      'Deep Asphalt Pothole',
      'Main GT Road near Kaira Chowk, Lalamusa',
      '#334155', '#1E293B', '#D97706'
    ),
    imgSignalBefore: createSampleProofSvg(
      'signal-before.svg',
      'BEFORE REPAIR',
      'Faulty Traffic Signal Relay',
      'Kaira Chowk Intersection, GT Road, Lalamusa',
      '#7F1D1D', '#450A0A', '#DC2626'
    ),
    imgSignalAfter: createSampleProofSvg(
      'signal-after.svg',
      'AFTER REPAIR',
      'Signal Controller Restored',
      'Replaced relay board & tested full 3-phase cycle at Kaira Chowk',
      '#064E3B', '#022C22', '#059669'
    ),
    imgPipeBefore: createSampleProofSvg(
      'pipe-before.svg',
      'BEFORE REPAIR',
      'Pressurized Curb Valve Leak',
      'Committee Mohalla, Chiraghpura — Standing water across lane',
      '#1E3A8A', '#172554', '#2563EB'
    ),
    imgPipeAfter: createSampleProofSvg(
      'pipe-after.svg',
      'AFTER REPAIR',
      'Valve Seal Replaced & Backfilled',
      'Pressure tested at 65 PSI — zero seepage confirmed',
      '#0F766E', '#134E4A', '#0D9488'
    ),
  };
}

export async function seedDatabase({ force = false } = {}) {
  await initializeSchema();

  // Always recreate deterministic sample SVG proof files on boot
  const { imgPothole, imgSignalBefore, imgSignalAfter, imgPipeBefore, imgPipeAfter } = ensureSampleProofFiles();

  const existing = await db.get('SELECT COUNT(*) AS count FROM users');
  if (Number(existing?.count ?? 0) > 0 && !force) {
    return { skipped: true };
  }

  // Hash demo passwords (matching Appendix A 1-to-1)
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const dispatchHash = await bcrypt.hash('Dispatch@123', 10);
  const techHash = await bcrypt.hash('Tech@123', 10);
  const citizenHash = await bcrypt.hash('Citizen@123', 10);

  await db.transaction(async (tx) => {
    if (force) {
      if (tx.dialect === 'postgres') {
        await tx.exec(
          'TRUNCATE status_history, resolution_proofs, dispatch_orders, incident_reports, users, field_crews, district_zones RESTART IDENTITY CASCADE'
        );
      } else {
        await tx.run('DELETE FROM status_history');
        await tx.run('DELETE FROM resolution_proofs');
        await tx.run('DELETE FROM dispatch_orders');
        await tx.run('DELETE FROM incident_reports');
        await tx.run('DELETE FROM users');
        await tx.run('DELETE FROM field_crews');
        await tx.run('DELETE FROM district_zones');
        await tx.run('DELETE FROM sqlite_sequence');
      }
    }

    // 1. Municipal Zones STRICTLY within Lalamusa city (verified coordinates)
    const zGt = await tx.insert(
      `INSERT INTO district_zones (zone_code, name, boundary_summary, center_lat, center_lng, sla_hours)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['ZN-GT', 'GT Road & Kaira Chowk', 'Main GT Road (N-5), Kaira Chowk & Mohalla Rehmat Abad', 32.7039, 73.9514, 24]
    );
    const zRly = await tx.insert(
      `INSERT INTO district_zones (zone_code, name, boundary_summary, center_lat, center_lng, sla_hours)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['ZN-RLY', 'Railway Junction & Main Bazaar', 'Lalamusa Junction Railway Station, Railway Colony & Main Bazaar', 32.7000, 73.9492, 36]
    );
    const zQas = await tx.insert(
      `INSERT INTO district_zones (zone_code, name, boundary_summary, center_lat, center_lng, sla_hours)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['ZN-QAS', 'Mohalla Qasba & Eidgah Road', 'Eidgah Road, Mohalla Qasba & Karimpura', 32.7036, 73.9573, 36]
    );
    const zChr = await tx.insert(
      `INSERT INTO district_zones (zone_code, name, boundary_summary, center_lat, center_lng, sla_hours)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['ZN-CHR', 'Chiraghpura & Gulberg Road', 'Mohalla Chiraghpura, Gulberg Road & Committee Mohalla', 32.6992, 73.9562, 48]
    );

    // 2. Field Crews (Municipal Committee Lalamusa)
    const crewRoad = await tx.insert(
      `INSERT INTO field_crews (crew_code, name, specialty, zone_id, status, max_active_orders)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['CRW-ROAD-01', 'GT Road Asphalt Repair Unit', 'ROAD_REPAIR', zGt, 'AVAILABLE', 3]
    );
    const crewElec = await tx.insert(
      `INSERT INTO field_crews (crew_code, name, specialty, zone_id, status, max_active_orders)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['CRW-ELEC-02', 'Lalamusa Streetlight & Signal Unit', 'ELECTRICAL', zRly, 'AVAILABLE', 3]
    );
    const crewWater = await tx.insert(
      `INSERT INTO field_crews (crew_code, name, specialty, zone_id, status, max_active_orders)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['CRW-WTR-03', 'MC Lalamusa Water Supply Crew', 'WATER_UTILITY', zQas, 'AVAILABLE', 3]
    );
    const crewDrain = await tx.insert(
      `INSERT INTO field_crews (crew_code, name, specialty, zone_id, status, max_active_orders)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['CRW-GEN-04', 'Storm Drain & Sanitation Unit', 'DRAINAGE_GENERAL', zChr, 'AVAILABLE', 2]
    );

    // 3. Users (6 Demo Accounts — Municipal Committee Lalamusa & Citizens)
    const uAdmin = await tx.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Sadia Chaudhry', 'admin@civicpulse.pk', adminHash, '+92-300-5100100', 'MUNICIPAL_ADMIN', null, true]
    );
    const uDispatch = await tx.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Bilal Gondal', 'dispatch@civicpulse.pk', dispatchHash, '+92-300-5100101', 'DISPATCH_OFFICER', null, true]
    );
    const uTechRoad = await tx.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Tariq Mahmood', 'tech.roads@civicpulse.pk', techHash, '+92-301-5100102', 'FIELD_TECHNICIAN', crewRoad, true]
    );
    const uTechElec = await tx.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Usman Warraich', 'tech.elec@civicpulse.pk', techHash, '+92-302-5100103', 'FIELD_TECHNICIAN', crewElec, true]
    );
    const uAyesha = await tx.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Ayesha Butt', 'ayesha@example.pk', citizenHash, '+92-333-5200201', 'CITIZEN', null, true]
    );
    const uHamza = await tx.insert(
      `INSERT INTO users (full_name, email, password_hash, phone, role, crew_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Hamza Cheema', 'hamza@example.pk', citizenHash, '+92-345-5200202', 'CITIZEN', null, true]
    );

    // 4. Incident Reports (8 strictly inside Lalamusa across every lifecycle state)
    // #1 & #2: Nearby SUBMITTED Potholes (~73m apart near Kaira Chowk, GT Road) ready for live Duplicate Merging (UC-03)
    const inc1 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, initial_photo_url, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0001', uAyesha, zGt,
        'Deep pothole damaging traffic on GT Road near Kaira Chowk',
        'A 1.2-meter wide pothole opened in the GT Road service lane near Kaira Chowk. Motorbikes and rickshaws are swerving into fast traffic.',
        'POTHOLE', 'HIGH', 'SUBMITTED', 32.7038, 73.9515,
        'Main GT Road near Kaira Chowk, Lalamusa', imgPothole, 0
      ]
    );
    const inc2 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0002', uHamza, zGt,
        'Broken asphalt crater along Kaira Chowk service lane',
        'Same deep asphalt crater on GT Road approaching Mohalla Rehmat Abad; rainwater hides the drop from commuters.',
        'POTHOLE', 'HIGH', 'SUBMITTED', 32.7043, 73.9520,
        'GT Road Service Lane, Mohalla Rehmat Abad, Lalamusa', 0
      ]
    );

    // #3: TRIAGED critical water leak on Eidgah Road, Mohalla Qasba
    const inc3 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0003', uHamza, zQas,
        'Pressurized water main leak flooding Eidgah Road',
        'Clean municipal supply water surging out of a cracked main pipe joint and pooling across Eidgah Road near Mohalla Qasba.',
        'WATER_LEAK', 'CRITICAL', 'TRIAGED', 32.7035, 73.9572,
        'Eidgah Road, Mohalla Qasba, Lalamusa', 0
      ]
    );

    // #4: DISPATCHED streetlight outage outside Lalamusa Junction Railway Station
    const inc4 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0004', uAyesha, zRly,
        'Three consecutive streetlights dark outside Lalamusa Railway Station',
        'Poles #14, #15, and #16 have been completely unlit for two evenings along the Railway Colony approach to Lalamusa Junction.',
        'STREETLIGHT', 'MEDIUM', 'DISPATCHED', 32.7001, 73.9495,
        'Railway Station Road, Railway Colony, Lalamusa', 0
      ]
    );

    // #5: IN_PROGRESS drainage collapse on Gulberg Road, Mohalla Chiraghpura
    const inc5 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0005', uHamza, zChr,
        'Collapsed storm drain grate along Gulberg Road',
        'Drainage culvert cover cracked under delivery load leaving an exposed 30cm drop along Gulberg Road in Mohalla Chiraghpura.',
        'DRAINAGE', 'HIGH', 'IN_PROGRESS', 32.6991, 73.9560,
        'Gulberg Road, Mohalla Chiraghpura, Lalamusa', 0
      ]
    );

    // #6: PENDING_CONFIRMATION traffic signal at Kaira Chowk with BEFORE & AFTER proofs ready for Citizen Ayesha (UC-06)
    const inc6 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0006', uAyesha, zGt,
        'Traffic signal stuck on flashing red at Kaira Chowk',
        'GT Road intersection signal at Kaira Chowk locked on flashing red during peak hours, causing traffic congestion.',
        'TRAFFIC_SIGNAL', 'CRITICAL', 'PENDING_CONFIRMATION', 32.7032, 73.9524,
        'Kaira Chowk Intersection, GT Road, Lalamusa', 0
      ]
    );

    // #7: CLOSED verified water leak in Committee Mohalla, Chiraghpura
    const inc7 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count, citizen_feedback)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0007', uHamza, zChr,
        'Curb valve leak inside Committee Mohalla street',
        'Steady stream of water running down the residential street gutter from the MC Lalamusa supply valve.',
        'WATER_LEAK', 'MEDIUM', 'CLOSED', 32.6989, 73.9568,
        'Committee Mohalla, Chiraghpura, Lalamusa', 1,
        'Street is completely dry this morning — thank you MC Lalamusa crew for the quick repair!'
      ]
    );

    // #8: Historical MERGED duplicate pointing to #7
    const inc8 = await tx.insert(
      `INSERT INTO incident_reports
        (tracking_code, reporter_id, zone_id, merged_into_id, title, description, category, severity, status, latitude, longitude, address_label, duplicate_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'CP-2026-0008', uAyesha, zChr, inc7,
        'Water pooling outside Committee Mohalla lane',
        'Standing water leaking from the corner supply valve in Committee Mohalla.',
        'WATER_LEAK', 'LOW', 'MERGED', 32.6990, 73.9570,
        'Committee Mohalla Corner, Lalamusa', 0
      ]
    );

    // 5. Dispatch Orders (4)
    await tx.insert(
      `INSERT INTO dispatch_orders (order_code, incident_id, dispatcher_id, crew_id, priority, status, dispatch_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['DO-2026-0001', inc4, uDispatch, crewElec, 'URGENT', 'ASSIGNED', 'Inspect feeder breaker cabinet outside Lalamusa Railway Station Pole #14 and replace blown photocells.']
    );

    const do2 = await tx.insert(
      `INSERT INTO dispatch_orders (order_code, incident_id, dispatcher_id, crew_id, priority, status, dispatch_notes, started_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      ['DO-2026-0002', inc5, uDispatch, crewRoad, 'URGENT', 'IN_PROGRESS', 'Barricades placed on Gulberg Road; reset iron drain frame and hot-patch shoulder.']
    );

    const do3 = await tx.insert(
      `INSERT INTO dispatch_orders (order_code, incident_id, dispatcher_id, crew_id, priority, status, dispatch_notes, started_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      ['DO-2026-0003', inc6, uDispatch, crewElec, 'EMERGENCY', 'COMPLETED', 'Emergency Kaira Chowk cabinet dispatch — restore normal 3-phase signal timing.']
    );

    const do4 = await tx.insert(
      `INSERT INTO dispatch_orders (order_code, incident_id, dispatcher_id, crew_id, priority, status, dispatch_notes, started_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      ['DO-2026-0004', inc7, uDispatch, crewWater, 'ROUTINE', 'COMPLETED', 'Isolate Committee Mohalla curb stop, replace 2-inch gasket, pressure test line.']
    );

    // 6. Resolution Proofs
    await tx.insert(
      `INSERT INTO resolution_proofs (dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [do2, uTechRoad, 'BEFORE', imgPothole, 'Damaged drain shoulder on Gulberg Road prior to frame reset.', 32.6991, 73.9560]
    );
    await tx.insert(
      `INSERT INTO resolution_proofs (dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [do3, uTechElec, 'BEFORE', imgSignalBefore, 'Kaira Chowk controller fault LED active; intersection locked in flashing red.', 32.7032, 73.9524]
    );
    await tx.insert(
      `INSERT INTO resolution_proofs (dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [do3, uTechElec, 'AFTER', imgSignalAfter, 'Replaced conflict monitor relay and verified 3 full green/amber/red cycles.', 32.7032, 73.9524]
    );
    await tx.insert(
      `INSERT INTO resolution_proofs (dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [do4, uAdmin, 'BEFORE', imgPipeBefore, 'Curb valve weeping pressurized water down Committee Mohalla lane.', 32.6989, 73.9568]
    );
    await tx.insert(
      `INSERT INTO resolution_proofs (dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [do4, uAdmin, 'AFTER', imgPipeAfter, 'New compression seal installed; pressure tested with zero leakage.', 32.6989, 73.9568]
    );

    // 7. Status History Audit Trail
    const historyRows = [
      [inc1, uAyesha, null, 'SUBMITTED', 'Initial citizen geo-tagged report submitted near Kaira Chowk, GT Road.'],
      [inc2, uHamza, null, 'SUBMITTED', 'Initial citizen report submitted (~73m from CP-2026-0001).'],
      [inc3, uHamza, null, 'SUBMITTED', 'Initial citizen report submitted on Eidgah Road, Mohalla Qasba.'],
      [inc3, uDispatch, 'SUBMITTED', 'TRIAGED', 'Confirmed critical water main surge on Eidgah Road; prioritized for MC Lalamusa water crew.'],
      [inc4, uAyesha, null, 'SUBMITTED', 'Initial citizen streetlight report submitted outside Lalamusa Railway Station.'],
      [inc4, uDispatch, 'SUBMITTED', 'DISPATCHED', 'Assigned to Lalamusa Streetlight & Signal Unit (DO-2026-0001).'],
      [inc5, uHamza, null, 'SUBMITTED', 'Initial citizen drainage hazard report submitted on Gulberg Road.'],
      [inc5, uDispatch, 'SUBMITTED', 'DISPATCHED', 'Assigned to GT Road Asphalt Repair Unit (DO-2026-0002).'],
      [inc5, uTechRoad, 'DISPATCHED', 'IN_PROGRESS', 'Crew arrived on Gulberg Road, placed cones, and uploaded BEFORE photo.'],
      [inc6, uAyesha, null, 'SUBMITTED', 'Initial emergency Kaira Chowk traffic signal report.'],
      [inc6, uDispatch, 'SUBMITTED', 'DISPATCHED', 'Emergency dispatch issued to CRW-ELEC-02 (DO-2026-0003).'],
      [inc6, uTechElec, 'DISPATCHED', 'IN_PROGRESS', 'Diagnosing conflict monitor relay inside Kaira Chowk cabinet.'],
      [inc6, uTechElec, 'IN_PROGRESS', 'PENDING_CONFIRMATION', 'Relay replaced; BEFORE & AFTER proofs uploaded. Awaiting citizen confirmation.'],
      [inc7, uHamza, null, 'SUBMITTED', 'Initial Committee Mohalla curb valve leak report.'],
      [inc7, uDispatch, 'SUBMITTED', 'DISPATCHED', 'Assigned to MC Lalamusa Water Supply Crew (DO-2026-0004).'],
      [inc7, uAdmin, 'DISPATCHED', 'PENDING_CONFIRMATION', 'Seal replaced & pressure tested; proofs attached.'],
      [inc7, uHamza, 'PENDING_CONFIRMATION', 'CLOSED', 'Citizen confirmed repair: Street is completely dry this morning!'],
      [inc8, uAyesha, null, 'SUBMITTED', 'Initial report submitted.'],
      [inc8, uDispatch, 'SUBMITTED', 'MERGED', 'Merged duplicate into master incident CP-2026-0007 (22m distance).'],
    ];

    for (const row of historyRows) {
      await tx.insert(
        `INSERT INTO status_history (incident_id, changed_by_id, from_status, to_status, remarks)
         VALUES (?, ?, ?, ?, ?)`,
        row
      );
    }
  });

  return { skipped: false };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const force = process.argv.includes('--force');
  seedDatabase({ force })
    .then((res) => {
      console.log(res.skipped ? 'Database already seeded (use --force to reseed).' : 'CivicPulse (Lalamusa, Pakistan) database seeded successfully.');
      return db.close();
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
