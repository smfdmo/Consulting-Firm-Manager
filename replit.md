# Consulting Firm Manager (CFM)

## Overview
A full-stack web application for managing a consulting operation with two entities:
- **Strategic Public Safety Solutions LLC (SPS)** - Primary firm that contracts with external clients
- **Mo Johnson Public Safety Advisors (MJPSA)** - S-Corp that provides consulting services to SPS only

## Architecture
- **Frontend**: React + TypeScript with Vite, Wouter routing, TanStack Query, Shadcn UI
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Styling**: Tailwind CSS with Shadcn component library

## Key Business Rules
- External clients belong to SPS only
- MJPSA invoices SPS only (internal invoices), never external clients
- All work is attributable to an end client + project
- Every time entry and expense records "performed/paid by" entity (SPS or MJPSA)

## Database Schema
- `clients` - SPS external clients with contact info, billing terms, logos, portalToken
- `contacts` - Multiple contacts per client with name, title, email, phone, isPrimary flag
- `associates` - Independent contractors and company owners with role, entity, contact info, photo
- `projects` - Projects under clients with status, contract type, budgets, monthlyBillingAmount
- `project_assignments` - Associates assigned to projects with optional hourly rate
- `associate_invoices` - Invoices submitted by associates (pending/approved/paid)
- `project_updates` - Project notes/updates timeline with content, author
- `tasks` - Task items with due dates, priority, entity assignment
- `time_entries` - Time tracking with billable flag, rate, performed_by_entity, associateId
- `expenses` - Project expenses with reimbursable flag, paid_by_entity
- `invoices` - External (SPS to client) and Internal (MJPSA to SPS)
- `invoice_line_items` - Line items for invoices
- `payments` - Payment records against invoices

## Associates
- Roles: Owner, Senior Associate, Associate, Bookkeeper
- Owners: Maurice Johnson (MJPSA), Mike Lozano (SPS)
- Associates: Mike MacKenzie, Cristy Jorgensen, Ty Bailey, Scott Perryman, Brian Gonsalves, Nick Lawlor

## Client Logos
Client logos are imported from `attached_assets/` via Vite's `@assets` alias and mapped by client name in `client/src/pages/clients.tsx`. All 9 clients have logos.

## File Structure
```
client/src/
  components/app-sidebar.tsx  - Navigation sidebar
  components/image-upload.tsx  - Reusable image upload component (drag-drop, file picker, URL paste)
  lib/formatters.ts           - Currency, date, status formatting
  pages/
    dashboard.tsx             - Overview with KPIs
    today.tsx                 - Today panel: tasks due, overdue, approvals, staffing gaps, alerts
    client-portal.tsx         - Read-only client portal (no sidebar, token-based access)
    clients.tsx               - CRM for SPS clients (cards with expandable project sections + task order tabs, Add/Edit with logo upload + primary contact)
    client-detail.tsx         - Client detail page: projects with inline tasks, contacts (add/edit/delete), Edit Client dialog, summary
    associates.tsx            - Independent contractors and owners (tabs: Projects, Invoices, Time Tracking, Edit)
    projects.tsx              - Project management (clickable project names → detail page)
    project-detail.tsx        - Project detail page: inline task creation, updates timeline, team assignments
    tasks.tsx                 - Task tracking
    time-tracking.tsx         - Time entry logging
    expenses.tsx              - Expense tracking
    invoices.tsx              - Invoice creation (external + internal)
    associate-invoices.tsx    - Track invoices from associates/contractors
    payments.tsx              - Payment recording

server/
  db.ts                       - Database connection
  storage.ts                  - Data access layer (DatabaseStorage)
  routes.ts                   - API endpoints
  seed.ts                     - Seed data (clients + associates)

shared/
  schema.ts                   - Drizzle schema + Zod insert schemas + types
```

## API Endpoints
All prefixed with `/api/`:
- `GET/POST /clients`, `GET/PATCH/DELETE /clients/:id`
- `GET /clients/:id/contacts`, `POST /clients/:id/contacts`
- `PATCH/DELETE /contacts/:id`
- `GET/POST /associates`, `GET/PATCH/DELETE /associates/:id`
- `GET/POST /projects`, `GET /projects/client/:clientId`, `GET/PATCH/DELETE /projects/:id`
- `GET/POST /projects/:projectId/assignments`, `DELETE /project-assignments/:id`
- `GET/POST /projects/:projectId/updates`, `DELETE /project-updates/:id`
- `GET/POST /associate-invoices`, `PATCH/DELETE /associate-invoices/:id`
- `GET /associates/:associateId/invoices`
- `GET/POST /tasks`, `PATCH/DELETE /tasks/:id`
- `GET/POST /time-entries`, `PATCH/DELETE /time-entries/:id`
- `GET/POST /expenses`, `PATCH/DELETE /expenses/:id`
- `GET/POST /invoices`, `GET/PATCH/DELETE /invoices/:id`
- `GET/POST /payments`, `DELETE /payments/:id`
- `POST /upload` - Image file upload (multipart, returns `{ url }`)
- `GET /dashboard` - Aggregated dashboard stats
- `GET /today` - Today panel data (tasks, approvals, alerts, staffing gaps)
- `GET /portal/:token` - Client portal data (projects, invoices, payments)
- `POST /clients/:id/generate-portal-token` - Generate portal access token
- `DELETE /clients/:id/portal-token` - Revoke portal access

## Authentication
- Session-based auth using express-session + passport (local strategy)
- User accounts: username = first initial + full last name lowercase (e.g., mjohnson, mlozano)
- Default password: `sps@2025` (SHA-256 hashed)
- Roles: `admin` (Owners) and `associate` (everyone else)
- Admin role → full sidebar app; Associate role → AssociatePortal (time, projects, invoices)
- Forgot password flow: enter email → generates new random password
- Users table linked to associates via `associateId`
- Auth routes: POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me, POST /api/auth/forgot-password
- Users seeded automatically on startup from associates table
- Sign out button in sidebar footer (admin) and portal header (associate)

## Client Portal
- Token-based access: each client can have a unique portal token
- Portal renders at `/portal/:token` without the sidebar (standalone page)
- Shows: client projects, invoices, payments, contacts, financial summary
- Generate/copy/revoke portal links from Clients page
