# CivicPulse — Testing Guide

How CivicPulse is tested, how to run the tests, and what is covered. This matches Chapter 8 of the [project report](CivicPulse_Project_Report.md).

## Scope

Unit testing is **out of scope** for this course project, so individual functions are not tested on their own. Testing happens at three levels:

| Level | What it checks |
|---|---|
| Integration | API, sign-in and role checks, input validation, database, and photo upload working together |
| System | Complete workflows across roles: report → merge duplicates → assign crew → upload proof → citizen confirms |
| Acceptance | What each user sees and does in the browser, checked by hand with the demo accounts |

## Automated tests

The suite is `server/tests/api.test.js`. It uses Node's built-in test runner, so there is no extra test tool to install. It:

1. Resets the database with the sample Lalamusa data.
2. Starts the real server on a spare port.
3. Sends real requests with real sign-in tokens, like the web app does.
4. Checks the status codes and response data.
5. Shuts the server and database down.

Run it from the project root (Node.js 22.5 or newer, dependencies installed):

```bash
npm run test:api
```

Warning: the suite resets the database. Do not run it on data you want to keep.

### Test cases

| ID | Test | Covers | Result |
|---|---|---|---|
| TC-01 | Health check and public map work without signing in. At least the 8 sample reports are listed, with Lalamusa map pins. | FR-03 | Pass |
| TC-02 | No token → 401. Wrong password → 401. Citizen trying admin or dispatch actions → 403. | FR-02, NFR-01, UC-01 | Pass |
| TC-03 | Register a citizen, report a pothole near an existing one (duplicate warning appears), another citizen cannot edit it (403), owner edits and deletes it. | FR-01, FR-04, FR-05, FR-09, UC-02 | Pass |
| TC-04 | Full workflow: merge duplicates, assign crew, start repair, finishing without an after photo is blocked (400), upload proof, finish, citizen confirms closure. | FR-07, FR-09, FR-11, FR-13, FR-14, UC-03–UC-06 | Pass |
| TC-05 | Admin statistics load. A zone can be created and deleted. | FR-15, FR-16 | Pass |

Latest verified run: 2026-12-18, Node 24, sample SQLite database — **5 passed, 0 failed**.

## Manual acceptance tests

These are checked in the browser with the demo accounts (see Appendix A of the report), because the API tests cannot see the interface.

| ID | Who | Check | Expected |
|---|---|---|---|
| AT-01 | Guest | Open the home page signed out | Public map and counts visible; dashboards not accessible |
| AT-02 | Citizen | Sign in | Only own reports and citizen actions are shown |
| AT-03 | Citizen | Report a problem by clicking the map | Coordinates fill in; report appears as `SUBMITTED` |
| AT-04 | Citizen | Submit the form with missing/invalid fields | Clear error messages; nothing is saved |
| AT-05 | Dispatch Officer | Merge the two GT Road pothole reports | One becomes `MERGED`; the other shows the duplicate count |
| AT-06 | Dispatch Officer | Assign a crew to the Eidgah Road water leak | Job created; report becomes `DISPATCHED` |
| AT-07 | Field Technician | Try to finish a job without an after photo | Refused with an explanation |
| AT-08 | Field Technician | Upload after photo and finish | Report becomes `PENDING_CONFIRMATION` |
| AT-09 | Citizen | Confirm one repair; reopen another | Confirmed → `CLOSED`; reopened → back in dispatch queue |
| AT-10 | Admin | Open statistics; edit zones, crews, users | Numbers match the data; changes save |
| AT-11 | Any role | Use the app at phone width (375 px) | No sideways scrolling; everything still usable |

## What covers what

| Requirement | Automated | Manual |
|---|---|---|
| FR-01 Register | TC-03 | AT-02 |
| FR-02 Sign in and roles | TC-02 | AT-02 |
| FR-03 Public map | TC-01 | AT-01 |
| FR-04 Report a problem | TC-03 | AT-03, AT-04 |
| FR-05 Edit/delete own report | TC-03 | AT-02 |
| FR-06 See status, history, proofs | Partly (TC-04) | AT-08, AT-09 |
| FR-07 Confirm or reopen | TC-04 (confirm) | AT-09 (both) |
| FR-08 Filter/search queue | — | AT-05, AT-06 |
| FR-09 Duplicate check and merge | TC-03, TC-04 | AT-05 |
| FR-10 Triage/reject | — | AT-06 |
| FR-11 Assign crew | TC-04 | AT-06 |
| FR-12 Technician sees own jobs | Partly (TC-04) | AT-07 |
| FR-13 Accept/start repair | TC-04 | AT-07 |
| FR-14 Proof photo rule | TC-04 | AT-07, AT-08 |
| FR-15 Admin zones/crews/users | TC-05 (zones) | AT-10 |
| FR-16 Statistics | TC-05 | AT-10 |
| NFR-01 Security | TC-02, TC-04 | AT-01, AT-02 |
| NFR-03 Usability | — | AT-11 |
| NFR-04 Validation and data integrity | Partly (TC-03, TC-04) | AT-04 |
| NFR-06 Sample data | TC-01 | All AT cases |

## After changing code (regression check)

1. Run `npm run test:api`. All 5 tests must pass.
2. If you changed a role workflow, repeat the matching manual check above.
3. If a test fails, fix the cause. Do not weaken the test unless the requirement itself changed — then update this guide and the report in the same commit.

## Limitations

- No unit tests (out of scope for this course).
- No automated browser tests; the interface is checked by hand.
- Speed under load has not been tested, so no performance numbers are claimed.
- Automated tests run on local SQLite. Online PostgreSQL uses the same tables and queries, but is not covered by the suite.
