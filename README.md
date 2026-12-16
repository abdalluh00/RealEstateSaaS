# عقاري · Real Estate SaaS

A multi-tenant property-management platform for real-estate offices in Saudi Arabia. It covers properties, owners, clients, viewings, rent and sale contracts, installment schedules, cheques, maintenance and an audit trail, with an Arabic right-to-left interface.

**.NET 10 · ASP.NET Core · EF Core · SQL Server · Next.js 16 · TypeScript**

![Dashboard](docs/screenshots/dashboard.png)

| Contract and payment schedule | Cheque lifecycle |
|---|---|
| ![Contract](docs/screenshots/contract.png) | ![Cheques](docs/screenshots/cheques.png) |

| Appointments | Audit log |
|---|---|
| ![Appointments](docs/screenshots/appointments.png) | ![Audit log](docs/screenshots/audit-log.png) |

---

## What it does

| Area | Capabilities |
|---|---|
| **Properties** | Apartments with a photo and video gallery (cover photo), documents such as deeds and licences with expiry warnings, owner and agent assignment, filters and pagination. The API also supports villas, offices, warehouses, lands and buildings. |
| **Owners and clients** | Search, CRUD, a lead pipeline (Lead → Prospect → Active → Inactive), agent assignment. Agents only see their own clients. |
| **Appointments** | Booking with per-agent conflict detection, and a confirm / cancel / complete / no-show workflow with visit results and feedback. |
| **Contracts** | Rent and sale. A rent contract generates its installment schedule, with a live preview before saving. Renewal, cancellation, commission tracking. |
| **Payments and cheques** | Mark paid, cancel, collection summary. Cheque lifecycle: pending → deposited → cleared or bounced → replaced, with the bounce chain visible. Clearing a cheque linked to an installment marks that installment paid in the same transaction. |
| **Maintenance** | Requests with category and priority, assignment, resolution with cost and contractor, before and after photos. |
| **Team and roles** | Owner, Admin, Agent, Viewer, with different screens and permissions for each. |
| **Automation** | Nightly jobs (Hangfire): overdue installments, contract expiry that releases the property, WhatsApp reminders. |
| **Audit log** | Who did what and how it ended, readable by the company owner only. |

### Status

| | |
|---|---|
| **Complete (API and UI)** | Authentication, dashboard, apartments with photos and documents, owners, clients, appointments, contracts, payments, cheques, maintenance, audit log |
| **API complete, UI in progress** | Other property types, user invitations and management, company and subscription settings |

---

## Architecture

Clean Architecture: dependencies point inward, so business rules know nothing about EF Core, HTTP or Twilio.

```mermaid
flowchart TB
    API[API<br/>controllers, middleware, composition root] --> APP[Application<br/>commands, queries, handlers, interfaces]
    INFRA[Infrastructure<br/>EF Core, repositories, files, jobs, WhatsApp] --> APP
    APP --> DOM[Domain<br/>entities, enums]
    INFRA --> DOM
    API --> INFRA
```

Every request goes through the same pipeline. Cross-cutting concerns run once, outside the handlers:

```mermaid
flowchart LR
    UI[Next.js<br/>Arabic RTL] -->|HttpOnly cookies| CTRL[Controller]
    CTRL --> MED[MediatR]
    MED --> AUD[Audit] --> AUTH[Authorization] --> TEN[Tenant] --> VAL[Validation] --> H[Handler]
    H --> REPO[Repositories]
    REPO --> DB[(SQL Server)]
```

---

## Design patterns used

| Pattern | Where | Why |
|---|---|---|
| **Clean Architecture** | Domain / Application / Infrastructure / API | Business rules stay independent of frameworks and can be tested without them. |
| **CQRS** | Every feature is a command or a query with its own handler, validator and DTOs | Writes and reads evolve separately. Reads project straight into DTOs. |
| **Mediator** | MediatR; controllers only send requests | Thin controllers, handlers that stay small and focused. |
| **Pipeline / Chain of Responsibility** | MediatR behaviors: Audit → Authorization → Tenant → Validation | Auth, tenant scoping, validation and auditing are written once. |
| **Repository and Generic Repository** | `IGenericRepository<T>` plus one repository per aggregate, interfaces in the Application layer | Persistence sits behind an interface that the application layer owns. |
| **Unit of Work** | `IUnitOfWork` | One atomic save per use case, for example a contract, its payments and the property status. |
| **Result pattern** | `ApiResponse<T>` | One response shape, and no HTTP types inside handlers. |
| **Ports and Adapters / Dependency Inversion** | `ITokenService`, `IRequestContext`, `IFileStorageService`, `IAuditLogger`, `IWhatsAppService` | Local disk can become Azure Blob without touching a handler. |
| **Dependency Injection and Options pattern** | Built-in container, typed settings classes | Testable code, validated configuration. |
| **Soft delete and global query filter** | `IsDeleted` filter in the DbContext | Recoverable data, with deleted rows hidden everywhere by default. |
| **Table-per-type inheritance** | Apartment, Villa, Office... share a base property table | Shared columns once, type-specific columns separate. |
| **Marker interfaces** | `IAutoTenantRequest`, `IAuthRequest` | Behaviors decide what to do per kind of request. |
| **Token rotation with reuse detection** | Refresh tokens | A stolen token is detected and the whole session family is revoked. |
| **Domain services** | Payment schedule, property, contract and maintenance number generators | Business rules in one place, shared by the preview and the real save. |

Frontend: server state with **TanStack Query**, client state with **Zustand**, schema-first forms (**React Hook Form + Zod**), role-based navigation, and reusable building blocks (`DataTable`, `EntityPicker`, `Modal`).

---

## Multi-tenancy and security

**Tenant isolation.** Every query is scoped by the company id taken from the signed token, never from the request body. References such as owner, agent, client and property are verified to belong to the caller's company before they are linked. Another company's records answer with 404, so their existence isn't revealed.

**Permissions beyond roles.** Agents only see and act on their own clients, appointments and contracts. Viewers see properties but not owners, documents, clients or money.

**Authentication and sessions**
- Access token (15 minutes) and refresh token (30 days) in `HttpOnly`, `Secure`, `SameSite=Strict` cookies. Nothing sensitive in `localStorage`.
- Refresh-token rotation with reuse detection.
- Account lockout: 5 wrong passwords lock the account for 15 minutes. The counter is updated atomically in SQL, guesses during a lock don't extend it, and the lock is only revealed to someone who knows the correct password.
- Login takes the same time for unknown and known emails (a dummy BCrypt check), so response time doesn't reveal which accounts exist.
- A password reset ends every session opened with the old password.
- Rate limiting per endpoint and per company.

**Data protection**
- Uploads are stored outside the web root and served only through an authenticated endpoint that checks company ownership, with path-traversal checks and file-signature validation at upload time.
- Sensitive owner fields (ID number, IBAN) are hidden from roles that don't need them.

**Platform**
- Security headers and HSTS on the API, and a Content-Security-Policy on the web app (currently report-only).
- Secrets live in user-secrets or environment variables, and the app refuses to start with a missing or placeholder secret.
- Hangfire dashboard is development-only.
- Audit log: who did what and the outcome. Request contents are never stored, because payloads carry IDs and bank details.

---

## Engineering decisions worth discussing

- **Tests run on real SQL Server, not an in-memory provider.** In-memory hides exactly the problems this codebase had: translations of projections, unique and filtered indexes, and migrations.
- **Permission rules are tested through HTTP**, across the whole pipeline, because they live across layers: policy, behavior, handler and query.
- **Installment totals are exact.** The total is divided, rounded to two decimals, and the last installment absorbs the remainder. Due dates are computed from the start date each time, so a contract starting on the 31st doesn't drift to the 28th.
- **Cancelling a contract** frees the property and cancels pending installments and cheques, but leaves overdue ones, so a recorded debt is never silently erased.
- **Number generators count soft-deleted rows too**, so a delete can't produce a duplicate code.
- **404 instead of 403** for records outside a caller's scope.

---

## Testing

```bash
dotnet test
```

98 automated tests, running the whole app in-process (`WebApplicationFactory`) against a **real SQL Server LocalDB database** that is rebuilt from the real migrations on every run.

| Area | Covered |
|---|---|
| Access control | Anonymous, viewer, agent, admin and company-owner access across endpoints |
| Tenant isolation | Cross-company reads, writes and cross-company references |
| Ownership rules | Agents and other agents' clients, appointments and contracts |
| Business rules | Appointment conflicts and workflow, contract validation, cancel and renew effects, installment generator (unit tests) |
| Files | Authenticated access, cross-company 404, viewer limits, path-traversal attempts |
| Security | Lockout, identical answers for unknown and wrong passwords, password reset effects, response headers, startup configuration checks |

The fixture refuses to reset any database whose name doesn't contain "test", and checks which database the app actually connected to before the first request, so the development database can never be touched. Set `TEST_DB_CONNECTION` to use another SQL Server.

---

## Tech stack

| | |
|---|---|
| **Backend** | .NET 10, ASP.NET Core, EF Core, SQL Server, MediatR, FluentValidation, Serilog, Hangfire, JWT, BCrypt, Swagger (Arabic XML docs), Twilio WhatsApp |
| **Frontend** | Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query and Table, Zustand, React Hook Form, Zod, Axios |
| **Quality** | xUnit, `WebApplicationFactory`, health checks (`/health/live`, `/health/ready`) |

---

## Project structure

```
backend/
  RealEstate.Domain/          entities, enums
  RealEstate.Application/     commands, queries, handlers, validators, behaviors, interfaces
  RealEstate.Infrastructure/  EF Core, repositories, file storage, jobs, WhatsApp, migrations, seeders
  RealEstate.API/             controllers, middleware, configuration
  RealEstate.Shared/          ApiResponse, PagedResult, exceptions, helpers
  RealEstate.Tests/           integration and unit tests
frontend/
  src/app/                    routes (login, dashboard and feature pages)
  src/components/             layout, common building blocks, feature components
  src/services/               API clients
  src/hooks/ stores/ lib/     permissions, auth state, helpers
```

---

## Getting started

**Requirements:** .NET 10 SDK, Node.js 20.9 or newer, SQL Server LocalDB (Windows) or another SQL Server.

### 1. Backend

```bash
cd backend/RealEstate.API
dotnet tool install --global dotnet-ef        # once

dotnet user-secrets init
dotnet user-secrets set "Jwt:Key" "<a random string of 32+ characters>"

dotnet ef database update --project ../RealEstate.Infrastructure --startup-project .
dotnet run
```

Generate a key with `openssl rand -base64 48`, or in PowerShell:
`$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`

The API runs on `http://localhost:5171` (Swagger at `/swagger`). In Development it seeds three demo companies with sample data. WhatsApp sending is disabled with placeholder credentials.

### 2. Frontend

```bash
cd frontend
echo NEXT_PUBLIC_API_URL=http://localhost:5171 > .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

### Demo accounts

The password for all seeded accounts is `Test@1234`. They exist only in local development data.

| Role | Email |
|---|---|
| Owner | `owner.basic@realestate.test` |
| Admin | `admin.basic@realestate.test` |
| Agent | `agent.basic@realestate.test` |
| Viewer | `viewer.basic@realestate.test` |

The same pattern exists for the `pro` and `business` companies.

---

## Roadmap and known limitations

- Screens for the other property types, user invitations and company settings (the API is done).
- Refresh, invitation and reset tokens are stored as issued. Hashing them at rest is planned.
- Local disk storage, with Azure Blob Storage planned.
- The test suite needs SQL Server LocalDB, so it runs on Windows. A `docker-compose` setup and CI are planned.
- Content-Security-Policy is report-only until a full pass through every screen is clean.
- No multi-factor authentication yet.

---

## Author

**ABDALLUH** · [ِabdalluhalturki00@gmail.com] · [www.linkedin.com/in/abdalluh-al-turki-754b312b4]

© 2026 ABDALLUH. All rights reserved. This repository is shared for evaluation purposes only. Please don't copy, redistribute or reuse the code without permission.
