# CivicPulse — Civic Utility & Road Hazard Dispatch Tracker

**CivicPulse** is a full-stack Software Engineering project uniting **Part A (SRS, Context Diagram, DFD Level 0 & 1, UML Use Case, Class & Sequence Diagrams, 3-Tier & ER Architecture)** and **Part B (Live React + Node.js/Express + SQLite/PostgreSQL Web Application)** in strict 1-to-1 alignment.

Citizens submit geo-tagged reports of potholes, broken streetlights, water main leaks, and road hazards; municipal dispatch officers consolidate spatial duplicates (within a 250 m Haversine radius) and assign available field crews; field technicians upload timestamped **BEFORE / AFTER** repair proof photos; and citizens verify closure or reopen disputed work.

---

## Project Structure

```
SE-Project/
├── docs/                                # Part A: Full Report (PDF, HTML, MD) + 11 Vector SVG Diagrams
│   ├── CivicPulse_Project_Report.pdf    # Exported print-ready PDF report
│   ├── CivicPulse_Project_Report.md     # Editable Markdown source (incl. Chapter 8: Software Testing)
│   ├── CivicPulse_Project_Report.html   # Print-styled HTML version
│   ├── TESTING.md                       # Test plan, test cases & requirements traceability
│   └── diagrams/                        # Figures 2.1 – 7.2 (vector SVGs)
├── server/                              # Part B (Tier 2 & 3): Node.js 24 + Express REST API + SQLite/PostgreSQL
│   ├── src/db/                          # Dual SQLite/PostgreSQL adapter, 7-table DDL & idempotent seed
│   ├── src/routes/                      # 31 REST endpoints with JWT RBAC & Zod validation
│   └── tests/api.test.js                # Automated end-to-end API & RBAC test suite
├── client/                              # Part B (Tier 1): React 19 + Vite + Leaflet SPA
│   └── src/pages/                       # Landing, Auth, Citizen, Dispatch, Field Tech & Admin dashboards
├── render.yaml                          # One-click Render Blueprint (Web Service + Managed PostgreSQL)
└── package.json                         # Root workspace scripts
```

---

## Technology Stack

| Tier | Technologies |
|---|---|
| **Presentation Tier (Frontend)** | React 19, Vite 6, Leaflet (OpenStreetMap), Lucide Icons, Responsive CSS (Native `<dialog>`, Container-Query Tables, `:user-invalid` Validation) |
| **Application Tier (Backend)** | Node.js 24 LTS, Express.js, JWT (`jsonwebtoken`), `bcryptjs` (cost 10), Zod schema validation, Multer 2 (MIME & 5 MB upload guards) |
| **Data Tier (Database)** | Built-in SQLite (`node:sqlite`) for zero-config local execution; PostgreSQL (`pg`) automatically enabled via `DATABASE_URL` in production |

---

## Local Setup & Run Instructions

**Prerequisites:** Node.js `>= 22.5` (tested on Node `24.x`).

```bash
# 1. Install dependencies for both server and client
npm run install:all

# 2. Seed the local SQLite database with realistic districts, crews, users & incidents
npm run seed

# 3. Start backend (http://localhost:4000) and frontend dev server (http://localhost:5173)
npm run dev
```

### Production Single-Server Run

```bash
npm run build
npm start
# Serves both the React SPA and REST API on http://localhost:4000
```

### Testing

**Unit testing is out of scope for this project**, as directed for the course. CivicPulse is tested at the integration, system, and acceptance/black-box levels instead — see [docs/TESTING.md](docs/TESTING.md) for the full test plan, test cases (`TC-01`–`TC-05` automated, `AT-01`–`AT-11` manual acceptance), and requirements traceability matrix, and Chapter 8 of the [project report](docs/CivicPulse_Project_Report.md#chapter-8-software-testing) for the summary.

The automated suite (`server/tests/api.test.js`) is an integration/system suite: it force-reseeds the database, boots the real Express app on an ephemeral port, and drives complete role workflows over HTTP with real JWTs — public endpoints, RBAC rejection (401/403), citizen registration and incident ownership, the merge → dispatch → proof-guard → proof upload → citizen-confirm lifecycle, and admin analytics/zone management.

```bash
npm run test:api
# Latest verified run (2026-12-18, Node 24, seeded SQLite): 5 passed, 0 failed
```

> **Caution:** the suite force-reseeds the database before running, so don't run it against a database whose data you want to keep. Re-run it after any server change as the regression check.

---

## Pre-Populated Demo Credentials (Lalamusa, Pakistan)

Matches **Appendix A** of `docs/CivicPulse_Project_Report.pdf`. You can also click any account inside the **Evaluator Quick-Login** panel on the Sign In screen:

| Role | Full Name | Email | Password | What You Can Test Immediately |
|---|---|---|---|---|
| **Municipal Admin** | Sadia Chaudhry | `admin@civicpulse.pk` | `Admin@123` | SLA Analytics, MC Lalamusa Zones CRUD, Field Crews CRUD, User Role & Crew Management |
| **Dispatch Officer** | Bilal Gondal | `dispatch@civicpulse.pk` | `Dispatch@123` | Merge nearby Kaira Chowk GT Road duplicate potholes (`CP-2026-0001` & `CP-2026-0002`), Triage `CP-2026-0003` (Eidgah Road), Dispatch Crews |
| **Field Technician** | Tariq Mahmood | `tech.roads@civicpulse.pk` | `Tech@123` | Assigned `CRW-ROAD-01` (`DO-2026-0002` `IN_PROGRESS` on Gulberg Road): upload `AFTER` proof & complete order |
| **Field Technician** | Usman Warraich | `tech.elec@civicpulse.pk` | `Tech@123` | Assigned `CRW-ELEC-02` (`DO-2026-0001` `ASSIGNED` at Lalamusa Railway Station): accept, start repair, upload proofs |
| **Citizen** | Ayesha Butt | `ayesha@example.pk` | `Citizen@123` | Confirm or Reopen `CP-2026-0006` (Kaira Chowk `PENDING_CONFIRMATION` with BEFORE/AFTER proofs); edit/delete `CP-2026-0001` |
| **Citizen** | Hamza Cheema | `hamza@example.pk` | `Citizen@123` | Submit new geo-tagged Lalamusa reports; inspect verified closed Committee Mohalla report `CP-2026-0007` |

---

## Cloud Deployment (Render Free Tier)

1. Push this repository to GitHub.
2. In [Render](https://render.com), choose **New → Blueprint** and connect your GitHub repository.
3. Render automatically reads `render.yaml`, provisions a free **PostgreSQL** database (`civicpulse-db`), runs `npm run install:all && npm run build`, auto-seeds the database on first startup, and exposes the live HTTPS URL.
