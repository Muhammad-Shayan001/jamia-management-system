# Jamia Management System - Implementation Roadmap
**Created: September 26, 2026**
**Status: ~40% Complete**

## Current Execution Tracker — November 27, 2026

This tracker supersedes the historical completion estimates and checkboxes below until each item has been verified against the current code and tests. Existing worktree edits were present before this execution and are being preserved. Do not treat the old 40%/55-60% estimates as verified current status.

### Prompt and baseline

- [x] Generate and save the detailed implementation prompt in [`MASTER_DEVELOPMENT_PROMPT.md`](./MASTER_DEVELOPMENT_PROMPT.md).
- [x] Record the pre-existing worktree changes and preserve them.
- [x] Run baseline and post-change TypeScript/build checks; the current production build and TypeScript check pass.
- [x] Restore explicit types for the academic/marks data paths and remove the academic page's service-role data reads.
- [x] Scope the teacher marks list to the teacher's assigned class/subject pairs; correct student lookup to use the class ID.
- [x] Add migration `021_exam_subject_marks_access.sql` for role- and assignment-aware exam-subject/marks policies.
- [x] Replace the campus manager's service-role reads with request-scoped reads and explicitly type its campus data.
- [x] Author migration `022_campus_management_rls.sql` to restrict campus creation and changes to institution admins and Super Admins.
- [x] Author migration `023_campus_memberships.sql` with tenant-checked membership records and access/management helper functions.
- [ ] Add an owner-facing campus membership assignment interface.
- [ ] Apply and test migrations 022–023 with admin, nazim, member, non-member, inactive-user, and cross-institution cases.
- [ ] Apply the campus access helpers to all campus-owned tables and verify related student, attendance, finance, and academic access.
- [ ] Complete a source, database, security, and test audit; identify verified functionality and blockers.
- [ ] Apply and verify migration 021 against a non-production Supabase database, including teacher, student, admin, and cross-tenant cases.
- [ ] Add automated regression tests for assigned-subject visibility and marks write authorization.

### Authentication role-authority hardening

- [x] Remove email-based Super Admin promotion and require an active `profiles` role for Super Admin actions and portal access.
- [x] Fail closed for missing, inactive, or unknown profiles; route roles without an implemented portal to pending access instead of another role's portal.
- [x] Add centralized role routing and tests for role validation, portal boundaries, and safe redirects.
- [x] Add `proxy.ts` using the current Next.js Proxy convention and make the auth callback reject external/unsafe destinations.
- [x] Stop writing authorization roles into Auth user metadata in signup and bulk-import flows.
- [x] Author migration `024_trusted_role_authority.sql` to restore database-backed role helpers, protect profile privilege fields, and enforce a single Super Admin.
- [ ] Apply and test migration 024 against a non-production Supabase database, including self-escalation, inactive-user, admin privilege, and cross-institution cases.
- [ ] Confirm or securely bootstrap an active Super Admin profile in the target database; email configuration is for notification only and grants no access.
- [ ] Finish role-specific portal coverage, including the Parent portal, and verify all server actions, API routes, and database policies independently.

### Current validation and known blockers

- `npm run build`: passes with the current authentication and routing changes; Next.js reports the `proxy` entrypoint as expected.
- `npx tsc --noEmit --pretty false`: passes.
- `npx vitest run lib/auth/role-routing.test.ts lib/auth/session-errors.test.ts`: passes (7 tests).
- Focused ESLint on the new role-routing, Proxy, and auth-callback files: passes. A broader lint run over modified legacy action/page files still reports lint errors and warnings, primarily `no-explicit-any`.
- Invalid/expired Supabase sessions now clear only the current local session and redirect protected requests to login; genuine auth-service errors remain 503 with structured diagnostics. Logout also uses local scope so it does not revoke sessions on other devices.
- The last recorded repository-wide `npm run lint` baseline was 371 errors and 138 warnings; a full lint run was not repeated for this iteration.
- The database was not contacted and no migration was applied. Migrations 021–024 are authored but their SQL/RLS behavior has not been exercised against PostgreSQL.
- The runtime error is PostgreSQL `42P17` (`infinite recursion detected in policy for relation "profiles"`). Migration 005 created a legacy Super Admin policy that queries `profiles` from a `profiles` policy; migration 024 drops that policy and now explicitly assigns profile-check helper functions to `postgres` so their RLS lookups do not recurse. The affected database must have migration 024 applied; it was not accessible from this workspace, so live verification is still pending.
- `npm run dev` does not apply Supabase migrations. Migration 024 is present locally but untracked in Git. Check the target project's migration history: apply 024 if it is pending; if it is already recorded as applied, ship a new forward migration instead of expecting edits to 024 to rerun. No Supabase CLI or `psql` executable is available here to apply or verify it.
- Migration 022 tightens campus CRUD and migration 023 establishes membership records/helpers; there is no owner-facing assignment UI yet, and related student, attendance, finance, and academic records are not fully campus-isolated.
- Migration 024 and the new role-authority behavior are not production-ready until database execution and cross-role/cross-tenant tests pass. A database with no active Super Admin profile requires a trusted administrative bootstrap before the Super Admin portal can be used.

### Product implementation phases

- [ ] Phase 1 — Tenant foundation, authentication, permissions, migrations, and RLS.
- [ ] Phase 2 — Institution registration, subscription packages, manual payments, notifications, and enforcement.
- [ ] Phase 3 — Super Admin, institution owner, campus admin, teacher, and student portals.
- [ ] Phase 4 — Academic structure, admissions, student/staff records, and enrollment workflows.
- [ ] Phase 5 — Attendance, fees, payments, expenses, and financial reports.
- [ ] Phase 6 — Examinations, marks, results, assignments, LMS, and timetables.
- [ ] Phase 7 — Hostel/mess, library, leave, discipline, documents, and certificates.
- [ ] Phase 8 — Notifications, reporting/exports, English/Urdu RTL, accessibility, and responsive polish.
- [ ] Phase 9 — Security verification, regression/E2E testing, performance checks, and deployment documentation.

### Completion evidence policy

Mark an implementation item complete only after the behavior exists in the code, its required database/API integration is present, and the relevant validation has passed. If a capability depends on unavailable production credentials or services, mark it blocked or partially complete and record the exact limitation rather than claiming success. Update this tracker and `IMPLEMENTATION_STATUS.md` as each phase is verified.

---

## 🎯 CRITICAL PRIORITIES - PHASE 1 (Next 7-10 Days)

These are the **absolute essentials** needed for basic operational use of the system.

### Day 1-2: Core Database & Infrastructure ✅ IN PROGRESS
- [x] Complete database migration (020_complete_schema_extensions.sql)
- [ ] Apply migration to production database
- [ ] Verify all RLS policies working
- [ ] Test tenant isolation
- [ ] Verify indexes for performance

### Day 3-4: Examination & Marks System
- [x] Exam management UI (admin) ✅ DONE
- [x] Marks entry UI (teacher) ✅ DONE
- [ ] Exam subjects assignment
- [ ] Teacher-subject authorization
- [ ] Bulk marks import (CSV)
- [ ] Marks validation
- [ ] Audit trail for marks changes

### Day 5-6: Results System
- [ ] Automatic result calculation from marks
- [ ] Result card generation (PDF)
- [ ] Result publication workflow
- [ ] Student result view
- [ ] Class result view
- [ ] Result reports (class-wise, subject-wise)
- [ ] Result security (published results immutable)

### Day 7-8: Fee Management - Part 1
- [ ] Fee structure creation UI
- [ ] Student fee assignment
- [ ] Fee voucher generation (professional PDF)
- [ ] Fee voucher download (student portal)
- [ ] Monthly fee voucher automation

### Day 9-10: Fee Management - Part 2
- [ ] Payment recording (accountant)
- [ ] Receipt generation (PDF)
- [ ] Outstanding fee reports
- [ ] Fee collection reports
- [ ] Discount/scholarship management

**Phase 1 Success Criteria:**
- ✅ Admins can create exams
- ✅ Teachers can enter marks
- ✅ Results auto-calculate and display
- ✅ Students can view their results
- ✅ Fee vouchers generated monthly
- ✅ Payments recorded properly

---

## 🚀 HIGH PRIORITY - PHASE 2 (Next 10-14 Days)

### Week 3: Assignment & LMS System
- [ ] Assignment creation (teachers)
- [ ] Assignment listing (students)
- [ ] File upload for submissions
- [ ] Assignment grading
- [ ] Feedback system
- [ ] Late submission tracking
- [ ] Study materials upload (PDF, videos)
- [ ] Course/lesson organization

### Week 4: Notification System
- [ ] Notifications table ✅ (already in migration)
- [ ] Notification service (server-side)
- [ ] Notification triggers:
  - New assignment
  - Fee due/paid
  - Attendance warning
  - Exam announcement
  - Result published
  - Leave decision
  - General announcements
- [ ] Notification center UI
- [ ] Unread badge counts
- [ ] Mark as read functionality
- [ ] Delete notifications

### Week 4-5: Student Portal Completion
- [ ] Complete dashboard (real data)
- [ ] Assignment submissions
- [ ] Results history
- [ ] Fee vouchers download
- [ ] Attendance view (detailed)
- [ ] Timetable view
- [ ] Announcements
- [ ] Leave request form

**Phase 2 Success Criteria:**
- ✅ Teachers assign and grade assignments
- ✅ Students submit assignments
- ✅ Notifications working for key events
- ✅ Student portal fully functional
- ✅ Students can download fee vouchers

---

## 📊 MEDIUM PRIORITY - PHASE 3 (Next 14-21 Days)

### Week 6: Reporting System
- [ ] Student reports:
  - Total/active/withdrawn
  - Campus-wise breakdown
  - Class-wise breakdown
  - Gender/age demographics
- [ ] Attendance reports:
  - Daily attendance (all classes)
  - Monthly attendance summary
  - Student attendance percentage
  - Low attendance alerts
  - Class-wise attendance
- [ ] Academic reports:
  - Class performance (exam-wise)
  - Subject performance
  - Student academic history
  - Top performers
- [ ] Financial reports:
  - Daily collection
  - Monthly collection
  - Outstanding fees (student-wise)
  - Payment method breakdown
  - Discount summary
- [ ] Export to PDF/Excel

### Week 7: Leave & Discipline Management
- [ ] Leave request form (students/teachers)
- [ ] Leave approval workflow (admin)
- [ ] Leave balance tracking
- [ ] Leave calendar view
- [ ] Discipline records (admin only)
- [ ] Incident recording
- [ ] Actions/warnings tracking
- [ ] Follow-up system
- [ ] Access control (highly restricted)

### Week 7-8: Document & Certificate System
- [ ] Document upload (students/teachers)
- [ ] Document categories
- [ ] Secure file storage
- [ ] Access control per document
- [ ] Document verification
- [ ] Certificate templates (configurable)
- [ ] Certificate generation
- [ ] Certificate number generation
- [ ] QR code for verification
- [ ] Certificate request workflow

**Phase 3 Success Criteria:**
- ✅ Comprehensive reports available
- ✅ Export to PDF/Excel working
- ✅ Leave system operational
- ✅ Document upload/download secure
- ✅ Certificates generated professionally

---

## 🎨 POLISH & ENHANCEMENT - PHASE 4 (Next 21-30 Days)

### Week 9: Hostel & Mess Management
- [ ] Hostel structure (buildings, rooms, beds)
- [ ] Room allocation
- [ ] Student hostel admission
- [ ] Bed assignment
- [ ] Room transfer
- [ ] Checkout process
- [ ] Hostel fee integration
- [ ] Vacancy tracking
- [ ] Mess facility creation
- [ ] Mess enrollment
- [ ] Mess charges
- [ ] Meal tracking (basic)

### Week 10: Urdu/RTL Support 🌐
- [ ] Complete Urdu translations (all UI strings)
- [ ] RTL layout for all pages
- [ ] RTL-aware tables
- [ ] RTL-aware forms
- [ ] RTL-aware navigation
- [ ] Bidirectional text support
- [ ] Urdu typography
- [ ] Language switcher (visible on all pages)
- [ ] Test all features in both languages

### Week 11: UI/UX Polish
- [ ] Consistent design system
- [ ] Loading states (all async operations)
- [ ] Empty states (all lists/tables)
- [ ] Error states (helpful messages)
- [ ] Skeleton loading
- [ ] Toast notifications (all actions)
- [ ] Confirmation dialogs (all destructive actions)
- [ ] Form validation messages
- [ ] Consistent buttons/inputs
- [ ] Consistent spacing/typography
- [ ] Dark mode refinement
- [ ] Mobile responsiveness:
  - Mobile-optimized tables (responsive)
  - Mobile navigation
  - Touch-friendly UI
  - Forms on mobile

### Week 12: Advanced Features
- [ ] Search & Filtering:
  - Global search
  - Advanced filters (all modules)
  - Server-side pagination
  - Search by multiple criteria
- [ ] Import/Export:
  - CSV import (students, teachers, fees)
  - Data validation
  - Error reporting
  - Preview before import
  - Export to CSV/Excel
- [ ] Audit improvements:
  - Comprehensive audit logging
  - Audit viewer UI
  - Filter by user/action/date
  - Export audit logs

**Phase 4 Success Criteria:**
- ✅ Hostel system operational
- ✅ Complete Urdu support
- ✅ Professional, polished UI
- ✅ Mobile-friendly
- ✅ Fast and responsive

---

## 🏢 PLATFORM FEATURES - PHASE 5 (Next 30-45 Days)

### Week 13-14: Subscription & Multi-Tenant SaaS
- [ ] Subscription plans management (Super Admin)
- [ ] Create/edit/delete plans
- [ ] Feature flags per plan
- [ ] Institution limits (students, teachers, campuses)
- [ ] Subscription assignment
- [ ] Subscription status tracking
- [ ] Expiration enforcement
- [ ] Trial period handling
- [ ] Upgrade/downgrade workflows
- [ ] Billing history
- [ ] Usage tracking

### Week 15: Permissions & RBAC Enhancement
- [ ] Granular permissions table ✅ (already in migration)
- [ ] Permission assignment UI
- [ ] Role-permission management
- [ ] Custom role creation
- [ ] Permission checks (server-side)
- [ ] Permission inheritance
- [ ] Permission testing

### Week 16: Guardian Portal
- [ ] Guardian login
- [ ] Link guardian to student(s)
- [ ] View child information
- [ ] View attendance
- [ ] View results
- [ ] View fees
- [ ] View assignments
- [ ] View announcements
- [ ] Message teachers
- [ ] Guardian notifications

### Week 17: Communication System
- [ ] Email templates (configurable)
- [ ] WhatsApp integration (architecture)
- [ ] SMS integration (architecture)
- [ ] Bulk messaging
- [ ] Message scheduling
- [ ] Message templates
- [ ] Communication logs
- [ ] Delivery status tracking

**Phase 5 Success Criteria:**
- ✅ Multi-tenant SaaS ready
- ✅ Subscription system working
- ✅ Granular permissions
- ✅ Guardian portal functional
- ✅ Communication integrations ready

---

## 🔒 SECURITY & TESTING - PHASE 6 (Ongoing + Final 2 Weeks)

### Security Hardening
- [ ] Comprehensive audit logging
- [ ] Soft delete for critical data
- [ ] Input sanitization (all forms)
- [ ] XSS prevention audit
- [ ] CSRF protection
- [ ] SQL injection prevention (verify RLS)
- [ ] File upload security
- [ ] API rate limiting
- [ ] Secret rotation plan
- [ ] Security testing
- [ ] Penetration testing (basic)

### Testing
- [ ] Unit tests (critical functions)
- [ ] Integration tests:
  - Authentication flow
  - Role switching
  - Tenant isolation
  - Attendance QR validation
  - Results calculation
  - Fee calculation
  - Permission checks
- [ ] E2E tests (Playwright):
  - Login/logout
  - Student registration
  - Teacher marks entry
  - Admin exam creation
  - Fee voucher generation
- [ ] Load testing (basic)
- [ ] Cross-browser testing
- [ ] Mobile testing

### Performance Optimization
- [ ] Query optimization
- [ ] Database indexes (verify all)
- [ ] Caching strategy
- [ ] Image optimization
- [ ] Code splitting
- [ ] Lazy loading
- [ ] Bundle size optimization
- [ ] Lighthouse audit (>90 score)

---

## 📚 DOCUMENTATION - PHASE 7 (Final Week)

### Technical Documentation
- [ ] Architecture overview
- [ ] Database schema documentation
- [ ] API documentation (if applicable)
- [ ] RLS policies documentation
- [ ] Setup instructions (detailed)
- [ ] Environment variables guide
- [ ] Deployment guide (Vercel + Supabase)
- [ ] Backup/recovery procedures
- [ ] Migration guide
- [ ] Development guide

### User Documentation
- [ ] Admin manual
- [ ] Teacher manual
- [ ] Student manual
- [ ] Guardian manual
- [ ] Super Admin manual
- [ ] FAQ
- [ ] Troubleshooting guide
- [ ] Video tutorials (optional)

---

## 📅 REALISTIC TIMELINE SUMMARY

| Phase | Duration | Focus | Status |
|-------|----------|-------|--------|
| Phase 1 | 10 days | Core Academic (Exams, Results, Fees) | 40% ✅ |
| Phase 2 | 14 days | Assignments, Notifications, Student Portal | 0% 🔄 |
| Phase 3 | 21 days | Reports, Leave, Documents, Certificates | 0% ⏳ |
| Phase 4 | 30 days | Hostel, Urdu, UI Polish, Mobile | 0% ⏳ |
| Phase 5 | 45 days | SaaS, Permissions, Guardian, Communication | 0% ⏳ |
| Phase 6 | Ongoing | Security, Testing, Performance | 10% ⏳ |
| Phase 7 | 7 days | Documentation | 0% ⏳ |

**Total Estimated Time:** 12-14 weeks (3-3.5 months) for complete professional system

**Current Status:** ~40% complete (Week 1 of Phase 1)

---

## 🎯 IMMEDIATE NEXT STEPS (TODAY)

1. ✅ Apply migration 020 to database
2. ✅ Test exam creation UI
3. ✅ Test marks entry UI
4. 🔄 Build result calculation system
5. 🔄 Build result display (student/admin)
6. 🔄 Build result card PDF generation
7. 🔄 Build fee structure UI
8. 🔄 Build fee voucher generation

---

## ⚠️ KNOWN LIMITATIONS & TRADE-OFFS

1. **Teacher-Subject Assignment**: Not yet implemented - teachers can see all exam subjects (temporary)
2. **Class-Section Relationship**: Basic implementation - needs refinement
3. **Student Promotion**: Not automated - manual process required
4. **Email/WhatsApp**: Integration architecture in place but not connected to real providers
5. **Advanced Analytics**: Basic reports only - no ML/AI insights
6. **Multi-Language**: Only Urdu + English - no Arabic/other languages
7. **Offline Mode**: Not supported - requires internet connection
8. **Mobile Apps**: Web-only - no native iOS/Android apps

---

## 💡 RECOMMENDATIONS

### For Fastest MVP (Minimum Viable Product)
Focus on **Phase 1 only** (10 days):
- Exams, Marks, Results, Fees
- This gives you a usable academic system

### For Production-Ready System
Complete **Phases 1-4** (75 days / ~2.5 months):
- All core features
- Professional UI
- Urdu support
- Reports
- This is suitable for actual Jamia deployment

### For Commercial SaaS Product
Complete **All Phases** (90-100 days / 3-3.5 months):
- Multi-tenant ready
- Subscription system
- Guardian portal
- Full feature set
- Professional polish
- Ready for market

---

## 🔄 AGILE APPROACH

### Sprint Structure (2-week sprints)
- **Sprint 1**: Exams + Marks (Phase 1 part)
- **Sprint 2**: Results + Fees (Phase 1 complete)
- **Sprint 3**: Assignments + Notifications (Phase 2 part)
- **Sprint 4**: Student Portal + LMS (Phase 2 complete)
- **Sprint 5**: Reports (Phase 3 part)
- **Sprint 6**: Leave + Documents (Phase 3 complete)
- **Sprint 7**: Hostel + Mess (Phase 4 part)
- **Sprint 8**: Urdu + UI Polish (Phase 4 complete)
- **Sprint 9**: Subscriptions + Permissions (Phase 5 part)
- **Sprint 10**: Guardian + Communication (Phase 5 complete)
- **Sprint 11**: Security + Testing (Phase 6)
- **Sprint 12**: Documentation (Phase 7)

---

## 📊 SUCCESS METRICS

### Technical Metrics
- [ ] All database migrations applied without errors
- [ ] All RLS policies tested and verified
- [ ] <2s page load time (average)
- [ ] >95% test coverage (critical paths)
- [ ] Zero security vulnerabilities (critical/high)
- [ ] Lighthouse score >90

### Functional Metrics
- [ ] Admin can manage entire institution
- [ ] Teachers can enter marks for all students
- [ ] Students can view results/fees/assignments
- [ ] Fee vouchers generate correctly
- [ ] Attendance QR system works
- [ ] All reports generate correctly
- [ ] Urdu interface fully functional

### User Experience Metrics
- [ ] No fake/placeholder functionality
- [ ] All buttons work
- [ ] All forms submit successfully
- [ ] Professional appearance
- [ ] Mobile-friendly
- [ ] Fast and responsive
- [ ] Helpful error messages

---

## 🎬 CONCLUSION

This is a **massive undertaking** requiring **3-3.5 months of focused development** for a complete professional system.

**Current Status: ~40% Complete**

**Recommended Approach:**
1. Complete Phase 1 (10 days) for usable MVP
2. Iterate based on user feedback
3. Complete remaining phases systematically
4. Maintain quality over speed
5. Test thoroughly at each phase

The foundation is solid. The architecture is correct. Now it's systematic implementation and polish.
