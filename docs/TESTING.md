# CivicPulse — Testing Documentation

This document describes how CivicPulse is tested, what is covered, how to run
the automated suite, and how test cases trace back to the requirements and use
cases in [CivicPulse_Project_Report.md](CivicPulse_Project_Report.md).

## 1. Testing scope

Unit testing is **out of scope** for this project, as directed for the course.
CivicPulse is therefore not tested by isolating individual functions (for
example, testing the Haversine distance calculation on its own). Instead,
testing is performed at the levels where complete behaviour can be observed:

| Level | In scope? | What it verifies in CivicPulse |
|---|---|---|
| Unit testing | No — out of scope | Isolated functions/components. Explicitly excluded; no unit-test framework is used. |
| Integration testing | Yes | The Express API, JWT/RBAC middleware, validation, database adapter, seed data, and file-upload handling working together. |
| System testing | Yes | Complete end-to-end workflows across roles: report → duplicate merge → dispatch → proof upload → citizen confirmation. |
| Acceptance / black-box testing | Yes | Behaviour visible to each actor (Guest, Citizen, Dispatch Officer, Field Technician, Municipal Admin), checked against the use cases `UC-01`–`UC-06` using the seeded demo accounts. |
| Regression testing | Yes | Re-running the automated suite after every change to confirm previously working workflows still pass. |

## 2. Test approach

The automated suite is an **integration/system test suite**, not a unit-test
suite. It:

1. Force-reseeds the database with the realistic Lalamusa dataset
   (`seedDatabase({ force: true })`), so every run starts from a known state.
2. Boots the real Express application (`createApp()`) on an ephemeral local
   port (`127.0.0.1`, port `0`).
3. Sends real HTTP requests with `fetch`, authenticating with real JWTs
   obtained through the login endpoint for each role.
4. Asserts on HTTP status codes and response bodies with
   `node:assert/strict`.
5. Closes the server and database connection when finished.

Because the tests go through the public API exactly as the React client does,
a passing suite demonstrates that routing, authentication, role-based access
control, business rules, and persistence work together — which is the level of
testing required for this project.

### Tools

| Tool | Purpose |
|---|---|
| Node.js built-in test runner (`node --test`) | Discovers and runs `server/tests/api.test.js`; no extra test framework is required. |
| `node:assert/strict` | Assertions on status codes and response data. |
| Seeded SQLite database (default) | Deterministic test data: 4 zones, 4 crews, demo users for every role, and 8 seeded incidents. PostgreSQL is used instead when `DATABASE_URL` is set. |
| Seeded demo accounts (Appendix A of the report) | Manual acceptance testing of each role's dashboard and workflow. |

### Test environment

- Node.js `>= 22.5` (the project is tested on Node 24.x), as required by the
  built-in `node:sqlite` database and test runner.
- Server dependencies installed (`npm install --include=dev --prefix server`,
  or `npm run install:all` from the repository root).
- No running dev server is needed: the suite starts and stops its own server
  instance on a random free port.

> **Caution:** the suite force-reseeds the database before running. Do not run
> it against a database whose data you want to keep.

## 3. How to run the automated tests

From the repository root:

```bash
npm run install:all   # first time only
npm run test:api
```

`test:api` delegates to the server package, which runs:

```bash
node --test tests/api.test.js
```

A successful run reports each test with a ✔ and a summary of
`pass 5 / fail 0`. Any failure exits with a non-zero status and prints the
assertion that failed, including the unexpected response body where relevant.

## 4. Automated test cases

The suite contains five test blocks in `server/tests/api.test.js`. Each block
contains several related assertions, broken out below as individual test cases.

### TC-01 — Health check and public endpoints (Integration)

- **Traces to:** `FR-03`, `NFR-06`
- **Steps:** `GET /api/health` and `GET /api/incidents/public-summary` without
  any authentication token.
- **Expected:** Both return `200`. Health reports `status: "ok"`. The public
  summary contains at least the 8 seeded reports and map pins labelled for
  Lalamusa.
- **Result:** Pass.

### TC-02 — Authentication and RBAC boundaries (Integration / Security)

- **Traces to:** `FR-02`, `NFR-01`, `UC-01`
- **Steps:**
  1. `GET /api/incidents` with no token.
  2. Login as a citizen with an incorrect password.
  3. Login as a citizen and request `GET /api/admin/users`.
  4. As the same citizen, attempt `POST /api/dispatches`.
- **Expected:** `401` for the unauthenticated request and the bad login;
  `403` for both cross-role attempts. A citizen can never reach admin or
  dispatch functions.
- **Result:** Pass.

### TC-03 — Citizen registration, incident CRUD, and ownership (System)

- **Traces to:** `FR-01`, `FR-04`, `FR-05`, `FR-09`, `UC-02`
- **Steps:**
  1. Register a new citizen account.
  2. Submit a geo-tagged pothole report near Kaira Chowk, GT Road — within
     250 m of the seeded duplicate pair.
  3. Attempt to edit the new report while logged in as a different citizen.
  4. Edit the report's severity as its owner.
  5. Delete the report as its owner.
- **Expected:** Registration returns `201` with a token. Incident creation
  returns `201` and flags at least one potential duplicate within the 250 m
  Haversine radius. The non-owner edit is rejected with `403`. The owner edit
  returns `200` with the updated severity, and deletion returns `200` with
  `deleted: true`.
- **Result:** Pass.

### TC-04 — End-to-end repair lifecycle (System)

- **Traces to:** `FR-07`, `FR-09`, `FR-11`, `FR-13`, `FR-14`, `UC-03`, `UC-04`,
  `UC-05`, `UC-06`
- **Steps:**
  1. As Dispatch Officer, list duplicates of seeded incident 2 and merge it
     into master incident 1.
  2. Dispatch crew 1 to incident 1 with `URGENT` priority.
  3. As the assigned Field Technician, move the order to `IN_PROGRESS`.
  4. Attempt to complete the order **before** uploading proof.
  5. Upload an `AFTER` proof photo, then complete the order.
  6. As the reporting citizen, confirm closure.
- **Expected:** The duplicate list contains incident 1; merging returns the
  duplicate as `MERGED` and increments the master's duplicate count. Dispatch
  returns `201`. Completing without an `AFTER` proof is blocked with `400`
  (the proof guard). After proof upload (`201`), completion succeeds and the
  incident moves to `PENDING_CONFIRMATION`. Citizen confirmation closes it
  (`CLOSED`).
- **Result:** Pass.

### TC-05 — Municipal Admin analytics and zone management (Integration)

- **Traces to:** `FR-15`, `FR-16`
- **Steps:** As Municipal Admin, request `GET /api/admin/analytics`, create a
  new district zone, then delete it.
- **Expected:** Analytics returns `200` covering at least the 8 seeded
  incidents. Zone creation returns `201`, and deletion returns `200`.
- **Result:** Pass.

### Latest verified run

| Date | Command | Environment | Result |
|---|---|---|---|
| 2026-12-18 | `npm run test:api` | Node 24, seeded SQLite | **5 passed, 0 failed** |

## 5. Manual acceptance test cases

The following black-box cases are exercised through the React UI using the
seeded demo accounts in Appendix A of the project report. They verify the
actor-visible behaviour that the API suite cannot see (rendering, map
interaction, form validation messages, and role dashboards).

| ID | Actor | Scenario | Expected result |
|---|---|---|---|
| AT-01 | Guest | Open the landing page without signing in | Public hazard map and KPI summary are visible; protected dashboards are not accessible. |
| AT-02 | Citizen (`ayesha@example.pk`) | Sign in and open the citizen dashboard | Only the citizen's own reports and actions are shown. |
| AT-03 | Citizen | Submit a report by pinning a location on the Leaflet map | Coordinates auto-fill from the pin; the report appears with status `SUBMITTED`. |
| AT-04 | Citizen | Submit the report form with missing/invalid fields | Inline validation errors are shown and nothing is saved. |
| AT-05 | Dispatch Officer (`dispatch@civicpulse.pk`) | Open the seeded GT Road duplicate pair (`CP-2026-0001`, `CP-2026-0002`) and merge them | The duplicate becomes `MERGED`; the master shows an increased duplicate count. |
| AT-06 | Dispatch Officer | Triage `CP-2026-0003` (Eidgah Road) and dispatch an available crew | A dispatch order is created and the incident becomes `DISPATCHED`. |
| AT-07 | Field Technician (`tech.roads@civicpulse.pk`) | Open the assigned order, start work, and try to complete it without an `AFTER` photo | Completion is refused with an explanatory message. |
| AT-08 | Field Technician | Upload `AFTER` proof and complete the order | The incident moves to `PENDING_CONFIRMATION`. |
| AT-09 | Citizen | Confirm a repaired report, and separately reopen a disputed one | Confirmation closes the incident (`CLOSED`); reopening returns it to the dispatch queue (`REOPENED`). |
| AT-10 | Municipal Admin (`admin@civicpulse.pk`) | Open SLA analytics and manage zones/crews/users | Analytics reflect seeded data; CRUD changes are saved and reflected in the UI. |
| AT-11 | Any role | Resize to mobile width (375 px) and navigate the dashboards | No horizontal overflow; tables and navigation remain usable. |

## 6. Requirements traceability

| Requirement | Automated coverage | Manual acceptance |
|---|---|---|
| `FR-01` Citizen registration | TC-03 | AT-02 |
| `FR-02` Login + JWT RBAC | TC-02 | AT-02 |
| `FR-03` Public hazard overview | TC-01 | AT-01 |
| `FR-04` Geo-tagged report submission | TC-03 | AT-03, AT-04 |
| `FR-05` Edit/delete own `SUBMITTED` report | TC-03 | AT-02 |
| `FR-06` Status, timeline, and proof visibility | Partial — status transitions asserted in TC-04 | AT-08, AT-09 |
| `FR-07` Confirm closure / reopen | TC-04 (confirm path) | AT-09 (both paths) |
| `FR-08` Queue filtering/search | Not automated | AT-05, AT-06 |
| `FR-09` Duplicate detection and merge | TC-03, TC-04 | AT-05 |
| `FR-10` Triage / reject invalid reports | Not automated | AT-06 |
| `FR-11` Crew dispatch | TC-04 | AT-06 |
| `FR-12` Technician views assigned orders | Partial — order actions in TC-04 | AT-07 |
| `FR-13` Accept / start repair | TC-04 (`IN_PROGRESS`) | AT-07 |
| `FR-14` Proof upload + completion guard | TC-04 | AT-07, AT-08 |
| `FR-15` Admin CRUD (zones, crews, users) | TC-05 (zones) | AT-10 |
| `FR-16` SLA analytics dashboard | TC-05 (API) | AT-10 |
| `NFR-01` Security (401/403, hashing, upload guards) | TC-02, TC-04 (proof guard) | AT-01, AT-02 |
| `NFR-03` Responsive usability | Not automated | AT-11 |
| `NFR-04` Validation and data integrity | Partial — TC-03, TC-04 | AT-04 |
| `NFR-06` Seed-based testability | TC-01 (seeded data present) | All AT cases |

## 7. Entry and exit criteria

**Entry criteria**

- Server dependencies are installed and Node.js is `>= 22.5`.
- The seed dataset loads without error.
- The application builds (`npm run build`) for manual acceptance testing.

**Exit criteria**

- All five automated integration/system tests pass (`npm run test:api`).
- The manual acceptance cases for the changed workflow have been walked
  through with the relevant seeded account.
- Any failure found is either fixed and re-tested, or recorded as a known
  limitation below.

## 8. Regression procedure

After any change to `server/` (routes, middleware, database, or seed data):

1. Run `npm run test:api` and confirm **5 passed, 0 failed**.
2. If the change touches a role workflow, repeat the matching manual
   acceptance case (Section 5) in the UI.
3. If a test fails, fix the cause rather than weakening the assertion, unless
   the requirement itself has changed — in which case update this document
   and the traceability matrix in the same commit.

## 9. Known limitations

- **Unit testing is out of scope**, so individual functions and React
  components are not tested in isolation; they are covered only through the
  integration, system, and acceptance tests above.
- There is no automated browser end-to-end suite (e.g. Playwright) and no
  frontend component test suite; UI behaviour is verified manually via
  Section 5.
- Performance/load testing against `NFR-02` (p95 < 500 ms at 100 concurrent
  users) has not been automated.
- The automated suite runs against the default seeded database; production
  PostgreSQL parity relies on the shared database adapter and identical DDL.
- A few requirements (`FR-08`, `FR-10`, parts of `FR-15`) are covered by
  manual acceptance testing only, as shown in the traceability matrix.
