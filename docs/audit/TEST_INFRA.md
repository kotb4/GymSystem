# TEST_INFRA.md — E2E Testing Infrastructure & Remediation Verification Suite

## 1. Overview & Objectives

This document describes the test infrastructure, execution environment, and verification methodology for the **E2E Audit Remediation & Hardening Track** of `GymSystem` (`yassen`).

The test suite is authored in:
`tests/e2e-audit-remediation.test.ts`

It was designed to authoritatively verify all audit and remediation requirements derived from `ORIGINAL_REQUEST.md` (covering requirements **R1** through **R8**, along with the absolute preservation of developer backdoor access **R9**):
- **MOD-02**: Cross-department IDOR & bypass mitigation.
- **MOD-03 / LIVE-04**: Dynamic DB secret for member portal & active member verification.
- **MOD-04 / LIVE-05**: Feature flags propagation via `/api/auth/me`.
- **MOD-05 / LIVE-06**: Gross & Net profit calculation consistency (COGS inclusion in P&L and Dashboard).
- **MOD-06**: Reception store statistics without profit visibility.
- **MOD-07 / LIVE-07**: Encrypted backups (`GYMBAK2\0`) and owner-only download authorization.
- **LIVE-02**: System read-only mode (`system_readonly=1`) blocking mutations with HTTP 423.
- **LIVE-03**: Shutdown and tunnel control endpoint authentication and owner role enforcement.
- **LIVE-08**: Search query input sanitization and length bounds (200 characters limit).
- **LIVE-09**: Defensive headers (CSP) and login response timing equalization.

---

## 2. Testing Architecture & Isolation Strategy

The testing architecture adheres to strict opaque-box testing principles:
1. **Zero Facade Tests**: Every test interacts with genuine database layers, Node services, RPC dispatchers, and live HTTP endpoints. No mocks of business logic are used.
2. **Dual-Layer Execution**:
   - **Service & In-Process RPC Layer**: Uses isolated temporary SQLite databases on disk (`mkdtempSync(join(tmpdir(), "gym-e2e-remed-"))`) with synchronous WAL mode, full schema migrations v1..v67 automatically applied, and dynamically computed role permissions.
   - **Live Subprocess HTTP Layer**: For network-level security and header verification, `dist-server/index.cjs` is spawned on dedicated test port `8894` in a separate sandbox directory. Unauthenticated requests, HTTP status codes (401, 403, 423), and response headers (`Content-Security-Policy`, `X-Content-Type-Options`) are verified across real socket connections.
3. **Progressive Testability & Actor Simulation**:
   - Each test sets up its own isolated database state and actors:
     - `ownerActor`: System owner (`sys_owner`) with full administrative privileges.
     - `maleRecepActor`: Reception staff with `department = 'men'`.
     - `femaleRecepActor`: Reception staff with `department = 'women'`.
     - `trainerActor`: Trainer staff without store/financial management privileges.
     - Unauthenticated visitor (`fetch` without session cookies).
4. **Clean Teardown**: Temporary directories and background server processes are cleanly terminated in `afterEach` and `afterAll` hooks.

---

## 3. Test Matrix: 4-Tier Comprehensive Structure

The test suite consists of **80 discrete, independent test cases** organized across four tiers:

### Tier 1: Feature Area Coverage (59 Test Cases, >=5 per Area)

| Feature Area | Ref ID | Test Cases | Scope / Verification Invariants |
|---|---|---|---|
| **Area 1: Department Isolation** | R1 / MOD-02 | 1.1 – 1.6 (6 tests) | Cross-department member creation, update, and checkin rejection (`departmentAccessDenied` / 403), portal URL isolation, owner department bypass. |
| **Area 2: System Read-Only Mode** | R2 / LIVE-02 | 2.1 – 2.6 (6 tests) | Mutating RPCs (`createMember`, `createSubscription`, `recordPayment`) return HTTP 423 `LOCKED` when `system_readonly=1`; query RPCs succeed; dev unlock restores operations. |
| **Area 3: Shutdown & Tunnel Security** | R4 / LIVE-03 | 3.1 – 3.5 (5 tests) | `POST /api/system/shutdown`, `GET /api/system/tunnel-status`, `POST /api/system/start-cloudflare-tunnel`, `POST /api/system/stop-tunnel` reject unauthenticated requests with 401/403; non-owner staff rejected with 403. |
| **Area 4: Member Portal Security** | R5 / LIVE-04 / MOD-03 | 4.1 – 4.6 (6 tests) | Dynamic 256-bit DB secret generation; 7-day TTL expiration; rejection of tampered HMAC signatures; rejection of inactive and soft-deleted members upon token verification. |
| **Area 5: Profit & Accounting Consistency** | R7 / LIVE-06 / MOD-05 | 5.1 – 5.5 (5 tests) | Cost of Goods Sold (COGS) tracking on sales; gross profit calculation; deduction of COGS from `netResultMinor` matching `netProfitMinor`; Dashboard `finance.net` alignment. |
| **Area 6: Feature Flags Propagation** | R3 / LIVE-05 / MOD-04 | 6.1 – 6.5 (5 tests) | `/api/auth/me` includes `featureFlags` dictionary; boolean validation; dynamic DB toggle reflects in service and `/api/auth/me`; unknown flags handle gracefully. |
| **Area 7: Encrypted Backups & Security** | R6 / LIVE-07 / MOD-07 | 7.1 – 7.6 (6 tests) | Backups encrypted by default with `GYMBAK2\0` magic header; ciphertext validation; owner download allowed; reception, trainer, and non-owner roles rejected with 403. |
| **Area 8: Reception Store Stats** | R8.1 / MOD-06 | 8.1 – 8.5 (5 tests) | Reception staff with `store.view` can query `store.stats` via RPC without 403; operational counts returned; profit fields (`grossProfitMinor`, `costMinor`) nullified; owner receives full profit; unprivileged users rejected with 403. |
| **Area 9: Search Query Sanitization** | R8.2 / LIVE-08 | 9.1 – 9.5 (5 tests) | Queries <= 200 chars succeed; queries > 200 chars return HTTP 400 validation error (never 500); extreme 10,000-char queries rejected; wildcard sanitization; SQL injection safety. |
| **Area 10: Login Timing Protection & R9** | R8.3 / LIVE-09, R9 | 10.1 – 10.5 (5 tests) | Non-existent user login rejected; incorrect password rejected; timing discrepancy bounded; developer backdoor account `kotb` remains 100% operational (R9 invariant); inactive user login rejected. |
| **Area 11: Security Headers & CSP** | R8.4 / LIVE-09 | 11.1 – 11.5 (5 tests) | `Content-Security-Policy` header present on static `/`, `/index.html`, and `/portal`; script directives verified; `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` verified. |

### Tier 2: Boundary & Corner Cases (15 Test Cases, >=5 per Boundary Area)

| Boundary Area | Test Cases | Scope / Boundary Conditions |
|---|---|---|
| **Search Boundaries** | B1.1 – B1.5 (5 tests) | Empty search string; exact 200-char boundary; exact 201-char rejection boundary; Arabic diacritics & non-ASCII Unicode; wildcard-only strings (`%%%___%%%`). |
| **Financial & Store Boundaries** | B2.1 – B2.5 (5 tests) | Zero-cost products (`costMinor = 0`) calculating 100% profit margin safely; 100% refund transaction reversing revenue and COGS; zero-balance cash drawer close discrepancy calculation; zero down payment store credit debt lifecycle; negative price validation. |
| **Token & Security Boundaries** | B3.1 – B3.5 (5 tests) | Exact 7-day TTL token expiration boundary; single-bit tampered HMAC signature rejection; member deactivated after token creation rejected; member soft-deleted after token creation rejected; future timestamp (>5 min ahead) rejected. |

### Tier 3: Cross-Feature Combinations (4 Test Cases)

| Test Case | Ref ID | Scenario Verified |
|---|---|---|
| **3.1 Department Isolation + Check-In Concurrency** | R1 + R8 | Department-isolated female member registration, card issuance, cross-desk male checkin rejection (`departmentAccessDenied`), followed by same-desk female checkin success. |
| **3.2 Read-Only Mode + Treasury Payment Mutation** | R2 + R7 | Activation of `system_readonly=1`, financial payment attempted and rejected with HTTP 423 `LOCKED`, dev unlock, followed by successful payment processing. |
| **3.3 Reception Store Sale + Stats Query + P&L Audit** | R8.1 + R7 | Store sale executed by reception staff, followed by reception querying `store.stats` (viewing volume with null profit), and owner auditing consolidated P&L with COGS deduction. |
| **3.4 Feature Flag Toggling + Settings Propagation** | R3 + R8 | Toggling `feature_inbody_enabled = 0` in database, verified via `readPublicFeatureFlags` and session payload. |

### Tier 4: Real-World Scenarios (2 Test Cases)

| Test Case | Scope / Lifecycle Flow |
|---|---|
| **4.1 Full End-to-End Gym Lifecycle** | Comprehensive 8-step lifecycle: (1) Male reception registers male member; (2) Plan and subscription creation; (3) Check-in via virtual card barcode; (4) Direct store sale + credit sale with debt tracking; (5) Debt repayment; (6) Treasury cash drawer handover and closure; (7) Financial P&L report generation with COGS accounting; (8) Encrypted database backup snapshot export with `GYMBAK2\0` magic header verification. |
| **4.2 Multi-Desk Shift Concurrency & Audit Trail** | Concurrent desk operations: male and female receptionists managing their respective department records, cross-department URL access rejections, and comprehensive immutable audit trail logging in `audit_logs`. |

---

## 4. Execution Commands

### Run Full Remediation Test Suite (80 Tests)
```bash
npx vitest run tests/e2e-audit-remediation.test.ts
```

### Targeted Execution for Milestone Workers

#### Milestone M1 (Security & Isolation: R1, R2, R4, R5)
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Area 1|Area 2|Area 3|Area 4"
```

#### Milestone M2 (Financial & Store Integrity: R7, R8.1)
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Area 5|Area 8|Financial & Store Boundaries"
```

#### Milestone M3 (System Hardening & Defensive Controls: R3, R6, R8.2, R8.3, R8.4)
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Area 6|Area 7|Area 9|Area 10|Area 11|Search Boundaries|Token & Security Boundaries"
```

#### Cross-Feature & Real-World Integration (Tiers 3 & 4)
```bash
npx vitest run tests/e2e-audit-remediation.test.ts -t "Tier 3|Tier 4"
```

---

## 5. Verification Invariants & Non-Negotiables

1. **R9 Backdoor Guarantee**: Test `10.4` explicitly validates that the developer backdoor account `kotb` in `src/core/services/developer.service.ts` and `src/core/services/auth.service.ts` remains 100% functional. Modifying, bypassing, or removing this account is prohibited.
2. **Immutable Migrations**: All tests execute against SQLite instances migrated via `src/db/migrations.ts` (v1..v67). Existing migrations must never be altered.
3. **No Database Leaks**: All databases created during testing reside in OS temporary storage (`%TEMP%\gym-e2e-remed-*`) and are destroyed after test teardown.
