You are helping me build a new platform called **Adjudication Services**, a separate website/application from SureSign.

This will replace/rebuild the existing website application for:

https://adjudicationservices.co.uk/

Important: We are only reusing the domain/brand value. This is a fresh new codebase.

## Project Goal

Build a modern, production-ready but locally developed adjudication case management platform for UK construction adjudication.

The system should support:

* Public-facing marketing website
* Secure client/admin portal
* Case management
* Client/company management
* Parties
* Adjudication workflow stages
* Documents and evidence
* Deadlines and timeline
* Activity/audit logs
* Future AI assistance
* Future integration with SureSign

This is not part of SureSign. It is a separate application, separate repository, separate Docker setup, separate database, and separate deployment path.

## Tech Stack

Use:

* Laravel 12 backend API
* PHP 8.3+
* MySQL 8
* Redis
* Laravel Sanctum authentication
* Spatie Laravel Permission for roles/permissions
* Next.js frontend
* TypeScript
* Tailwind CSS
* TanStack React Query
* Zustand for auth state
* Axios for API requests
* Docker + Docker Compose
* Nginx reverse proxy

The project must run locally first, but the architecture must be ready for production deployment later.

## Local Docker Requirements

Create a Docker setup similar to a modern Laravel + Next.js app.

Use separate ports so it does not conflict with SureSign:

* Frontend: 3001
* Backend: 8001
* MySQL: 3308
* Redis: 6380
* Nginx: 8081

Suggested structure:

adjudication/

* backend/
* frontend/
* docker/

  * nginx/
* docker-compose.yml
* README.md

The local setup should support:

* Laravel API
* Next.js frontend
* MySQL database
* Redis
* Nginx reverse proxy
* persistent database volume
* environment files
* storage folder preparation

## Design Direction

Use a modern black/white monochrome theme, similar in spirit to SureSign but more refined and legal-SaaS focused.

The UI should support:

* Light mode
* Dark mode
* Modern dashboard layouts
* Elegant spacing
* Soft borders
* Rounded cards
* Clean typography
* Professional but not boring look
* Subtle hover states
* Modern case timeline visuals
* Status badges
* Progress indicators

Do not make it look like an old legal website. It should feel like a premium SaaS platform.

Design inspiration:

* Linear
* Stripe Dashboard
* Vercel Dashboard
* Notion
* Clerk
* Raycast

Use black, white, slate/neutral gray, and one subtle accent color if needed.

## User Roles

Implement the foundation for these roles:

### Super Admin

This is me/developer/platform owner.

Can access everything:

* platform settings
* all companies
* all users
* all cases
* all documents
* logs
* AI settings in the future
* billing in the future
* system configuration

### Admin

This is the Adjudication Services business/admin user, for example my boss.

Can:

* manage all client companies
* manage all client cases
* create/edit/delete cases
* upload documents
* manage evidence
* manage workflow stages
* manage deadlines
* manage parties
* view activity
* generate documents in the future
* assign case managers in the future

### Client

Construction company or client user.

Can:

* access only their own company
* access only their own cases
* view case timeline
* upload documents/evidence where allowed
* view submissions/decisions where allowed
* see deadlines
* send messages in future

Reserve future roles but do not fully implement yet:

* Adjudicator
* Solicitor
* Expert Witness
* Case Manager

## Multi-Tenant Structure

Even if this starts as one business, build it as multi-tenant-ready.

Core hierarchy:

Platform
→ Service Provider / Admin Organization
→ Client Companies
→ Cases
→ Case Records / Documents / Evidence / Timeline

Use `companies` or `organizations` table, whichever is cleaner. But distinguish between:

* the platform/service company: Adjudication Services
* client companies: construction companies using the portal

Cases should belong to a client company but be managed by Adjudication Services admin users.

Example case fields:

* id
* case_reference
* client_company_id
* managed_by_company_id
* assigned_admin_id
* title
* dispute_type
* contract_reference
* claimant_name
* respondent_name
* adjudicator_name
* status
* stage
* notice_date
* referral_date
* decision_due_date
* decision_date
* created_by
* metadata
* timestamps
* soft deletes

## Core Modules for MVP

Build the foundation and first functional MVP pages.

### Public Website

Routes:

* /
* /services
* /about
* /pricing
* /resources
* /contact
* /login

Public website should look modern and professional.

Homepage sections:

* Hero section
* What we do
* Construction adjudication services
* How the process works
* Why choose Adjudication Services
* CTA to start a case / login
* Contact section

### Auth

Implement:

* login
* logout
* authenticated user endpoint
* route protection
* role-based redirects

Frontend behaviour:

* Super Admin and Admin go to `/admin`
* Client goes to `/portal`

### Admin Portal

Routes:

* /admin
* /admin/clients
* /admin/clients/[id]
* /admin/cases
* /admin/cases/[id]
* /admin/documents
* /admin/users
* /admin/settings

Admin dashboard should show:

* active cases
* cases awaiting response
* decisions due soon
* recently updated cases
* upcoming deadlines
* recent activity

### Client Portal

Routes:

* /portal
* /portal/cases
* /portal/cases/[id]
* /portal/documents
* /portal/settings

Client dashboard should show:

* their active cases
* deadlines
* required actions
* recent documents
* case progress

## Adjudication Case Workflow

Use the adjudication process as the basis for workflow stages.

Initial stages:

1. Pre-Adjudication
2. Notice of Adjudication
3. Nomination
4. Adjudicator Appointment
5. Referral
6. Jurisdiction Challenge
7. Response
8. Reply
9. Rejoinder
10. Surrejoinder
11. Decision
12. Payment Demand
13. Enforcement
14. Closed

Each case should have:

* current stage
* stage status
* deadline date
* completed date
* notes
* responsible party

Create a flexible `case_stages` or `case_workflow_items` table so the workflow can be expanded later.

## Documents and Evidence

Implement basic document/evidence structure.

Documents should support:

* upload
* title
* category
* file path
* original filename
* mime type
* file size
* uploaded by
* related case
* visibility: admin_only, client_visible
* document type: notice, referral, response, reply, evidence, decision, enforcement, general

Evidence should be a document category or separate table if cleaner.

Prepare for future:

* document bundles
* version history
* generated PDFs
* AI summaries
* chronology extraction

## Activity Logs

Add activity logging from the start.

Track:

* case created
* case updated
* document uploaded
* stage completed
* deadline changed
* user invited
* status changed

Activity logs should be visible on the case detail page.

## Database Requirements

Create migrations for at least:

* organizations / companies
* users
* roles and permissions via Spatie
* cases
* case_parties
* case_workflow_items
* case_documents
* activity_logs
* branding_settings, optional but include migration foundation
* settings, optional platform settings table

Use soft deletes where appropriate.

## Branding

For now, keep branding simple.

The public site and portal should use Adjudication Services branding.

However, prepare database support for future client branding:

* logo
* primary color
* secondary color
* accent color
* email footer
* letterhead assets

Do not build full branding UI yet unless easy.

## API Standards

Use clean REST endpoints.

Example:

Auth:

* POST /api/auth/login
* POST /api/auth/logout
* GET /api/auth/me

Admin:

* GET /api/admin/dashboard
* GET /api/admin/clients
* POST /api/admin/clients
* GET /api/admin/cases
* POST /api/admin/cases
* GET /api/admin/cases/{case}
* PUT /api/admin/cases/{case}
* DELETE /api/admin/cases/{case}

Client:

* GET /api/portal/dashboard
* GET /api/portal/cases
* GET /api/portal/cases/{case}

Documents:

* POST /api/cases/{case}/documents
* GET /api/cases/{case}/documents
* GET /api/documents/{document}/download
* DELETE /api/documents/{document}

Workflow:

* GET /api/cases/{case}/workflow
* POST /api/cases/{case}/workflow
* PUT /api/case-workflow-items/{item}

## Security Requirements

Important:

* Client users must never access other clients’ cases.
* Admin users can access all client cases managed by Adjudication Services.
* Super Admin can access everything.
* Use policies or centralized authorization.
* Never trust frontend role checks only.
* Validate all request data.
* Use signed or protected downloads for files.
* Do not expose storage paths directly.
* Use soft deletes for important records.
* Add audit/activity logs for important actions.

## Frontend Requirements

Use a clean structure:

frontend/src/

* app/

  * login/
  * admin/
  * portal/
  * (public pages)
* components/

  * layout/
  * ui/
  * dashboard/
  * cases/
  * documents/
* lib/

  * api.ts
  * auth.ts
* store/

  * authStore.ts
* types/

Create reusable components:

* AppShell
* Sidebar
* Topbar
* StatCard
* DataTable
* StatusBadge
* CaseProgress
* Timeline
* EmptyState
* Modal
* Button
* Card
* Input
* Select

Use responsive layouts.

## Backend Requirements

Use a clean Laravel structure:

backend/app/

* Http/Controllers/Api/AuthController.php
* Http/Controllers/Api/Admin/DashboardController.php
* Http/Controllers/Api/Admin/ClientController.php
* Http/Controllers/Api/Admin/CaseController.php
* Http/Controllers/Api/Portal/DashboardController.php
* Http/Controllers/Api/Portal/CaseController.php
* Http/Controllers/Api/CaseDocumentController.php
* Http/Controllers/Api/CaseWorkflowController.php
* Models/
* Policies/
* Services/

Services to prepare:

* CaseReferenceService
* ActivityLogService
* FileStorageService
* DeadlineService
* CaseWorkflowService

## Case Reference

Generate case references automatically.

Example format:

ADJ-2026-0001

Use a service so the format can change later.

## Seed Data

Create seeders for:

* roles
* permissions
* default Super Admin
* default Admin user
* sample client company
* sample case
* sample workflow stages

Default local credentials:

Super Admin:
email: [superadmin@adjudication.local](mailto:superadmin@adjudication.local)
password: Admin@2026!

Admin:
email: [admin@adjudication.local](mailto:admin@adjudication.local)
password: Admin@2026!

Client:
email: [client@adjudication.local](mailto:client@adjudication.local)
password: Client@2026!

## Development Priorities

Do this in order:

1. Create project structure and Docker setup.
2. Create Laravel backend with auth, roles, database, seeders.
3. Create Next.js frontend with public site, login, layouts, light/dark mode.
4. Create admin dashboard.
5. Create client/company management.
6. Create cases CRUD.# Adjudication Services — Technical Design Specification & Build Prompt

You are building a new production-ready web application called **Adjudication Services**.

This is a **fresh codebase**. Do not copy SureSign code. However, use the lessons learned from SureSign: clean architecture, modular services, strong authorization, modern UI, document workflows, activity logs, and production-ready foundations.

The existing domain/brand is:

https://adjudicationservices.co.uk/

We are rebuilding the platform from scratch while preserving the business identity.

---

## 1. Product Vision

Build a modern UK construction adjudication platform for managing adjudication cases, parties, notices, submissions, evidence, documents, deadlines, decisions, and enforcement workflow.

This is not a generic CRM.
This is a **case-based legal/construction dispute resolution platform**.

The platform should support:

* Public marketing website
* Admin portal for Adjudication Services staff
* Client portal for construction companies/clients
* Case management
* Parties and representatives
* Adjudication workflow stages
* Deadline tracking
* Document and evidence management
* Activity/audit trail
* Future AI assistance
* Future SureSign integration

The primary entity is:

```txt
Case
```

Not project. Not contract. Everything revolves around adjudication cases.

---

## 2. Tech Stack

Use:

* Laravel 12 backend API
* PHP 8.3+
* MySQL 8
* Redis
* Laravel Sanctum
* Spatie Laravel Permission
* Next.js 15 frontend
* TypeScript
* Tailwind CSS
* TanStack React Query
* Zustand
* Axios
* Docker
* Nginx

The system is local-first for development, but must be production-ready in structure.

---

## 3. Local Docker Setup

Create a separate Docker environment from SureSign.

Suggested ports:

```txt
Frontend: 3001
Backend: 8001
MySQL: 3308
Redis: 6380
Nginx: 8081
```

Project structure:

```txt
adjudication/
├── backend/
├── frontend/
├── docker/
│   └── nginx/
├── docs/
├── docker-compose.yml
├── README.md
├── CLAUDE.md
└── AGENTS.md
```

Docker services:

* backend
* frontend
* mysql
* redis
* nginx

Use persistent volumes for database and storage.

---

## 4. Roles

Implement these roles from the beginning.

### Super Admin

Platform owner/developer.

Can access everything:

* all companies
* all clients
* all cases
* all users
* all documents
* platform settings
* audit logs
* system settings
* future AI settings
* future billing settings

### Admin

Adjudication Services business user/staff.

Can:

* manage all client companies
* manage all cases
* create and edit cases
* manage parties
* manage documents
* manage evidence
* manage workflow stages
* manage deadlines
* view activity logs
* control client access

### Client

Client company user.

Can only:

* access their own company
* access their own cases
* view case timeline
* upload permitted documents/evidence
* view permitted documents
* see deadlines
* view decisions where allowed

Reserve future roles but do not fully implement yet:

* Adjudicator
* Solicitor
* Expert Witness
* Case Manager

---

## 5. Multi-Tenant Model

Build as multi-tenant-ready.

Core hierarchy:

```txt
Platform
└── Adjudication Services Company
    └── Client Companies
        └── Cases
            ├── Parties
            ├── Workflow
            ├── Deadlines
            ├── Documents
            ├── Evidence
            └── Activity
```

Use a `companies` table.

Company types:

```txt
service_provider
client
```

Adjudication Services is the `service_provider`.

Client companies are construction companies using the portal.

A case belongs to a client company but is managed by the service provider/admin team.

---

## 6. Main Database Tables

Create migrations for:

```txt
companies
users
cases
case_parties
case_workflow_items
case_documents
activity_logs
branding_settings
platform_settings
notifications
```

Use soft deletes where appropriate.

---

## 7. Suggested Case Fields

```txt
id
case_reference
client_company_id
managed_by_company_id
assigned_admin_id
title
description
dispute_type
contract_reference
contract_date
claimant_name
respondent_name
adjudicator_name
status
stage
notice_date
nomination_date
appointment_date
referral_date
response_due_date
reply_due_date
decision_due_date
decision_date
amount_in_dispute
currency
created_by
metadata
created_at
updated_at
deleted_at
```

Suggested statuses:

```txt
draft
open
active
awaiting_client
awaiting_response
decision_pending
decided
enforcement
closed
cancelled
```

---

## 8. Adjudication Workflow Stages

Use flexible workflow items, not hardcoded status only.

Default stages:

```txt
Pre-Adjudication
Notice of Adjudication
Nomination
Adjudicator Appointment
Referral
Jurisdiction Challenge
Response
Reply
Rejoinder
Surrejoinder
Decision
Payment Demand
Enforcement
Closed
```

Each workflow item should have:

```txt
case_id
stage_key
title
description
status
responsible_party
deadline_date
completed_at
completed_by
sort_order
notes
metadata
```

Suggested workflow statuses:

```txt
not_started
in_progress
waiting
completed
overdue
not_applicable
```

---

## 9. Documents and Evidence

Create `case_documents`.

Fields:

```txt
case_id
uploaded_by
title
description
category
document_type
visibility
original_filename
stored_filename
file_path
mime_type
file_size
version
metadata
created_at
updated_at
deleted_at
```

Document categories:

```txt
notice
nomination
referral
response
reply
rejoinder
surrejoinder
evidence
decision
enforcement
correspondence
general
```

Visibility:

```txt
admin_only
client_visible
shared
```

Downloads must be protected by backend authorization.

Do not expose raw storage paths.

---

## 10. Activity Logs

Track important events:

```txt
case.created
case.updated
case.status_changed
case.stage_completed
document.uploaded
document.deleted
deadline.updated
party.added
party.updated
user.invited
```

Activity log fields:

```txt
id
user_id
company_id
case_id
action
description
old_values
new_values
ip_address
user_agent
created_at
```

Show activity on case detail page.

---

## 11. Public Website

Create public routes:

```txt
/
 /services
/about
/pricing
/resources
/contact
/login
```

Design should be modern, premium, legal-SaaS style.

Homepage sections:

* Hero
* What we do
* Construction adjudication services
* How the adjudication process works
* Why choose Adjudication Services
* Case portal CTA
* Contact CTA

Do not make it look like an old legal website.

---

## 12. Portal Routes

### Admin

```txt
/admin
/admin/clients
/admin/clients/[id]
/admin/cases
/admin/cases/[id]
/admin/documents
/admin/users
/admin/settings
```

### Client Portal

```txt
/portal
/portal/cases
/portal/cases/[id]
/portal/documents
/portal/settings
```

---

## 13. Dashboard Requirements

Admin dashboard:

* active cases
* cases awaiting response
* decisions due soon
* recent cases
* upcoming deadlines
* recent activity

Client dashboard:

* active cases
* required actions
* upcoming deadlines
* recent documents
* case progress

---

## 14. Case Detail Page

Admin case detail should include:

```txt
Overview
Parties
Workflow Timeline
Deadlines
Documents
Evidence
Activity
Notes
Decision
Enforcement
```

Client case detail should include:

```txt
Overview
Workflow Timeline
Documents visible to client
Deadlines
Required actions
Decision if visible
```

Admin can edit and control.
Client is restricted.

---

## 15. API Endpoints

Use clean REST API.

Auth:

```txt
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

Admin:

```txt
GET    /api/admin/dashboard
GET    /api/admin/clients
POST   /api/admin/clients
GET    /api/admin/clients/{client}
PUT    /api/admin/clients/{client}
DELETE /api/admin/clients/{client}

GET    /api/admin/cases
POST   /api/admin/cases
GET    /api/admin/cases/{case}
PUT    /api/admin/cases/{case}
DELETE /api/admin/cases/{case}
```

Portal:

```txt
GET /api/portal/dashboard
GET /api/portal/cases
GET /api/portal/cases/{case}
```

Workflow:

```txt
GET  /api/cases/{case}/workflow
POST /api/cases/{case}/workflow
PUT  /api/case-workflow-items/{item}
```

Documents:

```txt
GET    /api/cases/{case}/documents
POST   /api/cases/{case}/documents
GET    /api/documents/{document}/download
DELETE /api/documents/{document}
```

---

## 16. Security Requirements

Very important:

* Client users must never access other clients’ cases.
* Admin users can access all client cases.
* Super Admin can access everything.
* Use Laravel Policies.
* Do not rely on frontend role checks.
* Validate requests with Form Requests.
* Use protected document downloads.
* Use soft deletes for important data.
* Log important actions.
* Do not expose private file paths.
* Keep API keys out of frontend.
* Prepare for production environment separation.

---

## 17. UI Design System

Use a black/white monochrome design with light and dark mode.

Style direction:

* modern
* premium
* clean
* elegant
* visually appealing
* not boring
* legal SaaS, not old legal website

Inspiration:

* Linear
* Stripe Dashboard
* Vercel
* Clerk
* Notion
* Raycast

Use:

* Inter font
* 8px spacing system
* soft borders
* rounded cards
* subtle shadows
* good empty states
* loading skeletons
* modern tables
* timeline UI
* clean status badges

Light mode:

```txt
background: #FAFAFA
surface: #FFFFFF
border: #E4E4E7
text: #09090B
muted: #71717A
```

Dark mode:

```txt
background: #09090B
surface: #111827
panel: #18181B
border: #27272A
text: #FAFAFA
muted: #A1A1AA
```

Use one subtle accent color only if needed.

---

## 18. Frontend Structure

```txt
frontend/src/
├── app/
│   ├── login/
│   ├── admin/
│   ├── portal/
│   ├── services/
│   ├── about/
│   ├── pricing/
│   ├── resources/
│   └── contact/
├── components/
│   ├── layout/
│   ├── ui/
│   ├── dashboard/
│   ├── cases/
│   ├── documents/
│   └── workflow/
├── lib/
│   ├── api.ts
│   └── utils.ts
├── store/
│   └── authStore.ts
└── types/
```

Reusable components:

```txt
Sidebar
Topbar
Breadcrumb
StatCard
DataTable
StatusBadge
CaseProgress
Timeline
ActivityFeed
DocumentUpload
DocumentList
Modal
Drawer
Button
Card
Input
Select
EmptyState
LoadingSkeleton
```

---

## 19. Backend Structure

```txt
backend/app/
├── Http/
│   ├── Controllers/Api/
│   │   ├── AuthController.php
│   │   ├── Admin/
│   │   ├── Portal/
│   │   ├── CaseDocumentController.php
│   │   └── CaseWorkflowController.php
│   ├── Requests/
│   └── Resources/
├── Models/
├── Policies/
├── Services/
└── Support/
```

Services:

```txt
CaseReferenceService
ActivityLogService
FileStorageService
CaseWorkflowService
DeadlineService
```

Do not create giant controllers.
Business logic belongs in services.

---

## 20. Case Reference Service

Generate references like:

```txt
ADJ-2026-0001
ADJ-2026-0002
```

Use a service so format can be changed later.

---

## 21. Seed Data

Create seeders for:

* roles
* permissions
* default service provider company
* default Super Admin
* default Admin
* sample Client Company
* sample Client User
* sample Case
* default workflow stages

Credentials:

```txt
Super Admin
email: superadmin@adjudication.local
password: Admin@2026!

Admin
email: admin@adjudication.local
password: Admin@2026!

Client
email: client@adjudication.local
password: Client@2026!
```

---

## 22. Future AI Roadmap

Do not implement AI yet.

But prepare architecture for future:

* AI case summary
* AI chronology
* AI evidence analysis
* AI draft notice
* AI referral review
* AI missing document detection
* AI deadline risk warnings

Do not hardcode anything that would block future AI features.

---

## 23. Future SureSign Integration

Do not implement yet.

But prepare for future integration where SureSign can create an adjudication case and send:

* project details
* contract details
* payment applications
* payment notices
* pay less notices
* variations
* RFIs
* documents
* AI contract summary

Integration should eventually be via REST API.

Laravel version differences do not matter because integration will happen through API contracts.

---

## 24. Development Rules

Follow these rules strictly:

* Do not overcomplicate MVP.
* Build clean foundations.
* Use Laravel policies.
* Use Form Requests.
* Use services for business logic.
* Use TypeScript properly.
* Use consistent API responses.
* Keep Admin and Client portal separate.
* Keep public website separate from portal UI.
* Do not mix this codebase with SureSign.
* Local-first, production-ready architecture.
* Avoid boring admin UI.
* Use activity logs from the beginning.
* Never trust frontend-only authorization.
* Write README setup instructions.
* Keep code modular and maintainable.

---

## 25. First Implementation Target

Implement the foundation first:

1. Docker setup
2. Laravel backend
3. Next.js frontend
4. Authentication
5. Roles and permissions
6. Seeded users
7. Public website shell
8. Login page
9. Admin layout
10. Client portal layout
11. Admin dashboard
12. Client dashboard
13. Companies/clients foundation
14. Cases CRUD foundation
15. Case detail page with workflow timeline
16. Document upload foundation
17. Activity log foundation

The output should be a real working local application with clean architecture, not a throwaway prototype.

Before implementing, review this specification and produce a short implementation plan. Then start building.

7. Create case detail page with workflow timeline.
8. Create client portal restricted case view.
9. Create document upload/download.
10. Add activity logs.
11. Polish UI.

## Important Development Rules

* Do not overcomplicate the MVP.
* Keep it modular.
* Build production-ready foundations.
* Local development first, production-ready architecture.
* Do not mix this with SureSign codebase.
* Do not add AI yet, but prepare the architecture for future AI.
* Do not add billing yet, but keep future billing in mind.
* Use policies and backend authorization from the beginning.
* Keep UI modern and visually appealing.
* Avoid boring admin templates.
* Preserve clean separation between Admin and Client portal.
* Use TypeScript types properly.
* Use Laravel Form Requests for validation.
* Use API Resources where useful.
* Use consistent JSON responses.
* Add README setup instructions.

## First Deliverable

Before coding too much business logic, produce:

1. Final proposed folder structure
2. Docker compose setup
3. Backend setup commands
4. Frontend setup commands
5. Initial database schema/migrations
6. Role/permission plan
7. Initial public site + login + admin/client layout
8. Seeded users
9. Working local app

The goal is to have something I can run locally and show to my boss quickly, while still keeping the architecture clean enough to grow into a real production platform.
