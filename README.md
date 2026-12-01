# Sweety – Blood Glucose Tracker

A full-stack web application designed for diabetes patients to easily record up to 4 daily blood glucose readings and view daily, month-to-date, and previous-month reports.

Built with **React**, **Node.js + Express**, and **PostgreSQL**.

---

## Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Running the Application](#running-the-application)
- [Running Tests](#running-tests)
- [PostgreSQL Database Options](#postgresql-database-options)
- [Validation Rules](#validation-rules)
- [Reports Logic & Specifications](#reports-logic--specifications)
- [Notes](#notes)
- [API Reference](#api-reference)

---

## Features

### 1. Sign Up and Log In
- User registration with **Name**, **Email**, and **Password**.
- Passwords are securely hashed with **bcrypt** (salt rounds = 10); plain-text passwords are never stored.
- Secure session management using **JSON Web Tokens (JWT)**.
- **Strict Data Isolation**: Users can only view, edit, or delete their own readings and reports.

### 2. Blood Glucose Readings (CRUD)
- Log readings across 4 daily slots:
  1. `Morning (fasting)`
  2. `After breakfast`
  3. `After lunch`
  4. `After dinner`
- View readings organized by slot for any selected date.
- Edit existing readings (updates value, date, or slot with full re-validation).
- Delete readings with a confirmation prompt.
- Comprehensive client-side and server-side validation with friendly inline error messages.

### 3. Reports & Insights
- Computes **Highest**, **Lowest**, **Average** (rounded to 1 decimal place), and **Total Readings** across three time periods:
  - **Daily**: The selected date (e.g. `15 Oct 2026`). Also displays each reading alongside its slot.
  - **Month-to-Date**: 1st of the month to the selected date (e.g. `1 Oct – 15 Oct 2026`).
  - **Monthly**: The whole previous month (e.g. `1 Sep – 30 Sep 2026`).
- Friendly empty state shown whenever a report period has no recorded readings.

### 4. Bonus Features Implemented
- **Pagination on `GET /api/readings`**: Supports `?page=1&limit=20` query parameters with `pagination` metadata (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`) and an interactive paginated **All Readings History** table in the UI.
- **Monthly Glucose Trend Chart (Recharts)**: Interactive line chart displaying readings chronologically across the selected month with 70 mg/dl and 180 mg/dl target reference lines.
- **Doctor Role with Patient Consent**: Administratively provisioned doctor accounts can request access by patient email, and patients can **Approve**, **Decline**, or **Revoke** doctor access from their dashboard (`DoctorAccessPanel`). Doctors can view reports and charts only after patient approval (pending or unassigned requests return HTTP 403). Public registration is strictly restricted to patient accounts.
- **Docker Support**: Ready-to-run `Dockerfile` and `docker-compose.yml` launching PostgreSQL 16 and the Sweety app together (requiring an explicit `JWT_SECRET`).
- **Idempotent Seed, Admin & Packaging Scripts**: Includes `npm run seed` for demo data, `npm --prefix server run create-doctor` for provisioning doctor accounts safely, and `npm run package:clean` to export a clean source-only submission ZIP without `node_modules/`, `.env`, or runtime DB directories.
- **Expanded React Testing Library Tests**: Comprehensive component tests covering authentication security, all 5 reading form validation rules, edit mode, server error handling, pagination controls, patient consent controls, and the monthly chart.

---

## Tech Stack

- **Frontend**: React 19, Vite, Recharts, CSS3 (responsive custom design system), Vitest, React Testing Library.
- **Backend**: Node.js (ES Modules), Express 4, bcrypt, jsonwebtoken, cors, dotenv.
- **Database**: PostgreSQL (Standard PostgreSQL via `pg` Pool or zero-configuration embedded PostgreSQL via `@electric-sql/pglite`).
- **Testing**: Vitest, Supertest, JSDOM.

---

## Project Structure

```
project 1/
├── .gitignore                   # Excludes node_modules, .env, .pglite-data, dist
├── .env.example                 # Root environment template for Docker Compose
├── Dockerfile                   # Multi-stage build (client Vite + server Express)
├── docker-compose.yml           # PostgreSQL 16 + Sweety app services
├── package.json                 # Root orchestration scripts (dev, seed, package:clean, test, build)
├── scripts/
│   └── create-submission-zip.mjs # Generates clean source-only sweety-submission.zip
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── index.js             # Server entry point (validates env + starts DB/API)
│   │   ├── app.js               # Express application configuration
│   │   ├── config/env.js        # Environment variables & production secret checks
│   │   ├── db/
│   │   │   ├── index.js         # Database client (pg / pglite + transactions)
│   │   │   ├── schema.sql       # PostgreSQL schema, constraints & max-4 trigger
│   │   │   ├── seed.js          # Idempotent demo patient, doctor & readings seed
│   │   │   └── createDoctor.js  # CLI for administrative doctor provisioning
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── readingsController.js
│   │   │   ├── reportsController.js
│   │   │   ├── doctorController.js
│   │   │   └── patientController.js
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT authentication & role authorization
│   │   │   └── errorHandler.js  # Centralized error handler (sanitizes 500 errors)
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── readingsRoutes.js
│   │   │   ├── reportsRoutes.js
│   │   │   ├── doctorRoutes.js
│   │   │   └── patientRoutes.js
│   │   └── utils/
│   │       ├── dateUtils.js     # Date math, ranges, formatting
│   │       └── validation.js    # Validation rules & error messages
│   └── test/
│       ├── validation.test.js   # Unit tests for validation & env security (17 tests)
│       ├── dateUtils.test.js    # Unit tests for report ranges (5 tests)
│       └── api.test.js          # API integration, concurrency & seed tests (33 tests)
├── client/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx             # React entry point
│   │   ├── App.jsx              # Main dashboard component
│   │   ├── setupTests.js
│   │   ├── components/
│   │   │   ├── Navbar.jsx       # Header & user logout
│   │   │   ├── AuthForm.jsx     # Patient sign-up & login tabs
│   │   │   ├── DateSelector.jsx # Date navigator (previous/next/today)
│   │   │   ├── SlotCard.jsx     # Slot card with status indicators
│   │   │   ├── ReadingModal.jsx # Add/Edit modal with validation
│   │   │   ├── ReportsSection.jsx # Daily, MTD, and Monthly reports
│   │   │   ├── MonthlyChart.jsx # Recharts monthly trend line chart
│   │   │   ├── ReadingsHistory.jsx # Paginated readings history table
│   │   │   ├── DoctorAccessPanel.jsx # Patient consent panel for doctor access
│   │   │   └── DoctorDashboard.jsx # Doctor view for approved patient reports
│   │   ├── services/
│   │   │   └── api.js           # API client with JWT & timezone header
│   │   ├── styles/
│   │   │   └── index.css        # Clean, accessible styling
│   │   ├── utils/
│   │   │   ├── date.js
│   │   │   └── validation.js
│   │   └── test/
│   │       ├── App.test.jsx
│   │       ├── AuthForm.test.jsx
│   │       ├── DoctorAccessPanel.test.jsx
│   │       ├── MonthlyChart.test.jsx
│   │       ├── ReadingModal.test.jsx
│   │       ├── ReadingsHistory.test.jsx
│   │       ├── ReportsSection.test.jsx
│   │       ├── SlotCard.test.jsx
│   │       └── validation.test.js
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js**: v18 or higher (v20+ recommended)
- **npm**: v9 or higher

### Installation
Run the one-step install command from the root directory:
```bash
npm run install:all
```
*(Or install in each folder: `npm install`, `npm --prefix server install`, `npm --prefix client install`)*

---

## Running the Application

### Option A: Development Mode (Runs both API and Vite with live reloading)
```bash
npm run dev
```
- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:5000](http://localhost:5000)

### Option B: Production Build (Single unified server)
```bash
npm run build
NODE_ENV=production JWT_SECRET="your-strong-32-char-random-secret" npm start
```
- Open [http://localhost:5000](http://localhost:5000) in your browser.

### Option C: Docker Compose (PostgreSQL + Sweety App)
1. Copy `.env.example` to `.env` at the project root and set a strong `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL 16 and the Sweety app:
   ```bash
   docker compose up --build
   ```
- Open [http://localhost:5000](http://localhost:5000) in your browser.

### Seeding Demo Data & Provisioning Doctor Accounts
Run the idempotent seed script to populate a demo patient (`patient@sweety.app` / `SweetyDemo123!`), an assigned demo doctor (`doctor@sweety.app` / `SweetyDoctor123!`), and realistic multi-month sample readings:
```bash
npm run seed
```

To administratively create an additional doctor account (since public self-registration is restricted to patients):
```bash
npm --prefix server run create-doctor -- --name "Dr. Priya Nair" --email "dr.priya@example.com" --password "StrongPassword123!"
```

### Creating a Clean Source-Only Submission ZIP
To package only clean source files (excluding `node_modules/`, `.env`, `.pglite-data/`, and `client/dist/` so evaluators on Linux/macOS/Windows can run `npm run install:all` cleanly):
```bash
npm run package:clean
```
This outputs `sweety-submission.zip` in the project root.

---

## Running Tests

All **89** unit, component, and integration tests can be executed at once or by workspace:

### Run all tests (Server + Client):
```bash
npm test
```

### Run Server tests only (55 tests):
```bash
npm run test:server
```
- `test/dateUtils.test.js`: 5 tests
- `test/validation.test.js`: 17 tests
- `test/api.test.js`: 33 tests

### Run Client tests only (34 tests):
```bash
npm run test:client
```
- `src/test/validation.test.js`: 6 tests
- `src/test/App.test.jsx`: 4 tests
- `src/test/AuthForm.test.jsx`: 7 tests
- `src/test/SlotCard.test.jsx`: 2 tests
- `src/test/ReadingModal.test.jsx`: 8 tests
- `src/test/ReportsSection.test.jsx`: 2 tests
- `src/test/MonthlyChart.test.jsx`: 2 tests
- `src/test/ReadingsHistory.test.jsx`: 1 test
- `src/test/DoctorAccessPanel.test.jsx`: 2 tests

---

## PostgreSQL Database Options

Sweety supports **two database options** for maximum developer convenience:

### 1. Default (Zero Configuration – Recommended for Freshers/Devs)
If `DATABASE_URL` is omitted, Sweety automatically uses embedded PostgreSQL (`@electric-sql/pglite`) storing data in `./server/.pglite-data`.
- **No PostgreSQL installation or local service is required.**
- It executes standard PostgreSQL queries, schema migrations, unique constraints, and aggregate math.

### 2. External PostgreSQL Server
To connect to an existing local or hosted PostgreSQL database (e.g. Docker, Supabase, Neon, AWS RDS):
1. Copy `server/.env.example` to `server/.env`:
   ```bash
   cp server/.env.example server/.env
   ```
2. Set your `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety
   ```
3. Start the server. The tables (`users`, `glucose_readings`, indexes, and constraints) will be automatically created on startup via `server/src/db/schema.sql`.

---

## Validation Rules

The app implements all required validation rules. When a rule is violated, the specified error message is displayed:

| Rule | Error Message |
| :--- | :--- |
| **Value is required** | `"Please enter a glucose value."` |
| **Value must be a whole number between 40 and 600** | `"Value must be between 40 and 600 mg/dl."` |
| **Only one reading per slot per day** | `"You already have an After lunch reading for this date."` *(matches slot)* |
| **Maximum 4 readings per day** | `"You can add only 4 readings per day."` |
| **Date cannot be in the future** | `"Date cannot be in the future."` |

Both client-side (for instant UI feedback) and server-side (for data integrity) enforce these rules.

---

## Reports Logic & Specifications

Reports are computed using the user-selected date $D$:

1. **Daily Report**
   - **Date Range**: $D$ (e.g. `15 Oct 2026`).
   - Shows: Highest, Lowest, Average (rounded to 1 decimal, e.g. `118.3`), and count.
   - Also lists each recorded reading for that day alongside its slot in chronological order.

2. **Month-to-Date (MTD) Report**
   - **Date Range**: 1st of month to $D$ (e.g. `1 Oct – 15 Oct 2026`).
   - Shows: Highest, Lowest, Average (rounded to 1 decimal), and count.

3. **Monthly Report (Previous Month)**
   - **Date Range**: 1st of previous month to the last day of previous month (e.g. `1 Sep – 30 Sep 2026`).
   - If selected date is in January (e.g. `10 Jan 2026`), previous month correctly rolls back to `1 Dec – 31 Dec 2025`.
   - Shows: Highest, Lowest, Average (rounded to 1 decimal), and count.

4. **Empty State**
   - If no readings exist in a given range, the card displays a friendly empty state ("No readings for this day", "No readings this month yet", or "No previous month data").

---

## Notes

### Assumptions
1. **Timezone Awareness (`x-timezone-offset`)**:
   - The user interface sends an `x-timezone-offset` HTTP header (corresponding to `new Date().getTimezoneOffset()`). This ensures that the concept of "today" is determined relative to the patient's local calendar day rather than the server's UTC timestamp.
2. **Date Picking & Future Dates**:
   - The date picker's HTML attribute `max` is locked to today's date, preventing accidental selection of future dates in supporting browsers. In addition, both client and backend validate and reject any future date with the required message `"Date cannot be in the future."`.
3. **Database Constraints & Concurrency Invariants**:
   - Reading creation and updates run inside PostgreSQL transactions (`withTransaction`) with row-level `SELECT ... FOR UPDATE` locking on the user record to prevent concurrent race conditions.
   - In addition to Express-level validation, the PostgreSQL schema enforces:
     - `UNIQUE(user_id, reading_date, slot)`
     - `CHECK (value BETWEEN 40 AND 600)`
     - `CHECK (slot IN ('Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'))`
     - `BEFORE INSERT OR UPDATE` trigger `trg_enforce_max_four_readings` locks the parent user row (`PERFORM 1 FROM users WHERE id = NEW.user_id FOR UPDATE`) and enforces at most 4 readings per user per day even for direct SQL writes.
   - Database constraint/trigger errors (`23505`, `P0001`) are caught by controllers and mapped to the required user-friendly messages.
   - Unexpected `5xx` errors are logged server-side while returning a generic error message to clients without leaking stack traces or SQL details.
4. **Role Security & Production Secret Enforcement**:
   - Public registration (`POST /api/auth/register`) strictly creates `patient` accounts only and rejects any attempt to self-register as `doctor` (HTTP 403). Doctor accounts are created administratively via `npm --prefix server run create-doctor` or `npm run seed`.
   - Login supports separate **Patient Login** and **Doctor Login** tabs (`expectedRole`), verifying the database role and returning HTTP `403` without issuing a token if the account role does not match.
   - When `NODE_ENV=production`, server startup refuses to boot unless `JWT_SECRET` is explicitly set to a non-placeholder value of at least 16 characters.
5. **Rounding Averages & Slot Ordering**:
   - Averages are calculated using PostgreSQL `ROUND(AVG(value)::numeric, 1)` and converted to a float (e.g. `118.3333` becomes `118.3`).
   - Daily readings are sorted chronologically by slot: `Morning (fasting)` $\rightarrow$ `After breakfast` $\rightarrow$ `After lunch` $\rightarrow$ `After dinner`.

### What I Would Improve With More Time
1. **Refresh Tokens & Cookie-Based Auth**: Move from `localStorage` JWTs to `httpOnly`, `SameSite=Lax` cookies with short-lived access tokens and refresh token rotation.
2. **Redis Report Caching & BullMQ Reminders**: Cache aggregated monthly/MTD reports in Redis (invalidating on reading mutations) and schedule daily BullMQ reminder notifications for patients who have logged fewer than 4 readings.
3. **CSV / PDF Doctor Export**: Allow patients and approved doctors to export monthly glucose summaries as printable PDFs or CSV files for clinic visits.
4. **Target Range Customization**: Let patients or their doctors customize fasting and post-meal target thresholds instead of fixed `70` / `180 mg/dl` reference lines.

---

## API Reference

### Auth Endpoints
- `POST /api/auth/register`
  - Body: `{ "name": "Jane", "email": "jane@example.com", "password": "password123" }`
  - Response: `{ "message": "Account created successfully.", "user": { ... }, "token": "<JWT>" }`
- `POST /api/auth/login`
  - Body: `{ "email": "jane@example.com", "password": "password123", "expectedRole": "patient" }` (`expectedRole` is optional: `"patient"` or `"doctor"`; returns `403` on role mismatch)
  - Response: `{ "message": "Logged in successfully.", "user": { ... }, "token": "<JWT>" }`
- `GET /api/auth/me`
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "user": { "id": 1, "name": "Jane", "email": "jane@example.com" } }`

### Readings Endpoints
- `GET /api/readings?date=YYYY-MM-DD&page=1&limit=20`
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "readings": [...], "count": 3, "pagination": { "page": 1, "limit": 20, "total": 3, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false } }`
- `POST /api/readings`
  - Headers: `Authorization: Bearer <token>`
  - Body: `{ "date": "2026-10-15", "slot": "Morning (fasting)", "value": 95 }`
  - Response: `{ "message": "Reading recorded successfully.", "reading": { ... } }`
- `PUT /api/readings/:id`
  - Headers: `Authorization: Bearer <token>`
  - Body: `{ "date": "2026-10-15", "slot": "Morning (fasting)", "value": 100 }`
  - Response: `{ "message": "Reading updated successfully.", "reading": { ... } }`
- `DELETE /api/readings/:id`
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "message": "Reading deleted successfully.", "id": 1 }`

### Doctor Endpoints (Requires `role: "doctor"`)
- `GET /api/doctor/patients` — List assigned/pending patients for the authenticated doctor (reading counts stay `0` while `status: "pending"`).
- `POST /api/doctor/patients` — Send a consent-based access request to a patient by email (`{ "email": "patient@example.com" }`).
- `DELETE /api/doctor/patients/:patientId` — Remove a patient assignment/request.
- `GET /api/doctor/patients/:patientId/reports?date=YYYY-MM-DD` — View daily, MTD, monthly reports, and `monthlySeries` for an approved patient (`status: "accepted"`).

### Patient Consent Endpoints (Requires `role: "patient"`)
- `GET /api/patient/doctors` — List pending and approved doctors for the authenticated patient.
- `PATCH /api/patient/doctors/:assignmentId` — Approve or decline a doctor access request (`{ "action": "accept" | "decline" }`).
- `DELETE /api/patient/doctors/:assignmentId` — Revoke an existing doctor's access.

### Reports Endpoints
- `GET /api/reports?date=YYYY-MM-DD`
  - Headers: `Authorization: Bearer <token>`
  - Response:
    ```json
    {
      "selectedDate": "2026-10-15",
      "daily": {
        "count": 3,
        "highest": 135,
        "lowest": 95,
        "average": 118.3,
        "dateRange": "15 Oct 2026",
        "readings": [
          { "id": 1, "slot": "Morning (fasting)", "value": 95 }
        ]
      },
      "monthToDate": {
        "count": 3,
        "highest": 135,
        "lowest": 95,
        "average": 118.3,
        "dateRange": "1 Oct – 15 Oct 2026"
      },
      "monthly": {
        "count": 0,
        "highest": null,
        "lowest": null,
        "average": null,
        "dateRange": "1 Sep – 30 Sep 2026"
      }
    }
    ```
