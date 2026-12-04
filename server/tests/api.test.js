import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';
import { db } from '../src/db/adapter.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', token, body, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function loginAs(email, password) {
  const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.data)}`);
  return res.data.token;
}

test.before(async () => {
  await seedDatabase({ force: true });
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await db.close();
});

test('1. Health check & public Lalamusa endpoints work without authentication', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const pub = await api('/api/incidents/public-summary');
  assert.equal(pub.status, 200);
  assert.ok(pub.data.stats.totalReports >= 8);
  assert.ok(pub.data.pins.some((p) => p.addressLabel.includes('Lalamusa')));
});

test('2. RBAC & Auth security boundaries reject unauthenticated and cross-role requests', async () => {
  const unauth = await api('/api/incidents');
  assert.equal(unauth.status, 401);

  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'ayesha@example.pk', password: 'WrongPassword!' },
  });
  assert.equal(badLogin.status, 401);

  const citizenToken = await loginAs('ayesha@example.pk', 'Citizen@123');
  const adminUsers = await api('/api/admin/users', { token: citizenToken });
  assert.equal(adminUsers.status, 403);

  const dispatchCreate = await api('/api/dispatches', {
    method: 'POST',
    token: citizenToken,
    body: { incidentId: 1, crewId: 1, priority: 'URGENT' },
  });
  assert.equal(dispatchCreate.status, 403);
});

test('3. Citizen registration + full incident CRUD + ownership enforcement', async () => {
  const reg = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Zainab Malik',
      email: 'zainab@example.pk',
      password: 'Password@123',
      phone: '+92-300-9999999',
    },
  });
  assert.equal(reg.status, 201);
  const newToken = reg.data.token;

  // Create geo-tagged incident near CP-2026-0001 at Kaira Chowk, GT Road, Lalamusa
  const created = await api('/api/incidents', {
    method: 'POST',
    token: newToken,
    body: {
      title: 'Test pothole near Kaira Chowk Lalamusa',
      description: 'Large asphalt crack on GT Road service lane causing hazard.',
      category: 'POTHOLE',
      severity: 'HIGH',
      latitude: 32.7039,
      longitude: 73.9516,
      addressLabel: 'GT Road near Kaira Chowk, Lalamusa',
    },
  });
  assert.equal(created.status, 201);
  assert.ok(created.data.potentialDuplicates.length >= 1, 'Expected spatial duplicate warning within 250m');
  const incId = created.data.incident.id;

  const ayeshaToken = await loginAs('ayesha@example.pk', 'Citizen@123');
  const forbiddenEdit = await api(`/api/incidents/${incId}`, {
    method: 'PUT',
    token: ayeshaToken,
    body: { title: 'Hijacked title attempt' },
  });
  assert.equal(forbiddenEdit.status, 403);

  const updated = await api(`/api/incidents/${incId}`, {
    method: 'PUT',
    token: newToken,
    body: { severity: 'CRITICAL' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.incident.severity, 'CRITICAL');

  const del = await api(`/api/incidents/${incId}`, { method: 'DELETE', token: newToken });
  assert.equal(del.status, 200);
  assert.equal(del.data.deleted, true);
});

test('4. End-to-end lifecycle: Duplicate Merge -> Dispatch -> Proof Guard -> Proof Upload -> Complete -> Citizen Confirm', async () => {
  const dispatchToken = await loginAs('dispatch@civicpulse.pk', 'Dispatch@123');
  const techToken = await loginAs('tech.roads@civicpulse.pk', 'Tech@123');
  const ayeshaToken = await loginAs('ayesha@example.pk', 'Citizen@123');

  const dupes = await api('/api/incidents/2/duplicates', { token: dispatchToken });
  assert.equal(dupes.status, 200);
  assert.ok(dupes.data.duplicates.some((d) => d.id === 1));

  const merge = await api('/api/incidents/2/merge', {
    method: 'POST',
    token: dispatchToken,
    body: { masterIncidentId: 1, remarks: 'Consolidated duplicate GT Road Bus Stand pothole' },
  });
  assert.equal(merge.status, 200);
  assert.equal(merge.data.duplicate.status, 'MERGED');
  assert.equal(merge.data.master.duplicateCount, 1);

  const disp = await api('/api/dispatches', {
    method: 'POST',
    token: dispatchToken,
    body: { incidentId: 1, crewId: 1, priority: 'URGENT', dispatchNotes: 'Hot patch crew dispatched to GT Road' },
  });
  assert.equal(disp.status, 201);
  const orderId = disp.data.dispatchOrder.id;

  const start = await api(`/api/dispatches/${orderId}/status`, {
    method: 'PATCH',
    token: techToken,
    body: { status: 'IN_PROGRESS' },
  });
  assert.equal(start.status, 200);

  const blockedComplete = await api(`/api/dispatches/${orderId}/status`, {
    method: 'PATCH',
    token: techToken,
    body: { status: 'COMPLETED' },
  });
  assert.equal(blockedComplete.status, 400);

  const pngBytes = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const fd = new FormData();
  fd.append('proofType', 'AFTER');
  fd.append('caption', 'GT Road asphalt compacted flush with service lane');
  fd.append('photo', new Blob([pngBytes], { type: 'image/png' }), 'after.png');

  const proof = await api(`/api/dispatches/${orderId}/proofs`, {
    method: 'POST',
    token: techToken,
    formData: fd,
  });
  assert.equal(proof.status, 201);

  const complete = await api(`/api/dispatches/${orderId}/status`, {
    method: 'PATCH',
    token: techToken,
    body: { status: 'COMPLETED', remarks: 'Patch cooled and reopened to GT Road traffic.' },
  });
  assert.equal(complete.status, 200);
  assert.equal(complete.data.dispatchOrder.incidentStatus, 'PENDING_CONFIRMATION');

  const confirm = await api('/api/incidents/1/confirm', {
    method: 'POST',
    token: ayeshaToken,
    body: { action: 'CLOSE', feedback: 'GT Road patch is smooth and safe now!' },
  });
  assert.equal(confirm.status, 200);
  assert.equal(confirm.data.incident.status, 'CLOSED');
});

test('5. Municipal Admin CRUD on Zones, Crews, Users & Analytics', async () => {
  const adminToken = await loginAs('admin@civicpulse.pk', 'Admin@123');

  const analytics = await api('/api/admin/analytics', { token: adminToken });
  assert.equal(analytics.status, 200);
  assert.ok(analytics.data.summary.totalIncidents >= 8);

  const newZone = await api('/api/zones', {
    method: 'POST',
    token: adminToken,
    body: {
      zoneCode: 'ZN-LAL',
      name: 'Lalazar Colony & Dhama',
      boundarySummary: 'Lalazar Colony, Dhama & Sardarpura, Lalamusa',
      centerLat: 32.7018,
      centerLng: 73.9475,
      slaHours: 36,
    },
  });
  assert.equal(newZone.status, 201);
  const zId = newZone.data.zone.id;

  const delZone = await api(`/api/zones/${zId}`, { method: 'DELETE', token: adminToken });
  assert.equal(delZone.status, 200);
});
