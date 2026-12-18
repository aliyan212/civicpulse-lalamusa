# CivicPulse — Civic Utility & Road Hazard Dispatch Tracker

CivicPulse is a university Software Engineering project for Lalamusa, Pakistan. Citizens report problems like potholes, broken streetlights, water leaks, and blocked drains on a map. A dispatch officer merges duplicate reports and assigns a field crew. The crew uploads before/after proof photos, and the citizen confirms the repair or reopens it.

The full report is in [docs/CivicPulse_Project_Report.md](docs/CivicPulse_Project_Report.md) (also as HTML, PDF, and an editable Word .docx in the same folder). The Markdown is the source: edit it, then regenerate the others with `docs/scripts/build_report_pdf.py` and `docs/scripts/build_report_docx.py`. Testing is explained in [docs/TESTING.md](docs/TESTING.md).

## What is in this project

```
docs/     Report, testing guide, and diagrams
client/   Web app: React 19 + Vite, plain CSS, Leaflet map
server/   API: Node.js + Express 4, JWT sign-in, Zod validation
```

- Database: SQLite locally (Node's built-in `node:sqlite`), PostgreSQL online when `DATABASE_URL` is set. Same 7 tables either way.
- Photos: JPEG, PNG, WebP, or GIF, up to 2.5 MB, stored in the database as base64 text.
- The only outside service is OpenStreetMap map tiles. There are no email/SMS notifications.

## Run it locally

You need Node.js 22.5 or newer.

```bash
npm run install:all   # install server and client dependencies
npm run seed          # fill the database with sample Lalamusa data
npm run dev           # API on http://localhost:4000, web app on http://localhost:5173
```

Single-server run (the server also serves the built web app):

```bash
npm run build
npm start             # everything on http://localhost:4000
```

## Testing

Unit testing is out of scope for this course project. CivicPulse is tested with integration and system tests (the real server, real sign-in tokens, complete workflows) plus manual acceptance checks in the browser. See [docs/TESTING.md](docs/TESTING.md).

```bash
npm run test:api
# Latest verified run (2026-12-18, Node 24): 5 passed, 0 failed
```

Warning: the test suite resets the database with sample data, so do not run it on data you want to keep.

## Demo accounts

The seed data includes one account per role. They also appear in the quick-login panel on the sign-in screen. Demo only — do not use these passwords in a real deployment.

| Role | Email | Password |
|---|---|---|
| Municipal Admin | `admin@civicpulse.pk` | `Admin@123` |
| Dispatch Officer | `dispatch@civicpulse.pk` | `Dispatch@123` |
| Field Technician (roads) | `tech.roads@civicpulse.pk` | `Tech@123` |
| Field Technician (electrical) | `tech.elec@civicpulse.pk` | `Tech@123` |
| Citizen | `ayesha@example.pk` | `Citizen@123` |
| Citizen | `hamza@example.pk` | `Citizen@123` |

Sample data: 4 zones, 4 crews, 8 reports in different statuses (including two similar potholes near Kaira Chowk ready to merge), 4 jobs, and 5 proof photos.

## Deploy on Render

`render.yaml` is a Render blueprint: one web service plus one PostgreSQL database. In Render, choose **New → Blueprint**, connect this repository, and Render builds the app, sets the database connection and a generated token secret, and seeds the sample data on first start.
