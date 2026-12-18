# CivicPulse — Civic Utility & Road Hazard Dispatch Tracker
### Software Engineering Project Report

---

## Title Page

| Field | Details |
|---|---|
| **Project title** | CivicPulse: Civic Utility & Road Hazard Dispatch Tracker |
| **What this report covers** | Part A: requirements and design. Part B: the working web app. Both describe the same system. |
| **Prepared by** | `[Your Name / Group Members]` |
| **Student ID / Roll No.** | `[Student ID / Roll Number]` |
| **Course** | `[Course Name & Code — e.g., CS-304 Software Engineering]` |
| **Instructor** | `[Instructor Name]` |
| **Department & Institution** | `[Department of Computer Science, University Name]` |
| **Submission date** | `[Submission Date]` |
| **Built with** | React 19 + Vite, Node.js + Express 4, SQLite (local) / PostgreSQL (online) |

---

## Table of Contents

1. [Chapter 1: Requirements (SRS)](#chapter-1-requirements-srs)
   - 1.1 The problem
   - 1.2 Who uses the system
   - 1.3 What the system must do (FR-01 to FR-16)
   - 1.4 Quality requirements (NFR-01 to NFR-06)
   - 1.5 What the system does not do
2. [Chapter 2: Context Diagram](#chapter-2-context-diagram)
3. [Chapter 3: Data Flow Diagrams](#chapter-3-data-flow-diagrams)
   - 3.1 DFD Level 0: the main parts
   - 3.2 DFD Level 1: merging duplicates and assigning a crew
   - 3.3 DFD Level 1: repair work and proof photos
4. [Chapter 4: Use Cases](#chapter-4-use-cases)
5. [Chapter 5: Data Model (Class Diagram)](#chapter-5-data-model-class-diagram)
6. [Chapter 6: Sequence Diagrams](#chapter-6-sequence-diagrams)
7. [Chapter 7: How the System Is Built](#chapter-7-how-the-system-is-built)
   - 7.1 The three parts
   - 7.2 Database tables
   - 7.3 API endpoints
   - 7.4 Running and deploying
8. [Chapter 8: Software Testing](#chapter-8-software-testing)
9. [Appendix A: Demo Accounts and Sample Data](#appendix-a-demo-accounts-and-sample-data)

---

## List of Figures

| Figure | Title | File |
|---|---|---|
| **Figure 2.1** | Who uses CivicPulse (context diagram) | [fig-2-1-context-diagram.svg](diagrams/fig-2-1-context-diagram.svg) |
| **Figure 3.1** | Main parts of the system (DFD Level 0) | [fig-3-1-dfd-level-0.svg](diagrams/fig-3-1-dfd-level-0.svg) |
| **Figure 3.2** | Merging duplicates and assigning a crew (DFD Level 1) | [fig-3-2-dfd-level-1-dispatch.svg](diagrams/fig-3-2-dfd-level-1-dispatch.svg) |
| **Figure 3.3** | Repair work and proof photos (DFD Level 1) | [fig-3-3-dfd-level-1-field.svg](diagrams/fig-3-3-dfd-level-1-field.svg) |
| **Figure 4.1** | Use cases | [fig-4-1-use-case-diagram.svg](diagrams/fig-4-1-use-case-diagram.svg) |
| **Figure 5.1** | Data model | [fig-5-1-class-diagram.svg](diagrams/fig-5-1-class-diagram.svg) |
| **Figure 6.1** | Signing in | [fig-6-1-seq-auth.svg](diagrams/fig-6-1-seq-auth.svg) |
| **Figure 6.2** | Reporting a problem | [fig-6-2-seq-report-submit.svg](diagrams/fig-6-2-seq-report-submit.svg) |
| **Figure 6.3** | Assigning a crew and finishing a repair | [fig-6-3-seq-dispatch-confirm.svg](diagrams/fig-6-3-seq-dispatch-confirm.svg) |
| **Figure 7.1** | System architecture | [fig-7-1-architecture-3tier.svg](diagrams/fig-7-1-architecture-3tier.svg) |
| **Figure 7.2** | Database tables (ER diagram) | [fig-7-2-er-diagram.svg](diagrams/fig-7-2-er-diagram.svg) |

---

## Chapter 1: Requirements (SRS)

### 1.1 The problem

In a town like Lalamusa, people report problems such as potholes, broken streetlights, water leaks, and blocked drains by phone or in person. This causes three common problems:

- The same problem is reported many times, so crews may be sent twice for one job.
- Nobody can easily see whether a problem is waiting, being repaired, or finished.
- There is no photo proof that the repair was actually done.

CivicPulse fixes this with one shared system. A citizen reports a problem with its location on a map. A dispatch officer checks for duplicates and assigns a field crew. The crew uploads before and after photos. The citizen then confirms the repair, or reopens it if the work is not good enough.

### 1.2 Who uses the system

| User | What they can do |
|---|---|
| **Guest** (not signed in) | See the public map of reported problems and basic counts. Register a citizen account. |
| **Citizen** | Report problems, track their own reports, edit or delete a report that has not been assigned yet, and confirm or reopen a finished repair. |
| **Dispatch Officer** | See all reports, merge duplicates, reject invalid reports, and assign a crew to a report. |
| **Field Technician** | See jobs assigned to their crew, start a repair, upload before/after proof photos, and mark a job finished. |
| **Municipal Admin** | Manage zones, crews, and user accounts, and see summary statistics. |

Every user except the guest signs in with an email and password. After signing in, the server gives the browser a token (a JWT) that is valid for 24 hours. The token says who the user is and what their role is, and the server checks the role on every protected request.

### 1.3 What the system must do (FR-01 to FR-16)

**Guest and signing in**

| ID | Requirement |
|---|---|
| **FR-01** | A guest can register a citizen account with a name, a unique email, a phone number, and a password of at least 8 characters. |
| **FR-02** | A registered user can sign in with email and password and receives a token. The server uses the token to allow only the actions for that user's role. |
| **FR-03** | A guest can see a public map of active problems and basic counts, without seeing who reported them. |

**Citizen**

| ID | Requirement |
|---|---|
| **FR-04** | A citizen can report a problem with a title, description, category, severity, map location, address label, and an optional photo. Categories are pothole, streetlight, water leak, drainage, traffic signal, and road debris. |
| **FR-05** | A citizen can edit or delete their own report only while it is still `SUBMITTED` (not assigned to a crew yet). |
| **FR-06** | A citizen can see the status of their reports, the history of status changes, and the before/after proof photos. |
| **FR-07** | When a repair is finished, the citizen can confirm it (`CLOSED`) or reopen it (`REOPENED`) with feedback. |

**Dispatch Officer**

| ID | Requirement |
|---|---|
| **FR-08** | A dispatch officer can filter and search reports by zone, status, category, severity, and tracking code. |
| **FR-09** | The system warns about possible duplicates: reports of the same category within 250 metres of each other. The officer can merge a duplicate into one main report. |
| **FR-10** | A dispatch officer can change a report's severity, mark it as checked (`TRIAGED`), or reject an invalid report (`REJECTED`) with a reason. |
| **FR-11** | A dispatch officer can assign an available crew to a report, with a priority: routine, urgent, or emergency. A crew that is off duty or already full cannot be assigned. |

**Field Technician**

| ID | Requirement |
|---|---|
| **FR-12** | A field technician can see the jobs assigned to their own crew, with the location, priority, and notes. |
| **FR-13** | A field technician can accept a job and mark it as started (`IN_PROGRESS`). |
| **FR-14** | A field technician uploads before/after proof photos. A job can only be marked finished if at least one after photo exists. The report then waits for citizen confirmation (`PENDING_CONFIRMATION`). |

**Municipal Admin**

| ID | Requirement |
|---|---|
| **FR-15** | An admin can add, edit, and delete zones and crews, and change a user's role, crew, or active status. |
| **FR-16** | An admin (and a dispatch officer, read-only) can see summary statistics: reports by status, category, and zone, crew workload, and how many reports were handled within the zone's target time (SLA). |

### 1.4 Quality requirements (NFR-01 to NFR-06)

| ID | Requirement |
|---|---|
| **NFR-01 Security** | Passwords are stored hashed with bcryptjs (cost 10), never as plain text. Protected endpoints need a valid token: no token returns 401, the wrong role returns 403. Database queries use parameters, which prevents SQL injection. Photos must be JPEG, PNG, WebP, or GIF and at most 2.5 MB. |
| **NFR-02 Speed** | The app should feel responsive for a small municipal team. Note: this has not been load-tested, so no response-time guarantee is claimed. |
| **NFR-03 Ease of use** | The interface works on desktop and mobile screens. The citizen picks a location by clicking the map, and the coordinates fill in automatically. Status labels use plain words and colours. |
| **NFR-04 Correct data** | The server checks every input with Zod schemas and rejects bad data with a 400 error explaining the problem. Steps that change several tables at once (merging, assigning, finishing, confirming) run in a database transaction, so they either all succeed or none do. Every status change is written to a history table. |
| **NFR-05 Maintainable code** | The code is split into three clear parts: `client/` (React app), `server/` (Express API), and the database. One database layer works with SQLite locally and PostgreSQL online. |
| **NFR-06 Easy to demo** | A seed script (`npm run seed`) fills the database with sample zones, crews, users, and reports, so every role can be tried immediately. |

### 1.5 What the system does not do

To keep the scope honest, these are **not** part of CivicPulse:

- No email, SMS, or push notifications. Users check the app to see updates.
- No live GPS tracking of crews, and no route planning.
- No payments or fines.
- No automatic detection of problems from photos. Duplicate detection only compares category and distance.
- Unit testing is out of scope for this course project (see Chapter 8).

---

## Chapter 2: Context Diagram

Figure 2.1 shows the whole system as one box, the people who use it, and what goes in and out. The only outside service is OpenStreetMap, which provides the map tiles shown in the browser.

![Figure 2.1 — Who uses CivicPulse](diagrams/fig-2-1-context-diagram.svg)

| Who | Sends to CivicPulse | Receives from CivicPulse |
|---|---|---|
| **Guest** | Registration details | Public map and counts |
| **Citizen** | Problem reports with location and photo, closure confirmation or reopen request | Tracking code, status updates, proof photos |
| **Dispatch Officer** | Duplicate merges, crew assignments, rejections | Report queue, duplicate warnings, crew workload |
| **Field Technician** | Job status updates, before/after proof photos | Jobs assigned to their crew |
| **Municipal Admin** | Zone, crew, and user changes | Summary statistics |
| **OpenStreetMap** | Map tiles | Map area requests from the browser |

---

## Chapter 3: Data Flow Diagrams

A data flow diagram (DFD) shows how data moves through the system. Level 0 shows the main parts. Level 1 zooms into one part and shows its smaller steps.

### 3.1 DFD Level 0: the main parts

CivicPulse has six main processes and seven data stores. Each data store is one database table (D1 to D7, explained in Chapter 7). Every arrow in Figure 3.1 goes to the correct store; a few links that would cross the whole diagram are listed in the note under the figure instead of being drawn.

![Figure 3.1 — Main parts of the system](diagrams/fig-3-1-dfd-level-0.svg)

| Process | What it does | Data stores it uses |
|---|---|---|
| **1.0 Sign in** | Checks email and password, gives out a token, checks roles | D1 Users |
| **2.0 Report a problem** | Saves a new report, finds its zone, warns about duplicates | D2 Zones, D4 Reports, D7 History |
| **3.0 Merge duplicates and assign crew** | Merges duplicate reports, creates a job for a crew | D3 Crews, D4 Reports, D5 Jobs, D7 History |
| **4.0 Repair and upload proof** | Crew starts work, uploads proof photos, finishes the job | D4 Reports, D5 Jobs, D6 Proof photos, D7 History |
| **5.0 Confirm or reopen** | Citizen accepts the repair or sends it back | D4 Reports, D6 Proof photos, D7 History |
| **6.0 Admin and statistics** | Manages zones, crews, and users; calculates statistics | All stores |

### 3.2 DFD Level 1: merging duplicates and assigning a crew

This zooms into process 3.0. The officer first looks at new reports. The system lists possible duplicates (same category, within 250 metres). If two reports are the same problem, one is merged into the other and marked `MERGED`. The officer then picks a crew. The server checks the crew is not off duty and not already full, creates the job, and marks the report `DISPATCHED`.

![Figure 3.2 — Merging duplicates and assigning a crew](diagrams/fig-3-2-dfd-level-1-dispatch.svg)

### 3.3 DFD Level 1: repair work and proof photos

This zooms into process 4.0. The technician opens a job assigned to their crew, starts the repair, and uploads proof photos. The job cannot be finished until at least one after photo is uploaded. When it is finished, the report becomes `PENDING_CONFIRMATION` and waits for the citizen.

![Figure 3.3 — Repair work and proof photos](diagrams/fig-3-3-dfd-level-1-field.svg)

---

## Chapter 4: Use Cases

A use case is one thing a user does with the system. CivicPulse has eight use cases. Figure 4.1 shows who does each one, with a line from every actor to every use case they perform. Everyone except the guest must sign in first (UC-01).

![Figure 4.1 — Use cases](diagrams/fig-4-1-use-case-diagram.svg)

#### UC-01: Sign in

| Item | Details |
|---|---|
| **Actor** | Citizen, Dispatch Officer, Field Technician, or Municipal Admin |
| **Goal** | Sign in and reach the dashboard for their role |
| **Main steps** | 1. User enters email and password. 2. Server finds the user and checks the password against the stored hash. 3. Server returns a token valid for 24 hours. 4. The app opens the dashboard for the user's role. |
| **If something goes wrong** | Wrong email or password returns 401 with a plain error message. A deactivated account returns 403. |

#### UC-02: Report a problem

| Item | Details |
|---|---|
| **Actor** | Citizen |
| **Goal** | Report a problem so the municipality can fix it |
| **Main steps** | 1. Citizen clicks the location on the map. 2. Citizen fills in title, description, category, and severity, and may attach a photo. 3. Server checks the input, finds the nearest zone, and looks for similar reports within 250 metres. 4. Server saves the report as `SUBMITTED` with a tracking code such as `CP-2026-0001`, and warns if a possible duplicate exists. |
| **If something goes wrong** | Missing or invalid fields return 400 with field errors. A photo over 2.5 MB or of the wrong type is rejected. |

#### UC-03: Merge duplicate reports

| Item | Details |
|---|---|
| **Actor** | Dispatch Officer |
| **Goal** | Combine two reports of the same problem into one |
| **Main steps** | 1. Officer opens a report and sees possible duplicates. 2. Officer chooses the main report and merges the duplicate into it. 3. The duplicate is marked `MERGED` and points to the main report. The main report's duplicate count goes up by one. |
| **If something goes wrong** | A report cannot be merged into itself, and a report that is already closed or merged cannot be merged again. |

#### UC-04: Assign a crew

| Item | Details |
|---|---|
| **Actor** | Dispatch Officer |
| **Goal** | Give a report to a field crew to repair |
| **Main steps** | 1. Officer picks a report that is `SUBMITTED`, `TRIAGED`, or `REOPENED`. 2. Officer picks a crew and a priority. 3. Server checks the crew is not off duty and not full. 4. Server creates a job (`ASSIGNED`), marks the report `DISPATCHED`, and records the change in history. |
| **If something goes wrong** | If the report already has an active job, or the crew is off duty or full, the server returns 409 and explains why. |

#### UC-05: Upload proof and finish a repair

| Item | Details |
|---|---|
| **Actor** | Field Technician |
| **Goal** | Prove the repair is done and finish the job |
| **Main steps** | 1. Technician accepts the job and marks it `IN_PROGRESS`. 2. Technician uploads before/after proof photos with captions. 3. Technician marks the job `COMPLETED`. 4. The report becomes `PENDING_CONFIRMATION`. |
| **If something goes wrong** | Finishing without an after photo is blocked with a 400 error. A technician can only work on jobs assigned to their own crew. |

#### UC-06: Confirm or reopen a repair

| Item | Details |
|---|---|
| **Actor** | Citizen (the person who reported the problem) |
| **Goal** | Accept the repair, or send it back if it is not fixed |
| **Main steps** | 1. Citizen opens the finished report and looks at the before/after photos. 2. Citizen confirms, and the report becomes `CLOSED`, or reopens it with feedback, and it becomes `REOPENED` and returns to the dispatch queue. |
| **If something goes wrong** | Only the citizen who reported the problem can confirm or reopen it, and only while it is `PENDING_CONFIRMATION`. |

#### UC-07: Manage zones, crews, users, and statistics

| Item | Details |
|---|---|
| **Actor** | Municipal Admin |
| **Goal** | Keep the setup correct and see how the system is performing |
| **Main steps** | 1. Admin adds, edits, or deletes zones and crews. 2. Admin changes a user's role, crew, or active status. 3. Admin views statistics: reports by status, category, and zone, crew workload, and target-time (SLA) performance. |
| **If something goes wrong** | A zone with reports or crews linked to it cannot be deleted. A crew with active jobs cannot be deleted. The server explains why. |

#### UC-08: View the public map and register

| Item | Details |
|---|---|
| **Actor** | Guest (not signed in) |
| **Goal** | See reported problems in the town, and optionally create an account |
| **Main steps** | 1. Guest opens the home page and sees the public map and counts, without reporter details. 2. Guest may register with name, email, phone, and password to become a citizen. |
| **If something goes wrong** | Registering with an email that already exists returns 409. A password under 8 characters is rejected. |

---

## Chapter 5: Data Model (Class Diagram)

The code does not use program classes with inheritance. Instead, the system is built around seven kinds of records, and each kind is one database table. Figure 5.1 shows these records, their most important fields, and how they relate. For example, one zone has many reports, and one report can have many jobs over its life (for example after being reopened), but only one active job at a time.

![Figure 5.1 — Data model](diagrams/fig-5-1-class-diagram.svg)

| Record (table) | What it stores |
|---|---|
| **User** (`users`) | Name, email, hashed password, phone, role, crew (for technicians), active or not |
| **Zone** (`district_zones`) | Area code and name, centre coordinates, target repair time in hours |
| **Crew** (`field_crews`) | Crew code and name, specialty, zone, status, maximum active jobs |
| **Report** (`incident_reports`) | Tracking code, reporter, zone, title, category, severity, status, location, photo, duplicate count |
| **Job** (`dispatch_orders`) | Order code, report, dispatcher, crew, priority, status, start and finish times |
| **Proof photo** (`resolution_proofs`) | Job, uploader, before or after, photo, caption, time |
| **History entry** (`status_history`) | Report, who changed it, old status, new status, remarks, time |

### Report status lifecycle

A report moves through these statuses:

- `SUBMITTED` when the citizen creates it.
- `TRIAGED` when the officer has checked it (optional step).
- `DISPATCHED` when a crew is assigned, then `IN_PROGRESS` when work starts.
- `PENDING_CONFIRMATION` when the crew finishes and uploads proof.
- `CLOSED` when the citizen confirms, or `REOPENED` when the citizen is not satisfied. A reopened report can be assigned again.
- `MERGED` if it was a duplicate of another report, or `REJECTED` if the officer decides it is invalid.

A job moves through `ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`, and `COMPLETED`, or `CANCELLED` if the officer or admin cancels it. Cancelling a job sends the report back to `TRIAGED`.

---

## Chapter 6: Sequence Diagrams

A sequence diagram shows the order of messages between the user, the web app in the browser, the server, and the database.

### 6.1 Signing in

The browser sends the email and password to the server. The server looks up the user, checks the password, and returns a token. The browser stores the token and sends it with later requests.

![Figure 6.1 — Signing in](diagrams/fig-6-1-seq-auth.svg)

### 6.2 Reporting a problem

The citizen picks a point on the map and submits the form. The server checks the input, finds the nearest zone, checks for similar reports within 250 metres, saves the report, and returns its tracking code plus any duplicate warning.

![Figure 6.2 — Reporting a problem](diagrams/fig-6-2-seq-report-submit.svg)

### 6.3 Assigning a crew and finishing a repair

The officer assigns a crew; the server checks the report and crew are free and creates the job. Later, the technician accepts and starts the job, uploads proof photos (a separate request), then marks it finished. The server checks an after photo exists before completing the order, and the report then waits for the citizen to confirm.

![Figure 6.3 — Assigning a crew and finishing a repair](diagrams/fig-6-3-seq-dispatch-confirm.svg)

---

## Chapter 7: How the System Is Built

### 7.1 The three parts

CivicPulse has three parts, as shown in Figure 7.1:

- **Browser app** (`client/`): React 19 with Vite and plain CSS. It shows a different dashboard for each role and uses Leaflet to draw the map with OpenStreetMap tiles.
- **Server** (`server/`): Node.js with Express 4. It provides the API, checks tokens and roles, validates input with Zod, hashes passwords with bcryptjs, and accepts photo uploads with Multer.
- **Database**: SQLite through Node's built-in `node:sqlite` when running locally, or PostgreSQL when a `DATABASE_URL` is provided online. The same tables and queries are used in both cases.

Uploaded photos are stored in the database as base64 text. This is simple and works on free hosting where uploaded files would be lost on restart, but it is one reason photos are limited to 2.5 MB.

![Figure 7.1 — System architecture](diagrams/fig-7-1-architecture-3tier.svg)

### 7.2 Database tables

Figure 7.2 shows the seven tables and how they link. Each table has an `id` primary key. A foreign key is a column that points to a row in another table; for example, `incident_reports.zone_id` points to the zone the report belongs to.

![Figure 7.2 — Database tables](diagrams/fig-7-2-er-diagram.svg)

| Table | Important columns |
|---|---|
| `users` | id, full_name, email (unique), password_hash, phone, role, crew_id, is_active |
| `district_zones` | id, zone_code (unique), name, boundary_summary, center_lat, center_lng, sla_hours |
| `field_crews` | id, crew_code (unique), name, specialty, zone_id, status, max_active_orders |
| `incident_reports` | id, tracking_code (unique), reporter_id, zone_id, merged_into_id, title, description, category, severity, status, latitude, longitude, address_label, initial_photo_url, duplicate_count, citizen_feedback |
| `dispatch_orders` | id, order_code (unique), incident_id, dispatcher_id, crew_id, priority, status, dispatch_notes, scheduled_for, started_at, completed_at |
| `resolution_proofs` | id, dispatch_order_id, uploaded_by_id, proof_type, image_url, caption, captured_lat, captured_lng, captured_at |
| `status_history` | id, incident_id, changed_by_id, from_status, to_status, remarks, changed_at |

### 7.3 API endpoints

The browser talks to the server through 32 API endpoints. All of them start with `/api`. Endpoints marked public need no token; the rest need a token, and many also need a specific role.

| Method | Endpoint | Who can use it | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Check the server and database are up |
| POST | `/api/auth/register` | Public | Register a citizen account |
| POST | `/api/auth/login` | Public | Sign in and get a token |
| GET | `/api/auth/me` | Signed-in user | Get own profile |
| GET | `/api/zones` | Public | List zones |
| POST | `/api/zones` | Admin | Add a zone |
| PATCH | `/api/zones/:id` | Admin | Edit a zone |
| DELETE | `/api/zones/:id` | Admin | Delete a zone with nothing linked to it |
| GET | `/api/incidents/public-summary` | Public | Public map pins and counts |
| GET | `/api/incidents` | Signed-in user | List reports, with filters |
| GET | `/api/incidents/:id` | Signed-in user | One report with jobs, proofs, and history |
| POST | `/api/incidents` | Citizen, Officer, Admin | Create a report, with duplicate warning |
| PUT | `/api/incidents/:id` | Owner, Officer, Admin | Edit a report or triage it |
| DELETE | `/api/incidents/:id` | Owner, Admin | Delete a report that is not assigned yet |
| GET | `/api/incidents/:id/duplicates` | Officer, Admin | Possible duplicates within 250 metres |
| POST | `/api/incidents/:id/merge` | Officer, Admin | Merge this report into a main report |
| PATCH | `/api/incidents/:id/reject` | Officer, Admin | Reject a report with a reason |
| POST | `/api/incidents/:id/confirm` | Citizen owner | Confirm closure or reopen |
| GET | `/api/incidents/:id/history` | Signed-in user | Status history of a report |
| GET | `/api/crews` | Officer, Technician, Admin | List crews with active job counts |
| POST | `/api/crews` | Admin | Add a crew |
| PATCH | `/api/crews/:id` | Admin, Officer | Edit a crew |
| DELETE | `/api/crews/:id` | Admin | Delete a crew with no active jobs |
| GET | `/api/dispatches` | Officer, Technician, Admin | List jobs (technicians see only their crew's) |
| POST | `/api/dispatches` | Officer, Admin | Assign a crew to a report |
| PATCH | `/api/dispatches/:id/status` | Assigned crew, Officer, Admin | Accept, start, finish, or cancel a job |
| GET | `/api/dispatches/:id/proofs` | Signed-in user | Proof photos for a job |
| POST | `/api/dispatches/:id/proofs` | Assigned crew, Admin | Upload a before/after proof photo |
| DELETE | `/api/proofs/:id` | Uploader, Admin | Delete a proof photo from an open job |
| GET | `/api/admin/users` | Admin | List user accounts |
| PATCH | `/api/admin/users/:id` | Admin | Change a user's role, crew, or active status |
| GET | `/api/admin/analytics` | Officer, Admin | Summary statistics |

### 7.4 Running and deploying

Running locally needs Node.js 22.5 or newer. From the project root: `npm run install:all` installs dependencies, `npm run seed` fills the sample data, and `npm run dev` starts the server on port 4000 and the web app on port 5173. For a single-server run, `npm run build` builds the web app and `npm start` serves both the app and the API from port 4000.

Online deployment uses the `render.yaml` blueprint for Render: one web service plus one PostgreSQL database. Render builds the app, sets the database connection and a generated token secret, and checks `/api/health`. On first start with an empty database, the sample data is seeded automatically.

---

## Chapter 8: Software Testing

Unit testing is out of scope for this project, as directed for the course. That means individual functions are not tested on their own. Instead, CivicPulse is tested at three levels:

| Level | What it checks |
|---|---|
| **Integration testing** | The API, sign-in and role checks, input validation, database, and photo upload working together. |
| **System testing** | Complete workflows across roles: report, merge duplicates, assign crew, upload proof, citizen confirms. |
| **Acceptance testing** | What each user sees and does in the app, checked by hand with the demo accounts in Appendix A. |

### Automated tests

The automated suite is in `server/tests/api.test.js` and uses Node's built-in test runner, so no extra test tool is needed. It fills the database with sample data, starts the real server on a spare port, and sends real requests with real sign-in tokens, the same way the web app does. Run it from the project root with `npm run test:api`. Warning: it resets the database, so do not run it on data you want to keep.

| ID | Test | Covers | Result |
|---|---|---|---|
| **TC-01** | Health check and public map work without signing in | FR-03 | Pass |
| **TC-02** | No token gives 401, wrong password gives 401, citizen trying admin or dispatch actions gives 403 | FR-02, NFR-01, UC-01 | Pass |
| **TC-03** | Register, report a pothole near an existing one (duplicate warning appears), another citizen cannot edit it, owner can edit and delete it | FR-01, FR-04, FR-05, FR-09, UC-02 | Pass |
| **TC-04** | Full workflow: merge duplicates, assign crew, start repair, finishing without an after photo is blocked, upload proof, finish, citizen confirms closure | FR-07, FR-09, FR-11, FR-13, FR-14, UC-03 to UC-06 | Pass |
| **TC-05** | Admin statistics load, and a zone can be created and deleted | FR-15, FR-16 | Pass |

Latest run: 18 December 2026, Node 24, sample SQLite database — **5 passed, 0 failed**.

### Manual acceptance tests

Some things can only be checked in the browser: clicking the map to set a location, form error messages, each role's dashboard, and the layout on a phone-sized screen. These are checked by hand using the demo accounts. The full checklist (AT-01 to AT-11), the requirements traceability table, and the regression steps are in [TESTING.md](TESTING.md).

### Honest limitations

- No unit tests, because they are out of scope for this course.
- No automated browser tests; the interface is checked by hand.
- Speed under load has not been tested, so no performance numbers are claimed.
- The automated tests run on the local SQLite database. The online PostgreSQL database uses the same tables and queries through the same database layer, but it is not covered by the automated suite.
- A few requirements, such as report filtering (FR-08) and rejecting reports (FR-10), are covered by manual testing only. The traceability table in TESTING.md says exactly which is which.

---

## Appendix A: Demo Accounts and Sample Data

The seed script creates sample data for Lalamusa so every role can be tried straight away. These accounts also appear in the quick-login panel on the sign-in screen. They are demo accounts only and should not be used in a real deployment.

| Role | Name | Email | Password | Try this |
|---|---|---|---|---|
| Municipal Admin | Sadia Chaudhry | `admin@civicpulse.pk` | `Admin@123` | Statistics, zones, crews, users |
| Dispatch Officer | Bilal Gondal | `dispatch@civicpulse.pk` | `Dispatch@123` | Merge the two GT Road pothole reports, assign crews |
| Field Technician | Tariq Mahmood | `tech.roads@civicpulse.pk` | `Tech@123` | Road crew job in progress on Gulberg Road |
| Field Technician | Usman Warraich | `tech.elec@civicpulse.pk` | `Tech@123` | Streetlight job at the railway station |
| Citizen | Ayesha Butt | `ayesha@example.pk` | `Citizen@123` | Confirm or reopen the repaired traffic signal report |
| Citizen | Hamza Cheema | `hamza@example.pk` | `Citizen@123` | Submit new reports, see a closed report |

Sample data included:

- **4 zones** in Lalamusa: GT Road and Kaira Chowk (24-hour target), Railway Junction and Main Bazaar (36 hours), Mohalla Qasba and Eidgah Road (36 hours), Chiraghpura and Gulberg Road (48 hours).
- **4 crews**: road repair, electrical, water supply, and drainage/general, each with a maximum number of active jobs.
- **8 reports** covering the main statuses: two similar pothole reports near Kaira Chowk ready to merge, a triaged water leak, a dispatched streetlight report, a drainage repair in progress, a repaired traffic signal waiting for citizen confirmation, a closed water leak, and one already-merged duplicate.
- **4 jobs** and **5 proof photos** linked to those reports, plus a status history for each report.
