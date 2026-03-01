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

## Project Types & Auto-Task Generation
- Field: `projectType` on projects table (strategic_plan, standards_of_cover, community_risk_assessment, fire_department_assessment, other)
- When a project is created with a type (not "other"), tasks are auto-generated from templates in `PROJECT_TYPE_TASKS` constant in routes.ts
- Project type shown as badge on project list and detail pages
- Auto-generated project numbers (YY-XXX format) assigned on project creation

## Modules

### Strategic Planning Module
- Tables: `strategic_plans`, `swot_items`, `stakeholder_inputs`, `mission_vision_values`, `goals`, `objectives`, `implementation_items`, `performance_metrics`, `plan_sections`
- All tied to project/client via `strategic_plans.projectId` and `strategic_plans.clientId`
- API: `/api/strategic-plans`, `/api/projects/:projectId/strategic-plan`, CRUD for each sub-entity
- Frontend: `/strategic-plans` (listing), `/strategic-plan/:projectId` (tabbed editor)
- Tabs: SWOT, Stakeholders, Mission/Vision/Values, Goals & Objectives, Metrics, Sections

### Project Milestones / Strategic Plan Timeline
- Table: `project_milestones` (id, project_id, phase, title, offset_days, due_date, completed_date, status, sort_order, created_at)
- Status values: not_started, in_progress, complete
- 13 default Strategic Plan milestones across 5 phases, auto-created when Strategic Plan is initialized or manually via Timeline page
- Dates calculated as offsets from project start date (anchor); recalculable when start date changes
- API: `/api/projects/:projectId/milestones` (GET), `/api/projects/:projectId/initialize-milestones` (POST), `/api/milestones/:id` (PATCH), `/api/projects/:projectId/recalculate-milestones` (POST)
- Frontend: `/projects/:projectId/timeline` — phased timeline view with progress bars, status cycling, date editing, recalculation dialog
- When project start date changes and milestones exist, user is prompted to recalculate or keep current dates

### Standards of Cover Module
- Tables: `soc_reports`, `community_profiles`, `risk_assessments`, `call_volume_data`, `deployment_analysis`, `staffing_scenarios`, `apparatus_inventory`, `station_analysis`, `compliance_benchmarks`, `soc_sections`
- All tied to project/client via `soc_reports.projectId` and `soc_reports.clientId`
- API: `/api/soc-reports`, `/api/projects/:projectId/soc-report`, CRUD for each sub-entity
- Frontend: `/soc-reports` (listing), `/soc-report/:projectId` (tabbed editor)
- Tabs: Community Profile, Risk Assessment, Call Volume, Deployment, Staffing, Apparatus, Stations, Compliance, Sections

### Client Data Collection Module
- Tables: `intake_packages`, `intake_items`, `intake_submissions`, `submission_files`, `intake_comments`, `intake_status_history`, `notifications`
- Packages group data request items per project; items flow through statuses: Not Sent → Sent → Submitted → Under Review → Revision Requested/Approved
- Default packages: "Organizational & Administrative" (8 items) + "Operational & Financial" (12 items)
- File uploads via DiskStorageProvider (`server/storage-provider.ts`) saving to `uploads/{projectId}/{itemId}/{timestamp}_{filename}`
- API: `/api/projects/:projectId/intake-packages`, CRUD for packages/items, submit with file upload, review actions, comments, notifications
- API: `/api/projects/:projectId/readiness` — returns readiness metrics (submitted/approved counts and percentages, overdue count)
- API: `/api/users` — returns all users (id, username, role, associateId) for owner assignment dropdowns
- Frontend: `/projects/:projectId/data-collection` (package-based view with item rows)
  - Project Readiness card at top with progress bars (All Submitted, All Approved, Required Submitted, Required Approved) and overdue count
  - Item Edit dialog: due date, internal owner (staff), client owner selectors
  - Revision Request dialog: requires a comment, auto-creates [Revision Request] comment
  - Submission History: shows version numbers (v1, v2, etc.) for each submission
- Contact Directory: `contact_entries` table for online form entry; `itemType` field on intake_items ("file_upload", "online_form", "both"); `templateUrl` for downloadable templates
  - API: `/api/portal/contact-entries/:itemId` (GET/POST), `/api/portal/contact-entries/:id` (PATCH/DELETE)
  - Fillable .docx template at `/Contact_Information_Template.docx`
  - Portal shows dual mode: download template button + enter online contact table + file upload
- Client Portal: Data collection section showing items in "Sent" or later statuses with upload capability
- Notifications: Bell icon in admin header, auto-created on submission/revision, mark-as-read

## File Structure
```
client/src/
  components/app-sidebar.tsx  - Navigation sidebar (Overview, Planning, Tracking, Billing groups)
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
    project-detail.tsx        - Project detail page: inline task creation, updates timeline, team assignments, data collection link
    project-data-collection.tsx - Data Collection page: packages with item rows, upload, review actions, comments
    strategic-plan.tsx        - Strategic Planning tabbed editor (SWOT, Stakeholders, MVV, Goals, Metrics, Sections)
    strategic-plans-list.tsx  - Strategic Plans listing page
    soc-report.tsx            - Standards of Cover tabbed editor (Community, Risk, Call Volume, Deployment, Staffing, Apparatus, Stations, Compliance, Sections)
    soc-reports-list.tsx      - SOC Reports listing page
    tasks.tsx                 - Task tracking
    time-tracking.tsx         - Time entry logging
    expenses.tsx              - Expense tracking
    invoices.tsx              - Invoice creation (external + internal)
    associate-invoices.tsx    - Track invoices from associates/contractors
    payments.tsx              - Payment recording

server/
  db.ts                       - Database connection
  storage.ts                  - Data access layer (DatabaseStorage)
  storage-provider.ts         - File storage abstraction (DiskStorageProvider for uploads)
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
