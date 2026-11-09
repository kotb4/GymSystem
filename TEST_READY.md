# TEST_READY.md — Remediation Verification Test Suite Ready

## 1. Test Suite Delivery Summary

The opaque-box E2E Remediation & Hardening verification suite has been implemented and verified:
- **Test Suite File**: `tests/e2e-audit-remediation.test.ts`
- **Architecture Documentation**: `TEST_INFRA.md`
- **Total Test Cases**: **80** discrete tests spanning 4 comprehensive tiers.
- **Execution Engine**: Vitest runner in Node.js environment with isolated SQLite temporary databases and live HTTP subprocess server on port 8894.

---

## 2. Test Execution Baseline Results

### Runner Command
```bash
npx vitest run tests/e2e-audit-remediation.test.ts
```

### Baseline Summary
- **Total Tests**: 80
- **Passed**: 52 tests (65.0%)
- **Failed**: 28 tests (35.0%)
- **Execution Duration**: ~175 seconds

### Test Result Significance
The 52 passing tests verify baseline integrity, existing contracts, and R9 non-negotiable invariants (such as developer backdoor account operationality and standard check-in workflows).
The 28 failing tests are **intentional, authoritative defect assertions**. They directly replicate and prove the existence of requirements R1 through R8 before the implementation workers apply fixes.

---

## 3. Discovered Implementation Defects & Escalation Matrix

The 28 failing tests map to 14 concrete implementation bugs across the 3 milestone assignments:

### Milestone M1: Security & Isolation Track (Assigned to Worker M1)
1. **R1 / MOD-02 (Area 1, Tests 1.2, 1.3, 1.5)**:
   - `createMember` and `updateMember` in `src/core/services/members.service.ts` do not invoke `assertDepartmentAccess(actor, values.department)`. Reception staff with `department = 'men'` can create female members or reassign male members to the female department.
   - `getMemberPortalUrl` in `src/core/services/member-portal.service.ts` does not enforce department access, permitting male receptionists to generate portal tokens for female members.
2. **R2 / LIVE-02 (Area 2, Tests 2.1, 2.2, 2.3 & Tier 3 Test 3.2)**:
   - `invokeRpc` in `server/rpc/registry.ts` does not inspect `system_readonly === '1'`. Mutating RPC requests execute or return 400 validation errors rather than returning HTTP 423 `LOCKED`.
3. **R4 / LIVE-03 (Area 3, Tests 3.1, 3.2, 3.3, 3.4, 3.5)**:
   - `server/index.ts` allows loopback unauthenticated callers to trigger `POST /api/system/shutdown`, `GET /api/system/tunnel-status`, `POST /api/system/start-cloudflare-tunnel`, and `POST /api/system/stop-tunnel`.
   - Tunnel endpoints lack owner-only role enforcement; non-owner staff are not rejected with HTTP 403.
4. **R5 / LIVE-04 / MOD-03 (Area 4, Tests 4.1, 4.3, 4.5, 4.6)**:
   - `src/core/services/member-portal.service.ts` relies on a static fallback secret rather than generating and reading a dynamic 256-bit DB secret from `settings`.
   - Portal tokens lack timestamp-based 7-day TTL expiration.
   - `verifyPortalToken` only parses the token signature and does not verify whether the referenced member is currently active or soft-deleted (`deleted_at IS NOT NULL`).

### Milestone M2: Financial & Store Integrity Track (Assigned to Worker M2)
5. **R7 / MOD-05 / LIVE-06 (Area 5, Tests 5.3, 5.4, Tier 4 Test 4.1)**:
   - In `src/core/services/financial-report.service.ts`, `netResultMinor` is calculated as `revenue - refunds - expenses`, omitting Cost of Goods Sold (`cogsMinor`). Consequently, `netResultMinor` diverges from `incomeStatement.netProfitMinor`.
   - In `src/core/services/dashboard.service.ts`, `finance.net` omits `cogsMinor`, creating inconsistency between the Executive Dashboard and the P&L report.
6. **R7 Boundary (Tier 2, Test B2.2)**:
   - Store return refunds do not reverse COGS in period reports.
7. **R8.1 / MOD-06 (Area 8, Tests 8.1, 8.2, 8.3 & Tier 3 Test 3.3)**:
   - In `src/core/services/store.service.ts`, `getStoreStats` unconditionally checks `requirePermission(actor, "store.profit")`. Reception staff who possess only `store.view` receive an HTTP 403 `FORBIDDEN` error. `getStoreStats` must allow `store.view` users to query sales volume while nullifying profit fields (`grossProfitMinor`, `costMinor`).

### Milestone M3: System Hardening & Defensive Controls (Assigned to Worker M3)
8. **R3 / MOD-04 / LIVE-05 (Area 6, Test 6.1)**:
   - `server/index.ts` `/api/auth/me` does not return the `featureFlags` dictionary in its response payload.
9. **R6 / MOD-07 / LIVE-07 (Area 7, Tests 7.1, 7.2, 7.4, 7.5, 7.6)**:
   - In `server/backups.ts`, `createServerBackup` creates unencrypted plaintext ZIP files by default unless a password is explicitly provided. Default backups must be encrypted with the `GYMBAK2\0` container format.
   - `/api/backups/download` lacks owner-only role protection; staff with lower roles are not rejected with HTTP 403.
10. **R8.2 / LIVE-08 (Area 9, Tests 9.2, 9.3 & Tier 2 Test B1.3)**:
    - Member search in `src/core/services/members.service.ts` does not bound query string length. Search inputs > 200 characters execute normally instead of throwing an HTTP 400 validation error (`errValidation`).
11. **R8.3 / LIVE-09 (Area 10, Test 10.3)**:
    - In `src/core/services/auth.service.ts`, `login` returns early when a username is not found, creating a measurable timing discrepancy between non-existent users and wrong passwords. Dummy password verification is required to equalize timing.
12. **R8.4 / LIVE-09 (Area 11, Tests 11.1, 11.2, 11.3, 11.4)**:
    - `server/index.ts` response headers for static HTML and `/portal` do not include `Content-Security-Policy`.

---

## 4. How Implementation Workers Verify Their Fixes

Workers can execute targeted Vitest filters to verify that their implementations transition failing tests to passing:

### For Worker M1:
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Tier 1 - Area 1|Tier 1 - Area 2|Tier 1 - Area 3|Tier 1 - Area 4"
```
*Expected after M1 fix: All 23 tests in Areas 1, 2, 3, and 4 pass.*

### For Worker M2:
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Tier 1 - Area 5|Tier 1 - Area 8|Financial & Store Boundaries"
```
*Expected after M2 fix: All 15 tests in Areas 5, 8, and Financial Boundaries pass.*

### For Worker M3:
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Tier 1 - Area 6|Tier 1 - Area 7|Tier 1 - Area 9|Tier 1 - Area 10|Tier 1 - Area 11|Search Boundaries"
```
*Expected after M3 fix: All 31 tests in Areas 6, 7, 9, 10, 11, and Search Boundaries pass.*

### For Final Full Verification:
```bash
npx vitest run tests/e2e-audit-remediation.test.ts
```
*Expected after all milestones complete: 80 passed, 0 failed.*
