# CivicPulse — Civic Utility & Road Hazard Dispatch Tracker
### Software Engineering Project Report (Part A: System Analysis, Design & Architecture Specification)

---

<div align="center">

## FORMAL TITLE PAGE

| Field | Project Information |
|---|---|
| **Project Title** | **CivicPulse: Civic Utility & Road Hazard Dispatch Tracker** |
| **Document Type** | Software Engineering Project Report — Part A (SRS, UML & Architecture Documentation) |
| **Version** | 1.0 (Baseline Specification Aligned 1-to-1 with Part B Web Implementation) |
| **Prepared By** | `[Your Name / Group Members]` |
| **Student ID / Roll No.** | `[Student ID / Roll Number]` |
| **Course Title & Code** | `[Course Name & Code — e.g., CS-304 Software Engineering]` |
| **Instructor** | `[Instructor Name]` |
| **Department & Institution** | `[Department of Computer Science, University Name]` |
| **Submission Date** | `[Submission Date]` |
| **Technology Stack** | React 19 (Vite) · Node.js 24 & Express.js · SQLite (Dev) / PostgreSQL (Prod) |

</div>

---

## Table of Contents

1. [Chapter 1: Software Requirements Specification (SRS)](#chapter-1-software-requirements-specification-srs)
   - 1.1 System Overview & Problem Statement
   - 1.2 User Roles & Stakeholder Profiles
   - 1.3 Functional Requirements (`FR-01` – `FR-16`)
   - 1.4 Non-Functional Requirements (`NFR-01` – `NFR-06`)
2. [Chapter 2: Context Diagram](#chapter-2-context-diagram)
   - 2.1 System Context Diagram (Level -1)
   - 2.2 External Entity Data Flow Summary
3. [Chapter 3: Data Flow Diagrams (DFD Level 0 & Level 1)](#chapter-3-data-flow-diagrams-dfd-level-0--level-1)
   - 3.1 DFD Level 0 (System Functional Decomposition)
   - 3.2 Diagram Balancing Verification (Context ↔ Level 0)
   - 3.3 DFD Level 1 — Process 3.0 (Duplicate Merging & Dispatch Routing)
   - 3.4 DFD Level 1 — Process 4.0 (Field Execution & Proof Verification)
4. [Chapter 4: Use Case Diagram & Specifications](#chapter-4-use-case-diagram--specifications)
   - 4.1 UML Use Case Diagram
   - 4.2 Detailed Use Case Specifications (`UC-01` – `UC-06`)
5. [Chapter 5: Class Diagram](#chapter-5-class-diagram)
   - 5.1 UML Class Diagram
   - 5.2 Domain Class Responsibilities & Database Mapping
   - 5.3 Multi-Step Incident & Dispatch State Lifecycle
6. [Chapter 6: Sequence Diagrams](#chapter-6-sequence-diagrams)
   - 6.1 Sequence Diagram 1 — User Authentication & RBAC Session Issuance
   - 6.2 Sequence Diagram 2 — Geo-Tagged Hazard Submission & Duplicate Detection
   - 6.3 Sequence Diagram 3 — Dispatch Officer Crew Assignment & Approval
7. [Chapter 7: Server, Database & Deployment Architecture](#chapter-7-server-database--deployment-architecture)
   - 7.1 3-Tier System & Deployment Architecture
   - 7.2 Relational Database Schema & Entity-Relationship (ER) Diagram
   - 7.3 Relational Data Dictionary
   - 7.4 REST API Endpoints Specification
   - 7.5 Server Runtime, Database Engine & Cloud Hosting Plan
8. [Chapter 8: Software Testing](#chapter-8-software-testing)
   - 8.1 Testing Scope & Strategy
   - 8.2 Automated Integration & System Test Suite
   - 8.3 Test Results & Requirements Traceability
   - 8.4 Manual Acceptance Testing, Regression & Limitations
9. [Appendix A: Pre-Populated Demo Credentials & Seed Data Matrix](#appendix-a-pre-populated-demo-credentials--seed-data-matrix)

---

## List of Figures & Tables

### List of Figures

| Figure No. | Diagram Title | File Reference |
|---|---|---|
| **Figure 2.1** | CivicPulse System Context Diagram (Level -1) | [fig-2-1-context-diagram.svg](diagrams/fig-2-1-context-diagram.svg) |
| **Figure 3.1** | CivicPulse Data Flow Diagram (DFD Level 0) | [fig-3-1-dfd-level-0.svg](diagrams/fig-3-1-dfd-level-0.svg) |
| **Figure 3.2** | DFD Level 1 — Process 3.0 (Duplicate Merging & Dispatch Routing) | [fig-3-2-dfd-level-1-dispatch.svg](diagrams/fig-3-2-dfd-level-1-dispatch.svg) |
| **Figure 3.3** | DFD Level 1 — Process 4.0 (Field Execution & Proof Verification) | [fig-3-3-dfd-level-1-field.svg](diagrams/fig-3-3-dfd-level-1-field.svg) |
| **Figure 4.1** | CivicPulse UML Use Case Diagram | [fig-4-1-use-case-diagram.svg](diagrams/fig-4-1-use-case-diagram.svg) |
| **Figure 5.1** | CivicPulse UML Class Diagram | [fig-5-1-class-diagram.svg](diagrams/fig-5-1-class-diagram.svg) |
| **Figure 6.1** | Sequence Diagram 1 — User Authentication & RBAC Session Issuance | [fig-6-1-seq-auth.svg](diagrams/fig-6-1-seq-auth.svg) |
| **Figure 6.2** | Sequence Diagram 2 — Core Transaction: Geo-Tagged Hazard Submission | [fig-6-2-seq-report-submit.svg](diagrams/fig-6-2-seq-report-submit.svg) |
| **Figure 6.3** | Sequence Diagram 3 — Dispatch Officer Crew Assignment & Approval | [fig-6-3-seq-dispatch-confirm.svg](diagrams/fig-6-3-seq-dispatch-confirm.svg) |
| **Figure 7.1** | CivicPulse 3-Tier Server, Database & Deployment Architecture | [fig-7-1-architecture-3tier.svg](diagrams/fig-7-1-architecture-3tier.svg) |
| **Figure 7.2** | CivicPulse Relational Database Schema (ER Diagram) | [fig-7-2-er-diagram.svg](diagrams/fig-7-2-er-diagram.svg) |

### List of Key Tables

- **Table 1.1:** Stakeholder & Role Access Summary
- **Table 1.2:** Functional Requirements Specification (`FR-01` – `FR-16`)
- **Table 1.3:** Measurable Non-Functional Requirements (`NFR-01` – `NFR-06`)
- **Table 2.1:** Context Diagram Input/Output Data Flow Summary
- **Table 3.1:** DFD Diagram Balancing Matrix (Context ↔ Level 0)
- **Table 3.2:** DFD Data Store Directory (`D1` – `D7`)
- **Tables 4.1 – 4.6:** Structured Use Case Specifications (`UC-01` – `UC-06`)
- **Table 5.1:** Domain Class to Relational Table Mapping
- **Table 5.2:** IncidentReport & DispatchOrder State Transition Rules
- **Table 7.1:** Relational Data Dictionary (All 7 Core Tables)
- **Table 7.2:** REST API Endpoints Specification (31 Endpoints)
- **Table 8.1:** Testing Scope by Level
- **Table 8.2:** Automated Integration & System Test Cases and Results
- **Table A.1:** Pre-Populated Demo Credentials Matrix

---

## Chapter 1: Software Requirements Specification (SRS)

### 1.1 System Overview & Problem Statement

Municipal public works departments routinely struggle with fragmented hazard reporting channels (phone hotlines, social media messages, and paper work orders). When multiple citizens report the same broken streetlight, burst water main, or hazardous pothole, dispatch centers waste crew capacity on duplicate trips, lose visibility into on-site repair status, and lack verifiable photographic proof that repairs were actually completed.

**CivicPulse** is a full-stack web application designed to unify civic hazard reporting, intelligent duplicate consolidation, priority field-crew dispatch, timestamped photographic proof verification, and citizen-confirmed ticket closure. Every actor, database table, REST API endpoint, and workflow defined in this specification corresponds 1-to-1 with the Part B web application.

### 1.2 User Roles & Stakeholder Profiles

| Role Identifier | Actor Name | Primary Responsibilities | Authentication & Scope |
|---|---|---|---|
| `GUEST` | Unauthenticated Visitor | Views public hazard summary map & KPI overview; registers a new `CITIZEN` account or signs in. | Public routes only |
| `CITIZEN` | Citizen (Reporter) | Submits geo-tagged hazard reports with photos, tracks repair progress and audit timelines, edits/deletes own `SUBMITTED` reports, and confirms closure or reopens disputed repairs. | JWT Bearer (`role=CITIZEN`) + record ownership checks |
| `DISPATCH_OFFICER` | Dispatch Officer | Reviews incoming incident queue, detects and merges spatial duplicates into a master incident, triages severity, rejects invalid tickets, and assigns available `FieldCrew` units via `DispatchOrder`s. | JWT Bearer (`role=DISPATCH_OFFICER`) |
| `FIELD_TECHNICIAN` | Field Technician | Assigned to a `FieldCrew`; views crew dispatch orders, accepts and marks repairs `IN_PROGRESS`, uploads timestamped `BEFORE` and `AFTER` repair photos (`ResolutionProof`), and submits jobs for citizen confirmation. | JWT Bearer (`role=FIELD_TECHNICIAN`) scoped to `user.crew_id` |
| `MUNICIPAL_ADMIN` | Municipal Admin | Manages `DistrictZone` definitions & SLA targets, creates/updates `FieldCrew` units, assigns user roles & crew memberships, monitors citywide SLA compliance analytics, and audits all system records. | JWT Bearer (`role=MUNICIPAL_ADMIN`) |

### 1.3 Functional Requirements (`FR-01` – `FR-16`)

All functional requirements follow the atomic, testable specification structure: `FR-XX: The system shall allow [Actor] to [Action] so that [Outcome]`.

#### A. Guest & Authentication Requirements

| ID | Functional Requirement Statement |
|---|---|
| **FR-01** | The system shall allow a **Guest** to register a new `CITIZEN` account with a unique email, full name, phone number, and strong password so that they can submit and track hazard reports under an authenticated identity. |
| **FR-02** | The system shall allow any **Registered User** (`Citizen`, `Dispatch Officer`, `Field Technician`, or `Municipal Admin`) to log in using email and password and receive a signed JWT session token so that the system enforces role-based access control across all protected routes. |
| **FR-03** | The system shall allow a **Guest** to view an anonymized public hazard overview map and aggregate resolution KPIs so that residents can inspect active neighborhood hazards before signing in. |

#### B. Citizen Requirements

| ID | Functional Requirement Statement |
|---|---|
| **FR-04** | The system shall allow a **Citizen** to submit a geo-tagged `IncidentReport` specifying title, description, hazard category (`POTHOLE`, `STREETLIGHT`, `WATER_LEAK`, `DRAINAGE`, `TRAFFIC_SIGNAL`, `ROAD_DEBRIS`), severity, map coordinates (`latitude`, `longitude`), street label, and an optional initial photo so that the municipality receives actionable location-verified hazard data. |
| **FR-05** | The system shall allow a **Citizen** to update or delete their own `IncidentReport` only while its status remains `SUBMITTED` so that reporters can correct mistakes before municipal crew dispatch begins without corrupting active work orders. |
| **FR-06** | The system shall allow a **Citizen** to view the live status badge, chronological `StatusHistory` audit timeline, and uploaded before/after `ResolutionProof` photos for their submitted reports so that residents have full transparency into repair progress. |
| **FR-07** | The system shall allow a **Citizen** to confirm repair closure (`CLOSED`) or dispute and reopen (`REOPENED`) an incident in the `PENDING_CONFIRMATION` state with written feedback so that incomplete repairs automatically return to the dispatch queue. |

#### C. Dispatch Officer Requirements

| ID | Functional Requirement Statement |
|---|---|
| **FR-08** | The system shall allow a **Dispatch Officer** to filter and search the incident queue by `DistrictZone`, `status`, `category`, `severity`, and tracking code so that high-risk hazards can be triaged rapidly. |
| **FR-09** | The system shall allow a **Dispatch Officer** to inspect system-detected nearby duplicate reports (same category within a 250-meter Haversine radius) and merge a duplicate `IncidentReport` into a master incident so that field crews are not dispatched redundantly for the same hazard. |
| **FR-10** | The system shall allow a **Dispatch Officer** to triage an incident's severity or reject invalid/out-of-jurisdiction reports (`REJECTED`) with mandatory remarks so that only verified municipal hazards consume field resources. |
| **FR-11** | The system shall allow a **Dispatch Officer** to create a `DispatchOrder` assigning an available `FieldCrew` with capacity and a priority level (`ROUTINE`, `URGENT`, `EMERGENCY`) to a triaged or reopened incident so that repair work is formally scheduled and tracked. |

#### D. Field Technician Requirements

| ID | Functional Requirement Statement |
|---|---|
| **FR-12** | The system shall allow a **Field Technician** to view all `DispatchOrder`s assigned to their `FieldCrew` with hazard coordinates, priority, and dispatcher instructions so that field teams know which site to service next. |
| **FR-13** | The system shall allow a **Field Technician** to transition an assigned `DispatchOrder` from `ASSIGNED` to `ACCEPTED` and `IN_PROGRESS` so that citizens and dispatchers see real-time repair progress. |
| **FR-14** | The system shall allow a **Field Technician** to upload timestamped `BEFORE` and `AFTER` photographic `ResolutionProof` records with captions and GPS metadata and mark the order `COMPLETED` (transitioning the incident to `PENDING_CONFIRMATION`) only when at least one `AFTER` proof is attached so that every claimed repair is backed by visual evidence. |

#### E. Municipal Admin Requirements

| ID | Functional Requirement Statement |
|---|---|
| **FR-15** | The system shall allow a **Municipal Admin** to perform full CRUD management of `DistrictZone`s (including SLA hour targets), `FieldCrew`s (including specialty, zone, and max active order capacity), and `User` role/crew assignments so that municipal operations stay aligned with staffing and district boundaries. |
| **FR-16** | The system shall allow a **Municipal Admin** (and read-only for `Dispatch Officer`) to view a citywide SLA & operational analytics dashboard showing incident counts by status, category, district zone, crew utilization, and SLA compliance rate so that leadership can identify recurring infrastructure bottlenecks. |

### 1.4 Non-Functional Requirements (`NFR-01` – `NFR-06`)

| ID | Quality Category | Measurable Specification & Verification Criterion |
|---|---|---|
| **NFR-01** | **Security & Access Control** | All user passwords shall be hashed using `bcrypt` with a minimum cost factor of 10 before database persistence. Protected REST endpoints shall require a valid HS256 JWT Bearer token (`24h` expiry) verified by server-side RBAC middleware; unauthorized role access shall return `403 Forbidden`, and unauthenticated access shall return `401 Unauthorized`. All SQL queries shall use parameterized bindings to prevent SQL injection, and image uploads shall enforce strict MIME-type (`image/jpeg`, `image/png`, `image/webp`) and size (`≤ 5 MB`) validation. |
| **NFR-02** | **Performance & Responsiveness** | Under standard municipal load (up to 100 concurrent users), 95% of REST API responses (`p95`) shall complete in under **500 ms**, and the initial Vite SPA landing/dashboard view shall achieve First Contentful Paint within **2.0 seconds** on standard broadband. Database indexes shall be applied to `incident_reports(status, zone_id, category)`, `dispatch_orders(crew_id, status)`, and `status_history(incident_id)`. |
| **NFR-03** | **Usability & Responsive Design** | The frontend UI shall render cleanly without horizontal overflow across desktop (`≥ 1280px`), tablet (`768px`), and mobile (`375px`) viewports. Interactive hazard location selection shall support one-click Leaflet map pinning with coordinate auto-fill, clear status badges, and WCAG 2.1 AA text contrast (`≥ 4.5:1`). |
| **NFR-04** | **Reliability & Data Integrity** | Both frontend forms and backend API controllers (via Zod schemas) shall validate all inputs before database writes, rejecting malformed payloads with descriptive `400 Bad Request` messages. Multi-table state transitions (duplicate merging, crew dispatch, repair completion, and closure confirmation) shall execute inside atomic SQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`), guaranteeing referential integrity and an append-only `StatusHistory` audit log. |
| **NFR-05** | **Maintainability & Modularity** | The codebase shall follow a strict 3-tier separation (`client/` React SPA, `server/` Express REST API organized into `routes/`, `middleware/`, `services/`, and `db/`, and relational SQLite/PostgreSQL schema). A single database adapter layer shall support zero-config local SQLite execution and seamless production PostgreSQL connection via `DATABASE_URL`. |
| **NFR-06** | **Deployability & Testability** | The system shall include an automated idempotent schema migration and seed script (`npm run seed`) that populates realistic districts, crews, users, incidents, dispatch orders, resolution proofs, and status histories so evaluators can test every actor role immediately upon startup or cloud deployment. |

---

## Chapter 2: Context Diagram

### 2.1 System Context Diagram (Level -1)

A Context Diagram establishes the exact boundary between **CivicPulse** (represented as a single central process, `0.0 CivicPulse`) and the external actors and third-party services with which it exchanges data. Per structured systems analysis rules, **no internal databases or data stores appear in the Context Diagram**.

![Figure 2.1 — CivicPulse System Context Diagram](diagrams/fig-2-1-context-diagram.svg)

### 2.2 External Entity Data Flow Summary

**Table 2.1** enumerates every inbound and outbound data flow crossing the system boundary in **Figure 2.1**. Every flow listed below is strictly preserved in DFD Level 0 (**Chapter 3**) to enforce diagram balancing.

| External Entity | Entity Type | Inputs to CivicPulse (`0.0`) | Outputs from CivicPulse (`0.0`) |
|---|---|---|---|
| **Citizen** | Human Actor | Registration/login credentials, Geo-tagged hazard report + initial photo, Report edits/cancellation, Closure confirmation or reopen feedback | Authenticated JWT session, Unique tracking code (`CP-2026-XXXX`), Live status timeline & before/after repair proof |
| **Dispatch Officer** | Human Actor | Login credentials, Triage & severity updates, Duplicate merge command, Crew dispatch order & priority, Invalid report rejection | Filtered incident queue, Nearby duplicate alerts, Field crew availability & workload summary, SLA alerts |
| **Field Technician** | Human Actor | Login credentials, Order acceptance & `IN_PROGRESS` status updates, Timestamped `BEFORE`/`AFTER` proof photos & repair notes | Assigned crew dispatch orders, Hazard GPS map & dispatcher instructions |
| **Municipal Admin** | Human Actor | Login credentials, District zone & SLA configuration, Field crew CRUD & technician roster assignments, User role/status updates | Citywide SLA compliance metrics, Zone & category KPI analytics, Complete status audit logs |
| **Notification & Map Service** | External System | Delivery acknowledgement receipts, OpenStreetMap map tiles & reverse-geocoded address labels | Alert dispatch payloads (crew dispatch & citizen closure alerts), Latitude/longitude tile & geocode queries |

---

## Chapter 3: Data Flow Diagrams (DFD Level 0 & Level 1)

### 3.1 DFD Level 0 (System Functional Decomposition)

DFD Level 0 decomposes the single central bubble (`0.0 CivicPulse`) into **6 core functional processes** (`1.0` through `6.0`) and introduces **7 numbered Data Stores** (`D1` through `D7`), which map 1-to-1 with the relational database tables specified in **Chapter 7**.

![Figure 3.1 — CivicPulse Data Flow Diagram (DFD Level 0)](diagrams/fig-3-1-dfd-level-0.svg)

### 3.2 Diagram Balancing Verification (Context ↔ Level 0)

| Context Diagram External Entity | Context Diagram Flows | Preserved in DFD Level 0 Process(es) | Balancing Status |
|---|---|---|---|
| **Citizen** | Credentials ↔ JWT Session; Hazard Report + GPS + Photo → System; Closure/Reopen → System; Tracking ID & Proof ← System | `1.0` (Auth), `2.0` (Intake), `5.0` (Closure & Audit) | **Balanced** |
| **Dispatch Officer** | Triage, Duplicate Merge, Crew Dispatch → System; Queue, Duplicate Alerts, Crew Load ← System | `1.0` (Auth), `3.0` (Merge & Dispatch) | **Balanced** |
| **Field Technician** | Repair Status & Before/After Proof → System; Assigned Dispatch Order ← System | `1.0` (Auth), `4.0` (Field Execution & Proof) | **Balanced** |
| **Municipal Admin** | Zone/Crew Config, User Role Rules → System; SLA Analytics & Audit Logs ← System | `1.0` (Auth), `6.0` (Zone, Crew & SLA Admin) | **Balanced** |
| **Notification & Map Service** | Geo Lookup & Tiles ↔ `2.0`; Dispatch/Closure Alerts ← `3.0`/`4.0`; SLA Escalation ← `6.0` | `2.0`, `3.0`, `4.0`, `6.0` | **Balanced** |

#### Table 3.2 — DFD Data Store Directory (`D1` – `D7`)

| Store ID | Data Store Name | Relational Table | Primary Writers | Primary Readers |
|---|---|---|---|---|
| **D1** | Users | `users` | `1.0`, `6.0` | `1.0`, `2.0`, `3.0`, `4.0`, `5.0`, `6.0` |
| **D2** | DistrictZones | `district_zones` | `6.0` | `2.0`, `3.0`, `6.0` |
| **D3** | IncidentReports | `incident_reports` | `2.0`, `3.0`, `4.0`, `5.0` | `2.0`, `3.0`, `4.0`, `5.0`, `6.0` |
| **D4** | DispatchOrders | `dispatch_orders` | `3.0`, `4.0` | `3.0`, `4.0`, `5.0`, `6.0` |
| **D5** | FieldCrews | `field_crews` | `3.0`, `6.0` | `3.0`, `4.0`, `6.0` |
| **D6** | ResolutionProofs | `resolution_proofs` | `4.0` | `4.0`, `5.0`, `6.0` |
| **D7** | StatusHistory | `status_history` | `2.0`, `3.0`, `4.0`, `5.0` | `5.0`, `6.0` |

### 3.3 DFD Level 1 — Process 3.0 (Duplicate Merging & Dispatch Routing)

Process `3.0` is CivicPulse's core municipal triage engine. It decomposes into four atomic sub-processes (`3.1`–`3.4`) covering Haversine spatial duplicate detection, master incident consolidation, crew workload capacity checking, and atomic dispatch order issuance.

![Figure 3.2 — DFD Level 1: Process 3.0 (Duplicate Merging & Dispatch Routing)](diagrams/fig-3-2-dfd-level-1-dispatch.svg)

### 3.4 DFD Level 1 — Process 4.0 (Field Execution & Proof Verification)

Process `4.0` enforces repair accountability on site. It decomposes into four granular sub-processes (`4.1`–`4.4`) ensuring technicians acknowledge work orders, upload verifiable timestamped `BEFORE`/`AFTER` photographic evidence, and trigger citizen closure verification only after proof validation succeeds.

![Figure 3.3 — DFD Level 1: Process 4.0 (Field Execution & Proof Verification)](diagrams/fig-3-3-dfd-level-1-field.svg)

---

## Chapter 4: Use Case Diagram & Specifications

### 4.1 UML Use Case Diagram

**Figure 4.1** models **13 use cases** within the `CivicPulse Web System Boundary`, interacting with four primary human actors (`Citizen`, `Dispatch Officer`, `Field Technician`, `Municipal Admin`) and one secondary system actor (`Notification & Map Service`). Mandatory shared behaviors are connected via `<<include>>` (e.g., `UC-02` includes `UC-01`; `UC-04` and `UC-05` include `UC-13`), while conditional workflows use `<<extend>>` pointing from the extension to the base use case (`UC-03` extends `UC-07`; `UC-10` extends `UC-06`).

![Figure 4.1 — CivicPulse UML Use Case Diagram](diagrams/fig-4-1-use-case-diagram.svg)

### 4.2 Detailed Use Case Specifications (`UC-01` – `UC-06`)

#### Table 4.1 — `UC-01`: Authenticate & Verify RBAC Session

| Field | Specification |
|---|---|
| **Use Case ID & Name** | `UC-01`: Authenticate & Verify RBAC Session |
| **Primary Actor** | Registered User (`Citizen`, `Dispatch Officer`, `Field Technician`, `Municipal Admin`) |
| **Secondary Actors** | None |
| **Preconditions** | User possesses a registered, active account in `users` (or registers a new `CITIZEN` account via `/api/auth/register`). |
| **Trigger** | User submits credentials on the Login page or sends an authenticated API request with a Bearer JWT. |
| **Main Success Scenario** | 1. User enters email and password into the Login form and clicks **Sign In**.<br>2. Frontend validates non-empty email format and submits `POST /api/auth/login`.<br>3. Backend queries `users` by normalized lowercase email.<br>4. Backend verifies `is_active = true` and compares plaintext password against `password_hash` via `bcrypt.compare`.<br>5. Backend signs an HS256 JWT (`sub`, `role`, `crewId`, `exp: 24h`) and returns `200 OK` with the token and sanitized user profile.<br>6. Frontend persists the token in `AuthContext` and routes the user to their role-specific dashboard. |
| **Alternate / Exception Flows** | **A1 (Invalid Credentials):** Email not found or `bcrypt.compare` fails → API returns `401 Unauthorized`; UI displays inline error message without clearing email.<br>**A2 (Deactivated Account):** `is_active = false` → API returns `403 Forbidden` with account suspension notice.<br>**A3 (Expired/Tampered Token):** RBAC middleware rejects invalid JWT with `401 Unauthorized` and redirects user to Login. |
| **Postconditions** | Authenticated session is active; every subsequent protected API request carries a verified role context. |

#### Table 4.2 — `UC-02`: Submit Geo-Tagged Hazard Report

| Field | Specification |
|---|---|
| **Use Case ID & Name** | `UC-02`: Submit Geo-Tagged Hazard Report |
| **Primary Actor** | Citizen (also permitted for Dispatch Officer / Municipal Admin) |
| **Secondary Actors** | Notification & Map Service (Leaflet/OSM map tiles) |
| **Preconditions** | Citizen is authenticated (`<<include>> UC-01`). At least one `DistrictZone` exists in the database. |
| **Trigger** | Citizen clicks **Report Hazard** on their dashboard. |
| **Main Success Scenario** | 1. Citizen clicks a hazard location on the interactive Leaflet map (or uses browser geolocation) to populate `latitude`, `longitude`, and `address_label`.<br>2. Citizen enters title, description, hazard `category`, and `severity`, and optionally attaches a hazard photo.<br>3. Frontend sends `POST /api/incidents` (`multipart/form-data` with Bearer JWT).<br>4. Backend validates payload via Zod schema, verifies uploaded photo MIME/size, and resolves the nearest `DistrictZone`.<br>5. Backend scans active incidents within a 250-meter Haversine radius matching the same category to flag potential duplicates.<br>6. Inside an atomic SQL transaction, Backend generates tracking code `CP-2026-XXXX`, inserts the `incident_reports` row (`status = SUBMITTED`), and inserts the initial `status_history` audit entry.<br>7. API returns `201 Created` with the created incident and any nearby duplicate warnings; UI displays the tracking code and plots the pin on the hazard map. |
| **Alternate / Exception Flows** | **E1 (Validation Failure):** Missing title, invalid category, or out-of-range coordinates → API returns `400 Bad Request` with field-level errors; UI highlights fields while preserving user input.<br>**E2 (Unsupported File):** Uploaded photo exceeds 5 MB or is not JPEG/PNG/WebP → API returns `400 Bad Request` rejecting the file. |
| **Postconditions** | A new `IncidentReport` (`SUBMITTED`) and initial `StatusHistory` record exist in the database and appear in the Dispatch Officer queue. |

#### Table 4.3 — `UC-03`: Merge Duplicate Incidents

| Field | Specification |
|---|---|
| **Use Case ID & Name** | `UC-03`: Merge Duplicate Incidents (`<<extend>> UC-07`) |
| **Primary Actor** | Dispatch Officer (or Municipal Admin) |
| **Secondary Actors** | Notification & Map Service |
| **Preconditions** | Dispatch Officer is authenticated and viewing an active (`SUBMITTED` or `TRIAGED`) incident that has at least one candidate duplicate. |
| **Trigger** | Dispatch Officer clicks **Review Duplicates** on an incident detail drawer and selects **Merge into Master Incident**. |
| **Main Success Scenario** | 1. Frontend calls `GET /api/incidents/:id/duplicates` to list active incidents within 250m of the same category.<br>2. Dispatch Officer selects the master incident and provides optional consolidation remarks.<br>3. Frontend sends `POST /api/incidents/:id/merge` with `{ masterIncidentId, remarks }`.<br>4. Backend verifies neither incident is `CLOSED`/`REJECTED`, prevents self-merge or circular merge chains, and starts a transaction.<br>5. Backend sets duplicate incident `status = MERGED` and `merged_into_id = masterIncidentId`, increments `master.duplicate_count += 1`, and appends `status_history` entries on both the duplicate and master incidents.<br>6. API returns `200 OK` with both updated records; UI collapses the duplicate from the active dispatch queue and displays a "Merged into CP-2026-XXXX" link for the original citizen reporter. |
| **Alternate / Exception Flows** | **E1 (Invalid Target):** Master incident is itself already `MERGED`, `CLOSED`, or `REJECTED`, or `id === masterIncidentId` → API returns `409 Conflict`.<br>**E2 (Unauthorized Role):** Citizen or Field Technician invokes merge endpoint → Middleware returns `403 Forbidden`. |
| **Postconditions** | Duplicate report is linked via `merged_into_id`, removed from crew dispatch queues, and master incident reflects incremented community report count. |

#### Table 4.4 — `UC-04`: Assign Field Crew & Priority Dispatch

| Field | Specification |
|---|---|
| **Use Case ID & Name** | `UC-04`: Assign Field Crew & Priority Dispatch |
| **Primary Actor** | Dispatch Officer (or Municipal Admin) |
| **Secondary Actors** | Field Technician (recipient), Notification & Map Service (`<<include>> UC-13`) |
| **Preconditions** | Incident is in `SUBMITTED`, `TRIAGED`, or `REOPENED` state. Target `FieldCrew` exists and is not `OFF_DUTY`. |
| **Trigger** | Dispatch Officer opens an incident and submits the **Assign Field Crew** form. |
| **Main Success Scenario** | 1. Dispatch Officer selects a compatible `FieldCrew` (filtered by zone/specialty and live workload), chooses `priority` (`ROUTINE`, `URGENT`, `EMERGENCY`), enters dispatch notes, and clicks **Dispatch Crew**.<br>2. Frontend submits `POST /api/dispatches`.<br>3. Backend validates RBAC role, confirms the incident is in a dispatchable state, and counts the crew's active orders (`ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`) against `max_active_orders`.<br>4. Inside an atomic SQL transaction, Backend generates `DO-2026-XXXX`, inserts a `dispatch_orders` row (`status = ASSIGNED`), updates `incident_reports.status = DISPATCHED`, updates `field_crews.status = DEPLOYED` if capacity is reached, and appends a `status_history` audit entry.<br>5. Backend emits crew dispatch and citizen status notifications.<br>6. API returns `201 Created`; UI refreshes the incident badge to `DISPATCHED` and displays the active order code. |
| **Alternate / Exception Flows** | **E1 (Crew at Max Capacity / Off-Duty):** Crew active orders `≥ max_active_orders` or status is `OFF_DUTY` → API returns `409 Conflict` prompting the officer to select another crew.<br>**E2 (Non-Dispatchable Incident):** Incident is already `CLOSED`, `MERGED`, or has an active open dispatch order → API returns `409 Conflict`. |
| **Postconditions** | A `DispatchOrder` (`ASSIGNED`) is created, the incident transitions to `DISPATCHED`, and the order appears immediately in the assigned crew's Field Technician queue. |

#### Table 4.5 — `UC-05`: Upload Before/After Repair Proof & Resolve Order

| Field | Specification |
|---|---|
| **Use Case ID & Name** | `UC-05`: Upload Before/After Repair Proof & Resolve Order |
| **Primary Actor** | Field Technician |
| **Secondary Actors** | Citizen (notified for review), Notification & Map Service (`<<include>> UC-13`) |
| **Preconditions** | Field Technician belongs to the `FieldCrew` assigned to an active `DispatchOrder` (`ACCEPTED` or `IN_PROGRESS`). |
| **Trigger** | Field Technician arrives on site, captures repair photos, and submits proof via the Field Console. |
| **Main Success Scenario** | 1. Technician selects their active `DispatchOrder` and uploads a `BEFORE` repair photo via `POST /api/dispatches/:id/proofs` (`proofType = BEFORE`, image file, caption, GPS coordinates).<br>2. After completing physical repair work, Technician uploads an `AFTER` repair photo (`proofType = AFTER`) showing the fixed road or utility asset.<br>3. Backend validates MIME type, stores the file safely under `/uploads/proofs/`, and inserts timestamped `resolution_proofs` records.<br>4. Technician clicks **Mark Repair Completed**, sending `PATCH /api/dispatches/:id/status` with `{ status: "COMPLETED", remarks }`.<br>5. Backend verifies at least one `AFTER` proof exists for the order.<br>6. Inside an atomic transaction, Backend marks `dispatch_orders.status = COMPLETED` (`completed_at = NOW()`), recalculates `field_crews.status = AVAILABLE` (if below capacity), transitions `incident_reports.status = PENDING_CONFIRMATION`, and appends a `status_history` entry.<br>7. API returns `200 OK` and triggers a closure review prompt for the original Citizen reporter. |
| **Alternate / Exception Flows** | **E1 (Missing After Proof):** Technician attempts to mark order `COMPLETED` without an `AFTER` photo in `resolution_proofs` → API returns `400 Bad Request` (`"At least one AFTER repair proof photo is required before completion"`).<br>**E2 (Wrong Crew):** A technician from a different crew attempts to upload proof or change order status → API returns `403 Forbidden`. |
| **Postconditions** | Timestamped `BEFORE`/`AFTER` proofs are linked to the completed order, crew capacity is freed, and the incident awaits citizen confirmation (`PENDING_CONFIRMATION`). |

#### Table 4.6 — `UC-06`: Citizen Closure Confirmation (or Reopen)

| Field | Specification |
|---|---|
| **Use Case ID & Name** | `UC-06`: Confirm Incident Closure & Feedback (extended by `UC-10: Reopen Unresolved Incident`) |
| **Primary Actor** | Citizen (original reporter) |
| **Secondary Actors** | Dispatch Officer (if reopened), Notification & Map Service |
| **Preconditions** | Citizen is authenticated and owns an `IncidentReport` currently in `PENDING_CONFIRMATION` state with uploaded `ResolutionProof` photos. |
| **Trigger** | Citizen opens their resolved hazard report, inspects the `BEFORE` and `AFTER` photos, and clicks **Confirm Fixed** or **Reopen Issue**. |
| **Main Success Scenario** | 1. Citizen inspects the side-by-side `BEFORE` and `AFTER` timestamped proof gallery and technician completion notes.<br>2. Citizen enters optional satisfaction feedback and clicks **Confirm Repair & Close**.<br>3. Frontend sends `POST /api/incidents/:id/confirm` with `{ action: "CLOSE", feedback }`.<br>4. Backend verifies requester `user.id === incident.reporter_id` and `incident.status === PENDING_CONFIRMATION`.<br>5. Inside a transaction, Backend updates `incident_reports.status = CLOSED`, stores `citizen_feedback`, and appends a `status_history` audit entry.<br>6. API returns `200 OK`; UI renders the **Verified Closed** badge and locks further edits. |
| **Alternate / Exception Flows** | **A1 (`UC-10` Reopen Extension):** Citizen determines the hazard is still unresolved, enters mandatory dispute remarks, and submits `{ action: "REOPEN", feedback }` → Backend transitions `incident_reports.status = REOPENED`, appends `status_history`, and re-queues the ticket for Dispatch Officer re-assignment.<br>**E1 (Non-Owner Access):** Another citizen attempts to confirm/reopen someone else's report → API returns `403 Forbidden`. |
| **Postconditions** | Incident is permanently finalized (`CLOSED`) or re-entered into the Dispatch Queue (`REOPENED`) with a complete audit record. |

---

## Chapter 5: Class Diagram

### 5.1 UML Class Diagram

**Figure 5.1** models CivicPulse's **7 core domain classes** (`User`, `DistrictZone`, `IncidentReport`, `DispatchOrder`, `FieldCrew`, `ResolutionProof`, `StatusHistory`) along with the UML role generalization hierarchy (`Citizen`, `DispatchOfficer`, `FieldTechnician`, `MunicipalAdmin` specializing `User`). Every class displays member visibility (`-` private attributes, `+` public methods), explicit data types, method signatures, and UML relationships with exact multiplicities:

- **Generalization (`──▷`):** `Citizen`, `DispatchOfficer`, `FieldTechnician`, and `MunicipalAdmin` inherit from `User` (persisted via Single-Table Inheritance using `users.role`).
- **Composition (`◆──`):** `IncidentReport` `1` ◆── `1..*` `StatusHistory` (audit entries cannot exist without a parent incident); `DispatchOrder` `1` ◆── `0..*` `ResolutionProof` (repair proofs belong exclusively to a dispatch order).
- **Aggregation (`◇──`):** `DistrictZone` `1` ◇── `0..*` `FieldCrew` (crews operate in a zone and can be reassigned); `FieldCrew` `1` ◇── `1..*` `FieldTechnician` (technicians can be reassigned across crews).
- **Association (`──▶`):** Directed associations including the self-referencing duplicate consolidation link `IncidentReport (0..*) ──▶ (0..1) IncidentReport [mergedInto]`.

![Figure 5.1 — CivicPulse UML Class Diagram](diagrams/fig-5-1-class-diagram.svg)

### 5.2 Domain Class Responsibilities & Database Mapping

| Domain Class | Relational Table | Key Responsibilities |
|---|---|---|
| **`User`** (+ Role Subtypes) | `users` | Credential storage (`bcrypt`), JWT authentication, RBAC role identity, and technician-to-crew linkage (`crew_id`). |
| **`DistrictZone`** | `district_zones` | Geographic municipal jurisdiction, map center coordinates, and target SLA resolution hours (`sla_hours`). |
| **`FieldCrew`** | `field_crews` | Operational maintenance unit (`ROAD_REPAIR`, `ELECTRICAL`, `WATER_UTILITY`, `DRAINAGE_GENERAL`), live availability status, and concurrency limit (`max_active_orders`). |
| **`IncidentReport`** | `incident_reports` | Core hazard entity carrying GPS coordinates, category, severity, lifecycle state, self-referencing `merged_into_id`, and `duplicate_count`. |
| **`DispatchOrder`** | `dispatch_orders` | Formal work order connecting an `IncidentReport`, issuing `DispatchOfficer`, and assigned `FieldCrew` with priority and execution timestamps. |
| **`ResolutionProof`** | `resolution_proofs` | Immutable timestamped `BEFORE` / `AFTER` photographic evidence uploaded by a field technician with GPS coordinates and caption. |
| **`StatusHistory`** | `status_history` | Append-only audit trail recording every `IncidentReport` state transition, actor ID, timestamp, and justification remarks. |

### 5.3 Multi-Step Incident & Dispatch State Lifecycle

To satisfy Part B's multi-step entity lifecycle requirement, `IncidentReport` and `DispatchOrder` enforce strict server-side state transitions:

| Entity | State Transition Path | Authorized Actor(s) | Guard / Business Rule |
|---|---|---|---|
| **IncidentReport** | `SUBMITTED` → `TRIAGED` | Dispatch Officer, Admin | Severity & zone verified |
| **IncidentReport** | `SUBMITTED` / `TRIAGED` → `MERGED` | Dispatch Officer, Admin | Valid active `masterIncidentId` supplied (`id ≠ masterId`) |
| **IncidentReport** | `SUBMITTED` / `TRIAGED` → `REJECTED` | Dispatch Officer, Admin | Mandatory rejection reason recorded in `StatusHistory` |
| **IncidentReport** | `SUBMITTED` / `TRIAGED` / `REOPENED` → `DISPATCHED` | Dispatch Officer, Admin | Triggered atomically upon creating a `DispatchOrder` |
| **IncidentReport** | `DISPATCHED` → `IN_PROGRESS` | Field Technician | Triggered when assigned crew starts `DispatchOrder` |
| **IncidentReport** | `IN_PROGRESS` → `PENDING_CONFIRMATION` | Field Technician | Requires `≥ 1` `AFTER` `ResolutionProof` before completion |
| **IncidentReport** | `PENDING_CONFIRMATION` → `CLOSED` / `REOPENED` | Citizen (Owner) | Citizen confirms repair (`CLOSED`) or disputes with remarks (`REOPENED`) |
| **DispatchOrder** | `ASSIGNED` → `ACCEPTED` → `IN_PROGRESS` → `COMPLETED` | Field Technician (Assigned Crew) | `COMPLETED` requires `AFTER` proof; `CANCELLED` allowed by Dispatch Officer/Admin |

---

## Chapter 6: Sequence Diagrams

All three sequence diagrams model four lifelines strictly from left to right: **`Actor` → `Frontend UI (React + Vite)` → `Backend API (Express)` → `Database (SQLite / PostgreSQL)`**, and incorporate UML **`alt`** (and **`opt`**) combined fragments to document both success and error/conflict handling paths.

### 6.1 Sequence Diagram 1 — User Authentication & RBAC Session Issuance

**Figure 6.1** illustrates the login handshake from the React SPA through Express's authentication controller to the relational `users` table, showing `bcrypt` hash verification, JWT issuance, and the `alt` fragment contrasting valid login (`200 OK`) against invalid credentials or deactivated accounts (`401 Unauthorized`).

![Figure 6.1 — Sequence Diagram 1: User Authentication & RBAC Session Issuance](diagrams/fig-6-1-seq-auth.svg)

### 6.2 Sequence Diagram 2 — Core Transaction: Geo-Tagged Hazard Submission

**Figure 6.2** captures CivicPulse's primary citizen transaction: pinning a road or utility hazard on the Leaflet map, uploading a photo, automatic `DistrictZone` resolution, optional (`opt`) 250-meter spatial duplicate flagging, atomic persistence of `incident_reports` and `status_history`, and the `alt` branch for schema/file validation failures (`400 Bad Request`).

![Figure 6.2 — Sequence Diagram 2: Core Transaction — Geo-Tagged Hazard Submission](diagrams/fig-6-2-seq-report-submit.svg)

### 6.3 Sequence Diagram 3 — Dispatch Officer Crew Assignment & Approval

**Figure 6.3** depicts the administrative/dispatcher moderation workflow: verifying Dispatch Officer RBAC authorization, checking `FieldCrew` workload capacity against `max_active_orders`, atomically inserting a `DispatchOrder` and transitioning the incident to `DISPATCHED`, and handling role or capacity conflicts (`403 Forbidden` / `409 Conflict`) inside the `alt` fragment.

![Figure 6.3 — Sequence Diagram 3: Dispatch Officer Crew Assignment & Approval](diagrams/fig-6-3-seq-dispatch-confirm.svg)

---

## Chapter 7: Server, Database & Deployment Architecture

### 7.1 3-Tier System & Deployment Architecture

CivicPulse implements a clean **3-Tier Client–Server Architecture** (**Figure 7.1**):
1. **Presentation Tier (Client Browser):** React 19 + Vite single-page application featuring role-based dashboards, Leaflet interactive hazard maps (backed by OpenStreetMap tiles), responsive mobile/desktop CSS, and JWT-authenticated API calls.
2. **Application Tier (Web/API Server):** Node.js 24 + Express.js REST API implementing Zod request validation, `bcrypt` password hashing, JWT RBAC route guards, Haversine spatial duplicate detection, Multer file upload validation, and atomic transaction services.
3. **Data Tier (Relational Database & Media Storage):** Normalized 7-table relational schema supporting zero-config **SQLite (`better-sqlite3`)** for local development/grading and managed **PostgreSQL (Neon / Render PostgreSQL)** for cloud production, paired with persistent proof photo storage.

![Figure 7.1 — CivicPulse 3-Tier Server, Database & Deployment Architecture](diagrams/fig-7-1-architecture-3tier.svg)

### 7.2 Relational Database Schema & Entity-Relationship (ER) Diagram

**Figure 7.2** presents the complete physical ER schema with every Primary Key (`PK`), Foreign Key (`FK`), Unique Index (`UK`), column data type, and Crow's-Foot relationship cardinality.

![Figure 7.2 — CivicPulse Relational Database Schema (ER Diagram)](diagrams/fig-7-2-er-diagram.svg)

### 7.3 Relational Data Dictionary

| Table | Primary Key | Foreign Keys & Unique Constraints | Key Columns & Types |
|---|---|---|---|
| **`users`** | `id` (INT) | `UK(email)`, `FK(crew_id → field_crews.id)` | `full_name VARCHAR(120)`, `email VARCHAR(180)`, `password_hash VARCHAR(255)`, `phone VARCHAR(30)`, `role VARCHAR(30)`, `is_active BOOLEAN`, `created_at TIMESTAMP` |
| **`district_zones`** | `id` (INT) | `UK(zone_code)` | `zone_code VARCHAR(20)`, `name VARCHAR(100)`, `boundary_summary VARCHAR(255)`, `center_lat DECIMAL(9,6)`, `center_lng DECIMAL(9,6)`, `sla_hours INT`, `created_at TIMESTAMP` |
| **`field_crews`** | `id` (INT) | `UK(crew_code)`, `FK(zone_id → district_zones.id)` | `crew_code VARCHAR(20)`, `name VARCHAR(100)`, `specialty VARCHAR(40)`, `status VARCHAR(20)`, `max_active_orders INT`, `created_at TIMESTAMP` |
| **`incident_reports`** | `id` (INT) | `UK(tracking_code)`, `FK(reporter_id → users.id)`, `FK(zone_id → district_zones.id)`, `FK(merged_into_id → incident_reports.id)` | `title VARCHAR(160)`, `description TEXT`, `category VARCHAR(30)`, `severity VARCHAR(20)`, `status VARCHAR(30)`, `latitude DECIMAL(9,6)`, `longitude DECIMAL(9,6)`, `address_label VARCHAR(255)`, `initial_photo_url VARCHAR(500)`, `duplicate_count INT`, `citizen_feedback TEXT`, `created_at TIMESTAMP`, `updated_at TIMESTAMP` |
| **`dispatch_orders`** | `id` (INT) | `UK(order_code)`, `FK(incident_id → incident_reports.id)`, `FK(dispatcher_id → users.id)`, `FK(crew_id → field_crews.id)` | `priority VARCHAR(20)`, `status VARCHAR(25)`, `dispatch_notes TEXT`, `scheduled_for TIMESTAMP`, `started_at TIMESTAMP`, `completed_at TIMESTAMP`, `created_at TIMESTAMP` |
| **`resolution_proofs`** | `id` (INT) | `FK(dispatch_order_id → dispatch_orders.id)`, `FK(uploaded_by_id → users.id)` | `proof_type VARCHAR(15)`, `image_url VARCHAR(500)`, `caption VARCHAR(255)`, `captured_lat DECIMAL(9,6)`, `captured_lng DECIMAL(9,6)`, `captured_at TIMESTAMP` |
| **`status_history`** | `id` (INT) | `FK(incident_id → incident_reports.id)`, `FK(changed_by_id → users.id)` | `from_status VARCHAR(30)`, `to_status VARCHAR(30)`, `remarks TEXT`, `changed_at TIMESTAMP` |

### 7.4 REST API Endpoints Specification

Every endpoint below is prefixed by `/api` and enforced by Express JWT authentication and RBAC middleware.

| Method | Endpoint | Access Role(s) | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & database connectivity health check for cloud hosting probes |
| `POST` | `/api/auth/register` | Public | Register a new `CITIZEN` user with `bcrypt`-hashed password |
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and return signed JWT + user profile |
| `GET` | `/api/auth/me` | Any Authenticated | Return current authenticated user profile and assigned crew details |
| `GET` | `/api/zones` | Public / Auth | List all municipal `DistrictZone`s with center coordinates and SLA targets |
| `POST` | `/api/zones` | `MUNICIPAL_ADMIN` | Create a new municipal `DistrictZone` |
| `PATCH` | `/api/zones/:id` | `MUNICIPAL_ADMIN` | Update district zone metadata or SLA target hours |
| `DELETE` | `/api/zones/:id` | `MUNICIPAL_ADMIN` | Delete a district zone that has no linked incidents or crews |
| `GET` | `/api/incidents/public-summary` | Public | Return anonymized active hazard map pins and aggregate resolution KPIs |
| `GET` | `/api/incidents` | Any Authenticated | Query incidents with filters (`status`, `category`, `zoneId`, `severity`, `mine`, `q`) |
| `GET` | `/api/incidents/:id` | Any Authenticated | Retrieve full incident details, linked dispatch orders, proofs, merged children, and timeline |
| `POST` | `/api/incidents` | `CITIZEN`, `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Create geo-tagged `IncidentReport` (+ optional photo) with 250m duplicate check |
| `PUT` | `/api/incidents/:id` | Owner (`SUBMITTED` only), `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Update incident details or triage severity/zone |
| `DELETE` | `/api/incidents/:id` | Owner (`SUBMITTED` only), `MUNICIPAL_ADMIN` | Delete an un-dispatched citizen report or administrative record |
| `GET` | `/api/incidents/:id/duplicates` | `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | List candidate duplicate incidents within 250m and matching hazard category |
| `POST` | `/api/incidents/:id/merge` | `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Atomically merge duplicate incident `:id` into `masterIncidentId` |
| `PATCH` | `/api/incidents/:id/reject` | `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Reject invalid/out-of-scope incident with mandatory remarks |
| `POST` | `/api/incidents/:id/confirm` | Citizen Owner (`PENDING_CONFIRMATION`) | Confirm repair closure (`CLOSED`) or dispute and reopen (`REOPENED`) |
| `GET` | `/api/incidents/:id/history` | Any Authenticated | Fetch chronological immutable `StatusHistory` entries for an incident |
| `GET` | `/api/crews` | `DISPATCH_OFFICER`, `FIELD_TECHNICIAN`, `MUNICIPAL_ADMIN` | List all `FieldCrew`s with active order counts and availability status |
| `POST` | `/api/crews` | `MUNICIPAL_ADMIN` | Create a new `FieldCrew` assigned to a `DistrictZone` |
| `PATCH` | `/api/crews/:id` | `MUNICIPAL_ADMIN`, `DISPATCH_OFFICER` | Update crew status (`AVAILABLE`/`DEPLOYED`/`OFF_DUTY`), specialty, or capacity |
| `DELETE` | `/api/crews/:id` | `MUNICIPAL_ADMIN` | Remove a field crew with zero active dispatch orders |
| `GET` | `/api/dispatches` | `DISPATCH_OFFICER`, `FIELD_TECHNICIAN`, `MUNICIPAL_ADMIN` | List dispatch orders (automatically scoped to `user.crew_id` for Field Technicians) |
| `POST` | `/api/dispatches` | `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Assign a `FieldCrew` & priority to an incident (transitions incident → `DISPATCHED`) |
| `PATCH` | `/api/dispatches/:id/status` | Assigned `FIELD_TECHNICIAN`, `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Advance order (`ACCEPTED` → `IN_PROGRESS` → `COMPLETED` or `CANCELLED`); requires `AFTER` proof for completion |
| `POST` | `/api/dispatches/:id/proofs` | Assigned `FIELD_TECHNICIAN`, `MUNICIPAL_ADMIN` | Upload timestamped `BEFORE` or `AFTER` repair photo (`ResolutionProof`) |
| `DELETE` | `/api/proofs/:id` | Uploader (while open), `MUNICIPAL_ADMIN` | Delete an erroneously uploaded proof photo prior to order completion |
| `GET` | `/api/admin/users` | `MUNICIPAL_ADMIN` | List all user accounts with role, crew membership, and active status |
| `PATCH` | `/api/admin/users/:id` | `MUNICIPAL_ADMIN` | Update user role, crew assignment, or active flag |
| `GET` | `/api/admin/analytics` | `DISPATCH_OFFICER`, `MUNICIPAL_ADMIN` | Aggregate KPI metrics by district zone, category, status, SLA compliance, and crew load |

### 7.5 Server Runtime, Database Engine & Cloud Hosting Plan

| Layer | Technology & Version | Configuration / Hosting Strategy |
|---|---|---|
| **Frontend Runtime & UI** | React 19 + Vite 6 + Tailwind CSS + Leaflet | Built as optimized static SPA (`dist/`); served via Render Static Site or bundled behind Express in single-service Render deployment. |
| **Backend Server Runtime** | Node.js 24 LTS + Express.js 5 + Zod + Multer + `bcryptjs` + `jsonwebtoken` | Hosted as a Render Web Service (or Railway service) with `JWT_SECRET`, `DATABASE_URL`, and `CLIENT_ORIGIN` configured via environment variables. |
| **Database Engine** | SQLite 3 (local zero-setup via `better-sqlite3`) / PostgreSQL 16 (cloud production on Neon or Render PostgreSQL) | Identical relational DDL and automated idempotent seed script (`server/src/db/seed.js`) ensuring 100% parity between local demo and live cloud deployment. |
| **Version Control & CI** | GitHub Repository + `render.yaml` Blueprint | Clean monorepo (`client/`, `server/`, `docs/`) with root `README.md`, `.env.example`, and one-click Render blueprint deployment. |

---

## Chapter 8: Software Testing

### 8.1 Testing Scope & Strategy

Testing verifies that CivicPulse satisfies the functional requirements (`FR-01` – `FR-16`), non-functional requirements (`NFR-01` – `NFR-06`), and use cases (`UC-01` – `UC-06`) specified in Chapters 1 and 4. **Unit testing is out of scope for this project**, as directed for the course; individual functions and components are therefore not tested in isolation, and no unit-test framework is used. Testing is instead performed at the levels where complete, actor-visible behaviour can be observed, as summarised in **Table 8.1**. The full test plan, manual acceptance cases, and requirements traceability matrix are maintained in [TESTING.md](TESTING.md) alongside this report.

#### Table 8.1 — Testing Scope by Level

| Testing Level | In Scope? | What It Verifies in CivicPulse |
|---|---|---|
| **Unit Testing** | No — out of scope | Isolated functions or components (for example, the Haversine distance calculation alone). Explicitly excluded. |
| **Integration Testing** | Yes | Express API, JWT/RBAC middleware, Zod validation, database adapter, seed data, and file-upload handling working together. |
| **System Testing** | Yes | Complete end-to-end workflows across roles: report, duplicate merge, dispatch, proof upload, and citizen confirmation. |
| **Acceptance / Black-Box Testing** | Yes | Behaviour visible to each actor (Guest, Citizen, Dispatch Officer, Field Technician, Municipal Admin), checked against `UC-01` – `UC-06` using the seeded demo accounts in Appendix A. |
| **Regression Testing** | Yes | Re-running the automated suite after every change to confirm previously working workflows still pass. |

### 8.2 Automated Integration & System Test Suite

The automated suite in `server/tests/api.test.js` is an integration/system test suite, not a unit-test suite. Before running, it force-reseeds the database with the realistic Lalamusa dataset so every run starts from a known state, boots the real Express application on an ephemeral local port, and sends real HTTP requests authenticated with real JWTs obtained through the login endpoint for each role. Assertions check HTTP status codes and response bodies, exactly as the React client experiences them. The suite uses the Node.js built-in test runner (`node --test`) with `node:assert/strict`, so no additional test framework is required. It is executed from the repository root with the command `npm run test:api`, which delegates to the server package. Because the suite force-reseeds the database, it must not be run against a database whose data needs to be retained.

### 8.3 Test Results & Requirements Traceability

**Table 8.2** lists the five automated test blocks, the requirements and use cases each one traces to, and the expected and actual results. In the latest verified run on 2026-12-18 (Node 24, seeded SQLite database), the suite reported **5 passed and 0 failed**.

#### Table 8.2 — Automated Integration & System Test Cases and Results

| ID | Test Case | Traces To | Expected Result | Actual Result |
|---|---|---|---|---|
| **TC-01** | Health check and public Lalamusa endpoints without authentication | `FR-03`, `NFR-06` | `200` responses; health status `ok`; public summary contains the seeded reports and Lalamusa map pins | Pass |
| **TC-02** | Authentication and RBAC boundaries: unauthenticated request, wrong password, citizen attempting admin and dispatch functions | `FR-02`, `NFR-01`, `UC-01` | `401` for unauthenticated and bad-login requests; `403` for both cross-role attempts | Pass |
| **TC-03** | Citizen registration, geo-tagged incident creation near Kaira Chowk, duplicate warning, non-owner edit rejection, owner edit and delete | `FR-01`, `FR-04`, `FR-05`, `FR-09`, `UC-02` | `201` on registration and creation with a potential-duplicate flag within 250 m; `403` for the non-owner edit; owner edit and delete succeed | Pass |
| **TC-04** | End-to-end lifecycle: duplicate merge, crew dispatch, start repair, completion blocked without AFTER proof, proof upload, completion, citizen confirmation | `FR-07`, `FR-09`, `FR-11`, `FR-13`, `FR-14`, `UC-03` – `UC-06` | Duplicate becomes `MERGED`; dispatch returns `201`; completion without proof is blocked with `400`; after proof upload the incident reaches `PENDING_CONFIRMATION` and citizen confirmation closes it | Pass |
| **TC-05** | Municipal Admin analytics and district zone creation and deletion | `FR-15`, `FR-16` | Analytics returns `200` covering the seeded incidents; zone creation returns `201` and deletion returns `200` | Pass |

Every functional requirement is covered by at least one automated test case or manual acceptance case. Requirements covered by manual acceptance testing only — notably queue filtering/search (`FR-08`), triage/rejection (`FR-10`), and parts of admin CRUD (`FR-15`) — are identified as such in the traceability matrix in [TESTING.md](TESTING.md), rather than being claimed as automated.

### 8.4 Manual Acceptance Testing, Regression & Limitations

Manual acceptance testing exercises the actor-visible behaviour that the API suite cannot observe: Leaflet map pinning with coordinate auto-fill, form validation messages, role dashboards, and responsive layout at mobile width. These black-box cases (`AT-01` – `AT-11`) are walked through with the seeded demo accounts in Appendix A and are listed in full in [TESTING.md](TESTING.md). Exit criteria for a change are that all five automated tests pass and the manual acceptance cases for any affected workflow have been re-checked. After any change to the server, `npm run test:api` is re-run as the regression check; a failure is fixed at its cause rather than by weakening the assertion, unless the requirement itself has changed.

Known limitations are recorded honestly: unit testing is out of scope, so functions and React components are covered only through integration, system, and acceptance tests; there is no automated browser end-to-end or frontend component suite; performance testing against `NFR-02` has not been automated; and the automated suite runs against the default seeded database, with production PostgreSQL parity relying on the shared database adapter and identical DDL.

---

## Appendix A: Pre-Populated Demo Credentials & Seed Data Matrix

To enable immediate end-to-end evaluation of every role, RBAC boundary, duplicate merge, crew dispatch, before/after proof upload, and citizen closure workflow without manual registration, the Part B database seed script pre-populates the following accounts and sample municipal dataset:

### Table A.1 — Pre-Populated Demo Accounts (Lalamusa, Punjab, Pakistan)

| Role | Full Name | Email | Password | Assigned Scope / Crew |
|---|---|---|---|---|
| **Municipal Admin** | Sadia Chaudhry | `admin@civicpulse.pk` | `Admin@123` | All Lalamusa District Zones, Users, Crews & SLA Analytics |
| **Dispatch Officer** | Bilal Gondal | `dispatch@civicpulse.pk` | `Dispatch@123` | Central Dispatch Control (Triage, Merge, Assign) |
| **Field Technician** | Tariq Mahmood | `tech.roads@civicpulse.pk` | `Tech@123` | `CRW-ROAD-01` (GT Road Asphalt Repair Unit) |
| **Field Technician** | Usman Warraich | `tech.elec@civicpulse.pk` | `Tech@123` | `CRW-ELEC-02` (Lalamusa Streetlight & Signal Unit) |
| **Citizen** | Ayesha Butt | `ayesha@example.pk` | `Citizen@123` | Standard Reporter (3 seeded Lalamusa reports across statuses) |
| **Citizen** | Hamza Cheema | `hamza@example.pk` | `Citizen@123` | Standard Reporter (3 seeded reports incl. GT Road duplicate pair) |

### Seeded Operational Dataset Overview (Lalamusa, Pakistan · 32.7016° N, 73.9536° E)

- **4 Municipal Zones (Strictly Inside Lalamusa):** `ZN-GT` (GT Road & Kaira Chowk, 24h SLA), `ZN-RLY` (Railway Junction & Main Bazaar, 36h SLA), `ZN-QAS` (Mohalla Qasba & Eidgah Road, 36h SLA), `ZN-CHR` (Chiraghpura & Gulberg Road, 48h SLA).
- **4 Field Crews (Municipal Committee Lalamusa):** `CRW-ROAD-01` (GT Road Asphalt Repair Unit), `CRW-ELEC-02` (Lalamusa Streetlight & Signal Unit), `CRW-WTR-03` (MC Lalamusa Water Supply Crew), `CRW-GEN-04` (Storm Drain & Sanitation Unit).
- **8 Realistic Seeded Incident Reports** spanning every lifecycle state strictly within Lalamusa:
  - 2 `SUBMITTED` reports located ~73 meters apart on GT Road near Kaira Chowk / Mohalla Rehmat Abad (same `POTHOLE` category) — ready for immediate live testing of **Duplicate Detection & Merging (`UC-03`)**!
  - 1 `TRIAGED` high-severity water main leak on Eidgah Road, Mohalla Qasba — ready for immediate **Crew Dispatch (`UC-04`)**.
  - 1 `DISPATCHED` broken streetlight row outside Lalamusa Junction Railway Station (`Railway Colony`) & 1 `IN_PROGRESS` storm drain collapse along Gulberg Road (`Mohalla Chiraghpura`) — ready for **Field Technician Proof Upload (`UC-05`)**.
  - 1 `PENDING_CONFIRMATION` repaired traffic signal at Kaira Chowk (`GT Road`) with pre-attached `BEFORE` & `AFTER` proof photos — ready for **Citizen Closure Confirmation or Reopen (`UC-06` / `UC-10`)**.
  - 1 `CLOSED` verified curb valve repair in Committee Mohalla (`Chiraghpura`) with complete 5-step `StatusHistory` audit trail and 1 `MERGED` historical duplicate demonstrating consolidated tracking.
