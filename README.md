# PayAssured IT Asset & Subscription Management

A full-stack internal tool for managing employees, IT assets, software subscriptions, recurring costs, renewals, and warranty alerts. The application uses a React/Vite frontend, a FastAPI backend, and PostgreSQL. Employee records are configured in the seed data; asset and subscription records are sample data.

## Features

- Employee directory with department/status filters and editable records.
- Asset inventory with search, filters, sorting, details, assignment eligibility rules, and assignment history.
- Subscription lifecycle management, renewal history, license utilization, and recurring cost calculations in INR.
- Dashboard with 12 database-backed KPIs, expense and inventory charts, upcoming renewals, and warranty alerts.
- API documentation generated at `/docs`.

## Stack

- Frontend: React, TypeScript, Vite, React Router, Recharts.
- Backend: Python 3.14+, FastAPI, Pydantic, SQLAlchemy.
- Database: PostgreSQL.

## Local setup (Windows PowerShell)

### 1. Create the database

Create a PostgreSQL database named `payassured`, then run the schema and sample data from the repository root:

```powershell
createdb -U postgres payassured
psql -U postgres -d payassured -f database/schema.sql
psql -U postgres -d payassured -f database/seed.sql
```

If PostgreSQL's `bin` folder is not on `PATH`, run `createdb.exe` and `psql.exe` from that folder or use pgAdmin's Query Tool. The seed includes 5 fictional employees, 10 assets, and 8 subscriptions, including upcoming renewal and warranty examples.

### 2. Configure and run the backend

```powershell
cd C:\payassured\backend
Copy-Item .env.example .env
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

Edit `backend\.env` if your PostgreSQL username, password, host, or database differs from the example. The backend listens on `http://localhost:8000`; `/health` is a process health check, and `/docs` hosts Swagger UI.

The backend template provides `DB_URL`, `CORS_ORIGINS`, `TZ`, and `SEED_ON_STARTUP`. Keep local credentials in `backend\.env`; do not commit that file.

### 3. Configure and run the frontend

In a second PowerShell window:

```powershell
cd C:\payassured\frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

The frontend is served at the URL printed by Vite (normally `http://localhost:5173`). Set `VITE_API_URL` in `frontend\.env.local` if the backend uses a different address. The backend CORS allowlist is configured through `CORS_ORIGINS` in `backend\.env`.

## API reference

The interactive OpenAPI specification is available at `http://localhost:8000/docs`. Main endpoints:

| Area | Endpoints |
| --- | --- |
| Health | `GET /health` |
| Employees | `GET, POST /employees`; `GET, PATCH /employees/{id}` |
| Assets | `GET, POST /assets`; `GET, PATCH /assets/{id}`; `POST /assets/{id}/assign`; `POST /assets/{id}/unassign` |
| Subscriptions | `GET, POST /subscriptions`; `GET, PATCH /subscriptions/{id}`; `POST /subscriptions/{id}/renew` |
| Dashboard | `GET /dashboard/summary`; `GET /dashboard/expenses`; `GET /dashboard/upcoming-renewals` |

List endpoints support filtering and search parameters described in the OpenAPI docs. Validation errors use FastAPI's structured `422` response; missing records return `404`; invalid state transitions and uniqueness conflicts return `409`.

## Data and business rules

- `database/schema.sql` defines PostgreSQL tables, constraints, foreign keys, and indexes.
- `database/seed.sql` adds fictional test records. It can be rerun to refresh the seeded rows.
- Only active employees can receive assets. Assigned assets cannot also be available, under maintenance, or retired.
- Subscription recurring expenses include active subscriptions only. Monthly and annual equivalents use calendar billing-cycle multipliers and INR decimal arithmetic.
- Renewal and warranty alert windows use the configured `Asia/Kolkata` timezone and cover the next 30 days.

## Screenshots

Add screenshots to the `screenshots/` folder when ready.

## Validation

Backend tests:

```powershell
cd C:\payassured\backend
pytest
```

Frontend checks:

```powershell
cd C:\payassured\frontend
npm run lint
npm run build
```
