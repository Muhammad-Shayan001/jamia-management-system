# Jamia Management App — Master Development Prompt

## Mission

Transform the existing `D:\Projects\School\jamia-management-app` repository into a secure, reliable, production-ready SaaS platform for Jamias, Madaris, and Islamic educational institutions. Audit and improve the existing application; do not replace it wholesale or remove working functionality.

Act as a senior software architect and full-stack engineer. Implement, integrate, test, and document working software. Do not stop at an audit, proposal, static dashboard, UI mockup, or isolated CRUD screens.

Use mature school-management products such as Skolic only as functional benchmarks. Adapt capabilities to Jamia workflows; do not copy proprietary designs or content.

## 1. Audit before implementation

Read repository instructions and inspect the actual framework versions, architecture, routes, components, APIs, server actions, database schema, migrations, authentication, authorization, integrations, tests, and current worktree changes. Identify what works, what is partial, missing, broken, or unsafe. Preserve existing behavior and data; never overwrite unrelated user changes.

Read the installed framework's relevant documentation before making framework-specific changes. Use evidence from the current code and tests rather than relying on old status reports. After auditing, continue with implementation in small, working phases.

## 2. Engineering standards

- Preserve the existing architecture and conventions unless a verified technical issue requires a change.
- Use the existing Next.js/React, TypeScript, Supabase, and PostgreSQL stack where appropriate.
- Prefer precise, small changes and reuse existing helpers and components.
- Keep the application buildable throughout implementation.
- Complete connected user workflows, not just frontend screens.
- Persist real data; do not use mock data as production behavior.
- Do not add nonfunctional buttons, placeholder success messages, or silent fallbacks.
- Validate inputs and permissions on the server. Report errors clearly.
- Do not add unnecessary dependencies or leave essential TODOs.
- Add focused tests for changed behavior and run the relevant checks.
- Never claim functionality or security is complete without verification.
- If an external service requires credentials, implement it safely, document configuration, and continue with work that does not require those credentials.

## 3. Multi-tenant SaaS and access control

Support independent organizations, each with its own profile, campuses, users, academic records, finances, documents, settings, and reports. Support multiple campuses per organization and use this hierarchy:

**Platform Super Admin → Organization → Campus → Departments/classes/sections → Staff, teachers, and students**

Enforce organization and campus isolation on the server and in PostgreSQL Row Level Security (RLS). Never rely on frontend checks. Derive roles, organization membership, and campus access from authenticated, trusted records; do not trust browser-submitted tenant IDs or roles. Apply least privilege and retain records when an institution, student, or staff member becomes inactive or transfers.

### Roles

- **Platform Super Admin:** Manage organizations, subscriptions, packages, payment verification, platform settings, announcements, support, and platform audit activity.
- **Institution Owner / Nazim:** Manage only their organization, including campuses, staff, students, academics, finance, and settings; access permitted consolidated reports.
- **Campus Administrator / Principal:** Manage assigned campus data and operations only, unless explicitly granted more access.
- **Teacher / Mudarris:** Access assigned classes, students, subjects/Kutub, attendance, assessments, assignments, and leave workflows.
- **Student / Talib-e-Ilm:** View their own profile, schedule, attendance, fee information, results, assignments, documents, and notifications.
- **Optional roles:** Accountant, receptionist, examination controller, librarian, hostel warden, parent/guardian, and institution-defined custom roles.

Provide configurable permissions. Students cannot modify protected academic, admission, or financial data. Teachers cannot access unassigned classes. Institution users cannot access platform Super Admin controls.

## 4. Institution registration and subscriptions

Allow an institution owner to register independently. Collect institution name/type, owner name, email, phone, country, city, address, and credentials. Verify email and use secure account activation/password setup links; never email plaintext passwords.

Super Admins can create and manage subscription packages with configurable prices and terms (monthly, quarterly, yearly, custom), student/campus/staff/storage limits, and enabled modules. Store configuration in the database, not hardcoded constants. Enforce limits and feature access on the backend, with clear upgrade guidance.

Support subscription states: Pending Registration, Pending Payment, Payment Under Review, Payment Rejected, Active, Expired, Suspended, and Cancelled. Expiry must not delete organization data; provide appropriate restricted/read-only access and renewal.

Support manual payment methods configured by Super Admin, including bank transfer and locally available services. Show account and payment instructions. Let registrants submit amount, method, transaction reference, payment date, and receipt. Validate upload type/size and store it securely. Super Admins can review and preview submissions, approve or reject with remarks, request more information, and trigger notifications. Approval activates the organization, package features, and subscription dates. Rejection allows corrected resubmission.

Support configurable SMTP email for verification, payment and subscription updates, renewal reminders, invitations, and password recovery. Do not report email or messaging delivery as successful unless actually configured and recorded.

## 5. Academic management for Jamias

Support institution-configurable academic sessions/years, departments, Darajat, classes, sections, groups, subjects, Kutub, teachers, and student batches. Do not hardcode a single curriculum. Support configurable Dars-e-Nizami levels from foundational levels through Dawra-e-Hadith.

Manage books/subjects with author, teacher, campus/class, session, syllabus, marks distribution, and course completion. Allow admins to build syllabus topics/chapters, define exam coverage, assign syllabi, and track progress. Teachers may update progress only for assigned classes.

## 6. Admissions, students, teachers, and staff

Support online and manual admission, review/approval, unique admission and GR numbers, photos, guardian/contact details, prior education, documents, campus/class/session placement, admission history, and student status. Support Active, Pending, Graduated, Transferred, Suspended, and Withdrawn. Provide authorized promotion and transfer workflows while preserving history.

Provide student profiles and validated CSV/Excel import with row-level error reports. Students cannot edit protected admission, enrollment, or financial records.

Manage teachers and staff, employee IDs, contact and profile data, qualifications, experience, joining dates, assigned campus/classes/Kutub, employment status, attendance, leave, documents, activity history, and payroll where enabled.

## 7. Attendance

Support class-wise daily/monthly student attendance, staff attendance, reports, and absence alerts. Include manual marking and secure QR attendance. On the server, validate student identity, tenant, campus, active enrollment, eligibility, and duplicate status. Prevent forged and cross-campus records and audit changes.

Fee clearance may restrict QR attendance only when enabled as an institutional policy; authorized staff must be able to manage exceptions.

## 8. Finance

Support fee categories and structures for admission, monthly, annual, examination, hostel, transport, and custom fees; student-specific discounts, scholarships, concessions, fines, partial payments, due dates, outstanding balances, and payment history.

Generate printable/downloadable vouchers with institution branding, student/GR/class/campus details, voucher number, billing period, fee breakdown, previous balance, discount, fine, total, status, due date, and payment instructions. Permit institution-level template customization.

Support cash and configurable non-cash payments, references, receipt uploads, and verification. Prevent duplicate or unauthorized financial transactions.

Support categorized expenses, approvals, receipts, date/campus filters, and reports. Financial dashboards must use real, correctly scoped records and distinguish received collections, outstanding fees, expenses, and net cash position. Never count unpaid fees as collected funds.

## 9. Examinations, results, and learning

Support examinations and tests, subject/book-based marks, oral/written and optional practical assessments, verification, approval, configurable grading, positions where appropriate, remarks, and performance history. Restrict marks entry to authorized teachers and assignments.

Generate printable/downloadable result cards with institution, student, class/session, exam, subject marks, totals, percentage, grade, position, and authorized remarks. Only publish approved results to authorized portals.

Provide assignments and learning materials. Teachers can publish instructions/resources, set deadlines, review submissions, grade work, and provide feedback. Students can access their assignments, submit files, and view released feedback and grades.

## 10. Timetables and optional modules

Provide campus, class, teacher, and examination timetables, periods, and breaks. Prevent teacher/classroom conflicts.

Implement optional modules, controlled by subscription features and server-side permissions:

- **Hostel and mess:** Buildings, rooms, beds, allocation, occupancy, fees, attendance, complaints, leave, meal schedules, and expenses.
- **Library:** Inventory, categories, authors, availability, issue/return, fines, and borrowing history.
- **Leave:** Student/staff requests, approval/rejection, remarks, history, and reports.
- **Discipline:** Restricted incident records, warnings, actions, and history.
- **Documents/certificates:** Secure student/staff documents; transfer, character, enrollment, and academic certificates; configurable print templates.

## 11. Communication and reporting

Provide institution/campus/class-scoped announcements and notifications for fees, attendance, exams, results, assignments, leave, and subscriptions. Support in-app notifications and configured email. Integrate WhatsApp/SMS only when a supported provider is configured; accurately report channel availability and delivery state.

Provide tenant-scoped academic, attendance, staff, financial, leave, hostel, and library reports. Filter by date, session, campus, class, student, or teacher. Provide PDF and CSV/Excel exports where supported, based on correct database queries.

## 12. UI, accessibility, and languages

Create a consistent, professional, responsive SaaS interface with role-appropriate navigation, tables, search, filters, pagination, loading/empty/error states, validation, confirmations, and clear feedback. Avoid fake statistics, placeholder production pages, dead controls, excessive decoration, and overloaded dashboards.

Support English and Urdu, including correct RTL direction, typography, navigation, forms, tables, and printable documents. Language preferences should be configurable.

## 13. Database and security

Use the existing Supabase/PostgreSQL database where appropriate. Audit before changing schema; reuse existing tables where possible rather than duplicating them. Every tenant-owned record must have a reliable organization reference and, where applicable, campus reference.

Use versioned migrations, foreign keys, unique/check constraints, indexes, safe deletion rules, and transaction-safe operations. Keep schema, code, and documentation synchronized. Never make undocumented production database changes.

Implement and verify:
- Supabase authentication, email verification, and password recovery.
- RLS for organization and campus isolation.
- Server-side authorization, validation, and safe input handling.
- Tenant-aware storage policies and secure file validation.
- Audit trails for sensitive administrative and financial actions.
- Appropriate rate limiting and session handling.
- Protection against privilege escalation and unauthorized role, payment, academic, or financial changes.

Never expose service-role keys, SMTP credentials, or other secrets in client code. Use environment variables and provide an example configuration without real credentials.

## 14. Workflow integration

Ensure connected workflows update related modules correctly:

1. Admission creates the student enrollment for the selected campus, class, and session.
2. Attendance updates student history and reports.
3. Verified payments update vouchers and balances.
4. Fee status affects QR attendance only when the institution enables that policy.
5. Approved results appear in authorized student portals.
6. Assignments notify their assigned students.
7. Package limits and modules are enforced on the backend.
8. Subscription expiry follows the configured policy without deleting records.
9. Owners see permitted consolidated data; campus staff see authorized campus data only.
10. Transfers and graduation preserve academic and financial history.

## 15. Testing and quality gates

Use the repository's existing lint, build, and test tooling. Add focused tests for changed behavior. Test:

- Registration, verification, login/logout, password reset, and protected routes.
- Package selection, payment submission/receipt validation, approval/rejection, activation, expiry, renewal, and suspension.
- RLS with at least two organizations and multiple roles.
- Campus isolation, student privacy, and teacher assignment restrictions.
- Admissions, enrollment, promotion, attendance, exams, marks, and publication.
- Vouchers, partial/full payments, discounts, balances, verification, expenses, and financial calculations.
- File access policies, notifications, and subscription limits.
- Navigation, forms, filters, responsive layouts, and Urdu RTL.

Fix implementation-caused failures. Report tests that could not be run and the reason. Do not claim security guarantees without concrete verification.

## 16. Delivery phases

Keep the application usable and deliver in increments:

1. Audit current app, data model, existing work, and risks.
2. Agree on tenant/permission/database design; implement migrations and RLS.
3. Implement authentication, institution registration, packages, payments, email, and subscription enforcement.
4. Complete Super Admin, owner, campus admin, teacher, and student portals.
5. Complete academic structure, admissions, students, and staff.
6. Complete attendance and finance.
7. Complete examinations, results, assignments, and timetables.
8. Add optional hostel, mess, library, leave, discipline, documents, and certificates.
9. Complete reports, exports, responsive UI, and English/Urdu RTL.
10. Run tests, security checks, and deployment-readiness validation.

Prioritize secure core workflows and test every implemented phase. Do not mark the entire product complete when only some phases are done.

## 17. Final handoff

Provide:
- Implemented features and verified workflows.
- Migrations and RLS policies added or changed.
- Required environment variables and safe configuration instructions.
- Super Admin setup instructions.
- Institution registration, payment approval, campus, staff, and student operating instructions.
- Test commands and results.
- Deployment instructions compatible with the existing architecture.
- Known limitations, external credentials required, and unfinished work.

The product is complete only when implemented essential workflows persist real data, enforce server-side permissions and tenant isolation, work across connected modules, and pass their relevant tests. If an external dependency or decision blocks a feature, explain the exact limitation and implement the safest useful behavior that can be completed without it.
